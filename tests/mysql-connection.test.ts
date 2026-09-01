import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, parseJson, inList, isDuplicateKeyError, type Database } from '../server/database';

const url = process.env.TEST_DATABASE_URL;
let db: Database;

before(async () => {
  assert(url, 'TEST_DATABASE_URL must be set to run database tests.');
  db = await openDatabase({ url });
  await db.query('DROP TABLE IF EXISTS connection_probe');
  await db.query(`CREATE TABLE connection_probe (
    id CHAR(36) PRIMARY KEY, flag TINYINT(1) NOT NULL, payload JSON NOT NULL, label VARCHAR(10) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
});
after(async () => { if (db) { await db.query('DROP TABLE IF EXISTS connection_probe'); await db.close(); } });

test('strict mode rejects oversized values instead of truncating them', async () => {
  await assert.rejects(
    () => db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)',
      ['a', 1, '{}', 'x'.repeat(50)]),
    /Data too long/,
  );
});

test('TINYINT(1) columns are returned as booleans', async () => {
  await db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)', ['b', 1, '{}', 'ok']);
  const { rows } = await db.query<{ flag: boolean }>('SELECT flag FROM connection_probe WHERE id=?', ['b']);
  assert.equal(rows[0].flag, true);
});

test('parseJson normalizes a JSON column on either engine', async () => {
  await db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)',
    ['c', 0, JSON.stringify({ name: 'Sam', tags: ['x'] }), 'ok']);
  const { rows } = await db.query<{ payload: unknown }>('SELECT payload FROM connection_probe WHERE id=?', ['c']);
  assert.deepEqual(parseJson<{ name: string; tags: string[] }>(rows[0].payload), { name: 'Sam', tags: ['x'] });
});

test('a failed transaction rolls back every statement in it', async () => {
  await assert.rejects(() => db.transaction(async tx => {
    await tx.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)', ['d', 0, '{}', 'ok']);
    throw new Error('deliberate failure');
  }));
  const { rows } = await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM connection_probe WHERE id=?', ['d']);
  assert.equal(Number(rows[0].n), 0);
});

test('inList builds a safe placeholder list and guards the empty case', () => {
  assert.deepEqual(inList(['x', 'y']), { clause: '(?,?)', values: ['x', 'y'] });
  assert.deepEqual(inList([]), { clause: '(NULL)', values: [] });
});

test('isDuplicateKeyError recognizes errno 1062', async () => {
  await db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)', ['e', 0, '{}', 'ok']);
  const error = await db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)',
    ['e', 0, '{}', 'ok']).then(() => null, (caught: unknown) => caught);
  assert.ok(isDuplicateKeyError(error));
});
