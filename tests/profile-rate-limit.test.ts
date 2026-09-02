import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type { Server } from 'node:http';
import type { Database } from '../server/database';
import { createApi } from '../server/api';
import { createBlobStore } from '../server/blobStore';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import { openTestDatabase } from './helpers/database';

let db: Database;
let server: Server;
let base: string;
const origin = 'http://audit.local';

before(async () => {
  db = await openTestDatabase();
  const app = express();
  app.set('trust proxy', 0);
  app.use('/api', createApi(db, { production: false, origin, storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), "leap-api-"))) }));
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  assert(address && typeof address !== 'string');
  base = `http://127.0.0.1:${address.port}/api`;
});
after(async () => {
  await new Promise<void>(resolve => server.close(() => resolve()));
  if (db) await db.close();
});

test('the profile directory sheds load once its per-minute ceiling is reached', async () => {
  // The limiter sits in front of the route, so unauthenticated calls count too.
  // Without a session these are 401s until the ceiling, then 429.
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 95; attempt++) {
    const response = await fetch(`${base}/profiles`, { headers: { Origin: origin, 'X-Leap-Request': '1' } });
    statuses.push(response.status);
  }
  const limited = statuses.filter(status => status === 429);
  assert.ok(limited.length > 0, 'the directory must eventually rate limit; saw no 429 in 95 requests');
  assert.equal(statuses[0], 401, 'the first request must reach the route and be refused for auth, not rate limited');
  assert.equal(statuses.at(-1), 429, 'the last request must be rate limited');
});

test('the limiter reports its ceiling with standard headers', async () => {
  const response = await fetch(`${base}/profiles`, { headers: { Origin: origin, 'X-Leap-Request': '1' } });
  // draft-8 combines the policy into RateLimit / RateLimit-Policy headers.
  assert.ok(response.headers.get('ratelimit') || response.headers.get('ratelimit-policy'),
    'the limiter must advertise its policy so clients can back off deliberately');
});
