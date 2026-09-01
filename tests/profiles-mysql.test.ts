import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { parseJson, inList, type Database } from '../server/database';
import { openTestDatabase, truncateAll } from './helpers/database';

let db: Database;

async function seed(city = 'Aleppo', status = 'Approved', role = 'leader') {
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'A', 'B', role, city, status, false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name: 'A', surname: 'B', city, role, status })]);
  return id;
}

before(async () => { db = await openTestDatabase(); });
after(async () => { if (db) await db.close(); });
beforeEach(async () => { await truncateAll(db); });

test('the approval merge patch preserves unrelated profile fields', async () => {
  const id = await seed();
  await db.query('UPDATE profiles SET data=JSON_MERGE_PATCH(data,?),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',
    [JSON.stringify({ status: 'Rejected' }), id]);
  const { rows } = await db.query<{ data: unknown; revision: number }>('SELECT data,revision FROM profiles WHERE id=?', [id]);
  const data = parseJson<{ name: string; status: string }>(rows[0].data);
  assert.equal(data.status, 'Rejected');
  assert.equal(data.name, 'A', 'unrelated fields must survive the patch');
  assert.equal(rows[0].revision, 2);
});

test('an attachment ownership lookup uses a safe IN list', async () => {
  const owner = await seed();
  const ids = [randomUUID(), randomUUID()];
  for (const id of ids) {
    await db.query(`INSERT INTO attachments(id,owner_id,attachment_kind,original_name,media_type,size_bytes,sha256,content)
      VALUES (?,?,?,?,?,?,?,?)`,
      [id, owner, 'smart_goals', 'd.pdf', 'application/pdf', 100, 'a'.repeat(64), Buffer.from('%PDF-x')]);
  }
  const list = inList(ids);
  const { rows } = await db.query<{ id: string }>(
    `SELECT id FROM attachments WHERE owner_id=? AND id IN ${list.clause}`, [owner, ...list.values]);
  assert.equal(rows.length, 2);
});

test('an empty IN list matches nothing rather than erroring', async () => {
  const list = inList([]);
  const { rows } = await db.query<{ id: string }>(`SELECT id FROM attachments WHERE id IN ${list.clause}`, list.values);
  assert.equal(rows.length, 0);
});

test('the directory query returns the actor plus approved peers', async () => {
  const actor = await seed('Aleppo', 'Approved', 'leader');
  await seed('Aleppo', 'Approved', 'leader');
  await seed('Homs', 'Pending Approval', 'leader');
  const { rows } = await db.query<{ id: string }>(
    `SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner
     FROM profiles p JOIN accounts a ON a.id = p.id
     WHERE a.id = ? OR (? = 'Approved' AND (
       ? = 'master_admin' OR (? = 'system_admin' AND a.city = ?) OR
       (? NOT IN ('master_admin','system_admin') AND a.status = 'Approved')))
     ORDER BY p.id LIMIT ? OFFSET ?`,
    [actor, 'Approved', 'leader', 'leader', 'Aleppo', 'leader', 101, 0]);
  assert.equal(rows.length, 2, 'the pending profile in another city must be excluded');
});

test('a row-locking select works without the OF clause', async () => {
  const id = await seed();
  const locked = await db.transaction(async tx => {
    const { rows } = await tx.query<{ revision: number }>(
      `SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner FROM profiles p
       JOIN accounts a ON a.id = p.id WHERE p.id = ? FOR UPDATE`, [id]);
    return rows[0].revision;
  });
  assert.equal(locked, 1);
});
