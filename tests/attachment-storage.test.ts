import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Database } from '../server/database';
import { createBlobStore, type BlobStore } from '../server/blobStore';
import { migrateAttachmentBytes, readAttachmentBytes } from '../server/attachmentStorage';
import { openTestDatabase, truncateAll } from './helpers/database';

let db: Database;
let root: string;
let store: BlobStore;

before(async () => {
  db = await openTestDatabase();
  root = await mkdtemp(path.join(tmpdir(), 'leap-attach-'));
  store = createBlobStore(root);
});
after(async () => {
  if (db) await db.close();
  await rm(root, { recursive: true, force: true });
});
beforeEach(async () => { await truncateAll(db); });

async function owner() {
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'A', 'B', 'leader', 'Aleppo', 'Approved', false]);
  return id;
}

/** Inserts an attachment the old way: bytes in the row, no storage path. */
async function legacyAttachment(ownerId: string, body: Buffer) {
  const id = randomUUID();
  await db.query(`INSERT INTO attachments(id,owner_id,attachment_kind,original_name,media_type,size_bytes,sha256,content)
    VALUES (?,?,?,?,?,?,?,?)`,
    [id, ownerId, 'smart_goals', 'd.pdf', 'application/pdf', body.length, 'a'.repeat(64), body]);
  return id;
}

test('migration 0002 is applied and the schema carries a storage path', async () => {
  const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations ORDER BY version');
  assert.ok(rows.some(row => row.version === '0002'), 'migration 0002 must be recorded');
  const columns = await db.query<{ COLUMN_NAME: string; IS_NULLABLE: string }>(
    `SELECT COLUMN_NAME, IS_NULLABLE FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='attachments' AND COLUMN_NAME IN ('storage_path','content')`);
  const byName = new Map(columns.rows.map(row => [row.COLUMN_NAME, row.IS_NULLABLE]));
  assert.equal(byName.get('storage_path'), 'YES');
  assert.equal(byName.get('content'), 'YES', 'content must be nullable so migrated rows can release their bytes');
});

test('the walk moves database bytes onto disk and clears the column', async () => {
  const ownerId = await owner();
  const bodies = [Buffer.from('%PDF-1.7 first'), Buffer.from('%PDF-1.7 second'), Buffer.from('%PDF-1.7 third')];
  const ids = [];
  for (const body of bodies) ids.push(await legacyAttachment(ownerId, body));

  const result = await migrateAttachmentBytes(db, store, { batchSize: 2 });
  assert.equal(result.moved, 3);

  for (const [index, id] of ids.entries()) {
    const { rows } = await db.query<{ storage_path: string | null; content: Buffer | null }>(
      'SELECT storage_path, content FROM attachments WHERE id=?', [id]);
    assert.ok(rows[0].storage_path, 'every row must gain a storage path');
    assert.equal(rows[0].content, null, 'the database must no longer hold the bytes');
    // The bytes must be byte-identical on disk, not merely present.
    assert.deepEqual(await readFile(path.join(root, rows[0].storage_path!)), bodies[index]);
  }
});

test('the walk is idempotent and a second run moves nothing', async () => {
  const ownerId = await owner();
  await legacyAttachment(ownerId, Buffer.from('%PDF-1.7 only'));
  const first = await migrateAttachmentBytes(db, store);
  assert.equal(first.moved, 1);
  const second = await migrateAttachmentBytes(db, store);
  assert.equal(second.moved, 0);
  assert.equal(second.alreadyExternal, 1);
});

test('an interrupted walk leaves the remaining rows intact and resumes cleanly', async () => {
  const ownerId = await owner();
  const bodies = [Buffer.from('%PDF-1.7 a'), Buffer.from('%PDF-1.7 b'), Buffer.from('%PDF-1.7 c')];
  for (const body of bodies) await legacyAttachment(ownerId, body);

  // Simulate a crash after the first batch by using a store that throws on the third put.
  let puts = 0;
  const flaky: BlobStore = {
    put: async (id, body) => { if (++puts === 3) throw new Error('disk full'); return store.put(id, body); },
    get: store.get, remove: store.remove,
  };
  await assert.rejects(() => migrateAttachmentBytes(db, flaky, { batchSize: 1 }), /disk full/);

  const pending = await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM attachments WHERE content IS NOT NULL');
  assert.equal(Number(pending.rows[0].n), 1, 'the un-copied row must still hold its bytes');

  const resumed = await migrateAttachmentBytes(db, store);
  assert.equal(resumed.moved, 1);
  const remaining = await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM attachments WHERE content IS NOT NULL');
  assert.equal(Number(remaining.rows[0].n), 0);
});

test('reads work before and after the walk', async () => {
  const ownerId = await owner();
  const body = Buffer.from('%PDF-1.7 readable either way');
  const id = await legacyAttachment(ownerId, body);

  const before = await db.query<{ storage_path: string | null; content: Buffer | null }>(
    'SELECT storage_path, content FROM attachments WHERE id=?', [id]);
  assert.deepEqual(await readAttachmentBytes(store, before.rows[0]), body,
    'a row that predates the walk must still be readable');

  await migrateAttachmentBytes(db, store);

  const after = await db.query<{ storage_path: string | null; content: Buffer | null }>(
    'SELECT storage_path, content FROM attachments WHERE id=?', [id]);
  assert.deepEqual(await readAttachmentBytes(store, after.rows[0]), body,
    'a migrated row must be readable from disk');
});
