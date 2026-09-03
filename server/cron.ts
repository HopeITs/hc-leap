import { timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * Gate for scheduled endpoints.
 *
 * The sweeps these protect are not read-only: one completes chess games and the other
 * deletes attachment rows and their blobs. A scheduled function on Vercel is an ordinary
 * public HTTPS route, so without this anyone who guesses the path can drive either of
 * them at will — the attachment sweep in particular is a deletion endpoint, and leaving
 * a deletion endpoint open because "only the scheduler knows the URL" is not a control.
 *
 * Vercel sends `Authorization: Bearer $CRON_SECRET` on every scheduled invocation when
 * that variable is set on the project. It is required rather than optional: an unset
 * secret means an open deletion endpoint, so this refuses instead of waving the request
 * through, which is the same fail-closed stance the rest of the startup checks take.
 *
 * The comparison is constant-time. A `===` here leaks the secret one byte at a time to
 * anyone willing to make enough requests.
 */
export function authorizeCron(req: IncomingMessage, res: ServerResponse): boolean {
  const deny = (status: number, message: string): false => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: message }));
    return false;
  };

  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    console.error(JSON.stringify({ event: 'cron.unconfigured' }));
    return deny(503, 'Scheduled tasks are not configured.');
  }

  const header = req.headers.authorization ?? '';
  const offered = header.startsWith('Bearer ') ? header.slice(7) : '';
  const expected = Buffer.from(secret);
  const candidate = Buffer.from(offered);
  // timingSafeEqual throws on a length mismatch, which would itself be a length oracle,
  // so compare against a same-length buffer and fold the length into the result.
  const padded = Buffer.alloc(expected.length);
  candidate.copy(padded, 0, 0, Math.min(candidate.length, expected.length));
  if (candidate.length !== expected.length || !timingSafeEqual(padded, expected)) {
    return deny(401, 'Not authorized.');
  }
  return true;
}
