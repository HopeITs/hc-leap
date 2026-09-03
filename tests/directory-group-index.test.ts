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

/**
 * The directory's group handling, at the level of the query plan (finding L-04).
 *
 * `profiles.data` is a JSON column with no index but the primary key, and the directory
 * reached inside it with `JSON_UNQUOTE(JSON_EXTRACT(p.data,'$.group'))` in three places
 * per request: the group filter, the DISTINCT that builds the filter options, and the
 * GROUP BY behind the administration chart. Each of those is a full scan that
 * deserialises every profile document in the table — invisible at two hundred profiles
 * and the first thing to fall over at ten thousand.
 *
 * Asserting on behaviour alone cannot catch this: the endpoint returned correct answers
 * the whole time, just by reading everything. So these tests read the plan MySQL actually
 * chose, and fail if the group is being resolved by scanning documents again.
 */

let db: Database;
let server: Server;
let base: string;
const origin = 'http://scale.local';
let adminCookie = '';

async function request(path: string, cookie: string) {
  const response = await fetch(base + path, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: cookie },
  });
  return { status: response.status, data: await response.json() as unknown };
}

before(async () => {
  db = await openTestDatabase();
  const app = express();
  app.use('/api', createApi(db, {
    production: false, origin,
    storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-group-'))),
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

/** Inserts one account and profile. Returns the id. */
async function addProfile(name: string, group: string, city = 'Aleppo', status = 'Approved', role = 'leader') {
  const id = randomUUID();
  await db.query(
    'INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [id, `${name}@example.invalid`, name, 'x', name, 'Synthetic', role, city, status, false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name, surname: 'Synthetic', fullName: `${name} Synthetic`, city, role, status, group })]);
  return id;
}

beforeEach(async () => {
  await truncateAll(db);
  const adminId = await addProfile('boss', '', 'Aleppo', 'Approved', 'master_admin');
  adminCookie = `leap_session_dev=${await createSession(db, adminId)}`;
  await addProfile('one', 'Cohort A');
  await addProfile('two', 'Cohort A');
  await addProfile('three', 'Cohort B');
  await addProfile('four', '');
});

test('the profiles table carries an indexed column for the group', async () => {
  const { rows } = await db.query<{ Key_name: string; Column_name: string }>('SHOW INDEX FROM profiles');
  const indexed = rows.some(row => row.Column_name === 'group_name');
  assert(indexed,
    'the group is read on every directory request; resolving it means scanning and parsing every profile document');
});

test('the indexed column tracks whatever the document says, without the application maintaining it', async () => {
  const id = await addProfile('five', 'Cohort C');
  const before = await db.query<{ group_name: string | null }>('SELECT group_name FROM profiles WHERE id=?', [id]);
  assert.equal(before.rows[0].group_name, 'Cohort C');

  // Written the way the application writes it: the whole document replaced, no mention
  // of the column. A column the application has to remember to update is a column that
  // will eventually disagree with the document it describes.
  await db.query('UPDATE profiles SET data = JSON_SET(data, \'$.group\', ?) WHERE id = ?', ['Cohort D', id]);
  const after = await db.query<{ group_name: string | null }>('SELECT group_name FROM profiles WHERE id=?', [id]);
  assert.equal(after.rows[0].group_name, 'Cohort D');
});

test('filtering the directory by group uses the index rather than reading every document', async () => {
  const { rows } = await db.query<{ key: string | null; Extra: string | null }>(
    `EXPLAIN SELECT p.id FROM profiles p JOIN accounts a ON a.id = p.id WHERE p.group_name = ?`,
    ['Cohort A']);
  const profileStep = rows.find(row => JSON.stringify(row).includes('profiles')) ?? rows[0];
  assert(profileStep, 'EXPLAIN returned no plan');
  const usedKey = (profileStep as unknown as { key: string | null }).key;
  assert(usedKey, `the group filter still scans the table; MySQL chose no index: ${JSON.stringify(rows)}`);
});

test('the directory still reports the same groups it always did', async () => {
  const { status, data } = await request('/profiles?limit=500', adminCookie);
  assert.equal(status, 200);
  const summary = (data as { summary: { groups: string[] } }).summary;
  assert.deepEqual([...summary.groups].sort(), ['Cohort A', 'Cohort B']);
});

test('filtering by group returns exactly the members of that group', async () => {
  const { data } = await request('/profiles?group=Cohort%20A&limit=500', adminCookie);
  const profiles = (data as { profiles: Array<{ name: string }> }).profiles;
  assert.deepEqual(profiles.map(p => p.name).sort(), ['one', 'two']);
});

test('the group chart still counts everyone, with the ungrouped under Unassigned', async () => {
  const { data } = await request('/profiles?limit=500', adminCookie);
  const counts = (data as { summary: { groupCounts: Record<string, { total: number }> } }).summary.groupCounts;
  assert.equal(counts['Cohort A'].total, 2);
  assert.equal(counts['Cohort B'].total, 1);
  // The administrator and the ungrouped participant.
  assert.equal(counts.Unassigned.total, 2, 'the chart rows must still add up to the programme total');
});

test('a profile saved through the API is filterable by its new group immediately', async () => {
  const id = await addProfile('six', 'Cohort A');
  await db.query('UPDATE profiles SET data = JSON_SET(data, \'$.group\', ?) WHERE id = ?', ['Cohort B', id]);
  const { data } = await request('/profiles?group=Cohort%20B&limit=500', adminCookie);
  const profiles = (data as { profiles: Array<{ name: string }> }).profiles;
  assert.deepEqual(profiles.map(p => p.name).sort(), ['six', 'three']. sort());
});

/**
 * The summary's cost per page turn (finding L-04, second half).
 *
 * One directory page load ran seven queries. Five of them — the total, the status counts,
 * the role counts, the city list and the group list — describe the whole programme and
 * are deliberately independent of which page you are on, yet were recomputed from scratch
 * every time somebody pressed Next. Paging through a large roster meant re-counting the
 * entire roster once per page.
 *
 * They are cached for a few seconds now, and invalidated whenever something that changes
 * a count is written, so an administrator never sees a tally that disagrees with the
 * action they just took.
 */
test('paging does not recount the whole programme for every page', async () => {
  const counted: string[] = [];
  const original = db.query.bind(db);
  (db as unknown as { query: typeof db.query }).query = ((sql: string, values?: unknown[]) => {
    counted.push(sql);
    return original(sql, values);
  }) as typeof db.query;
  try {
    await request('/profiles?limit=2&offset=0', adminCookie);
    const first = counted.filter(sql => sql.includes('COUNT(*)') || sql.includes('DISTINCT')).length;
    counted.length = 0;
    await request('/profiles?limit=2&offset=2', adminCookie);
    const second = counted.filter(sql => sql.includes('COUNT(*)') || sql.includes('DISTINCT')).length;
    assert(second < first,
      `the second page recomputed the same programme-wide summary (${first} then ${second} aggregate queries)`);
  } finally {
    (db as unknown as { query: typeof db.query }).query = original;
  }
});

test('an approval is reflected in the counts immediately, not after a cache expires', async () => {
  const pendingId = await addProfile('seven', 'Cohort A', 'Aleppo', 'Pending Approval');
  const before = await request('/profiles?limit=500', adminCookie);
  const beforeCounts = (before.data as { summary: { statusCounts: { pending: number } } }).summary.statusCounts;
  assert.equal(beforeCounts.pending, 1);

  await fetch(`${base}/profiles/${pendingId}/approval`, {
    method: 'PATCH',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: adminCookie },
    body: JSON.stringify({ status: 'Approved' }),
  });

  const after = await request('/profiles?limit=500', adminCookie);
  const afterCounts = (after.data as { summary: { statusCounts: { pending: number } } }).summary.statusCounts;
  assert.equal(afterCounts.pending, 0,
    'an administrator who approves somebody and sees the old tally will approve them again');
});
