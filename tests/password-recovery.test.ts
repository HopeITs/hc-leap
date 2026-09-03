import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Server } from 'node:http';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import { type Database } from '../server/database';
import { openTestDatabase, truncateAll } from './helpers/database';
import { createApi } from '../server/api';
import { createBlobStore } from '../server/blobStore';
import { createSession } from '../server/accounts';
import { hashPassword, verifyPassword } from '../server/security';

/**
 * Account recovery (finding L-02).
 *
 * There was none. No reset flow, no recovery mail, no admin path — while registration
 * enforces a fifteen-character minimum. A participant who forgot their password could
 * only be helped by someone writing a scrypt hash into the database by hand.
 *
 * Recovery here is administrator-issued rather than emailed, because no address in this
 * system was ever verified: registration never confirmed one, so mailing a reset link
 * would be mailing it to an unproven address. An administrator who already approved the
 * account by hand issues a single-use token and delivers it out of band. The token model
 * is deliberately independent of delivery, so an email sender can be added later without
 * touching the schema.
 */

let db: Database;
let server: Server;
let base: string;
const origin = 'http://recovery.local';
const password = 'A long synthetic password 2026!';
const people: Record<string, { id: string; cookie: string }> = {};

async function request(path: string, method = 'GET', body?: unknown, cookie = '') {
  const response = await fetch(base + path, {
    method,
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() as Record<string, string> };
}

async function seed() {
  const hash = await hashPassword(password);
  for (const [key, role, city, status] of [
    ['owner', 'master_admin', 'Aleppo', 'Approved'],
    ['center', 'system_admin', 'Aleppo', 'Approved'],
    ['otherCenter', 'system_admin', 'Homs', 'Approved'],
    ['leader', 'leader', 'Aleppo', 'Approved'],
    ['trainer', 'trainer', 'Aleppo', 'Approved'],
  ] as const) {
    const id = randomUUID();
    await db.query(
      'INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [id, `${key}@example.invalid`, key, hash, key, 'Synthetic', role, city, status, key === 'owner']);
    await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
      [id, JSON.stringify({ id, name: key, surname: 'Synthetic', fullName: `${key} Synthetic`, city, role, status })]);
    people[key] = { id, cookie: `leap_session_dev=${await createSession(db, id)}` };
  }
}

before(async () => {
  db = await openTestDatabase();
  const app = express();
  app.use('/api', createApi(db, {
    production: false, origin,
    storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-recovery-'))),
  }));
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  assert(address && typeof address !== 'string');
  base = `http://127.0.0.1:${address.port}/api`;
});

beforeEach(async () => { await truncateAll(db); await seed(); });

after(async () => {
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
  if (db) await db.close();
});

const NEW_PASSWORD = 'A different long password 2026!';

async function issueToken(adminKey: string, targetKey: string) {
  const response = await request(`/profiles/${people[targetKey].id}/password-reset`, 'POST', {}, people[adminKey].cookie);
  return response;
}

test('an administrator can issue a reset token for an account in their city', async () => {
  const { status, data } = await issueToken('center', 'leader');
  assert.equal(status, 201, JSON.stringify(data));
  assert.match(data.token, /^[a-f0-9]{64}$/, 'the token is what the administrator hands over');
  assert(data.expiresAt, 'the administrator must be able to say how long it is good for');
});

test('the issued token sets a new password and the account can sign in with it', async () => {
  const { data } = await issueToken('center', 'leader');
  const reset = await request('/auth/reset-password', 'POST', { token: data.token, password: NEW_PASSWORD });
  assert.equal(reset.status, 200, JSON.stringify(reset.data));

  const login = await request('/auth/login', 'POST', { identifier: 'leader@example.invalid', password: NEW_PASSWORD });
  assert.equal(login.status, 200, 'the new password must work');
});

test('the old password stops working once the reset is used', async () => {
  const { data } = await issueToken('center', 'leader');
  await request('/auth/reset-password', 'POST', { token: data.token, password: NEW_PASSWORD });
  const login = await request('/auth/login', 'POST', { identifier: 'leader@example.invalid', password });
  assert.equal(login.status, 401, 'a reset that leaves the old password working has not reset anything');
});

test('a reset token is single use', async () => {
  const { data } = await issueToken('center', 'leader');
  const first = await request('/auth/reset-password', 'POST', { token: data.token, password: NEW_PASSWORD });
  assert.equal(first.status, 200);
  const second = await request('/auth/reset-password', 'POST', { token: data.token, password: 'Yet another long password 2026!' });
  assert.equal(second.status, 400, 'a token that can be replayed is a standing key to the account');
});

test('an expired token is refused', async () => {
  const { data } = await issueToken('center', 'leader');
  await db.query('UPDATE password_resets SET expires_at = UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE');
  const reset = await request('/auth/reset-password', 'POST', { token: data.token, password: NEW_PASSWORD });
  assert.equal(reset.status, 400);
});

test('resetting a password destroys every existing session for that account', async () => {
  const before = await request('/auth/session', 'GET', undefined, people.leader.cookie);
  assert((before.data as unknown as { session: unknown }).session, 'the account starts with a live session');

  const { data } = await issueToken('center', 'leader');
  await request('/auth/reset-password', 'POST', { token: data.token, password: NEW_PASSWORD });

  const after = await request('/auth/session', 'GET', undefined, people.leader.cookie);
  assert.equal((after.data as unknown as { session: unknown }).session, null,
    'whoever prompted the reset may be holding a stolen session; the reset must end it');
});

test('the token is not stored in a form that a database reader could use', async () => {
  const { data } = await issueToken('center', 'leader');
  const { rows } = await db.query<{ token_hash: string }>('SELECT token_hash FROM password_resets');
  assert.equal(rows.length, 1);
  assert.notEqual(rows[0].token_hash, data.token, 'the reset token must be hashed at rest, like a session token');
});

test('issuing a new token invalidates the one issued before it', async () => {
  const first = await issueToken('center', 'leader');
  const second = await issueToken('center', 'leader');
  const stale = await request('/auth/reset-password', 'POST', { token: first.data.token, password: NEW_PASSWORD });
  assert.equal(stale.status, 400, 'a superseded token must not still open the account');
  const fresh = await request('/auth/reset-password', 'POST', { token: second.data.token, password: NEW_PASSWORD });
  assert.equal(fresh.status, 200);
});

test('a reset password must satisfy the same rule as registration', async () => {
  const { data } = await issueToken('center', 'leader');
  const short = await request('/auth/reset-password', 'POST', { token: data.token, password: 'short' });
  assert.equal(short.status, 400, 'recovery must not be a way around the fifteen-character minimum');
});

test('a leader cannot issue a reset token for anybody, including themselves', async () => {
  assert.equal((await issueToken('leader', 'trainer')).status, 403);
  assert.equal((await issueToken('leader', 'leader')).status, 403);
});

test('a trainer cannot issue reset tokens', async () => {
  assert.equal((await issueToken('trainer', 'leader')).status, 403);
});

test('a city administrator cannot issue a reset for an account in another city', async () => {
  assert.equal((await issueToken('otherCenter', 'leader')).status, 403,
    'recovery must respect the same city scope as approval');
});

test('the programme owner account cannot be reset by a city administrator', async () => {
  assert.equal((await issueToken('center', 'owner')).status, 403);
});

test('the master administrator can issue a reset in any city', async () => {
  assert.equal((await issueToken('owner', 'leader')).status, 201);
});

test('an unauthenticated caller cannot issue a reset token', async () => {
  const response = await request(`/profiles/${people.leader.id}/password-reset`, 'POST', {});
  assert.equal(response.status, 401);
});

test('a garbage token is refused without revealing whether it ever existed', async () => {
  const response = await request('/auth/reset-password', 'POST', { token: 'a'.repeat(64), password: NEW_PASSWORD });
  assert.equal(response.status, 400);
  assert.equal(response.data.error.includes('not found'), false,
    'the message must not distinguish an unknown token from an expired one');
});

test('every issued reset is recorded in the audit log', async () => {
  await issueToken('center', 'leader');
  const { rows } = await db.query<{ action: string; actor_id: string; target_id: string }>(
    "SELECT action, actor_id, target_id FROM audit_events WHERE action = 'account.password_reset_issued'");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].actor_id, people.center.id, 'the administrator who issued it must be on the record');
  assert.equal(rows[0].target_id, people.leader.id);
});

test('a completed reset is recorded in the audit log', async () => {
  const { data } = await issueToken('center', 'leader');
  await request('/auth/reset-password', 'POST', { token: data.token, password: NEW_PASSWORD });
  const { rows } = await db.query<{ target_id: string }>(
    "SELECT target_id FROM audit_events WHERE action = 'account.password_reset_completed'");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].target_id, people.leader.id);
});

test('the stored hash really changes, so the reset is not cosmetic', async () => {
  const before = await db.query<{ password_hash: string }>('SELECT password_hash FROM accounts WHERE id=?', [people.leader.id]);
  const { data } = await issueToken('center', 'leader');
  await request('/auth/reset-password', 'POST', { token: data.token, password: NEW_PASSWORD });
  const after = await db.query<{ password_hash: string }>('SELECT password_hash FROM accounts WHERE id=?', [people.leader.id]);

  assert.notEqual(after.rows[0].password_hash, before.rows[0].password_hash);
  assert.equal(await verifyPassword(NEW_PASSWORD, after.rows[0].password_hash), true);
  assert.equal(await verifyPassword(password, after.rows[0].password_hash), false);
});
