import 'dotenv/config';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServerApp, type ServerApp } from '../server/app';

/**
 * The serverless entry point.
 *
 * Vercel has no long-lived process to bind a port, so this exports a request handler
 * rather than starting a server. Everything else — configuration validation, the
 * database, the cluster, the API — comes from `createServerApp`, the same builder
 * `server.ts` uses, so the two deployments cannot drift apart.
 *
 * Two things differ deliberately:
 *
 *  - `backgroundTasks: false`. A `setInterval` created while handling a request is
 *    frozen with the process the instant that request finishes, so it would never fire.
 *    The chess timeout and attachment sweeps run from scheduled requests instead; see
 *    `api/cron/`.
 *  - No client serving. Vercel serves `dist/` from its own CDN, so `productionWeb` has
 *    nothing to do here. The security headers it would have set on those responses are
 *    declared in `vercel.json` instead — see the note there, because losing them is the
 *    easy mistake in this arrangement.
 *
 * Migrations are not run. Several cold starts racing the same schema change is its own
 * outage; a deployed database is migrated deliberately with `npm run db:migrate`.
 */

/**
 * Held across warm invocations so the database pool, the Redis connection and the
 * configuration checks are paid for once per instance rather than once per request.
 *
 * A rejected promise is cleared rather than cached: a transient failure to reach the
 * database at cold start would otherwise poison this instance for its entire lifetime,
 * returning the same stale error to every later request that landed on it.
 */
let cached: Promise<ServerApp> | undefined;

function boot(): Promise<ServerApp> {
  return cached ??= createServerApp({ production: true, backgroundTasks: false })
    .catch(error => { cached = undefined; throw error; });
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  // The API router is mounted at `/api`, and whether a platform rewrite preserves that
  // prefix on the way in is not something to depend on. Restoring it when it is missing
  // costs nothing and makes the handler correct under either behaviour — the failure it
  // avoids is every route 404ing with no clue as to why.
  if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }

  let app: ServerApp;
  try {
    app = await boot();
  } catch (error) {
    // Startup validation is fail-closed by design, so this is a misconfigured
    // deployment rather than a bad request. Say so without echoing the reason, which
    // can quote configuration back at the caller.
    console.error(JSON.stringify({
      event: 'serverless.boot_failed',
      errorName: error instanceof Error ? error.name : 'UnknownError',
      message: error instanceof Error ? error.message : String(error),
    }));
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'The service is not available. Please try again shortly.' }));
    return;
  }

  (app.app as unknown as (request: IncomingMessage, response: ServerResponse) => void)(req, res);
}
