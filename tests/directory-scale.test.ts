import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import express from 'express';
import type { Server } from 'node:http';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import type { Database } from '../server/database';
import { createApi } from '../server/api';
import { createBlobStore, type BlobStore } from '../server/blobStore';
import { createSession } from '../server/accounts';
import { migrateProfilePhotos } from '../server/photoStorage';
import { openTestDatabase, truncateAll } from './helpers/database';

let db: Database;
let server: Server;
let base: string;
let storage: BlobStore;
const origin = 'http://audit.local';

/** A real 1x1 PNG, so the bytes survive a round trip through the blob store. */
const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64');
const PHOTO = `data:image/png;base64,${PNG_BYTES.toString('base64')}`;
const PHOTO_SHA = createHash('sha256').update(PNG_BYTES).digest('hex');

before(async () => {
  db = await openTestDatabase();
  storage = createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-scale-')));
  const app = express();
  app.use('/api', createApi(db, { production: false, origin, storage }));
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

async function account(options: {
  name: string; surname: string; city?: string; role?: string; status?: string; photo?: string; group?: string;
}) {
  const id = randomUUID();
  const city = options.city ?? 'Aleppo';
  const role = options.role ?? 'leader';
  const status = options.status ?? 'Approved';
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', options.name, options.surname, role, city, status, false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name: options.name, surname: options.surname,
      fullName: `${options.name} ${options.surname}`, city, role, status, photo: options.photo ?? '', group: options.group ?? '' })]);
  return id;
}

async function cookieFor(id: string) {
  const token = await db.transaction(tx => createSession(tx, id));
  return `leap_session_dev=${token}`;
}

const get = (path: string, cookie: string) => fetch(`${base}${path}`, { headers: { cookie } });

test('the directory reports a total, so a caller can page deliberately', async () => {
  const viewer = await account({ name: 'Viewer', surname: 'One' });
  for (let index = 0; index < 7; index++) await account({ name: 'Person', surname: `N${index}` });
  const cookie = await cookieFor(viewer);

  const first = await (await get('/profiles?limit=3', cookie)).json();
  assert.equal(first.profiles.length, 3);
  assert.equal(first.total, 8, 'total counts every visible profile, not just this page');
  assert.equal(first.limit, 3);
  assert.equal(first.nextOffset, 3);
  assert.equal(first.offset, 0);
  assert.equal(first.summary.statusCounts.approved, 8,
    'summary counts are truthful without downloading the other pages');
  assert.deepEqual(first.summary.cities, ['Aleppo']);

  const last = await (await get('/profiles?limit=3&offset=6', cookie)).json();
  assert.equal(last.profiles.length, 2);
  assert.equal(last.nextOffset, null, 'the final page reports no continuation');
  assert.equal(last.offset, 6);
  assert.equal(last.total, 8, 'the total is stable across pages');
});

test('group and compound role filters are applied before paging', async () => {
  const admin = await account({ name: 'Master', surname: 'Admin', role: 'master_admin' });
  await account({ name: 'Group', surname: 'One', group: 'G01' });
  await account({ name: 'Group', surname: 'Two', group: 'G02' });
  await account({ name: 'System', surname: 'Admin', role: 'system_admin', group: 'G01' });
  await account({ name: 'Visitor', surname: 'One', role: 'guest', group: 'G01' });
  await account({ name: 'Volunteer', surname: 'One', role: 'volunteer', group: 'G02' });
  const cookie = await cookieFor(admin);

  const group = await (await get('/profiles?group=G01', cookie)).json();
  assert.equal(group.total, 3);
  assert.ok(group.profiles.every((profile: { group: string }) => profile.group === 'G01'));
  assert.deepEqual(group.summary.groups, ['G01', 'G02'],
    'filter options describe the visible roster, not only the current filtered page');

  const admins = await (await get('/profiles?roleGroup=admins', cookie)).json();
  assert.equal(admins.total, 2);
  assert.ok(admins.profiles.every((profile: { role: string }) => ['master_admin', 'system_admin'].includes(profile.role)));

  const volunteers = await (await get('/profiles?roleGroup=volunteers', cookie)).json();
  assert.equal(volunteers.total, 2);
  assert.ok(volunteers.profiles.every((profile: { role: string }) => ['volunteer', 'guest'].includes(profile.role)));
});

test('search and filters run on the server and never widen visibility', async () => {
  const admin = await account({ name: 'City', surname: 'Admin', role: 'system_admin', city: 'Homs' });
  await account({ name: 'Maryam', surname: 'Haddad', city: 'Homs' });
  await account({ name: 'Yusuf', surname: 'Haddad', city: 'Homs' });
  await account({ name: 'Maryam', surname: 'Khoury', city: 'Aleppo' });
  const cookie = await cookieFor(admin);

  const byName = await (await get('/profiles?q=maryam', cookie)).json();
  assert.equal(byName.total, 1, 'a system_admin searches only inside their own city');
  assert.equal(byName.profiles[0].surname, 'Haddad');

  const bySurname = await (await get('/profiles?q=haddad', cookie)).json();
  assert.equal(bySurname.total, 2);

  const byFullName = await (await get('/profiles?q=Yusuf%20Haddad', cookie)).json();
  assert.equal(byFullName.total, 1, 'a full name matches across the two columns');

  // The filter must narrow the actor's own scope, never escape it.
  const otherCity = await (await get('/profiles?city=Aleppo', cookie)).json();
  assert.equal(otherCity.total, 0, 'filtering by another city returns nothing, not that city');

  const byRole = await (await get('/profiles?role=system_admin', cookie)).json();
  assert.equal(byRole.total, 1);
});

test('a search term cannot use LIKE wildcards to widen the match', async () => {
  const viewer = await account({ name: 'Viewer', surname: 'One' });
  await account({ name: 'Rana', surname: 'Aziz' });
  const cookie = await cookieFor(viewer);

  const wildcard = await (await get('/profiles?q=%25', cookie)).json();
  assert.equal(wildcard.total, 0, 'a literal percent matches nobody rather than everybody');

  const underscore = await (await get('/profiles?q=_ana', cookie)).json();
  assert.equal(underscore.total, 0, 'underscore is a literal, not a single-character wildcard');

  const real = await (await get('/profiles?q=Rana', cookie)).json();
  assert.equal(real.total, 1);
});

test('an unknown filter is rejected rather than ignored', async () => {
  const viewer = await account({ name: 'Viewer', surname: 'One' });
  const cookie = await cookieFor(viewer);
  const response = await get('/profiles?sort=salary', cookie);
  assert.equal(response.status, 400);
});

test('a saved photo leaves the profile document and is served from the blob store', async () => {
  const owner = await account({ name: 'Nour', surname: 'Saleh' });
  const cookie = await cookieFor(owner);

  const saved = await fetch(`${base}/profiles/${owner}`, {
    method: 'PATCH',
    headers: { cookie, origin, 'content-type': 'application/json', 'X-Leap-Request': '1' },
    body: JSON.stringify({ revision: 1, changes: { photo: PHOTO } }),
  });
  assert.equal(saved.status, 200);
  const { profile } = await saved.json();

  // The response carries a digest-versioned URL, never the bytes.
  assert.equal(profile.photo, `/api/profiles/${owner}/photo?v=${PHOTO_SHA.slice(0, 16)}`);

  const stored = await db.query<{ data: string }>('SELECT data FROM profiles WHERE id=?', [owner]);
  assert.ok(!JSON.stringify(stored.rows[0].data).includes('base64'),
    'the document must not hold image bytes any more');

  const row = await db.query<{ sha256: string; size_bytes: number; storage_path: string }>(
    'SELECT sha256,size_bytes,storage_path FROM profile_photos WHERE profile_id=?', [owner]);
  assert.equal(row.rows[0].sha256, PHOTO_SHA);
  assert.equal(Number(row.rows[0].size_bytes), PNG_BYTES.length);
  assert.deepEqual(await storage.get(row.rows[0].storage_path), PNG_BYTES);

  const served = await get(`/profiles/${owner}/photo?v=${PHOTO_SHA.slice(0, 16)}`, cookie);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png');
  assert.match(served.headers.get('cache-control') ?? '', /immutable/,
    'a digest-versioned URL is immutable and must not be revalidated');
  assert.deepEqual(Buffer.from(await served.arrayBuffer()), PNG_BYTES);
});

test('a photo URL cannot be read by an account that is not approved', async () => {
  const owner = await account({ name: 'Nour', surname: 'Saleh', photo: PHOTO });
  const pending = await account({ name: 'Waiting', surname: 'Person', status: 'Pending Approval' });
  assert.equal((await get(`/profiles/${owner}/photo`, await cookieFor(pending))).status, 403);
  assert.equal((await get(`/profiles/${pending}/photo`, await cookieFor(pending))).status, 404,
    'a pending account can still reach its own photo route; it simply has no photo');
});

test('clearing a photo removes the row and the file', async () => {
  const owner = await account({ name: 'Nour', surname: 'Saleh' });
  const cookie = await cookieFor(owner);
  const headers = { cookie, origin, 'content-type': 'application/json', 'X-Leap-Request': '1' };

  await fetch(`${base}/profiles/${owner}`, { method: 'PATCH', headers,
    body: JSON.stringify({ revision: 1, changes: { photo: PHOTO } }) });
  const before = await db.query<{ storage_path: string }>(
    'SELECT storage_path FROM profile_photos WHERE profile_id=?', [owner]);
  const path = before.rows[0].storage_path;

  const cleared = await fetch(`${base}/profiles/${owner}`, { method: 'PATCH', headers,
    body: JSON.stringify({ revision: 2, changes: { photo: '' } }) });
  assert.equal(cleared.status, 200);
  assert.equal((await cleared.json()).profile.photo, '');

  const after = await db.query('SELECT 1 FROM profile_photos WHERE profile_id=?', [owner]);
  assert.equal(after.rows.length, 0);
  await assert.rejects(() => storage.get(path), 'the blob is removed once the transaction commits');
});

test('an oversized photo is refused before it reaches storage', async () => {
  const owner = await account({ name: 'Nour', surname: 'Saleh' });
  const cookie = await cookieFor(owner);
  const huge = `data:image/png;base64,${Buffer.alloc(450 * 1024, 7).toString('base64')}`;
  const response = await fetch(`${base}/profiles/${owner}`, {
    method: 'PATCH',
    headers: { cookie, origin, 'content-type': 'application/json', 'X-Leap-Request': '1' },
    body: JSON.stringify({ revision: 1, changes: { photo: huge } }),
  });
  assert.equal(response.status, 413);
  assert.equal((await db.query('SELECT 1 FROM profile_photos WHERE profile_id=?', [owner])).rows.length, 0);
});

test('the photo walk is idempotent and never clears a document before the bytes land', async () => {
  const withPhoto = await account({ name: 'Has', surname: 'Photo', photo: PHOTO });
  const without = await account({ name: 'No', surname: 'Photo' });

  const first = await migrateProfilePhotos(db, storage, { batchSize: 1 });
  assert.equal(first.moved, 1);
  assert.equal(first.skipped, 0);

  const row = await db.query<{ storage_path: string }>(
    'SELECT storage_path FROM profile_photos WHERE profile_id=?', [withPhoto]);
  assert.deepEqual(await storage.get(row.rows[0].storage_path), PNG_BYTES,
    'the bytes are on disk before the document is cleared');
  const doc = await db.query<{ data: unknown }>('SELECT data FROM profiles WHERE id=?', [withPhoto]);
  assert.ok(!JSON.stringify(doc.rows[0].data).includes('base64'));

  // A second run has nothing to do and must not undo the first.
  const second = await migrateProfilePhotos(db, storage);
  assert.equal(second.moved, 0);
  assert.equal(second.alreadyExternal, 1);
  assert.equal((await db.query('SELECT 1 FROM profile_photos WHERE profile_id=?', [without])).rows.length, 0);
});

test('a photo left in a document by an unfinished walk is still served', async () => {
  // A deployment that applied 0004 but has not run the walk must keep working.
  const owner = await account({ name: 'Legacy', surname: 'Photo', photo: PHOTO });
  const response = await get(`/profiles/${owner}/photo`, await cookieFor(owner));
  assert.equal(response.status, 200);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), PNG_BYTES);
  assert.match(response.headers.get('cache-control') ?? '', /must-revalidate/,
    'an unversioned URL stays cautious because the digest was never in it');
});
