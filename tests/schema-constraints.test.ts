import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openDatabase, parseJson, isDuplicateKeyError, type Database } from '../server/database';
import { runMigrations } from '../server/migrate';

const url = process.env.TEST_DATABASE_URL;
let db: Database;

async function newAccount(isOwner = false) {
  const id = randomUUID();
  await db.query(
    `INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'scrypt-v1$x$y', 'A', 'B', 'leader', 'Aleppo', 'Approved', isOwner]);
  return id;
}

before(async () => {
  assert(url, 'TEST_DATABASE_URL must be set.');
  db = await openDatabase({ url });
  for (const table of ['chess_messages','chess_rooms','chess_invitations','attachments','submissions',
    'visit_passes','site_settings','program_entries','audit_events','sessions','profiles','accounts','schema_migrations']) {
    await db.query(`DROP TABLE IF EXISTS ${table}`);
  }
  await runMigrations(url!);
});
after(async () => { if (db) await db.close(); });
beforeEach(async () => {
  await db.query('DELETE FROM program_entries');
  await db.query('DELETE FROM visit_passes');
  await db.query('DELETE FROM profiles');
  await db.query('DELETE FROM accounts');
});

test('only one account may be the program owner', async () => {
  await newAccount(true);
  await newAccount(false);
  await newAccount(false);
  const error = await newAccount(true).then(() => null, (caught: unknown) => caught);
  assert.ok(isDuplicateKeyError(error), 'a second owner must be rejected with errno 1062');
});

test('CHECK constraints reject an invalid role', async () => {
  await assert.rejects(() => db.query(
    `INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [randomUUID(), 'x@example.invalid', 'xuser', 'h', 'A', 'B', 'not_a_role', 'Aleppo', 'Approved', false]));
});

test('JSON_SET writes a real array, not an escaped string', async () => {
  const author = await newAccount();
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'T', rsvps: [] }), author, 'published']);
  await db.query(`UPDATE program_entries SET data=JSON_SET(data,'$.rsvps',JSON_EXTRACT(?,'$')) WHERE id=?`,
    [JSON.stringify(['u1', 'u2']), id]);
  const { rows } = await db.query<{ data: unknown }>('SELECT data FROM program_entries WHERE id=?', [id]);
  assert.deepEqual(parseJson<{ rsvps: string[] }>(rows[0].data).rsvps, ['u1', 'u2']);
});

test('JSON_MERGE_PATCH merges a partial document', async () => {
  const id = await newAccount();
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)', [id, JSON.stringify({ name: 'Sam', status: 'Pending Approval' })]);
  await db.query('UPDATE profiles SET data=JSON_MERGE_PATCH(data,?) WHERE id=?', [JSON.stringify({ status: 'Approved' }), id]);
  const { rows } = await db.query<{ data: unknown }>('SELECT data FROM profiles WHERE id=?', [id]);
  assert.deepEqual(parseJson<{ name: string; status: string }>(rows[0].data), { name: 'Sam', status: 'Approved' });
});

test('the visit pass upsert replaces the row for an existing pair', async () => {
  const a = await newAccount(); const b = await newAccount();
  const upsert = `INSERT INTO visit_passes(id,requester_id,target_id,pass_type,status,duration,message)
    VALUES (?,?,?,?,?,?,?)
    ON DUPLICATE KEY UPDATE id=VALUES(id),pass_type=VALUES(pass_type),status=VALUES(status),
      duration=VALUES(duration),message=VALUES(message),requested_at=UTC_TIMESTAMP(3)`;
  await db.query(upsert, ['v1', a, b, 'request', 'pending', '1_week', 'first']);
  await db.query(upsert, ['v2', a, b, 'invitation', 'approved', '1_month', 'second']);
  const { rows } = await db.query<{ id: string; status: string; message: string }>('SELECT id,status,message FROM visit_passes');
  assert.equal(rows.length, 1);
  assert.deepEqual({ id: rows[0].id, status: rows[0].status, message: rows[0].message },
    { id: 'v2', status: 'approved', message: 'second' });
});

test('a foreign key blocks an orphaned profile', async () => {
  await assert.rejects(() => db.query('INSERT INTO profiles(id,data) VALUES (?,?)', [randomUUID(), '{}']));
});
