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
