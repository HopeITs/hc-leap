import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type { Server } from 'node:http';
import { parseTrustProxy } from '../server/web';

const servers: Server[] = [];
after(async () => {
  for (const server of servers) await new Promise<void>(resolve => server.close(() => resolve()));
});

/** Starts an app with the given hop count and returns the ip it resolves for a forwarded request. */
async function resolvedIp(hops: number, forwardedFor: string): Promise<string> {
  const app = express();
  app.set('trust proxy', hops);
  app.get('/probe', (req, res) => { res.json({ ip: req.ip }); });
  const server = app.listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  assert(address && typeof address !== 'string');
  const response = await fetch(`http://127.0.0.1:${address.port}/probe`, { headers: { 'X-Forwarded-For': forwardedFor } });
  return (await response.json() as { ip: string }).ip;
}

test('an unset hop count defaults to trusting nothing', () => {
  assert.equal(parseTrustProxy(undefined), 0);
  assert.equal(parseTrustProxy(''), 0);
});

test('an explicit hop count is accepted', () => {
  assert.equal(parseTrustProxy('1'), 1);
  assert.equal(parseTrustProxy('3'), 3);
});

test('the unsafe boolean forms are refused', () => {
  // `true` would let any client spoof X-Forwarded-For and defeat rate limiting entirely.
  for (const unsafe of ['true', 'false', 'yes', 'loopback', '-1', '11', '1.5']) {
    assert.throws(() => parseTrustProxy(unsafe), /integer hop count/, `${unsafe} must be refused`);
  }
});

test('with no proxy trusted, a spoofed X-Forwarded-For is ignored', async () => {
  const ip = await resolvedIp(0, '203.0.113.9');
  assert.match(ip, /127\.0\.0\.1$/, 'the socket address must win when no proxy is trusted');
});

test('with one proxy trusted, the client ip is taken from the forwarded chain', async () => {
  // The rightmost entry is the trusted proxy; the one before it is the real client.
  const ip = await resolvedIp(1, '203.0.113.9, 198.51.100.4');
  assert.equal(ip, '198.51.100.4');
});

test('a client cannot lengthen the chain to hide behind extra hops', async () => {
  // Only one hop is trusted, so prepended entries are ignored rather than believed.
  const ip = await resolvedIp(1, '1.1.1.1, 2.2.2.2, 198.51.100.4');
  assert.equal(ip, '198.51.100.4', 'trust must stop at the configured hop count');
});
