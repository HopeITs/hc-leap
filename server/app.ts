import express from 'express';
import { readdir } from 'node:fs/promises';
import { securityHeaders, parseTrustProxy, findExposedSecrets } from './web';
import { openDatabase, type Database } from './database';
import { createApi } from './api';
import { resolveBlobStore } from './blobStore';
import { openCluster, type Cluster } from './cluster';
import { createChessStream, type ChessStream } from './chessStream';

/**
 * Everything both deployment shapes need, and nothing either one does not.
 *
 * This used to live inline in `server.ts`, which was correct while there was one way to
 * run the application: a long-lived process that binds a port. A serverless host binds
 * nothing, serves the client from its own CDN and freezes the process between requests,
 * so it needs the same configuration, database, cluster and API — and none of the
 * listening, shutdown or client-serving around them.
 *
 * Extracting it means the two entry points cannot drift. The alternative was a second
 * copy of the startup checks for Vercel, and a second copy is how one of them quietly
 * stops validating the origin or stops refusing an unsafe storage directory.
 */
export interface ServerApp {
  app: express.Express;
  db: Database;
  cluster: Cluster;
  chessStream: ChessStream;
  /** Releases the database, cluster and stream. Safe to call more than once. */
  close(): Promise<void>;
}

export interface ServerAppOptions {
  /**
   * Whether background timers may be started.
   *
   * False on a serverless host, where a timer created during a request is frozen with
   * the process the moment that request ends. There the sweeps run from scheduled
   * requests instead; see `sweepChessTimeouts` and `sweepUnboundAttachments`.
   */
  backgroundTasks?: boolean;
  /**
   * Whether the exposed-credential scan may only warn.
   *
   * Production refuses to start; development warns. Kept as an option rather than read
   * from NODE_ENV directly so the behaviour is visible at each call site.
   */
  production?: boolean;
}

/**
 * Validates configuration, opens every resource, and returns the assembled API.
 *
 * Deliberately fail-closed throughout, exactly as before: a missing database URL, an
 * unsafe storage directory, a non-HTTPS production origin, a boolean trust-proxy value
 * or an unreachable Redis each stop startup rather than degrade quietly. Migrations are
 * **not** run here — a serverless host would run them on every cold start, and a schema
 * change racing several concurrent cold starts is its own outage. `server.ts` still runs
 * them for local development; a deployed database is migrated deliberately.
 */
export async function createServerApp(options: ServerAppOptions = {}): Promise<ServerApp> {
  const production = options.production ?? process.env.NODE_ENV === 'production';
  const app = express();
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Rate limiting keys on req.ip, which is only the real client behind a proxy when the
  // exact hop count is configured. See parseTrustProxy for why `true` is not allowed.
  app.set('trust proxy', parseTrustProxy(process.env.APP_TRUST_PROXY));

  const origin = process.env.APP_ORIGIN || `http://localhost:${port}`;
  if (production && (!process.env.APP_ORIGIN || new URL(origin).protocol !== 'https:')) {
    throw new Error('Production APP_ORIGIN must be an explicit HTTPS origin.');
  }
  if (new URL(origin).origin !== origin) throw new Error('APP_ORIGIN must contain only scheme, host and port.');

  // Fails closed at startup rather than at the first upload. On a host with no durable
  // disk this resolves to the Vercel Blob adapter instead; see resolveBlobStore.
  const storage = resolveBlobStore();

  // This checkout sits inside a web document root, where .htaccess is the only thing
  // between a credential file and the network. Verify that at startup rather than trust
  // a config file the application never reads. On a deployed host the working directory
  // is not a document root, so this costs one readdir and finds nothing.
  const exposed = findExposedSecrets(process.cwd(), await readdir(process.cwd()));
  if (exposed.length) {
    const detail = `Credential files must not sit in a web document root: ${exposed.join(', ')}. Move them outside it.`;
    if (production) throw new Error(detail);
    console.warn(`WARNING: ${detail}`);
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required. There is no embedded database fallback.');
  const db = await openDatabase({ url: databaseUrl });

  let cluster: Cluster | undefined;
  let chessStream: ChessStream | undefined;
  try {
    // Rate limits and the chess event stream are shared state. Without REDIS_URL they are
    // process-local, which is correct for one instance and silently wrong for two, so the
    // mode is logged rather than assumed. Connecting fails loudly instead of falling back.
    cluster = await openCluster(process.env.REDIS_URL, origin);
    chessStream = createChessStream(cluster.shared ? cluster : undefined);
    // Do not accept traffic until Redis pub/sub is actually listening. Otherwise a move
    // during the startup window can commit successfully without reaching the other player.
    await chessStream.ready();
    console.log(JSON.stringify({ event: 'server.cluster', mode: cluster.describe() }));

    app.disable('x-powered-by');
    app.use(securityHeaders(production));
    app.use('/api', createApi(db, {
      production, origin, storage, cluster, chessStream,
      backgroundTasks: options.backgroundTasks,
    }));
  } catch (error) {
    chessStream?.close();
    await cluster?.close();
    await db.close();
    throw error;
  }

  let closing: Promise<void> | undefined;
  return {
    app, db, cluster, chessStream,
    close: () => closing ??= (async () => {
      chessStream.close();
      await cluster.close();
      await db.close();
    })(),
  };
}
