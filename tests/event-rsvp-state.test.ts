import { after, before, beforeEach, test } from 'node:test';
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
import { createSession } from '../server/accounts';
import { openTestDatabase, truncateAll } from './helpers/database';

/**
 * Attendance on events that are no longer open (finding L-11).
 *
 * The RSVP route checked only that an event was published, so a participant could sign up
 * to attend an event that had been cancelled or had already finished. The organiser's
 * attendee list then said people were coming to something that was not happening, and the
 * participant had no way to know their RSVP meant nothing.
 */

let db: Database;
let server: Server;
let base: string;
const origin = 'http://events.local';
const people: Record<string, { id: string; cookie: string }> = {};

async function request(path: string, method = 'GET', body?: unknown, cookie = '') {
  const response = await fetch(base + path, {
    method,
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() as unknown };
}

before(async () => {
  db = await openTestDatabase();
  const app = express();
  app.use('/api', createApi(db, {
    production: false, origin,
    storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-events-'))),
  }));
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  assert(address && typeof address !== 'string');
  base = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
  if (db) await db.close();
});

beforeEach(async () => {
  await truncateAll(db);
  for (const [key, role] of [['leader', 'leader'], ['owner', 'master_admin']] as const) {
    const id = randomUUID();
    await db.query(
      'INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [id, `${key}@example.invalid`, key, 'h', key, 'Synthetic', role, 'Aleppo', 'Approved', key === 'owner']);
    await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
      [id, JSON.stringify({ id, name: key, surname: 'Synthetic', city: 'Aleppo', role, status: 'Approved' })]);
    people[key] = { id, cookie: `leap_session_dev=${await createSession(db, id)}` };
  }
});

/** Inserts a published event with the given lifecycle status. */
async function publishedEvent(status: string) {
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'Session', status, rsvps: [] }), people.owner.id, 'published']);
  return id;
}

test('an upcoming event accepts an attendee', async () => {
  const id = await publishedEvent('Upcoming');
  const { status } = await request(`/program/events/${id}/rsvp`, 'POST', {}, people.leader.cookie);
  assert.equal(status, 200, 'the ordinary case must keep working');
});

test('an event already under way accepts an attendee', async () => {
  const id = await publishedEvent('Ongoing');
  const { status } = await request(`/program/events/${id}/rsvp`, 'POST', {}, people.leader.cookie);
  assert.equal(status, 200, 'somebody can decide to join a session that has started');
});

test('a cancelled event stops accepting attendees', async () => {
  const id = await publishedEvent('Cancelled');
  const { status } = await request(`/program/events/${id}/rsvp`, 'POST', {}, people.leader.cookie);
  assert.equal(status, 409, 'a cancelled event kept collecting people who thought they were attending');
});

test('a finished event stops accepting attendees', async () => {
  const id = await publishedEvent('Completed');
  const { status } = await request(`/program/events/${id}/rsvp`, 'POST', {}, people.leader.cookie);
  assert.equal(status, 409);
});

test('the refusal explains why, so the participant is not left guessing', async () => {
  const id = await publishedEvent('Cancelled');
  const { data } = await request(`/program/events/${id}/rsvp`, 'POST', {}, people.leader.cookie);
  assert.match((data as { error: string }).error, /cancelled|no longer/i);
});

test('somebody already on the list of a cancelled event can still withdraw', async () => {
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'Session', status: 'Cancelled', rsvps: [people.leader.id] }), people.owner.id, 'published']);
  const { status, data } = await request(`/program/events/${id}/rsvp`, 'POST', {}, people.leader.cookie);
  assert.equal(status, 200, 'closing an event must not trap people on its attendee list');
  assert.deepEqual((data as { rsvps: string[] }).rsvps, [], 'withdrawing must actually remove them');
});

test('publishing an entry that does not exist is a 404', async () => {
  const { status } = await request(`/program/entries/${randomUUID()}/publication`, 'PATCH',
    { status: 'published' }, people.owner.cookie);
  assert.equal(status, 404);
});
