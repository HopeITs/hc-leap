import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Response } from 'express';
import { createChessStream } from '../server/chessStream';
import { localCluster, type Cluster } from '../server/cluster';
import type { Store } from 'express-rate-limit';

/** A minimal in-memory relay standing in for Redis pub/sub between two instances. */
function fakeCluster(): { make: () => Cluster; channels: Map<string, Set<(payload: string) => void>> } {
  const channels = new Map<string, Set<(payload: string) => void>>();
  const make = (): Cluster => ({
    shared: true,
    rateLimitStore: () => undefined as unknown as Store | undefined,
    async publish(channel, payload) {
      // Asynchronous, like the real thing, so ordering assumptions get caught.
      await Promise.resolve();
      for (const handler of channels.get(channel) ?? []) handler(payload);
    },
    async subscribe(channel, handler) {
      const set = channels.get(channel) ?? new Set();
      set.add(handler);
      channels.set(channel, set);
      return () => set.delete(handler);
    },
    describe: () => 'fake',
    close: async () => {},
  });
  return { make, channels };
}

/** Captures what would be written to a browser's event stream. */
function fakeResponse() {
  const written: string[] = [];
  const handlers = new Map<string, () => void>();
  const res = {
    setHeader() {}, flushHeaders() {},
    write(chunk: string) { written.push(chunk); return true; },
    end() {},
    on(event: string, handler: () => void) { handlers.set(event, handler); return res; },
  } as unknown as Response;
  return { res, written, close: () => handlers.get('close')?.() };
}

const events = (written: string[]) =>
  written.filter(line => line.startsWith('event:')).map(line => line.split('\n')[0].slice(7).trim());

test('unclustered, a stream still delivers to its own subscribers', () => {
  const stream = createChessStream();
  const a = fakeResponse();
  stream.subscribe('room-1', a.res);
  stream.publish('room-1', 'room', { revision: 2 });
  assert.deepEqual(events(a.written), ['room']);
  stream.close();
});

test('unclustered, a room nobody is watching reports no subscribers', () => {
  const stream = createChessStream(localCluster());
  assert.equal(stream.subscriberCount('room-1'), 0);
  stream.close();
});

test('a move published on one instance reaches a player held by another', async () => {
  // This is the failure the relay exists to fix: two players routed to different
  // instances each held a stream that never heard the other's moves, so the game was
  // correct in the database and frozen on both screens.
  const { make } = fakeCluster();
  const instanceA = createChessStream(make());
  const instanceB = createChessStream(make());
  await Promise.all([instanceA.ready(), instanceB.ready()]);

  const playerOnB = fakeResponse();
  instanceB.subscribe('room-7', playerOnB.res);

  instanceA.publish('room-7', 'room', { revision: 9 });
  await Promise.all([instanceA.ready(), instanceB.ready()]);

  assert.deepEqual(events(playerOnB.written), ['room']);
  assert.match(playerOnB.written.join(''), /"revision":9/);
  instanceA.close();
  instanceB.close();
});

test('a relayed frame is not written twice to the instance that sent it', async () => {
  const { make } = fakeCluster();
  const instanceA = createChessStream(make());
  const instanceB = createChessStream(make());
  await Promise.all([instanceA.ready(), instanceB.ready()]);

  const playerOnA = fakeResponse();
  instanceA.subscribe('room-7', playerOnA.res);
  instanceA.publish('room-7', 'room', { revision: 1 });
  await new Promise(resolve => setImmediate(resolve));

  assert.deepEqual(events(playerOnA.written), ['room'], 'the sender writes locally, then ignores its own echo');
  instanceA.close();
  instanceB.close();
});

test('clustered, the first event for a room watched only elsewhere is not skipped', async () => {
  // Callers skip building a payload when subscriberCount is zero. Clustered, "zero on
  // this instance" is the wrong question, and answering it literally froze the board.
  const { make } = fakeCluster();
  const instanceA = createChessStream(make());
  const instanceB = createChessStream(make());
  await Promise.all([instanceA.ready(), instanceB.ready()]);

  const playerOnB = fakeResponse();
  instanceB.subscribe('room-7', playerOnB.res);
  assert.ok(instanceA.subscriberCount('room-7') > 0,
    'shared mode must not require a priming event to discover a remote subscriber');

  instanceA.publish('room-7', 'room', { revision: 1 });
  await new Promise(resolve => setImmediate(resolve));

  assert.deepEqual(events(playerOnB.written), ['room']);
  instanceA.close();
  instanceB.close();
});

test('a malformed relay frame does not break the stream', async () => {
  const { make, channels } = fakeCluster();
  const stream = createChessStream(make());
  await stream.ready();
  const subscriber = fakeResponse();
  stream.subscribe('room-7', subscriber.res);

  for (const handler of channels.get('leap:chess:rooms') ?? []) handler('not json at all');
  stream.publish('room-7', 'room', { revision: 3 });
  await new Promise(resolve => setImmediate(resolve));

  assert.deepEqual(events(subscriber.written), ['room']);
  stream.close();
});

test('the local cluster describes itself as single-instance', () => {
  const cluster = localCluster();
  assert.equal(cluster.shared, false);
  assert.match(cluster.describe(), /single instance/);
  assert.equal(cluster.rateLimitStore('auth'), undefined,
    'no store means express-rate-limit keeps its in-process default');
});

test('a relay subscription failure rejects readiness instead of silently degrading', async () => {
  const broken: Cluster = {
    shared: true,
    rateLimitStore: () => undefined,
    publish: async () => {},
    subscribe: async () => { throw new Error('relay unavailable'); },
    describe: () => 'broken',
    close: async () => {},
  };
  const stream = createChessStream(broken);
  await assert.rejects(stream.ready(), /relay unavailable/);
  stream.close();
});
