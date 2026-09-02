import express from 'express';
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
    if (req.path !== '/' && !/^\/leaders\/[^/]+\/?$/.test(req.path)) {
      res.status(404).type('text').send('Page not found. Return to / to continue.');
      return;
    }
    res.sendFile(path.join(dist,'index.html'));
  });
  return web;
}
