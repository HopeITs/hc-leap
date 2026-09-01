import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Chess } from 'chess.js';
import { parseJson, type Database } from '../server/database';
import { openTestDatabase, truncateAll } from './helpers/database';

let db: Database;

async function seed() {
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'A', 'B', 'leader', 'Aleppo', 'Approved', false]);
  return id;
}

before(async () => { db = await openTestDatabase(); });
after(async () => { if (db) await db.close(); });
beforeEach(async () => { await truncateAll(db); });

test('an RSVP toggle stores a JSON array, never an escaped string', async () => {
  const author = await seed();
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'T', rsvps: [author] }), author, 'published']);
  await db.query(`UPDATE program_entries SET data=JSON_SET(data,'$.rsvps',JSON_EXTRACT(?,'$')),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?`,
    [JSON.stringify([]), id]);
  const { rows } = await db.query<{ data: unknown }>('SELECT data FROM program_entries WHERE id=?', [id]);
  const data = parseJson<{ rsvps: unknown }>(rows[0].data);
  assert.ok(Array.isArray(data.rsvps), 'rsvps must be a JSON array');
  assert.equal((data.rsvps as unknown[]).length, 0);
});

test('the entries visibility filter accepts a boolean manager flag', async () => {
  const author = await seed();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [randomUUID(), 'event', '{"title":"hidden"}', author, 'pending']);
  const asStranger = await db.query<{ id: string }>(
    `SELECT * FROM program_entries WHERE publication_status='published' OR author_id=? OR ?=TRUE ORDER BY created_at DESC LIMIT 500`,
    [randomUUID(), false]);
  assert.equal(asStranger.rows.length, 0);
  const asManager = await db.query<{ id: string }>(
    `SELECT * FROM program_entries WHERE publication_status='published' OR author_id=? OR ?=TRUE ORDER BY created_at DESC LIMIT 500`,
    [randomUUID(), true]);
  assert.equal(asManager.rows.length, 1);
});

test('the settings singleton upserts and increments its revision', async () => {
  await db.query('INSERT INTO site_settings(singleton_id,data) VALUES (1,?)', [JSON.stringify({ videoUrl: 'https://x.invalid' })]);
  await db.query('UPDATE site_settings SET data=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE singleton_id=1',
    [JSON.stringify({ videoUrl: 'https://y.invalid' })]);
  const { rows } = await db.query<{ data: unknown; revision: number }>('SELECT data,revision FROM site_settings WHERE singleton_id=1');
  assert.equal(parseJson<{ videoUrl: string }>(rows[0].data).videoUrl, 'https://y.invalid');
  assert.equal(rows[0].revision, 2);
});

test('the chess timeout sweep uses portable clock arithmetic', async () => {
  const white = await seed(); const black = await seed();
  const room = randomUUID();
  const chess = new Chess();
  await db.query(`INSERT INTO chess_rooms(id,white_id,black_id,time_control,pgn,fen,turn,white_remaining_ms,black_remaining_ms,last_move_at)
    VALUES (?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(3) - INTERVAL 90 SECOND)`,
    [room, white, black, '1m', '', chess.fen(), 'w', 60000, 60000]);
  await db.query(`UPDATE chess_rooms SET status='completed',winner=CASE turn WHEN 'w' THEN 'b' ELSE 'w' END,
    end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3)
    WHERE id=? AND status='active' AND last_move_at IS NOT NULL
      AND ((turn='w' AND white_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000)
        OR (turn='b' AND black_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000))`, [room]);
  const { rows } = await db.query<{ status: string; winner: string }>('SELECT status,winner FROM chess_rooms WHERE id=?', [room]);
  assert.deepEqual({ status: rows[0].status, winner: rows[0].winner }, { status: 'completed', winner: 'b' });
});

test('an unexpired clock is left running by the sweep', async () => {
  const white = await seed(); const black = await seed();
  const room = randomUUID();
  await db.query(`INSERT INTO chess_rooms(id,white_id,black_id,time_control,pgn,fen,turn,white_remaining_ms,black_remaining_ms,last_move_at)
    VALUES (?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(3) - INTERVAL 2 SECOND)`,
    [room, white, black, '10m', '', new Chess().fen(), 'w', 600000, 600000]);
  await db.query(`UPDATE chess_rooms SET status='completed' WHERE id=? AND status='active' AND last_move_at IS NOT NULL
      AND ((turn='w' AND white_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000)
        OR (turn='b' AND black_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000))`, [room]);
  const { rows } = await db.query<{ status: string }>('SELECT status FROM chess_rooms WHERE id=?', [room]);
  assert.equal(rows[0].status, 'active');
});

test('the unbound attachment sweep uses a portable interval', async () => {
  const owner = await seed();
  await db.query(`INSERT INTO attachments(id,owner_id,attachment_kind,original_name,media_type,size_bytes,sha256,content,bound,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(3) - INTERVAL 48 HOUR)`,
    [randomUUID(), owner, 'smart_goals', 'd.pdf', 'application/pdf', 100, 'a'.repeat(64), Buffer.from('%PDF-x'), false]);
  await db.query('DELETE FROM attachments WHERE bound=FALSE AND created_at<UTC_TIMESTAMP(3) - INTERVAL 24 HOUR');
  const { rows } = await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM attachments');
  assert.equal(Number(rows[0].n), 0);
});
