import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

/**
 * Structured request logging with correlation ids.
 *
 * The API previously logged only `error.name` on failure. That is the right instinct —
 * payloads here contain national ID numbers, addresses and private evaluations, and none
 * of that belongs in a log file — but it left production incidents undiagnosable: a user
 * reporting "it said the operation could not be completed" gave no way to find the
 * matching server line.
 *
 * Every request now carries an id, which is echoed in the response header and in the
 * error body, so a screenshot is enough to locate the exact log entry. What is logged
 * stays deliberately narrow: method, path template, status, duration, actor id. Never
 * bodies, query values, headers or error messages, which can quote user input back.
 */

declare module 'express-serve-static-core' {
  interface Request {
    /** Correlates every log line for this request with the client's response. */
    requestId?: string;
    /** Set by route handlers once the session is resolved, for the completion line. */
    actorId?: string;
  }
}

export interface LogEntry {
  event: string;
  requestId: string;
  method: string;
  path: string;
  status?: number;
  durationMs?: number;
  actorId?: string;
  errorName?: string;
}

export type Logger = (entry: LogEntry) => void;

/** Emits one JSON object per line, which is what log collectors expect. */
export const defaultLogger: Logger = entry => {
  const line = JSON.stringify(entry);
  if (entry.event === 'request.failed') console.error(line); else console.log(line);
};

/**
 * Path with identifiers replaced by placeholders, so logs group by route rather than
 * scattering across one line per profile. Also keeps ids out of the log where they are
 * not needed; the actor is recorded separately and deliberately.
 */
export function routeTemplate(path: string): string {
  return path
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:id')
    .replace(/\/\d+/g, '/:n');
}

export function requestLogging(logger: Logger = defaultLogger) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Trusting a client-supplied id would let a caller poison or forge log correlation,
    // so one is always minted here.
    const requestId = randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    const started = process.hrtime.bigint();

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
      logger({
        event: res.statusCode >= 500 ? 'request.failed' : 'request.completed',
        requestId,
        method: req.method,
        path: routeTemplate(req.path),
        status: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
        actorId: req.actorId,
      });
    });
    next();
  };
}
