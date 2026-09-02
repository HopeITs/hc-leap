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
import { createSession } from '../server/accounts';
import { openTestDatabase, truncateAll } from './helpers/database';

let db: Database;
let server: Server;
let base: string;
const origin = 'http://audit.local';

before(async () => {
  db = await openTestDatabase();
  const app = express();
  app.use('/api', createApi(db, { production: false, origin,
    storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-rsvp-'))) }));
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
beforeEach(async () => { await truncateAll(db); });

async function participant(name: string, surname: string) {
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', name, surname, 'leader', 'Aleppo', 'Approved', false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name, surname, fullName: `${name} ${surname}`, city: 'Aleppo',
      role: 'leader', status: 'Approved', photo: '', group: '' })]);
  return id;
}

async function cookieFor(id: string) {
  const token = await db.transaction(tx => createSession(tx, id));
  return `leap_session_dev=${token}`;
}

test('attendee names travel with the entries that reference them', async () => {
  // The client holds one page of the directory, not the whole roster, so it cannot
  // translate an arbitrary attendee id. Before this the calendar rendered raw UUIDs at
  // the reader for anyone who happened to be off the current page.
  const viewer = await participant('Viewer', 'One');
  const attendee = await participant('Maryam', 'Haddad');
  const other = await participant('Yusuf', 'Khoury');
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'Retreat', rsvps: [attendee, other] }), attendee, 'published']);

  const body = await (await fetch(`${base}/program/entries`, { headers: { cookie: await cookieFor(viewer) } })).json();
  assert.equal(body.rsvpNames[attendee], 'Maryam Haddad');
  assert.equal(body.rsvpNames[other], 'Yusuf Khoury');
  // Every id the payload hands out must be resolvable from the same payload.
  for (const event of body.events) {
    for (const rsvp of event.rsvps ?? []) {
      assert.ok(body.rsvpNames[rsvp], `no name supplied for attendee ${rsvp}`);
    }
  }
});

test('toggling an RSVP returns the name for the id it just added', async () => {
  const attendee = await participant('Rana', 'Aziz');
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'Workshop', rsvps: [] }), attendee, 'published']);

  const response = await fetch(`${base}/program/events/${id}/rsvp`, {
    method: 'POST',
    headers: { cookie: await cookieFor(attendee), origin, 'content-type': 'application/json', 'X-Leap-Request': '1' },
    body: JSON.stringify({}),
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.rsvps, [attendee]);
  assert.equal(body.rsvpNames[attendee], 'Rana Aziz',
    'the response must name the attendee it just recorded, not leave the client to guess');
});

test('an event with no attendees returns an empty name map rather than failing', async () => {
  const viewer = await participant('Viewer', 'One');
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'Empty', rsvps: [] }), viewer, 'published']);
  const body = await (await fetch(`${base}/program/entries`, { headers: { cookie: await cookieFor(viewer) } })).json();
  assert.deepEqual(body.rsvpNames, {});
});

test('an attendee whose account is gone does not break the payload', async () => {
  const viewer = await participant('Viewer', 'One');
  const departed = randomUUID();
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'Retreat', rsvps: [departed] }), viewer, 'published']);
  const body = await (await fetch(`${base}/program/entries`, { headers: { cookie: await cookieFor(viewer) } })).json();
  assert.equal(body.rsvpNames[departed], undefined, 'no invented name for an account that no longer exists');
  assert.equal(body.events.length, 1, 'the event still renders');
});
