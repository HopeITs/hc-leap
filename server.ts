import 'dotenv/config';
import express from 'express';
import path from 'path';
import { readdir } from 'node:fs/promises';
import { securityHeaders, productionWeb, parseTrustProxy, findExposedSecrets } from './server/web';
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

  const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1');
  const server = app.listen(PORT, host, () => {
    // The bound address, not just the port. In development this binds to 127.0.0.1 only,
    // and an IPv6-preferring client asked for `localhost` resolves ::1 first, fails, and
    // falls back — measured at 209 ms per request against 1.8 ms on the same endpoint via
    // 127.0.0.1. Nothing is wrong with the server, but anyone timing it through
    // `localhost` concludes otherwise, so it prints the address that is actually listening
    // (finding L-10). The bind itself stays narrow: widening it to reach ::1 as well would
    // put a development server on every interface.
    console.log(`Server running on http://${host === '0.0.0.0' ? 'localhost' : host}:${PORT}`);
    if (!production && host === '127.0.0.1') {
      console.log('Use http://127.0.0.1:%d — "localhost" may resolve to ::1 first and add a connection-retry delay.', PORT);
    }
  });
  let resourceClose: Promise<void> | undefined;
  const closeResources = () => resourceClose ??= (async () => {
    chessStream?.close();
    await cluster?.close();
    await db.close();
  })();
  // A port collision must fail loudly: a stale process left bound to this port would
  // otherwise keep answering, and anyone testing the site would be testing the ghost.
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the other process before starting LEAP.`);
    } else {
      console.error('Server failed to start:', error.message);
    }
    void closeResources().finally(() => process.exit(1));
  });
  server.requestTimeout=30_000;
  server.headersTimeout=35_000;
  server.keepAliveTimeout=5_000;
  let shuttingDown=false;
  const shutdown = () => {
    if(shuttingDown)return;shuttingDown=true;
    // End SSE responses before draining HTTP; otherwise those intentionally long-lived
    // connections force every graceful shutdown into the 15-second timeout.
    chessStream?.close();
    server.close(() => { void closeResources().finally(() => process.exit(0)); });
    setTimeout(()=>{server.closeAllConnections();void closeResources().finally(()=>process.exit(1));},15_000).unref();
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
