import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Server } from 'node:http';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import type { Database } from '../server/database';
import { createApi } from '../server/api';
import { createBlobStore } from '../server/blobStore';
import { createSession, findSession } from '../server/accounts';
import { routeTemplate, type LogEntry } from '../server/logging';
import { openTestDatabase, truncateAll } from './helpers/database';

let db: Database;
let server: Server;
let base: string;
const origin = 'http://audit.local';
const logs: LogEntry[] = [];

before(async () => {
  db = await openTestDatabase();
  const app = express();
  app.use('/api', createApi(db, {
    production: false, origin,
    storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-p5-'))),
    logger: entry => { logs.push(entry); },
  }));
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  assert(address && typeof address !== 'string');
  base = `http://127.0.0.1:${address.port}/api`;
});
after(async () => {
  await new Promise<void>(resolve => server.close(() => resolve()));
  if (db) await db.close();
});
beforeEach(async () => { await truncateAll(db); logs.length = 0; });

async function person(status = 'Approved') {
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'A', 'B', 'leader', 'Aleppo', status, false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name: 'A', surname: 'B', city: 'Aleppo', role: 'leader', status })]);
  const token = await db.transaction(tx => createSession(tx, id));
  return { id, token, cookie: `leap_session_dev=${token}` };
}

// ---------------------------------------------------------------- M-04
test('migration 0003 is applied and sessions track activity', async () => {
  const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations ORDER BY version');
  assert.ok(rows.some(row => row.version === '0003'), 'migration 0003 must be recorded');
  const actor = await person();
  const stored = await db.query<{ last_seen_at: string | null }>(
    'SELECT last_seen_at FROM sessions WHERE account_id=?', [actor.id]);
  assert.ok(stored.rows[0].last_seen_at, 'a new session must record when it was last seen');
});

test('a session idle beyond the window stops resolving', async () => {
  const actor = await person();
  assert.ok(await findSession(db, actor.token), 'a fresh session must resolve');

  // Backdate past the default 60-minute idle window without touching the absolute expiry,
  // so this proves the idle rule specifically rather than the 8-hour cap.
  await db.query('UPDATE sessions SET last_seen_at = UTC_TIMESTAMP(3) - INTERVAL 61 MINUTE WHERE account_id=?', [actor.id]);
  assert.equal(await findSession(db, actor.token), null, 'an idle session must not resolve');

  const stillWithinAbsolute = await db.query<{ n: number }>(
    'SELECT COUNT(*) AS n FROM sessions WHERE account_id=? AND expires_at > UTC_TIMESTAMP(3)', [actor.id]);
  assert.equal(Number(stillWithinAbsolute.rows[0].n), 1, 'the absolute expiry must not have been what rejected it');
});

test('activity slides the idle window forward', async () => {
  const actor = await person();
  await db.query('UPDATE sessions SET last_seen_at = UTC_TIMESTAMP(3) - INTERVAL 30 MINUTE WHERE account_id=?', [actor.id]);
  assert.ok(await findSession(db, actor.token), 'a session inside the window must resolve');
  const refreshed = await db.query<{ stale: number }>(
    `SELECT COUNT(*) AS stale FROM sessions WHERE account_id=? AND last_seen_at < UTC_TIMESTAMP(3) - INTERVAL 5 MINUTE`, [actor.id]);
  assert.equal(Number(refreshed.rows[0].stale), 0, 'resolving a session must refresh its activity');
});

// ---------------------------------------------------------------- M-05
test('a decided visit pass cannot be silently reset by re-requesting', async () => {
  const requester = await person();
  const target = await person();

  const first = await fetch(`${base}/program/visits`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: requester.cookie },
    body: JSON.stringify({ type: 'request', otherProfileId: target.id, message: 'please' }),
  });
  assert.equal(first.status, 201);

  // The target approves it.
  const pass = await db.query<{ id: string }>('SELECT id FROM visit_passes WHERE requester_id=?', [requester.id]);
  const decided = await fetch(`${base}/program/visits/${pass.rows[0].id}`, {
    method: 'PATCH',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: target.cookie },
    body: JSON.stringify({ status: 'rejected' }),
  });
  assert.equal(decided.status, 200);

  // Re-requesting must not wipe that decision back to pending.
  const retry = await fetch(`${base}/program/visits`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: requester.cookie },
    body: JSON.stringify({ type: 'request', otherProfileId: target.id, message: 'again' }),
  });
  assert.equal(retry.status, 409, 'a settled pass must not be reset by re-posting');

  const after = await db.query<{ status: string }>('SELECT status FROM visit_passes WHERE requester_id=?', [requester.id]);
  assert.equal(after.rows[0].status, 'rejected', 'the decision must stand');
});

test('a still-pending request may still be revised', async () => {
  const requester = await person();
  const target = await person();
  const body = (message: string) => JSON.stringify({ type: 'request', otherProfileId: target.id, message });
  const headers = { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: requester.cookie };
  assert.equal((await fetch(`${base}/program/visits`, { method: 'POST', headers, body: body('first') })).status, 201);
  assert.equal((await fetch(`${base}/program/visits`, { method: 'POST', headers, body: body('second') })).status, 201);
  const rows = await db.query<{ message: string }>('SELECT message FROM visit_passes WHERE requester_id=?', [requester.id]);
  assert.equal(rows.rows.length, 1);
  assert.equal(rows.rows[0].message, 'second');
});

// ---------------------------------------------------------------- M-08
test('every response carries a request id that matches the log line', async () => {
  const actor = await person();
  const response = await fetch(`${base}/profiles`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: actor.cookie },
  });
  const requestId = response.headers.get('x-request-id');
  assert.ok(requestId, 'every response must carry X-Request-Id');
  const line = logs.find(entry => entry.requestId === requestId);
  assert.ok(line, 'the log must contain an entry for this exact request');
  assert.equal(line!.event, 'request.completed');
  assert.equal(line!.status, 200);
  assert.equal(typeof line!.durationMs, 'number');
});

test('an error response returns the request id so a report is traceable', async () => {
  const response = await fetch(`${base}/profiles`, { headers: { Origin: origin, 'X-Leap-Request': '1' } });
  assert.equal(response.status, 401);
  const body = await response.json() as { error: string; requestId?: string };
  assert.equal(body.requestId, response.headers.get('x-request-id'),
    'the id in the body must match the header so a screenshot is enough to find the log');
});

test('a client cannot forge or poison the request id', async () => {
  const actor = await person();
  const response = await fetch(`${base}/profiles`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: actor.cookie, 'X-Request-Id': 'attacker-supplied' },
  });
  assert.notEqual(response.headers.get('x-request-id'), 'attacker-supplied');
  assert.ok(!logs.some(entry => entry.requestId === 'attacker-supplied'), 'a supplied id must never reach the log');
});

test('log paths are grouped by route rather than scattered by id', () => {
  assert.equal(routeTemplate('/profiles/3f2504e0-4f89-11d3-9a0c-0305e82c3301'), '/profiles/:id');
  assert.equal(routeTemplate('/profiles/3f2504e0-4f89-11d3-9a0c-0305e82c3301/photo'), '/profiles/:id/photo');
  assert.equal(routeTemplate('/program/entries'), '/program/entries');
});

// ---------------------------------------------------------------- M-06
test('uploaded PDFs are delivered out of the application origin', async () => {
  const actor = await person();
  const pdf = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.from('x'.repeat(64))]);
  const upload = await fetch(`${base}/program/attachments`, {
    method: 'POST',
    headers: {
      Origin: origin, 'Content-Type': 'application/pdf', 'X-Leap-Request': '1', Cookie: actor.cookie,
      'X-Leap-Attachment-Kind': 'smart_goals', 'X-Leap-Filename': 'plan.pdf',
    },
    body: pdf,
  });
  assert.equal(upload.status, 201);
  const { attachment } = await upload.json() as { attachment: { id: string } };

  const download = await fetch(`${base}/program/attachments/${attachment.id}`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: actor.cookie },
  });
  assert.equal(download.status, 200);
  assert.match(download.headers.get('content-disposition') ?? '', /^attachment;/,
    'user-uploaded documents must not render inline in the app origin');
  assert.match(download.headers.get('content-security-policy') ?? '', /sandbox/);
  assert.equal(download.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), pdf, 'the file itself must be unchanged');
});
