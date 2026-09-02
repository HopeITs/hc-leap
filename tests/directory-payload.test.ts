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

/** A ~40 kB base64 JPEG data URI, the size imageCompressor actually produces. */
const PHOTO = `data:image/jpeg;base64,${'A'.repeat(40_000)}`;

before(async () => {
  db = await openTestDatabase();
  const app = express();
  app.use('/api', createApi(db, { production: false, origin, storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-dir-'))) }));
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

async function seed(count: number, role = 'leader') {
  const ids: string[] = [];
  for (let index = 0; index < count; index++) {
    const id = randomUUID();
    await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
      VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'Person', String(index), role, 'Aleppo', 'Approved', false]);
    await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
      [id, JSON.stringify({ id, name: 'Person', surname: String(index), fullName: `Person ${index}`,
        city: 'Aleppo', role, status: 'Approved', photo: PHOTO, group: '' })]);
    ids.push(id);
  }
  return ids;
}

async function cookieFor(id: string) {
  const token = await db.transaction(tx => createSession(tx, id));
  return `leap_session_dev=${token}`;
}

test('the directory does not ship inline photo bytes', async () => {
  const [viewer] = await seed(1);
  await seed(24);
  const response = await fetch(`${base}/profiles`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: await cookieFor(viewer) },
  });
  const body = await response.text();
  assert.equal(response.status, 200);

  // 25 profiles x 40 kB of base64 would be ~1 MB. A directory listing must not carry it.
  console.log(`    directory payload: ${body.length} bytes for 25 profiles with photos`);
  assert.ok(body.length < 100_000,
    `directory payload was ${body.length} bytes for 25 profiles; inline photos are still being shipped`);
  assert.ok(!body.includes('data:image/'), 'no profile in the listing may embed a data URI');

  const { profiles } = JSON.parse(body) as { profiles: { id: string; photo: string }[] };
  assert.equal(profiles.length, 25);
  for (const profile of profiles) {
    assert.match(profile.photo, /^\/api\/profiles\/[0-9a-f-]{36}\/photo$/,
      'a profile with a photo must reference it by URL');
  }
});

test('a profile without a photo reports an empty photo, not a dangling URL', async () => {
  const [viewer] = await seed(1);
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'No', 'Photo', 'leader', 'Aleppo', 'Approved', false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name: 'No', surname: 'Photo', city: 'Aleppo', role: 'leader', status: 'Approved', photo: '' })]);

  const response = await fetch(`${base}/profiles`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: await cookieFor(viewer) },
  });
  const { profiles } = await response.json() as { profiles: { id: string; photo: string }[] };
  const found = profiles.find(profile => profile.id === id);
  assert.equal(found?.photo, '', 'an absent photo must stay empty so the avatar fallback still triggers');
});

test('the photo endpoint serves the image to a signed-in viewer', async () => {
  const [viewer, subject] = await seed(2);
  const response = await fetch(`${base}/profiles/${subject}/photo`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: await cookieFor(viewer) },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/jpeg');
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.length, Buffer.from('A'.repeat(40_000), 'base64').length);
});

test('the photo endpoint refuses an anonymous caller', async () => {
  const [subject] = await seed(1);
  const response = await fetch(`${base}/profiles/${subject}/photo`, {
    headers: { Origin: origin, 'X-Leap-Request': '1' },
  });
  assert.equal(response.status, 401);
});

test('photos revalidate with an ETag so a repeat view costs nothing', async () => {
  const [viewer, subject] = await seed(2);
  const cookie = await cookieFor(viewer);
  const first = await fetch(`${base}/profiles/${subject}/photo`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: cookie },
  });
  const etag = first.headers.get('etag');
  assert.ok(etag, 'the photo response must carry an ETag');

  const second = await fetch(`${base}/profiles/${subject}/photo`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: cookie, 'If-None-Match': etag! },
  });
  assert.equal(second.status, 304, 'an unchanged photo must revalidate to 304, not re-send the bytes');
});

test('a missing photo yields 404 rather than an empty 200', async () => {
  const [viewer] = await seed(1);
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'No', 'Photo', 'leader', 'Aleppo', 'Approved', false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name: 'No', surname: 'Photo', city: 'Aleppo', role: 'leader', status: 'Approved', photo: '' })]);
  const response = await fetch(`${base}/profiles/${id}/photo`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: await cookieFor(viewer) },
  });
  assert.equal(response.status, 404);
});

test('a single profile can be refreshed without re-fetching the directory', async () => {
  const [viewer, subject] = await seed(2);
  const response = await fetch(`${base}/profiles/${subject}`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: await cookieFor(viewer) },
  });
  assert.equal(response.status, 200);
  const { profile } = await response.json() as { profile: { id: string; photo: string } };
  assert.equal(profile.id, subject);
  assert.match(profile.photo, /^\/api\/profiles\/[0-9a-f-]{36}\/photo$/,
    'a single profile must also reference its photo by URL, never inline it');
});

test('a pending account can refresh itself but not other people', async () => {
  const [other] = await seed(1);
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'Pending', 'User', 'volunteer', 'Aleppo', 'Pending Approval', false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name: 'Pending', surname: 'User', city: 'Aleppo', role: 'volunteer', status: 'Pending Approval', photo: PHOTO })]);
  const cookie = await cookieFor(id);

  const own = await fetch(`${base}/profiles/${id}`, { headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: cookie } });
  assert.equal(own.status, 200, 'a pending account must still see its own onboarding profile');

  const foreign = await fetch(`${base}/profiles/${other}`, { headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: cookie } });
  assert.equal(foreign.status, 403, 'a pending account must not read other profiles');

  const foreignPhoto = await fetch(`${base}/profiles/${other}/photo`, { headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: cookie } });
  assert.equal(foreignPhoto.status, 403, 'nor their photos');
});

test('a photo URL cannot be written back as the photo, which would destroy the image', async () => {
  const [subject] = await seed(1);
  const cookie = await cookieFor(subject);
  const response = await fetch(`${base}/profiles/${subject}`, {
    method: 'PATCH',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: cookie },
    body: JSON.stringify({ revision: 1, changes: { photo: `/api/profiles/${subject}/photo` } }),
  });
  assert.equal(response.status, 400);

  // The stored image must be untouched.
  const stored = await db.query<{ data: unknown }>('SELECT data FROM profiles WHERE id=?', [subject]);
  const raw = typeof stored.rows[0].data === 'string' ? JSON.parse(stored.rows[0].data as string) : stored.rows[0].data;
  assert.match((raw as { photo: string }).photo, /^data:image\/jpeg;base64,/, 'the original photo must survive the rejected write');
});
