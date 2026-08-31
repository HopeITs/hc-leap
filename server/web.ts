import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import helmet from 'helmet';
import compression from 'compression';

export function securityHeaders(production: boolean) {
  return helmet({
    strictTransportSecurity: production ? undefined : false,
    contentSecurityPolicy: production ? { directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:', 'blob:', 'https://images.unsplash.com'],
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
