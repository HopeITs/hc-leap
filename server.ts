import 'dotenv/config';
import express from 'express';
import path from 'path';
import { readdir } from 'node:fs/promises';
import { securityHeaders, productionWeb, parseTrustProxy, findExposedSecrets, portConflictMessage, resolveListenHosts, listenAll } from './server/web';
import { openDatabase } from './server/database';
import { runMigrations } from './server/migrate';
import { createApi } from './server/api';
import { resolveStorageDir, createBlobStore } from './server/blobStore';
import { openCluster } from './server/cluster';
import { createChessStream, type ChessStream } from './server/chessStream';

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  const production = process.env.NODE_ENV === 'production';
  // Rate limiting keys on req.ip, which is only the real client behind a proxy when the
  // exact hop count is configured. See parseTrustProxy for why `true` is not allowed.
  app.set('trust proxy', parseTrustProxy(process.env.APP_TRUST_PROXY));
  const origin = process.env.APP_ORIGIN || `http://localhost:${PORT}`;
  if (production && (!process.env.APP_ORIGIN || new URL(origin).protocol !== 'https:')) {
    throw new Error('Production APP_ORIGIN must be an explicit HTTPS origin.');
  }
  if (new URL(origin).origin !== origin) throw new Error('APP_ORIGIN must contain only scheme, host and port.');
  // Fails closed at startup rather than at the first upload, and refuses any directory
  // inside a web document root — see finding C-06.
  const storage = createBlobStore(resolveStorageDir(process.env.LEAP_STORAGE_DIR));
  // This checkout sits inside a web document root, where .htaccess is the only thing
  // between a credential file and the network. Verify that at startup rather than trust
  // a config file the application never reads.
  const exposed = findExposedSecrets(process.cwd(), await readdir(process.cwd()));
  if (exposed.length) {
    const detail = `Credential files must not sit in a web document root: ${exposed.join(', ')}. Move them outside it.`;
    if (production) throw new Error(detail);
    console.warn(`WARNING: ${detail}`);
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required. There is no embedded database fallback.');
  if (!production || process.env.MIGRATE_ON_START === 'true') await runMigrations(databaseUrl);
  const db = await openDatabase({ url: databaseUrl });
  let cluster: Awaited<ReturnType<typeof openCluster>> | undefined;
  let chessStream: ChessStream | undefined;
  try {
    // Rate limits and the chess event stream are shared state. Without REDIS_URL they are
    // process-local, which is correct for one instance and silently wrong for two, so the
    // mode is logged rather than assumed. Connecting fails loudly instead of falling back:
    // a deployment that thinks it is clustered and is not has limits multiplied by the
    // instance count and boards that freeze for whichever player landed elsewhere.
    cluster = await openCluster(process.env.REDIS_URL, origin);
    chessStream = createChessStream(cluster.shared ? cluster : undefined);
    // Do not accept traffic until Redis pub/sub is actually listening. Otherwise a move
    // during the startup window can commit successfully without reaching the other player.
    await chessStream.ready();
    console.log(JSON.stringify({ event: 'server.cluster', mode: cluster.describe() }));
    app.disable('x-powered-by');
    app.use(securityHeaders(production));
    app.use('/api', createApi(db, { production, origin, storage, cluster, chessStream }));

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(productionWeb(path.resolve('dist')));
  }

  let resourceClose: Promise<void> | undefined;
  const closeResources = () => resourceClose ??= (async () => {
    chessStream?.close();
    await cluster?.close();
    await db.close();
  })();

  // Development listens on 127.0.0.1 *and* ::1, so `http://localhost:3000` — the address
  // everybody actually types — works directly. Binding only 127.0.0.1 meant an
  // IPv6-preferring browser tried ::1 first, got nothing, and fell back: measured at
  // 208 ms through `localhost` against 37 ms through 127.0.0.1. Both are loopback, so the
  // server is no more exposed than it was. Production binds 0.0.0.0 behind its proxy.
  const hosts = resolveListenHosts({ production, host: process.env.HOST });
  let bound: Awaited<ReturnType<typeof listenAll>>;
  try {
    bound = await listenAll(app, PORT, hosts);
  } catch (error) {
    // A port collision must fail loudly: a stale process left bound to this port would
    // otherwise keep answering, and anyone testing the site would be testing the ghost.
    const failure = error as NodeJS.ErrnoException;
    console.error(failure.code === 'EADDRINUSE'
      ? portConflictMessage(PORT)
      : `Server failed to start: ${failure.message}`);
    await closeResources();
    process.exit(1);
  }

  for (const server of bound.servers) {
    server.requestTimeout = 30_000;
    server.headersTimeout = 35_000;
    server.keepAliveTimeout = 5_000;
    // A listener that dies after startup must not take the process down silently.
    server.on('error', (error: NodeJS.ErrnoException) => {
      console.error('Server error:', error.message);
    });
  }

  // `localhost` is printed because it now genuinely works — that is the whole point of
  // binding both loopback addresses. The addresses themselves are listed underneath so a
  // host that could not bind ::1 shows that plainly rather than leaving it to be guessed.
  console.log(`Server running on http://localhost:${PORT}`);
  if (!production) console.log(`Listening on ${bound.hosts.join(' and ')}.`);

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return; shuttingDown = true;
    // End SSE responses before draining HTTP; otherwise those intentionally long-lived
    // connections force every graceful shutdown into the 15-second timeout.
    chessStream?.close();
    // Every listener has to drain, not just the first, or the process lingers until the
    // forced-exit timer fires on a shutdown that was otherwise clean.
    let remaining = bound.servers.length;
    for (const server of bound.servers) {
      server.close(() => { if (--remaining === 0) void closeResources().finally(() => process.exit(0)); });
    }
    setTimeout(() => {
      for (const server of bound.servers) server.closeAllConnections();
      void closeResources().finally(() => process.exit(1));
    }, 15_000).unref();
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  } catch (error) {
    chessStream?.close();
    await cluster?.close();
    await db.close();
    throw error;
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
