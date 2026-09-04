import 'dotenv/config';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServerApp, type ServerApp } from './app';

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
 *
 * This file lives outside `api/` deliberately. Vercel's Node.js runtime does not bundle
 * a TypeScript function's relative imports the way `esbuild --bundle` does for
 * `server.ts` — it resolves them natively at runtime, which fails for the extensionless
 * specifiers this codebase uses everywhere (`moduleResolution: "bundler"` assumes a
 * bundler always sits in front). `npm run build` bundles this file with esbuild into
 * `api/index.js` — an ESM bundle, matching this project's `"type": "module"`; Vercel's
 * `functions` pattern matcher does not recognize a `.cjs` entrypoint, which is why this
 * is ESM rather than the CJS format `build/server.cjs` uses — so nothing is left for
 * Vercel's own resolver to get wrong.
 *
 * `api/index.js` IS committed, unlike `build/server.cjs` — Vercel's `functions` glob
 * in `vercel.json` is checked against the git checkout before the build command ever
 * runs, so the file has to already exist there or the deploy is rejected before it
 * starts. `npm run build:api` (part of `vercel.json`'s `buildCommand`) overwrites it
 * with a fresh bundle on every deploy, so a stale commit only matters if someone edits
 * this file and forgets to rerun the build before committing. Edit this file, not
 * `api/index.js` directly — regenerate it with `npm run build:api` instead.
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

  // `vercel.json` rewrites `/api/:path*` onto this function, and Vercel appends any
  // capture the destination does not itself consume to the query string. The real path
  // already arrives in `req.url`, so that parameter carries nothing — but several routes
  // parse `req.query` with a strict Zod schema, and a strict schema rejects the entire
  // request over it: `GET /api/profiles` answered `Unrecognized key: "path"`, which
  // surfaced as an error banner the moment a new participant's profile loaded.
  // Stripping it here keeps that platform detail out of every schema that would
  // otherwise have to tolerate a parameter no route of ours accepts.
  //
  // It has to be removed in two places. Rewriting the URL alone is not enough: the
  // Vercel runtime hands the handler a request that already carries its own parsed
  // `query`, and an own property shadows the getter Express would otherwise use to
  // parse `req.url` itself — so the stale parse, `path` included, is what every route
  // sees. Rewriting the URL still matters for anything that reads it directly, so both
  // are done rather than picking one and hoping.
  if (req.url) {
    const queryStart = req.url.indexOf('?');
    if (queryStart !== -1) {
      const params = new URLSearchParams(req.url.slice(queryStart + 1));
      if (params.has('path')) {
        params.delete('path');
        const remaining = params.toString();
        req.url = remaining
          ? `${req.url.slice(0, queryStart)}?${remaining}`
          : req.url.slice(0, queryStart);
      }
    }
  }

  const parsed = (req as IncomingMessage & { query?: unknown }).query;
  if (parsed && typeof parsed === 'object' && 'path' in parsed) {
    const { path: _injectedByRewrite, ...rest } = parsed as Record<string, unknown>;
    // Redefined rather than deleted: the property may be a getter that would simply
    // recompute the same value, and `delete` on an accessor leaves nothing behind for
    // Express to fall back to.
    Object.defineProperty(req, 'query', {
      value: rest, writable: true, enumerable: true, configurable: true,
    });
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
