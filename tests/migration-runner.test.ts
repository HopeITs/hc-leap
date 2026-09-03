import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, type Database } from '../server/database';
import { runMigrations, migrationStatus } from '../server/migrate';
import type { Migration } from '../server/migrations/types';

const url = process.env.TEST_DATABASE_URL;
let db: Database;

const first: Migration = { version: '0001', name: 'create_widgets',
  statements: ['CREATE TABLE widgets (id CHAR(36) PRIMARY KEY, label VARCHAR(80) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'] };
const second: Migration = { version: '0002', name: 'add_widget_note',
  statements: ['ALTER TABLE widgets ADD COLUMN note VARCHAR(200) NULL'] };

before(async () => { assert(url, 'TEST_DATABASE_URL must be set.'); db = await openDatabase({ url }); });
// This file drives the runner with fixture migrations that deliberately reuse
// version 0001. Leaving them in the shared ledger would make every later file's
// runMigrations() fail the checksum guard, so the real schema is restored here.
after(async () => {
  if (!db) return;
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  // Every real table, so the schema can be rebuilt from nothing. A table missing here
  // survives the sweep and then collides with its own CREATE on the rebuild, which shows
  // up as this file failing after its own tests have all passed — so a new table belongs
  // here in the same change that creates it, exactly as in tests/helpers/database.ts.
  for (const table of ['widgets','chess_messages','chess_rooms','chess_invitations','attachments',
    'submissions','password_resets','visit_passes','site_settings','program_entries','audit_events',
    'sessions','profile_photos','profiles','accounts','schema_migrations']) {
    await db.query(`DROP TABLE IF EXISTS ${table}`);
  }
  await db.query('SET FOREIGN_KEY_CHECKS=1');
  await db.close();
  await runMigrations(url!);
});
beforeEach(async () => {
  await db.query('DROP TABLE IF EXISTS widgets');
  await db.query('DROP TABLE IF EXISTS schema_migrations');
});

test('a fresh database applies every migration in order', async () => {
  const result = await runMigrations(url!, { migrations: [first, second] });
  assert.deepEqual(result.applied, ['0001', '0002']);
  const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations ORDER BY version');
  assert.deepEqual(rows.map(r => r.version), ['0001', '0002']);
});

test('re-running an up-to-date database applies nothing', async () => {
  await runMigrations(url!, { migrations: [first, second] });
  const result = await runMigrations(url!, { migrations: [first, second] });
  assert.deepEqual(result.applied, []);
});

test('a new migration appended later is applied on its own', async () => {
  await runMigrations(url!, { migrations: [first] });
  const result = await runMigrations(url!, { migrations: [first, second] });
  assert.deepEqual(result.applied, ['0002']);
});

test('an edited applied migration is refused', async () => {
  await runMigrations(url!, { migrations: [first] });
  const tampered: Migration = { ...first, statements: [...first.statements, 'SELECT 1'] };
  await assert.rejects(() => runMigrations(url!, { migrations: [tampered] }), /checksum/i);
});

test('a failing migration stops the run and names the version', async () => {
  const broken: Migration = { version: '0002', name: 'broken', statements: ['THIS IS NOT SQL'] };
  await assert.rejects(() => runMigrations(url!, { migrations: [first, broken] }), /0002/);
  const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations');
  assert.deepEqual(rows.map(r => r.version), ['0001'], 'the successful migration stays recorded');
});

test('migrationStatus reports applied and pending versions', async () => {
  await runMigrations(url!, { migrations: [first] });
  const status = await migrationStatus(url!, { migrations: [first, second] });
  assert.deepEqual(status, [
    { version: '0001', name: 'create_widgets', applied: true },
    { version: '0002', name: 'add_widget_note', applied: false },
  ]);
});
