import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';

export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, values?: unknown[]): Promise<{ rows: T[] }>;
}
export interface Database extends Queryable {
  transaction<T>(operation: (tx: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/**
 * MySQL 8 returns JSON columns already parsed; MariaDB returns a string because
 * its JSON type is a longtext alias. The two are indistinguishable on the wire,
 * so JSON columns are normalized explicitly at each read site.
 */
export function parseJson<T>(value: unknown): T {
  return (typeof value === 'string' ? JSON.parse(value) : value) as T;
}

/** Builds an `IN (...)` placeholder list. Empty input yields a clause that matches nothing. */
export function inList(values: readonly unknown[]): { clause: string; values: unknown[] } {
  if (values.length === 0) return { clause: '(NULL)', values: [] };
  return { clause: `(${values.map(() => '?').join(',')})`, values: [...values] };
}

/** MySQL raises errno 1062 (ER_DUP_ENTRY) for any unique-key violation. */
export function isDuplicateKeyError(error: unknown): boolean {
  return (error as { errno?: number } | null)?.errno === 1062;
}

// Session state every connection must carry. XAMPP ships without strict mode, which
// silently truncates oversized values; READ COMMITTED matches the isolation level the
// application logic was written against. The isolation level is set with the standard
// statement because the system variable is named differently on each engine and neither
// name works on both.
const SESSION_SETUP = [
  "SET SESSION sql_mode='STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO'",
  "SET SESSION time_zone='+00:00'",
  'SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED',
];

/**
 * The certificate authority to verify a remote database's TLS certificate against.
 *
 * Every managed MySQL host worth using presents a certificate signed by its own CA
 * rather than a public one, so verification against the system trust store fails and
 * the connection is refused. The two ways out of that are to supply the CA or to turn
 * verification off; only one of them is still TLS. `rejectUnauthorized` therefore stays
 * true and the CA is configuration.
 *
 * Accepts the PEM directly or base64-encoded, because environment-variable editors in
 * hosting dashboards routinely mangle the newlines in a pasted certificate and the
 * failure that produces is opaque.
 */
export function resolveDatabaseCa(raw: string | undefined): string | undefined {
  const value = (raw ?? '').trim();
  if (!value) return undefined;
  if (value.includes('-----BEGIN')) return value;
  const decoded = Buffer.from(value, 'base64').toString('utf8');
  if (!decoded.includes('-----BEGIN')) {
    throw new Error('DATABASE_CA_CERT must be a PEM certificate, either raw or base64-encoded.');
  }
  return decoded;
}

export function poolOptions(url: string, env: NodeJS.ProcessEnv = process.env) {
  const parsed = new URL(url);
  const loopback = ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname);
  const ca = resolveDatabaseCa(env.DATABASE_CA_CERT);
  return {
    uri: url,
    // Every query acquires its own connection, so pool pressure tracks request rate
    // rather than concurrent user count. 16 suits a single host; raise it with the
    // database server's own max_connections in mind, not just the app's load.
    connectionLimit: Math.min(64, Math.max(4, Number(env.DATABASE_POOL_SIZE ?? 16))),
    connectTimeout: 5000,
    waitForConnections: true,
    // Widening the parser to multiple statements would turn any injection into a
    // second statement. It stays off.
    multipleStatements: false,
    timezone: 'Z',
    dateStrings: false,
    supportBigNumbers: true,
    bigNumberStrings: true,
    // TINYINT(1) is the boolean storage for is_owner, bound and is_reaction.
    typeCast: (field: { type: string; length: number; string: () => string | null }, next: () => unknown) => {
      if (field.type === 'TINY' && field.length === 1) {
        const value = field.string();
        return value === null ? null : value === '1';
      }
      return next();
    },
    ...(loopback ? {} : { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true, ...(ca ? { ca } : {}) } }),
  };
}

// The pool's 'connection' event hands back the underlying callback-style connection,
// not the promise-wrapped one — `.promise()` bridges it to the async API used elsewhere.
interface RawPoolConnection { promise(): PoolConnection; destroy(): void }

async function applySessionSetup(rawConnection: RawPoolConnection): Promise<void> {
  const connection = rawConnection.promise();
  // mysql2 enqueues a connection's commands in call order, not await order. The pool
  // hands this connection to the caller who requested it as soon as the synchronous
  // 'connection' event handler returns — so every SET statement must be enqueued
  // synchronously here (no `await` between them) or the caller's query can jump ahead
  // of a later statement and run under stale session settings.
  const pending = SESSION_SETUP.map(statement => connection.query(statement));
  await Promise.all(pending);
}

/**
 * Wires session setup onto a connection the pool just created. A failure here must
 * never become an unhandled rejection — one bad connection (a dropped handshake, a
 * managed host that rejects one sql_mode flag) would otherwise crash the entire
 * process. It also must never leave the connection looking usable: a connection
 * silently missing STRICT_ALL_TABLES would truncate data, which is the exact hazard
 * this layer exists to prevent. So a failure destroys the connection (the pool
 * replaces it) and records the rejection in `sessionReady` so any caller that later
 * awaits it (see `withSessionReadyConnection`) gets the error instead of a query
 * result. Exported so this failure path is exercisable without deliberately breaking
 * a live database.
 */
export function handleNewConnection(
  raw: RawPoolConnection,
  sessionReady: WeakMap<object, Promise<void>>,
  log: (message: string, detail: string) => void = (message, detail) => console.error(message, detail),
): void {
  const ready = applySessionSetup(raw).catch((error: unknown) => {
    try { raw.destroy(); } catch { /* connection already gone */ }
    log(
      'mysql2 pool: failed to configure a new connection\'s session state; the connection was destroyed.',
      error instanceof Error ? error.message : String(error),
    );
    throw error;
  });
  sessionReady.set(raw as unknown as object, ready);
  // The rejection above is re-thrown so `sessionReady` carries it for real consumers,
  // but nobody is guaranteed to await this particular promise reference — attach a
  // no-op handler so an unclaimed failure never surfaces as an unhandled rejection.
  ready.catch(() => {});
}

/**
 * Runs `operation` inside a transaction, committing on success. On failure it rolls
 * back and re-throws the original error — not a wrapper — so callers see exactly what
 * failed. If the rollback itself also fails, that secondary failure is attached to the
 * original error as `cause` rather than discarded or thrown in its place, since the
 * original error is what a caller needs to diagnose. Exported so this error-preservation
 * path is testable against a stub connection, without a real database.
 */
export async function runTransactionBody<T>(
  connection: { beginTransaction(): Promise<void>; commit(): Promise<void>; rollback(): Promise<void> },
  operation: () => Promise<T>,
): Promise<T> {
  await connection.beginTransaction();
  try {
    const result = await operation();
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      if (error && typeof error === 'object') {
        try { (error as { cause?: unknown }).cause = rollbackError; } catch { /* non-configurable, ignore */ }
      }
    }
    throw error;
  }
}

export async function openDatabase(options: { url?: string } = {}): Promise<Database> {
  const url = options.url;
  if (!url) throw new Error('DATABASE_URL is required. There is no embedded database fallback.');

  const pool: Pool = mysql.createPool(poolOptions(url) as never);
  const sessionReady = new WeakMap<object, Promise<void>>();
  // Every pooled connection, including replacements created later, gets the session state.
  pool.on('connection', connection => { handleNewConnection(connection as unknown as RawPoolConnection, sessionReady); });

  const runOn = async <T>(connection: PoolConnection, sql: string, values: unknown[] = []) => {
    const [rows] = await (connection as unknown as { execute: (sql: string, values: unknown[]) => Promise<[unknown, unknown]> }).execute(sql, values);
    return { rows: (Array.isArray(rows) ? rows : []) as T[] };
  };

  // Every query goes through an explicitly acquired connection (rather than the pool's
  // own query/execute convenience methods) so we can await that connection's session
  // setup before ever sending a caller's real command on it. That is what guarantees a
  // caller never runs against a connection whose STRICT_ALL_TABLES/time_zone/isolation
  // setup failed or hasn't finished yet.
  //
  // The promise pool forwards the *core* connection object to the 'connection' event and
  // wraps that same object as `.connection` on what getConnection() returns, so the core
  // object is the WeakMap key on both sides. A connection with no entry was created
  // before this handler was attached or has already been through setup on an earlier
  // checkout; awaiting a settled promise costs one microtask.
  const withSessionReadyConnection = async <T>(operation: (connection: PoolConnection) => Promise<T>): Promise<T> => {
    const connection = await pool.getConnection();
    try {
      const core = (connection as unknown as { connection?: object }).connection;
      // A rejection here means applySessionSetup destroyed this connection: surfacing it
      // is the entire point, because the alternative is a query running under XAMPP's
      // default non-strict sql_mode, which truncates oversized values without an error.
      if (core) await sessionReady.get(core);
      return await operation(connection);
    } finally { connection.release(); }
  };

  return {
    query: <T>(sql: string, values: unknown[] = []) =>
      withSessionReadyConnection(connection => runOn<T>(connection, sql, values)),
    transaction<T>(operation: (tx: Queryable) => Promise<T>): Promise<T> {
      return withSessionReadyConnection(connection =>
        runTransactionBody(connection, () => operation({
          query: <R>(sql: string, values: unknown[] = []) => runOn<R>(connection, sql, values),
        })),
      );
    },
    close: () => pool.end(),
  };
}
