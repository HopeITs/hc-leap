import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Server } from 'node:http';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import { Chess } from 'chess.js';
import type { Database } from '../server/database';
import { createApi } from '../server/api';
import { createBlobStore } from '../server/blobStore';
import { createSession } from '../server/accounts';
import { openTestDatabase, truncateAll } from './helpers/database';

let db: Database;
let server: Server;
let base: string;
const origin = 'http://audit.local';

before(async () => {
  db = await openTestDatabase();
  const app = express();
  app.use('/api', createApi(db, { production: false, origin, storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-sse-'))) }));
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
beforeEach(async () => { await truncateAll(db); });

async function player(name: string) {
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', name, 'Player', 'leader', 'Aleppo', 'Approved', false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name, surname: 'Player', city: 'Aleppo', role: 'leader', status: 'Approved' })]);
  const token = await db.transaction(tx => createSession(tx, id));
  return { id, cookie: `leap_session_dev=${token}` };
}

async function room(whiteId: string, blackId: string, timeControl = 'none') {
  const id = randomUUID();
  const chess = new Chess();
  await db.query(`INSERT INTO chess_rooms(id,white_id,black_id,time_control,pgn,fen,turn)
    VALUES (?,?,?,?,?,?,?)`, [id, whiteId, blackId, timeControl, '', chess.fen(), 'w']);
  return id;
}

/** Opens an SSE stream and yields decoded events as they arrive. */
async function openStream(roomId: string, cookie: string) {
  const controller = new AbortController();
  const response = await fetch(`${base}/program/chess/rooms/${roomId}/stream`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: cookie, Accept: 'text/event-stream' },
    signal: controller.signal,
  });
  const events: { event: string; data: unknown }[] = [];
  let buffer = '';
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  const pump = (async () => {
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let split;
        while ((split = buffer.indexOf('\n\n')) !== -1) {
          const frame = buffer.slice(0, split);
          buffer = buffer.slice(split + 2);
          const name = /^event: (.+)$/m.exec(frame)?.[1];
          const data = /^data: (.+)$/m.exec(frame)?.[1];
          if (name && data) events.push({ event: name, data: JSON.parse(data) });
        }
      }
    } catch { /* aborted */ }
  })();
  const waitFor = async (count: number, timeoutMs = 5000) => {
    const deadline = Date.now() + timeoutMs;
    while (events.length < count && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 25));
    return events;
  };
  return { response, events, waitFor, close: () => { controller.abort(); return pump; } };
}

test('the stream refuses a non-participant', async () => {
  const white = await player('White'); const black = await player('Black');
  const stranger = await player('Stranger');
  const id = await room(white.id, black.id);
  const response = await fetch(`${base}/program/chess/rooms/${id}/stream`, {
    headers: { Origin: origin, 'X-Leap-Request': '1', Cookie: stranger.cookie },
  });
  assert.equal(response.status, 404, 'a stranger must not be able to watch a private game');
});

test('a subscriber receives the current position immediately', async () => {
  const white = await player('White'); const black = await player('Black');
  const id = await room(white.id, black.id);
  const stream = await openStream(id, black.cookie);
  try {
    assert.equal(stream.response.headers.get('content-type'), 'text/event-stream');
    const events = await stream.waitFor(1);
    assert.equal(events.length >= 1, true, 'the stream must open with the current room state');
    assert.equal(events[0].event, 'room');
    const payload = events[0].data as { room: { roomId: string; turn: string } };
    assert.equal(payload.room.roomId, id);
    assert.equal(payload.room.turn, 'w');
  } finally { await stream.close(); }
});

test('a move by one player is pushed to the other without polling', async () => {
  const white = await player('White'); const black = await player('Black');
  const id = await room(white.id, black.id);
  const stream = await openStream(id, black.cookie);
  try {
    await stream.waitFor(1);

    const move = await fetch(`${base}/program/chess/rooms/${id}/moves`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: white.cookie },
      body: JSON.stringify({ from: 'e2', to: 'e4', revision: 1 }),
    });
    assert.equal(move.status, 200);

    const events = await stream.waitFor(2);
    assert.ok(events.length >= 2, 'the opponent must be pushed the new position');
    const latest = events[events.length - 1].data as { room: { turn: string; history: string[] } };
    assert.equal(latest.room.turn, 'b', 'the pushed position must reflect the move');
    assert.deepEqual(latest.room.history, ['e4']);
  } finally { await stream.close(); }
});

test('a chat message is pushed to the opponent', async () => {
  const white = await player('White'); const black = await player('Black');
  const id = await room(white.id, black.id);
  const stream = await openStream(id, white.cookie);
  try {
    await stream.waitFor(1);
    const sent = await fetch(`${base}/program/chess/rooms/${id}/messages`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: black.cookie },
      body: JSON.stringify({ message: 'good luck' }),
    });
    assert.equal(sent.status, 201);
    const events = await stream.waitFor(2);
    const latest = events[events.length - 1].data as { room: { chatMessages: { text: string }[] } };
    assert.ok(latest.room.chatMessages.some(entry => entry.text === 'good luck'),
      'the pushed room must carry the new message');
  } finally { await stream.close(); }
});

test('a resignation is pushed and ends the game', async () => {
  const white = await player('White'); const black = await player('Black');
  const id = await room(white.id, black.id);
  const stream = await openStream(id, white.cookie);
  try {
    await stream.waitFor(1);
    await fetch(`${base}/program/chess/rooms/${id}/actions`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: black.cookie },
      body: JSON.stringify({ action: 'resign' }),
    });
    const events = await stream.waitFor(2);
    const latest = events[events.length - 1].data as { room: { isGameOver: boolean; winner: string } };
    assert.equal(latest.room.isGameOver, true);
    assert.equal(latest.room.winner, 'w');
  } finally { await stream.close(); }
});

test('closing a stream releases its subscription', async () => {
  const white = await player('White'); const black = await player('Black');
  const id = await room(white.id, black.id);
  const stream = await openStream(id, black.cookie);
  await stream.waitFor(1);
  await stream.close();
  // A publish with no subscribers must not throw; the next move proves the room still works.
  await new Promise(resolve => setTimeout(resolve, 100));
  const move = await fetch(`${base}/program/chess/rooms/${id}/moves`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: white.cookie },
    body: JSON.stringify({ from: 'd2', to: 'd4', revision: 1 }),
  });
  assert.equal(move.status, 200, 'publishing to an empty room must not break the mutation');
});
