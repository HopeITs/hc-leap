import { createHash } from 'node:crypto';
import mysql, { type Connection } from 'mysql2/promise';
import { migrations as registry } from './migrations/index';
import type { Migration } from './migrations/types';

const LOCK_NAME = 'leap_migrations';
const LOCK_TIMEOUT_SECONDS = 10;

const LEDGER = `CREATE TABLE IF NOT EXISTS schema_migrations (
  version      VARCHAR(64)  NOT NULL,
  name         VARCHAR(200) NOT NULL,
  checksum     CHAR(64)     NOT NULL,
  applied_at   DATETIME(3)  NOT NULL,
  execution_ms INT          NOT NULL,
  PRIMARY KEY (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

export function checksumOf(migration: Migration): string {
  return createHash('sha256').update(migration.statements.join(';\n')).digest('hex');
}

function assertUniqueVersions(list: Migration[]): void {
  const seen = new Set<string>();
  for (const migration of list) {
    if (seen.has(migration.version)) throw new Error(`Duplicate migration version ${migration.version}.`);
    seen.add(migration.version);
  }
}

async function connect(url: string): Promise<Connection> {
  const connection = await mysql.createConnection({ uri: url, multipleStatements: false, timezone: 'Z' });
  await connection.query(
    "SET SESSION sql_mode='STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO'");
  await connection.query("SET SESSION time_zone='+00:00'");
  return connection;
}

interface LedgerRow { version: string; checksum: string }

async function readLedger(connection: Connection): Promise<Map<string, string>> {
  await connection.query(LEDGER);
  const [rows] = await connection.query('SELECT version, checksum FROM schema_migrations');
  return new Map((rows as LedgerRow[]).map(row => [row.version, row.checksum]));
}

export async function runMigrations(
  url: string,
  options: { migrations?: Migration[]; log?: (line: string) => void } = {},
): Promise<{ applied: string[]; pending: string[] }> {
  const list = [...(options.migrations ?? registry)].sort((a, b) => a.version.localeCompare(b.version));
  assertUniqueVersions(list);
  const log = options.log ?? (() => {});
  const connection = await connect(url);
  try {
    // GET_LOCK is scoped to this connection, which is why the runner does not use the pool.
    const [lockRows] = await connection.query('SELECT GET_LOCK(?, ?) AS acquired', [LOCK_NAME, LOCK_TIMEOUT_SECONDS]);
    if (Number((lockRows as { acquired: number | null }[])[0]?.acquired) !== 1) {
      throw new Error('Another migration run holds the lock. Retry once it finishes.');
    }
    try {
      const ledger = await readLedger(connection);
      for (const migration of list) {
        const recorded = ledger.get(migration.version);
        if (recorded === undefined) continue;
        const current = checksumOf(migration);
        if (recorded === current) continue;
        // A checksum this migration is declared to have had before, where the old and
        // new statements leave an existing database in the same state. See the note on
        // `supersededChecksums`; the ledger is healed so the exception applies once
        // rather than becoming a permanent allowance.
        if (migration.supersededChecksums?.includes(recorded)) {
          await connection.query('UPDATE schema_migrations SET checksum=? WHERE version=?',
            [current, migration.version]);
          log(`accepted superseded checksum for ${migration.version} ${migration.name}`);
          continue;
        }
        throw new Error(
          `Migration ${migration.version} (${migration.name}) has a checksum mismatch. ` +
          'An already-applied migration was edited. Restore the original file; ' +
          'express the change as a new migration instead.');
      }
      const applied: string[] = [];
      for (const migration of list) {
        if (ledger.has(migration.version)) continue;
        const started = Date.now();
        try {
          // Statements run individually: MySQL commits DDL implicitly, so there is no
          // transaction to wrap them in and no rollback to offer.
          for (const statement of migration.statements) await connection.query(statement);
        } catch (error) {
          throw new Error(
            `Migration ${migration.version} (${migration.name}) failed: ${(error as Error).message}. ` +
            'The schema may be partially advanced. Restore from a backup before retrying.',
            { cause: error });
        }
        await connection.query(
          'INSERT INTO schema_migrations(version,name,checksum,applied_at,execution_ms) VALUES (?,?,?,UTC_TIMESTAMP(3),?)',
          [migration.version, migration.name, checksumOf(migration), Date.now() - started]);
        applied.push(migration.version);
        log(`applied ${migration.version} ${migration.name}`);
      }
      return { applied, pending: [] };
    } finally {
      await connection.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
    }
  } finally {
    await connection.end();
  }
}

export async function migrationStatus(
  url: string,
  options: { migrations?: Migration[] } = {},
): Promise<{ version: string; name: string; applied: boolean }[]> {
  const list = [...(options.migrations ?? registry)].sort((a, b) => a.version.localeCompare(b.version));
  const connection = await connect(url);
  try {
    const ledger = await readLedger(connection);
    return list.map(migration => ({ version: migration.version, name: migration.name, applied: ledger.has(migration.version) }));
  } finally {
    await connection.end();
  }
}
