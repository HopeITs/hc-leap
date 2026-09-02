import express, { type Request, type Response, type NextFunction } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import type { Database } from './database';
import type { BlobStore } from './blobStore';
import { requestLogging, type Logger } from './logging';
import { createSession, findSession, registerAccount, sessionFor, type AccountRow } from './accounts';
import { cookieName, hashToken, HttpError, requestToken, verifyPassword } from './security';
import { profileRoutes } from './profiles';
import { programRoutes } from './program';

export function createApi(db: Database, options: { production: boolean; origin: string; storage: BlobStore; logger?: Logger }) {
  const api = express.Router();
  const cookieOptions = { httpOnly: true, secure: options.production, sameSite: 'strict' as const, path: '/', maxAge: 8 * 60 * 60 * 1000 };
  const setCookie = (res: Response, token: string) => res.cookie(cookieName(options.production), token, cookieOptions);
  const run = (operation: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => { void operation(req, res).catch(next); };

  api.use(requestLogging(options.logger));
  api.use((_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  api.use((req, _res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    // Browser callers must be same-origin JSON clients. No credentialed CORS is enabled.
    const attachmentPdf=req.path==='/program/attachments'&&req.method==='POST'&&req.is('application/pdf');
    if (req.headers.origin !== options.origin || req.get('X-Leap-Request') !== '1' || (!req.is('application/json')&&!attachmentPdf)) {
      return next(new HttpError(403, 'Request origin or content type is not allowed.'));
    }
    next();
  });
  api.use(express.json({ limit: '1mb', strict: true }));
  const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please retry later.' } });
  api.get('/live', (_req,res)=>res.json({status:'alive'}));
  api.get('/health', run(async (_req, res) => { await db.query('SELECT 1 FROM accounts LIMIT 1'); res.json({ status: 'ready' }); }));
  api.get('/ready', run(async (_req, res) => { await db.query('SELECT 1 FROM accounts LIMIT 1'); res.json({ status: 'ready' }); }));
  api.get('/auth/session', run(async (req, res) => { res.json({ session: await findSession(db, requestToken(req, options.production)) }); }));
  api.post('/auth/register', authLimit, run(async (req, res) => {
    const result = await registerAccount(db, req.body, requestToken(req, options.production));
    setCookie(res, result.token);
    res.status(201).json({ success: true, session: result.session, profile: result.profile });
  }));
  api.post('/auth/login', authLimit, run(async (req, res) => {
    const input = z.object({ identifier: z.string().trim().min(1).max(254).toLowerCase(), password: z.string().min(1).max(128) }).strict().parse(req.body);
    const { rows } = await db.query<AccountRow>('SELECT * FROM accounts WHERE email = ? OR username = ?',
      [input.identifier, input.identifier]);
    const account = rows[0];
    const valid = await verifyPassword(input.password, account?.password_hash);
    if (!valid || !account || account.status === 'Rejected') throw new HttpError(401, 'Invalid credentials or unavailable account.');
    const token = await db.transaction(tx => createSession(tx, account.id, requestToken(req, options.production)));
    setCookie(res, token);
    res.json({ success: true, session: sessionFor(account) });
  }));
  api.post('/auth/logout', run(async (req, res) => {
    const token = requestToken(req, options.production);
    if (token) await db.query('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
    res.clearCookie(cookieName(options.production), { httpOnly: true, secure: options.production, sameSite: 'strict', path: '/' });
    res.json({ success: true });
  }));
  // The directory is the heaviest endpoint in the system and was the only major one
  // with no limiter. The ceiling is generous enough for normal browsing and paging.
  api.use('/profiles', rateLimit({ windowMs: 60_000, limit: 90, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Too many profile requests. Please retry shortly.' } }), profileRoutes(db, options.production, options.storage));
  api.use('/program',rateLimit({windowMs:60_000,limit:120,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Too many program requests. Please retry shortly.'}}),programRoutes(db, options.production, options.storage));
  api.use((_req, _res, next) => next(new HttpError(404, 'API endpoint not found.')));
  api.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
    const requestId = req.requestId;
    if (error instanceof z.ZodError) return res.status(400).json({ error: 'Invalid request.', requestId, fields: error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message })) });
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message, requestId });
    const status = (error as { status?: number })?.status;
    if (status === 413 || status === 400) return res.status(status).json({ error: status === 413 ? 'Request is too large.' : 'Invalid JSON.', requestId });
    // The name only: messages can quote user input, and this data is sensitive. The
    // request id is what makes the line findable without logging any of it.
    (options.logger ?? (entry => console.error(JSON.stringify(entry))))({
      event: 'request.error', requestId: requestId ?? 'unknown', method: req.method,
      path: req.path, errorName: error instanceof Error ? error.name : 'UnknownError',
    });
    res.status(500).json({ error: 'The operation could not be completed. Your changes were not saved.', requestId });
  });
  return api;
}
