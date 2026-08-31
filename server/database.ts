import path from 'node:path';
import { mkdir, open, unlink } from 'node:fs/promises';
import { Pool } from 'pg';

export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, values?: unknown[]): Promise<{ rows: T[] }>;
}
export interface Database extends Queryable {
  transaction<T>(operation: (tx: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export async function openDatabase(options: { url?: string; production?: boolean; directory?: string } = {}): Promise<Database> {
  if (options.url) {
    // pg validates TLS certificates. Do not disable verification for convenience.
    const pool = new Pool({ connectionString: options.url, max: 10, connectionTimeoutMillis: 5000, statement_timeout: 10000 });
    return {
      query: async <T>(sql: string, values: unknown[] = []) => ({ rows: (await pool.query(sql, values)).rows as T[] }),
      async transaction<T>(operation: (tx: Queryable) => Promise<T>) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await operation({ query: async <R>(sql: string, values: unknown[] = []) => ({ rows: (await client.query(sql, values)).rows as R[] }) });
          await client.query('COMMIT');
          return result;
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally { client.release(); }
      },
      close: () => pool.end(),
    };
  }
  if (options.production) throw new Error('DATABASE_URL is required in production. Embedded development storage is not a production fallback.');
  const { PGlite } = await import('@electric-sql/pglite');
  const directory = options.directory ?? path.resolve('.data/development');
  const lockPath = directory.startsWith('memory://') ? undefined : path.join(directory, '.leap-process.lock');
  if (lockPath) await mkdir(directory, { recursive: true });
  const lock = lockPath ? await open(lockPath, 'wx').catch(() => {
    throw new Error('Development database is locked. Stop the other LEAP process; after an unclean shutdown, verify no process is using this directory before removing .leap-process.lock.');
  }) : undefined;
  const releaseLock = async () => {
    if (lock && lockPath) { await lock.close(); await unlink(lockPath); }
  };
  let local;
  try {
    await lock?.writeFile(String(process.pid));
    local = await PGlite.create(directory);
  } catch (error) { await releaseLock(); throw error; }
  return {
    query: <T>(sql: string, values: unknown[] = []) => local.query<T>(sql, values),
    transaction: operation => local.transaction(tx => operation(tx)),
    close: async () => { try { await local.close(); } finally { await releaseLock(); } },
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
  });
}
