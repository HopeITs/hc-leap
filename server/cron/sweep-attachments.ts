import 'dotenv/config';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { openDatabase, type Database } from '../database';
import { resolveBlobStore } from '../blobStore';
import { sweepUnboundAttachments } from '../program';
import { authorizeCron } from '../cron';

/**
 * Reclaims uploads that were never attached to a profile.
 *
 * The hourly timer inside `programRoutes` does this on a long-lived server. Serverless
 * has no timer that outlives a request, so without this every abandoned upload — a PDF
 * chosen and then not saved — would accumulate in the blob store permanently, billed
 * and never reclaimed.
 *
 * Runs daily rather than hourly: the rows it removes are already 24 hours old, so the
 * hourly cadence bought nothing, and a daily schedule stays inside Vercel's Hobby cron
 * allowance.
 *
 * This file lives outside `api/` and is bundled by esbuild into `api/cron/sweep-attachments.cjs`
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
    const removed = await sweepUnboundAttachments(db, resolveBlobStore());
    console.log(JSON.stringify({ event: 'cron.sweep_attachments', removed }));
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ removed }));
  } catch (error) {
    console.error(JSON.stringify({
      event: 'cron.sweep_attachments.failed',
      errorName: error instanceof Error ? error.name : 'UnknownError',
    }));
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'The sweep did not complete.' }));
  }
}
