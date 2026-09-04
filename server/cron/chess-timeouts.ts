import 'dotenv/config';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { openDatabase, type Database } from '../database';
import { sweepChessTimeouts } from '../program';
import { authorizeCron } from '../cron';

/**
 * Completes games whose clock ran out, on a schedule.
 *
 * On a long-lived server this is a five-second timer inside `programRoutes`. A
 * serverless host freezes the process between requests, so that timer never fires and
 * a player who runs out of time and walks away would leave the game marked active
 * forever. Vercel Cron calls this instead.
 *
 * **This is a real degradation, and it is worth being plain about it.** A per-minute
 * schedule (Pro and above) settles an expired clock up to a minute late, against five
 * seconds on a long-lived host. A Hobby project cannot use a per-minute schedule at
 * all — Vercel rejects any cron expression that would run more than once a day — so
 * `vercel.json` schedules this once daily there, and an abandoned game's clock can sit
 * unsettled for most of a day before this runs. The per-move check in
 * `POST /chess/rooms/:id/moves` is unaffected either way and still settles a timeout
 * the instant either player tries to move, so the delay is only visible in a game both
 * players have actually abandoned, not one either is still playing.
 *
 * This file lives outside `api/` and is bundled by esbuild into `api/cron/chess-timeouts.cjs`
 * at build time — see the note in `server/serverlessApp.ts` for why.
 */
let cached: Promise<Database> | undefined;
const database = (url: string) =>
  cached ??= openDatabase({ url }).catch(error => { cached = undefined; throw error; });

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!authorizeCron(req, res)) return;

  const url = process.env.DATABASE_URL;
  if (!url) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'DATABASE_URL is not configured.' }));
    return;
  }

  try {
    const db = await database(url);
    // No push callback. This instance holds no subscribers of its own, and the players'
    // browsers reconnect their event stream on a short retry — the stream route sends
    // the current position on every connect, so a completed game surfaces there.
    const completed = await sweepChessTimeouts(db);
    console.log(JSON.stringify({ event: 'cron.chess_timeouts', completed }));
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ completed }));
  } catch (error) {
    console.error(JSON.stringify({
      event: 'cron.chess_timeouts.failed',
      errorName: error instanceof Error ? error.name : 'UnknownError',
    }));
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'The sweep did not complete.' }));
  }
}
