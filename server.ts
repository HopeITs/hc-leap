import 'dotenv/config';
import path from 'path';
import { productionWeb, portConflictMessage, resolveListenHosts, listenAll } from './server/web';
import { runMigrations } from './server/migrate';
import { createServerApp } from './server/app';

/**
 * The long-lived server: a process that binds a port, serves the client itself and
 * shuts down gracefully.
 *
 * Configuration, resources and the API now come from `createServerApp`, which the
 * serverless entry in `server/serverlessApp.ts` shares. What stays here is everything that only
 * makes sense for a process that outlives a request — client serving, listening,
 * timeouts and shutdown.
 */
async function startServer() {
  const production = process.env.NODE_ENV === 'production';
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required. There is no embedded database fallback.');
  // Development migrates on start for convenience; a deployed database is migrated
  // deliberately, with `npm run db:migrate`.
  if (!production || process.env.MIGRATE_ON_START === 'true') await runMigrations(databaseUrl);

  const server = await createServerApp({ production, backgroundTasks: true });
  const { app } = server;
  const closeResources = () => server.close();

  try {
    // Vite middleware for development
    if (!production) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      app.use(productionWeb(path.resolve('dist')));
    }
  } catch (error) {
    await closeResources();
    throw error;
  }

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

  for (const listener of bound.servers) {
    listener.requestTimeout = 30_000;
    listener.headersTimeout = 35_000;
    listener.keepAliveTimeout = 5_000;
    // A listener that dies after startup must not take the process down silently.
    listener.on('error', (error: NodeJS.ErrnoException) => {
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
    server.chessStream.close();
    // Every listener has to drain, not just the first, or the process lingers until the
    // forced-exit timer fires on a shutdown that was otherwise clean.
    let remaining = bound.servers.length;
    for (const listener of bound.servers) {
      listener.close(() => { if (--remaining === 0) void closeResources().finally(() => process.exit(0)); });
    }
    setTimeout(() => {
      for (const listener of bound.servers) listener.closeAllConnections();
      void closeResources().finally(() => process.exit(1));
    }, 15_000).unref();
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
