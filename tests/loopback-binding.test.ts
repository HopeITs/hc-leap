import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type { Server } from 'node:http';
import { resolveListenHosts, listenAll } from '../server/web';

/**
 * `http://localhost:<port>` must simply work in development.
 *
 * The development server bound `127.0.0.1` only. On Windows — and on any client that
 * prefers IPv6 — `localhost` resolves to `::1` first, which nothing was listening on.
 * Measured against the running server: `127.0.0.1` answered in 37 ms, `localhost` in
 * 208 ms after falling back, and `[::1]` did not answer at all (2.03 s, no response).
 *
 * The first attempt at this printed a line telling the developer to type `127.0.0.1`
 * instead. That is not a fix — it documents the defect and puts a warning on every
 * startup. The fix is to listen on both loopback addresses, which keeps the server off
 * the network exactly as before while making the address everybody actually types work.
 *
 * `::1` is optional rather than required: a machine with IPv6 disabled must still run
 * the application, so failing to bind it is tolerated while failing to bind the primary
 * address is not.
 */

const servers: Server[] = [];
after(async () => {
  await Promise.all(servers.map(server => new Promise<void>(resolve => {
    server.closeAllConnections?.();
    server.close(() => resolve());
  })));
});

test('development listens on both loopback addresses', () => {
  assert.deepEqual(resolveListenHosts({ production: false }), ['127.0.0.1', '::1']);
});

test('production still binds every interface, because a proxy is in front of it', () => {
  assert.deepEqual(resolveListenHosts({ production: true }), ['0.0.0.0']);
});

test('an explicit HOST is obeyed exactly and never widened', () => {
  assert.deepEqual(resolveListenHosts({ production: false, host: '10.0.0.5' }), ['10.0.0.5'],
    'someone who names an address means that address');
  assert.deepEqual(resolveListenHosts({ production: true, host: '127.0.0.1' }), ['127.0.0.1']);
});

test('a blank HOST is treated as unset rather than as an address', () => {
  assert.deepEqual(resolveListenHosts({ production: false, host: '   ' }), ['127.0.0.1', '::1']);
});

test('both loopback addresses answer the same application', async () => {
  const app = express();
  app.get('/probe', (_req, res) => { res.json({ ok: true }); });

  const port = 34567;
  const bound = await listenAll(app, port, resolveListenHosts({ production: false }));
  servers.push(...bound.servers);

  assert(bound.hosts.includes('127.0.0.1'), 'the primary loopback address must always bind');

  const ipv4 = await fetch(`http://127.0.0.1:${port}/probe`);
  assert.equal(ipv4.status, 200);

  // The whole point: this is what a browser tries first when the developer types
  // `localhost`, and it used to get nothing.
  if (bound.hosts.includes('::1')) {
    const ipv6 = await fetch(`http://[::1]:${port}/probe`);
    assert.equal(ipv6.status, 200, 'localhost resolves here first; it must answer');
  }

  const viaName = await fetch(`http://localhost:${port}/probe`);
  assert.equal(viaName.status, 200, 'the address a developer actually types must work');
});

test('a port already taken is reported rather than silently half-bound', async () => {
  const app = express();
  const port = 34568;
  const first = await listenAll(app, port, ['127.0.0.1']);
  servers.push(...first.servers);

  await assert.rejects(
    () => listenAll(express(), port, ['127.0.0.1']),
    (error: NodeJS.ErrnoException) => error.code === 'EADDRINUSE',
    'the conflict must surface so the startup message can explain it');
});

test('an unavailable optional address is skipped, not fatal', async () => {
  const app = express();
  const port = 34569;
  // 203.0.113.1 is TEST-NET-3, guaranteed not to be assigned to this host, so binding it
  // fails the way ::1 fails on a machine with IPv6 switched off.
  const bound = await listenAll(app, port, ['127.0.0.1', '203.0.113.1']);
  servers.push(...bound.servers);

  assert.deepEqual(bound.hosts, ['127.0.0.1'],
    'a machine missing the optional address must still start on the primary one');
  assert.equal((await fetch(`http://127.0.0.1:${port}/probe`)).status, 404,
    'the server is up and routing, which is what matters');
});
