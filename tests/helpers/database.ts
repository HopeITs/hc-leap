import assert from 'node:assert/strict';
import { openDatabase, type Database } from '../../server/database';
import { runMigrations } from '../../server/migrate';

const TABLES = ['chess_messages','chess_rooms','chess_invitations','attachments','submissions',
  'visit_passes','site_settings','program_entries','audit_events','sessions','profiles','accounts'];

export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  assert(url, 'TEST_DATABASE_URL must be set. See docs/local-mysql-setup.md.');
  return url;
}

/** Opens the test database with the schema applied and every table empty. */
export async function openTestDatabase(): Promise<Database> {
  const url = testDatabaseUrl();
  await runMigrations(url);
  const db = await openDatabase({ url });
  await truncateAll(db);
  return db;
}

/** Empties every application table. Foreign key checks are suspended for the sweep only. */
export async function truncateAll(db: Database): Promise<void> {
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  try { for (const table of TABLES) await db.query(`DELETE FROM ${table}`); }
  finally { await db.query('SET FOREIGN_KEY_CHECKS=1'); }
}
