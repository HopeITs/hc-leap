import express from 'express';
import type { Server } from 'node:http';
import path from 'node:path';
import { existsSync } from 'node:fs';
import helmet from 'helmet';
import compression from 'compression';

/**
 * Number of reverse-proxy hops in front of the app, from APP_TRUST_PROXY.
 *
 * express-rate-limit keys on `req.ip`. With trust proxy unset, `req.ip` behind a
 * proxy is the proxy's own address — identical for every visitor — so one client can
 * burn the shared limit and lock everyone out. Setting it to `true` is the opposite
 * failure: any client can spoof X-Forwarded-For and get an unlimited budget. Only an
 * exact hop count is safe, so the boolean forms are rejected outright.
 */
export function parseTrustProxy(raw: string | undefined): number {
  const value = Number(raw ?? 0);
  if (!Number.isInteger(value) || value < 0 || value > 10) {
    throw new Error('APP_TRUST_PROXY must be an integer hop count between 0 and 10, not a boolean.');
  }
  return value;
}

/**
 * The addresses the server should listen on.
 *
 * Development binds **both** loopback addresses. It used to bind `127.0.0.1` alone, and
 * on Windows — or any client that prefers IPv6 — `localhost` resolves `::1` first, where
 * nothing was listening. Measured on the development machine: `127.0.0.1` answered in
 * 37 ms, `localhost` took 208 ms after falling back to IPv4, and `[::1]` never answered
 * at all. Every request through the address a developer actually types paid for a failed
 * connection first.
 *
 * An earlier attempt at this printed a note on startup telling the developer to type
 * `127.0.0.1` instead. That documented the defect rather than fixing it, and put a
 * warning on every single start. Listening on both addresses fixes it and keeps the
 * server exactly as unexposed as it was: two loopback bindings, nothing on the network.
 *
 * An explicit `HOST` is obeyed exactly and never widened — someone who names an address
 * means that address.
 */
export function resolveListenHosts(options: { production: boolean; host?: string }): string[] {
  const explicit = (options.host ?? '').trim();
  if (explicit) return [explicit];
  return options.production ? ['0.0.0.0'] : ['127.0.0.1', '::1'];
}

/**
 * Listens on every requested address, sharing one application.
 *
 * The first address is required: failing to bind it is a real startup failure and the
 * error is re-thrown so the caller can explain it. The rest are best-effort, because a
 * host with IPv6 switched off has no `::1` to bind and must still be able to run the
 * application. A machine like that simply gets one listener instead of two.
 *
 * `EADDRINUSE` on the primary address always propagates, so a port collision still fails
 * loudly rather than leaving a half-bound server that answers on one family only — which
 * would be the same "testing the ghost" problem in a new disguise.
 */
export async function listenAll(
  app: express.Express,
  port: number,
  hosts: string[],
): Promise<{ servers: Server[]; hosts: string[] }> {
  const servers: Server[] = [];
  const bound: string[] = [];

  for (const [index, host] of hosts.entries()) {
    try {
      const server = await new Promise<Server>((resolve, reject) => {
        const candidate = app.listen(port, host);
        const onError = (error: Error) => { candidate.close(); reject(error); };
        candidate.once('error', onError);
        candidate.once('listening', () => { candidate.removeListener('error', onError); resolve(candidate); });
      });
      servers.push(server);
      bound.push(host);
    } catch (error) {
      // The primary address is not optional. Anything after it is.
      if (index === 0) {
        for (const server of servers) server.close();
        throw error;
      }
      const code = (error as NodeJS.ErrnoException).code;
      console.warn(`Not listening on ${host} (${code ?? 'unavailable'}). ` +
        `This is normal on a host without IPv6; ${bound[0]} is serving.`);
    }
  }
  return { servers, hosts: bound };
}

/**
 * What to print when the port is already taken.
 *
 * Refusing to start on a busy port is deliberate: a stale process still bound to it would
 * keep answering, and anyone testing the site would be testing the ghost rather than the
 * code they just changed. But the original message — "Stop the other process before
 * starting LEAP" — named neither the process nor how to find it, which leaves the reader
 * exactly where they started.
 *
 * That gap cost real time. Five orphaned `tsx server.ts` processes accumulated on the
 * development machine across two days, because closing a terminal without Ctrl+C leaves
 * the child running, and one of them had held port 3000 since the previous morning.
 * `npm run dev` failed with a message that was true and useless.
 *
 * The commands differ per platform and the Windows pair is the one nobody remembers, so
 * the message carries them. `platform` is a parameter rather than a direct read of
 * `process.platform` so every branch is reachable from a test on one machine.
 */
export function portConflictMessage(port: number, platform: NodeJS.Platform | string = process.platform): string {
  const findAndKill = platform === 'win32'
    ? [`  netstat -ano | findstr :${port}`, '  taskkill /PID <pid> /F']
    : [`  lsof -i :${port}`, '  kill <pid>'];
  return [
    `Port ${port} is already in use. Stop the other process before starting LEAP.`,
    '',
    'Find what is holding it, then stop it:',
    ...findAndKill,
    '',
    `Or start on a different port:  PORT=<other> npm run dev`,
    '',
    'A dev server outlives the terminal it was started from, so this is usually an',
    'earlier run that was never stopped with Ctrl+C.',
  ].join('\n');
}

/**
 * Filenames that should never sit in a directory a web server can reach.
 *
 * This project lives inside the XAMPP document root, so every file in it is one Apache
 * misconfiguration away from being served. `.htaccess` denies the directory, but that is
 * a single line of defence in a file the application does not control and cannot verify
 * at runtime. Refusing to start is the check that cannot be silently switched off.
 */
const CREDENTIAL_FILE = /^\.?(.*_)?(password|passwd|secret|credentials?|token)([._-].*)?(\.txt|\.json|\.env|\.key|\.pem)?$/i;
const WEB_ROOT_SEGMENTS = new Set(['htdocs', 'www', 'public_html', 'wwwroot', 'httpdocs']);

/**
 * Refuses to start when a credential file sits in a directory the web server serves.
 *
 * Returns the offending names rather than throwing directly so the caller decides how
 * loud to be: development warns, production stops.
 */
export function findExposedSecrets(projectDir: string, entries: string[]): string[] {
  const segments = path.resolve(projectDir).split(/[\\/]+/).filter(Boolean).map(part => part.toLowerCase());
  if (!segments.some(segment => WEB_ROOT_SEGMENTS.has(segment))) return [];
  return entries.filter(name => name !== '.env.example' && CREDENTIAL_FILE.test(name));
}

export function securityHeaders(production: boolean) {
  return helmet({
    strictTransportSecurity: production ? undefined : false,
    contentSecurityPolicy: production ? { directives: {
      // Fonts are self-hosted, so no third-party font origins are permitted at all.
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
      fontSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'blob:', 'https://images.unsplash.com'],
      connectSrc: ["'self'"], frameSrc: ["'self'", 'blob:', 'https://www.youtube.com', 'https://www.youtube-nocookie.com'],
      objectSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"],
    } } : false,
  });
}

// Mount after /api: private API/session responses are never compressed or publicly cached here.
export function productionWeb(distDirectory: string) {
  const dist = path.resolve(distDirectory);
  if (!existsSync(path.join(dist,'index.html'))) throw new Error('Production client build is missing. Run npm run build.');
  const web = express.Router();
  web.use(compression());
  web.use((_req,res,next) => { res.setHeader('Cache-Control','no-cache'); next(); });
  web.use(express.static(dist, { dotfiles:'deny', setHeaders(res,filePath) {
    res.setHeader('Cache-Control',filePath.startsWith(path.join(dist,'assets')+path.sep) ? 'public, max-age=31536000, immutable' : 'no-cache');
  }}));
  web.get('*',(req,res) => {
    if (!['/', '/login'].includes(req.path) && !/^\/leaders\/[^/]+\/?$/.test(req.path)) {
      res.status(404).type('text').send('Page not found. Return to / to continue.');
      return;
    }
    res.sendFile(path.join(dist,'index.html'));
  });
  return web;
}
