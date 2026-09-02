import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { resolveStorageDir, createBlobStore } from '../server/blobStore';

let root: string;
before(async () => { root = await mkdtemp(path.join(tmpdir(), 'leap-blob-')); });
after(async () => { await rm(root, { recursive: true, force: true }); });
beforeEach(async () => {
  await rm(root, { recursive: true, force: true });
  await mkdir(root, { recursive: true });
});

test('an unset storage directory is refused rather than defaulted', () => {
  assert.throws(() => resolveStorageDir(undefined), /LEAP_STORAGE_DIR/);
  assert.throws(() => resolveStorageDir('   '), /LEAP_STORAGE_DIR/);
});

test('a relative storage directory is refused', () => {
  // A relative path resolves against the process working directory, which is the
  // repository — exactly where uploads must not land.
  assert.throws(() => resolveStorageDir('./uploads'), /absolute/i);
  assert.throws(() => resolveStorageDir('uploads'), /absolute/i);
});

test('a storage directory inside a web root is refused', () => {
  // C-06: this project sits in the Apache document root, so anything written there is
  // network-readable. The store refuses to be pointed at one.
  for (const unsafe of [
    'C:/xampp/htdocs/leap-uploads',
    'C:/xampp/htdocs/Leap Profile/private',
    '/var/www/html/uploads',
    '/home/site/public_html/files',
    'C:/inetpub/wwwroot/data',
  ]) {
    assert.throws(() => resolveStorageDir(unsafe), /web root|document root/i, `${unsafe} must be refused`);
  }
});

test('a storage directory inside the project itself is refused', () => {
  assert.throws(() => resolveStorageDir(path.join(process.cwd(), 'private')), /project|web root|document root/i);
});

test('a safe absolute directory outside any web root is accepted', () => {
  assert.equal(resolveStorageDir(root), path.resolve(root));
});

test('a stored blob round-trips and is sharded rather than piled into one directory', async () => {
  const store = createBlobStore(root);
  const id = randomUUID();
  const body = Buffer.from('%PDF-1.7 synthetic content');
  const storagePath = await store.put(id, body);

  assert.match(storagePath, /^[0-9a-f]{2}\//, 'blobs must be sharded by a path prefix');
  assert.ok(!path.isAbsolute(storagePath), 'the database must hold a relative path, not a host path');
  assert.deepEqual(await store.get(storagePath), body);
  assert.deepEqual(await readFile(path.join(root, storagePath)), body);
});

test('a blob can be deleted and deleting a missing blob is not an error', async () => {
  const store = createBlobStore(root);
  const id = randomUUID();
  const storagePath = await store.put(id, Buffer.from('%PDF-1.7 x'));
  await store.remove(storagePath);
  await assert.rejects(() => store.get(storagePath));
  await store.remove(storagePath);
  await store.remove('aa/does-not-exist.bin');
});

test('a traversal path cannot escape the storage directory', async () => {
  const store = createBlobStore(root);
  const outside = path.join(root, '..', 'escaped.txt');
  await writeFile(outside, 'secret');
  try {
    for (const evil of ['../escaped.txt', '..\\escaped.txt', 'aa/../../escaped.txt', '/etc/passwd', 'C:/Windows/win.ini']) {
      await assert.rejects(() => store.get(evil), /outside the storage directory|invalid/i, `${evil} must be refused`);
      await assert.rejects(() => store.remove(evil), /outside the storage directory|invalid/i, `${evil} must be refused`);
    }
  } finally {
    await rm(outside, { force: true });
  }
});

test('put is content-addressed enough that two ids never collide', async () => {
  const store = createBlobStore(root);
  const first = await store.put(randomUUID(), Buffer.from('%PDF-1.7 one'));
  const second = await store.put(randomUUID(), Buffer.from('%PDF-1.7 two'));
  assert.notEqual(first, second);
  assert.deepEqual(await store.get(first), Buffer.from('%PDF-1.7 one'));
  assert.deepEqual(await store.get(second), Buffer.from('%PDF-1.7 two'));
});
