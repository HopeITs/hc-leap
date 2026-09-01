import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, type Database } from '../server/database';
import { runMigrations } from '../server/migrate';
import { registerAccount } from '../server/accounts';
import { openTestDatabase, truncateAll, testDatabaseUrl } from './helpers/database';

let db: Database;
before(async () => { db = await openTestDatabase(); });
after(async () => { if (db) await db.close(); });
beforeEach(async () => { await truncateAll(db); });

test('opening a database without a connection string is refused', async () => {
  await assert.rejects(() => openDatabase({}), /DATABASE_URL is required/);
});

test('the schema is present and recorded in the migration ledger', async () => {
  const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations ORDER BY version');
  assert.ok(rows.some(row => row.version === '0001'), 'the initial schema migration must be recorded');
  await db.query('SELECT 1 FROM accounts LIMIT 1');
});

test('re-running migrations against a current database changes nothing', async () => {
  const result = await runMigrations(testDatabaseUrl());
  assert.deepEqual(result.applied, []);
});

test('owner provisioning is atomic, unique and does not mint a browser session', async () => {
  const input = { name: 'Test', surname: 'Owner', username: 'bootstrapowner', email: 'owner@example.invalid',
    password: 'Synthetic owner test password!', city: 'Aleppo', role: 'leader' } as const;
  await registerAccount(db, input, undefined, true);
  const account = (await db.query<{ role: string; status: string; is_owner: boolean }>(
    'SELECT role,status,is_owner FROM accounts')).rows[0];
  assert.deepEqual(account, { role: 'master_admin', status: 'Approved', is_owner: true });
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM sessions')).rows[0].count), 0);
  await assert.rejects(() => registerAccount(db, { ...input, username: 'secondowner', email: 'second@example.invalid' }, undefined, true));
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM accounts')).rows[0].count), 1);
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM profiles')).rows[0].count), 1);
});
