import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Server } from 'node:http';
import type { Database } from '../server/database';
import { createApi } from '../server/api';
import { createBlobStore } from '../server/blobStore';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import { hashPassword } from '../server/security';
import { openTestDatabase } from './helpers/database';

let db: Database;
let server: Server;
let base: string;
const origin = 'http://audit.local';
const password = 'A long synthetic password 2026!';
const COHORT = 30;
const people: string[] = [];

before(async () => {
  db = await openTestDatabase();
  const hash = await hashPassword(password);
  for (let index = 0; index < COHORT; index++) {
    const id = randomUUID();
    const username = `cohort${index}`;
    await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
      VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id, `${username}@example.invalid`, username, hash, 'Cohort', String(index), 'leader', 'Aleppo', 'Approved', false]);
    people.push(username);
  }
  const app = express();
  // One trusted proxy hop, so each request's X-Forwarded-For identifies a distinct client
  // and the auth limiter gives each their own budget — the real deployment shape.
  app.set('trust proxy', 1);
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

test('a whole cohort signing in at once all get through', async () => {
  // This is the audit's H-02 scenario: 30 leaders opening the site at the start of a
  // session. Before the fix the hash gate rejected everyone past the second with
  // "Authentication is busy" on a completely healthy server.
  const responses = await Promise.all(people.map((username, index) =>
    fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: {
        Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1',
        'X-Forwarded-For': `198.51.100.${index + 1}`,
      },
      body: JSON.stringify({ identifier: username, password }),
    }).then(response => response.status)));

  const busy = responses.filter(status => status === 429);
  assert.equal(busy.length, 0, `${busy.length} of ${COHORT} concurrent logins were turned away with 429`);
  assert.ok(responses.every(status => status === 200), `expected every login to succeed, saw ${[...new Set(responses)].join(', ')}`);
});

test('repeated failures from one client still exhaust only that client budget', async () => {
  const attacker = '203.0.113.77';
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 25; attempt++) {
    const response = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: {
        Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1',
        'X-Forwarded-For': attacker,
      },
      body: JSON.stringify({ identifier: 'cohort0', password: 'the wrong password entirely' }),
    });
    statuses.push(response.status);
  }
  assert.ok(statuses.includes(429), 'brute force from one client must still be throttled');

  // A different client must be unaffected by the attacker having exhausted their budget.
  const bystander = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: {
      Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1',
      'X-Forwarded-For': '198.51.100.200',
    },
    body: JSON.stringify({ identifier: 'cohort1', password }),
  });
  assert.equal(bystander.status, 200, 'one client exhausting its budget must not lock out everyone else');
});
