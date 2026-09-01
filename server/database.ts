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

export function poolOptions(url: string) {
  const parsed = new URL(url);
  const loopback = ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname);
  return {
    uri: url,
    connectionLimit: 10,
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
    ...(loopback ? {} : { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }),
  };
}

// The pool's 'connection' event hands back the underlying callback-style connection,
// not the promise-wrapped one — `.promise()` bridges it to the async API used elsewhere.
interface RawPoolConnection { promise(): PoolConnection }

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

export async function openDatabase(options: { url?: string } = {}): Promise<Database> {
  const url = options.url;
  if (!url) throw new Error('DATABASE_URL is required. There is no embedded database fallback.');

  const pool: Pool = mysql.createPool(poolOptions(url) as never);
  // Every pooled connection, including replacements created later, gets the session state.
  pool.on('connection', connection => { void applySessionSetup(connection as unknown as RawPoolConnection); });

  const runOn = async <T>(target: { execute: (sql: string, values: unknown[]) => Promise<[unknown, unknown]> },
    sql: string, values: unknown[] = []) => {
    const [rows] = await target.execute(sql, values);
    return { rows: (Array.isArray(rows) ? rows : []) as T[] };
  };

  return {
    query: <T>(sql: string, values: unknown[] = []) => runOn<T>(pool as never, sql, values),
    async transaction<T>(operation: (tx: Queryable) => Promise<T>): Promise<T> {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        try {
          const result = await operation({
            query: <R>(sql: string, values: unknown[] = []) => runOn<R>(connection as never, sql, values),
          });
          await connection.commit();
          return result;
        } catch (error) {
          await connection.rollback();
          throw error;
        }
      } finally { connection.release(); }
    },
    close: () => pool.end(),
  };
}

export async function migrateDatabase(db: Database): Promise<void> {
  await db.transaction(async tx => {
    await tx.query(`CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL, name TEXT NOT NULL, surname TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('master_admin','system_admin','leader','trainer','volunteer','guest')),
      city TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('Pending Approval','Approved','Rejected')),
      is_owner BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await tx.query(`CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
      data JSONB NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await tx.query(`CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), expires_at TIMESTAMPTZ NOT NULL
    )`);
    await tx.query('CREATE INDEX IF NOT EXISTS sessions_account_idx ON sessions(account_id)');
    await tx.query('CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at)');
    await tx.query('CREATE INDEX IF NOT EXISTS accounts_scope_idx ON accounts(city, status, role)');
    await tx.query('CREATE UNIQUE INDEX IF NOT EXISTS accounts_owner_idx ON accounts(is_owner) WHERE is_owner = TRUE');
    await tx.query(`CREATE TABLE IF NOT EXISTS audit_events (
      id BIGSERIAL PRIMARY KEY, actor_id TEXT, action TEXT NOT NULL, target_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await tx.query(`CREATE TABLE IF NOT EXISTS program_entries (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('event','initiative')),
      data JSONB NOT NULL, author_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
      publication_status TEXT NOT NULL CHECK (publication_status IN ('pending','published','rejected')) DEFAULT 'pending',
      revision INTEGER NOT NULL DEFAULT 1, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await tx.query('CREATE INDEX IF NOT EXISTS program_entries_scope_idx ON program_entries(kind,publication_status,created_at)');
    await tx.query(`CREATE TABLE IF NOT EXISTS site_settings (
      singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1), data JSONB NOT NULL,
      revision INTEGER NOT NULL DEFAULT 1, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await tx.query(`CREATE TABLE IF NOT EXISTS visit_passes (
      id TEXT PRIMARY KEY, requester_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      target_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      pass_type TEXT NOT NULL CHECK (pass_type IN ('request','invitation')),
      status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected','revoked')),
      duration TEXT CHECK (duration IN ('1_day','3_days','1_week','1_month','permanent')),
      message TEXT NOT NULL DEFAULT '', requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      approved_at TIMESTAMPTZ, expires_at TIMESTAMPTZ,
      UNIQUE(requester_id,target_id)
    )`);
    await tx.query('CREATE INDEX IF NOT EXISTS visit_passes_participants_idx ON visit_passes(requester_id,target_id,status)');
    await tx.query(`CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY, actor_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('contact','resource_notify','resource_suggestion','lobby_notify','lobby_suggestion')),
      payload JSONB NOT NULL, status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received','reviewed','resolved')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await tx.query('CREATE INDEX IF NOT EXISTS submissions_queue_idx ON submissions(kind,status,created_at)');
    await tx.query(`CREATE TABLE IF NOT EXISTS attachments (
      id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      attachment_kind TEXT NOT NULL CHECK (attachment_kind IN ('smart_goals','crystal_assessment')),
      original_name TEXT NOT NULL, media_type TEXT NOT NULL CHECK (media_type='application/pdf'),
      size_bytes INTEGER NOT NULL CHECK (size_bytes BETWEEN 5 AND 5242880), sha256 TEXT NOT NULL,
      content BYTEA NOT NULL, bound BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await tx.query('CREATE INDEX IF NOT EXISTS attachments_owner_idx ON attachments(owner_id,created_at)');
    await tx.query(`CREATE TABLE IF NOT EXISTS chess_invitations (
      id TEXT PRIMARY KEY, sender_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      target_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      time_control TEXT NOT NULL CHECK (time_control IN ('none','1m','3m','5m','10m')),
      preferred_color TEXT NOT NULL CHECK (preferred_color IN ('white','black','random')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','cancelled')),
      room_id TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), responded_at TIMESTAMPTZ,
      CHECK(sender_id <> target_id)
    )`);
    await tx.query('CREATE INDEX IF NOT EXISTS chess_invitations_participant_idx ON chess_invitations(sender_id,target_id,status,created_at)');
    await tx.query(`CREATE TABLE IF NOT EXISTS chess_rooms (
      id TEXT PRIMARY KEY, white_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
      black_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT, invitation_id TEXT UNIQUE REFERENCES chess_invitations(id) ON DELETE SET NULL,
      time_control TEXT NOT NULL CHECK (time_control IN ('none','1m','3m','5m','10m')),
      pgn TEXT NOT NULL DEFAULT '', fen TEXT NOT NULL, turn TEXT NOT NULL CHECK (turn IN ('w','b')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed')),
      winner TEXT CHECK (winner IN ('w','b','draw')), end_reason TEXT,
      draw_offered_by TEXT CHECK (draw_offered_by IN ('w','b')), revision INTEGER NOT NULL DEFAULT 1,
      white_remaining_ms BIGINT, black_remaining_ms BIGINT, last_move_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), completed_at TIMESTAMPTZ,
      CHECK(white_id <> black_id)
    )`);
    await tx.query('CREATE INDEX IF NOT EXISTS chess_rooms_participant_idx ON chess_rooms(white_id,black_id,status,updated_at)');
    await tx.query('ALTER TABLE chess_rooms ADD COLUMN IF NOT EXISTS white_remaining_ms BIGINT');
    await tx.query('ALTER TABLE chess_rooms ADD COLUMN IF NOT EXISTS black_remaining_ms BIGINT');
    await tx.query('ALTER TABLE chess_rooms ADD COLUMN IF NOT EXISTS last_move_at TIMESTAMPTZ');
    await tx.query(`CREATE TABLE IF NOT EXISTS chess_messages (
      id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES chess_rooms(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, message TEXT NOT NULL,
      is_reaction BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await tx.query('CREATE INDEX IF NOT EXISTS chess_messages_room_idx ON chess_messages(room_id,created_at)');
  });
}
