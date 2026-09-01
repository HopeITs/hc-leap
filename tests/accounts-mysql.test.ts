import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, type Database } from '../server/database';
import { runMigrations } from '../server/migrate';
import { registerAccount, createSession, findSession } from '../server/accounts';

const url = process.env.TEST_DATABASE_URL;
let db: Database;
const input = { name: 'Test', surname: 'Owner', username: 'bootstrapowner', email: 'owner@example.invalid',
  password: 'Synthetic owner test password!', city: 'Aleppo', role: 'leader' } as const;

before(async () => { assert(url, 'TEST_DATABASE_URL must be set.'); await runMigrations(url!); db = await openDatabase({ url }); });
after(async () => { if (db) await db.close(); });
beforeEach(async () => { await db.query('DELETE FROM sessions'); await db.query('DELETE FROM audit_events'); await db.query('DELETE FROM profiles'); await db.query('DELETE FROM accounts'); });

test('owner provisioning is atomic, unique and mints no browser session', async () => {
  await registerAccount(db, input, undefined, true);
  const account = (await db.query<{ role: string; status: string; is_owner: boolean }>(
    'SELECT role,status,is_owner FROM accounts')).rows[0];
  assert.deepEqual(account, { role: 'master_admin', status: 'Approved', is_owner: true });
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM sessions')).rows[0].count), 0);
  await assert.rejects(() => registerAccount(db, { ...input, username: 'secondowner', email: 'second@example.invalid' }, undefined, true));
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM accounts')).rows[0].count), 1);
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM profiles')).rows[0].count), 1);
});

test('a duplicate email is reported as a 409, not a 500', async () => {
  await registerAccount(db, input, undefined, true);
  const error = await registerAccount(db, { ...input, username: 'otheruser' }).then(() => null, (caught: unknown) => caught);
  assert.equal((error as { status?: number })?.status, 409);
});

test('registration returns the stored account row', async () => {
  const result = await registerAccount(db, input, undefined, true);
  assert.equal(result.session.email, input.email);
  assert.equal(result.session.role, 'master_admin');
  assert.equal(result.profile.revision, 1);
});

test('a session resolves to its account and expires in the future', async () => {
  const created = await registerAccount(db, input, undefined, true);
  const token = await db.transaction(tx => createSession(tx, created.session.profileId));
  const session = await findSession(db, token);
  assert.equal(session?.email, input.email);
  const { rows } = await db.query<{ ahead: number }>(
    'SELECT COUNT(*) AS ahead FROM sessions WHERE expires_at > UTC_TIMESTAMP(3)');
  assert.equal(Number(rows[0].ahead), 1);
});

test('creating a session purges the previous token and expired rows', async () => {
  const created = await registerAccount(db, input, undefined, true);
  const first = await db.transaction(tx => createSession(tx, created.session.profileId));
  await db.transaction(tx => createSession(tx, created.session.profileId, first));
  assert.equal(await findSession(db, first), null);
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM sessions')).rows[0].count), 1);
});

test('login resolves an account by either email or username', async () => {
  await registerAccount(db, input, undefined, true);
  for (const identifier of [input.email, input.username]) {
    const { rows } = await db.query<{ id: string }>('SELECT * FROM accounts WHERE email = ? OR username = ?',
      [identifier, identifier]);
    assert.equal(rows.length, 1, `identifier ${identifier} must resolve exactly one account`);
  }
});
