import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Server } from 'node:http';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import type { Database } from '../server/database';
import { createApi } from '../server/api';
import { createBlobStore } from '../server/blobStore';
import { createSession } from '../server/accounts';
import { computePlayerRanks } from '../src/utils/chessLeaderboard';
import type { LeaderProfile } from '../src/types';
import { openTestDatabase, truncateAll } from './helpers/database';

let db: Database;
let server: Server;
let base: string;
const origin = 'http://audit.local';

before(async () => {
  db = await openTestDatabase();
  const app = express();
  app.use('/api', createApi(db, { production: false, origin,
    storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-chess-'))) }));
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

async function player(name: string, status = 'Approved') {
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', name, 'Player', 'leader', 'Aleppo', status, false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name, surname: 'Player', fullName: `${name} Player`, city: 'Aleppo',
      role: 'leader', status, photo: '', group: '' })]);
  return id;
}

async function finishedGame(white: string, black: string, winner: 'w' | 'b' | 'draw', reason = 'checkmate') {
  const id = randomUUID();
  await db.query(
    `INSERT INTO chess_rooms(id,white_id,black_id,time_control,pgn,fen,turn,status,winner,end_reason,completed_at)
     VALUES(?,?,?,'none','1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#','8/8/8/8/8/8/8/8 w - - 0 1','w','completed',?,?,UTC_TIMESTAMP(3))`,
    [id, white, black, winner, reason]);
  return id;
}

async function cookieFor(id: string) {
  const token = await db.transaction(tx => createSession(tx, id));
  return `leap_session_dev=${token}`;
}

test('every approved participant sees the same finished games', async () => {
  const ana = await player('Ana');
  const bilal = await player('Bilal');
  const spectator = await player('Sara');
  await finishedGame(ana, bilal, 'w');
  await finishedGame(bilal, ana, 'draw', 'draw_agreement');

  const asAna = await (await fetch(`${base}/program/chess/results`, { headers: { cookie: await cookieFor(ana) } })).json();
  const asSpectator = await (await fetch(`${base}/program/chess/results`, { headers: { cookie: await cookieFor(spectator) } })).json();

  assert.equal(asAna.total, 2);
  // The point of the change: standings cannot depend on who is looking or which browser
  // they are using.
  assert.deepEqual(asAna.results.map((r: { id: string }) => r.id), asSpectator.results.map((r: { id: string }) => r.id));
  assert.deepEqual(asAna.results.map((r: { resultScore: string }) => r.resultScore).sort(), ['1-0', '1/2-1/2']);
});

test('a result carries the moves and reason the history view renders', async () => {
  const ana = await player('Ana');
  const bilal = await player('Bilal');
  await finishedGame(ana, bilal, 'w', 'resignation');

  const body = await (await fetch(`${base}/program/chess/results`, { headers: { cookie: await cookieFor(ana) } })).json();
  const result = body.results[0];
  assert.equal(result.whitePlayer.name, 'Ana Player');
  assert.equal(result.blackPlayer.name, 'Bilal Player');
  assert.equal(result.endReason, 'resignation');
  assert.equal(result.mode, 'invite-online');
  assert.equal(result.movesCount, 7, 'the move list is replayed from the stored PGN');
  assert.equal(result.history[0], 'e4');
});

test('unfinished games never appear in the record', async () => {
  const ana = await player('Ana');
  const bilal = await player('Bilal');
  const id = randomUUID();
  await db.query(
    `INSERT INTO chess_rooms(id,white_id,black_id,time_control,pgn,fen,turn,status)
     VALUES(?,?,?,'none','','8/8/8/8/8/8/8/8 w - - 0 1','w','active')`, [id, ana, bilal]);

  const body = await (await fetch(`${base}/program/chess/results`, { headers: { cookie: await cookieFor(ana) } })).json();
  assert.equal(body.total, 0);
});

test('the record requires an approved account', async () => {
  const pending = await player('Waiting', 'Pending Approval');
  const response = await fetch(`${base}/program/chess/results`, { headers: { cookie: await cookieFor(pending) } });
  assert.equal(response.status, 403);
  assert.equal((await fetch(`${base}/program/chess/results`)).status, 401);
});

test('ranks computed from the served record agree between two viewers', async () => {
  const ana = await player('Ana');
  const bilal = await player('Bilal');
  await finishedGame(ana, bilal, 'w');
  await finishedGame(ana, bilal, 'w');
  await finishedGame(bilal, ana, 'w');

  const body = await (await fetch(`${base}/program/chess/results`, { headers: { cookie: await cookieFor(ana) } })).json();
  const profiles = [
    { id: ana, fullName: 'Ana Player', city: 'Aleppo', role: 'leader' },
    { id: bilal, fullName: 'Bilal Player', city: 'Aleppo', role: 'leader' },
  ] as unknown as LeaderProfile[];

  const ranks = computePlayerRanks(profiles, body.results);
  const anaRank = ranks.find(r => r.profileId === ana);
  const bilalRank = ranks.find(r => r.profileId === bilal);
  assert.equal(anaRank?.totalGames, 3);
  assert.equal(bilalRank?.totalGames, 3);
  assert.equal(anaRank?.wins, 2, 'Ana won twice as white');
  assert.equal(bilalRank?.wins, 1, 'Bilal won once as white');
  assert.equal(anaRank?.rank, 1);
  // Recomputing from the same server payload must be deterministic — that is what makes
  // two browsers agree.
  assert.deepEqual(computePlayerRanks(profiles, body.results), ranks);
});

test('the record pages instead of returning everything', async () => {
  const ana = await player('Ana');
  const bilal = await player('Bilal');
  for (let index = 0; index < 5; index++) await finishedGame(ana, bilal, 'w');
  const cookie = await cookieFor(ana);

  const first = await (await fetch(`${base}/program/chess/results?limit=2`, { headers: { cookie } })).json();
  assert.equal(first.results.length, 2);
  assert.equal(first.total, 5);
  assert.equal(first.nextOffset, 2);

  const last = await (await fetch(`${base}/program/chess/results?limit=2&offset=4`, { headers: { cookie } })).json();
  assert.equal(last.results.length, 1);
  assert.equal(last.nextOffset, null);
});

test('standings do not depend on which directory page the viewer has loaded', async () => {
  // The client holds one page of the directory. Seeding the table from that page ranked
  // only whoever happened to be on it, so the standings changed as an administrator
  // paged and a player on page three was simply missing.
  const ana = await player('Ana');
  const bilal = await player('Bilal');
  await finishedGame(ana, bilal, 'w');
  await finishedGame(ana, bilal, 'w');
  await finishedGame(bilal, ana, 'w');

  const body = await (await fetch(`${base}/program/chess/results`, { headers: { cookie: await cookieFor(ana) } })).json();

  // Viewer A has both players loaded; viewer B has neither.
  const loadedBoth = [
    { id: ana, fullName: 'Ana Player', city: 'Aleppo', role: 'leader' },
    { id: bilal, fullName: 'Bilal Player', city: 'Aleppo', role: 'leader' },
  ] as unknown as LeaderProfile[];

  const withProfiles = computePlayerRanks(loadedBoth, body.results);
  const withNothingLoaded = computePlayerRanks([], body.results);

  assert.equal(withNothingLoaded.length, 2, 'both competitors are ranked with no profiles loaded at all');
  assert.deepEqual(
    withNothingLoaded.map(entry => [entry.profileId, entry.rating, entry.wins, entry.rank]),
    withProfiles.map(entry => [entry.profileId, entry.rating, entry.wins, entry.rank]),
    'rank, rating and record are identical regardless of what the viewer has loaded');

  // Names come from the match record when the profile is not loaded.
  assert.equal(withNothingLoaded.find(entry => entry.profileId === ana)?.name, 'Ana Player');
});

test('someone who has never played is not invented into the standings', async () => {
  const ana = await player('Ana');
  const bilal = await player('Bilal');
  const bystander = await player('Sara');
  await finishedGame(ana, bilal, 'w');

  const body = await (await fetch(`${base}/program/chess/results`, { headers: { cookie: await cookieFor(ana) } })).json();
  const profiles = [
    { id: ana, fullName: 'Ana Player' }, { id: bilal, fullName: 'Bilal Player' },
    { id: bystander, fullName: 'Sara Player' },
  ] as unknown as LeaderProfile[];

  const ranks = computePlayerRanks(profiles, body.results);
  assert.equal(ranks.length, 2);
  assert.equal(ranks.find(entry => entry.profileId === bystander), undefined,
    'a leaderboard lists competitors, not everyone who could have competed');
});
