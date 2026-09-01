import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  openDatabase, parseJson, inList, isDuplicateKeyError, handleNewConnection, runTransactionBody, type Database,
} from '../server/database';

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

test('a failing session setup does not crash the process or expose a misconfigured connection', async () => {
  let destroyed = false;
  const setupError = new Error('boom: SET rejected by server');
  const fakeRaw = {
    promise: () => ({ query: (_sql: string) => Promise.reject(setupError) }),
    destroy: () => { destroyed = true; },
  };
  const sessionReady = new WeakMap<object, Promise<void>>();
  const logs: Array<[string, string]> = [];

  let unhandled: unknown = 'not-set';
  const onUnhandledRejection = (reason: unknown) => { unhandled = reason; };
  process.on('unhandledRejection', onUnhandledRejection);
  try {
    handleNewConnection(fakeRaw as never, sessionReady, (message, detail) => { logs.push([message, detail]); });
    // Give the rejected setup promise, and any unhandledRejection it might trigger,
    // two full turns of the event loop to surface.
    await new Promise(resolve => setTimeout(resolve, 20));
    await new Promise(resolve => setTimeout(resolve, 20));
  } finally {
    process.off('unhandledRejection', onUnhandledRejection);
  }

  assert.equal(unhandled, 'not-set', 'a failing session setup must never surface as an unhandled rejection');
  assert.equal(destroyed, true, 'a connection whose session setup failed must be destroyed, not left usable');
  assert.equal(logs.length, 1);
  assert.match(logs[0][0], /destroyed/);
  assert.equal(logs[0][1], setupError.message);

  const stored = sessionReady.get(fakeRaw);
  assert.ok(stored, 'the failure must be recorded so a caller awaiting this connection sees it');
  await assert.rejects(() => stored as Promise<void>, setupError);
});

test('a fresh connection has strict sql_mode, UTC time_zone, and READ COMMITTED isolation before its first query', async () => {
  const freshDb = await openDatabase({ url });
  try {
    const { rows } = await freshDb.query<{ sql_mode: string; time_zone: string; isolation: string }>(
      'SELECT @@sql_mode AS sql_mode, @@time_zone AS time_zone, @@tx_isolation AS isolation',
    );
    assert.match(rows[0].sql_mode, /STRICT_ALL_TABLES/);
    assert.equal(rows[0].time_zone, '+00:00');
    assert.equal(rows[0].isolation, 'READ-COMMITTED');
  } finally {
    await freshDb.close();
  }
});

test('a fresh connection used by a transaction also has the session settings applied on its first query', async () => {
  const freshDb = await openDatabase({ url });
  try {
    const rows = await freshDb.transaction(async tx => {
      const { rows } = await tx.query<{ sql_mode: string; time_zone: string; isolation: string }>(
        'SELECT @@sql_mode AS sql_mode, @@time_zone AS time_zone, @@tx_isolation AS isolation',
      );
      return rows;
    });
    assert.match(rows[0].sql_mode, /STRICT_ALL_TABLES/);
    assert.equal(rows[0].time_zone, '+00:00');
    assert.equal(rows[0].isolation, 'READ-COMMITTED');
  } finally {
    await freshDb.close();
  }
});

test('a failing rollback preserves the original error as the thrown value, with the rollback failure as its cause', async () => {
  const originalError = new Error('deliberate operation failure');
  const rollbackError = new Error('rollback also failed: connection lost');
  const stubConnection = {
    beginTransaction: async () => {},
    commit: async () => { throw new Error('commit must not run after the operation throws'); },
    rollback: async () => { throw rollbackError; },
  };
  await assert.rejects(
    () => runTransactionBody(stubConnection, async () => { throw originalError; }),
    (thrown: unknown) => {
      assert.equal(thrown, originalError);
      assert.equal((thrown as Error).cause, rollbackError);
      return true;
    },
  );
});

test('parseJson normalizes a MariaDB JSON string, a MySQL 8 pre-parsed value, an array, and null, and rejects malformed JSON', () => {
  assert.deepEqual(parseJson<{ a: number }>('{"a":1}'), { a: 1 });
  assert.deepEqual(parseJson<{ a: number }>({ a: 1 }), { a: 1 });
  assert.deepEqual(parseJson<number[]>([1, 2, 3]), [1, 2, 3]);
  assert.deepEqual(parseJson<number[]>('[1,2,3]'), [1, 2, 3]);
  assert.equal(parseJson<null>(null), null);
  assert.throws(() => parseJson('{not valid json'), SyntaxError);
});
