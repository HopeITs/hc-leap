import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { AuthSession } from '../src/types/auth';
import type { Request } from 'express';

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const citySchema = z.enum(['Aleppo', 'Damascus', 'Homs', 'Lattakia', 'Tartus', 'Hama', 'Al-Hasakah', 'Syria']);

/**
 * The one password rule, shared by registration and recovery.
 *
 * It lived inline in `registrationSchema`, which was fine while registration was the only
 * way a password could be set. Account recovery is a second way in (finding L-02), and a
 * recovery path with its own weaker rule is a hole in this one — so both parse the same
 * schema and the minimum cannot drift between them.
 */
export const passwordSchema = z.string().min(15).max(128)
  .refine(value => value.trim().length >= 15, 'Use at least 15 non-padding characters.');

export const registrationSchema = z.object({
  name: z.string().trim().min(1).max(80), surname: z.string().trim().min(1).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,40}$/),
  email: z.email().trim().toLowerCase().max(254),
  password: passwordSchema,
  role: z.enum(['leader', 'trainer', 'volunteer', 'guest']),
  city: citySchema,
  gender: z.enum(['Male', 'Female']).optional(),
  mobileWhatsapp: z.string().trim().max(40).optional(),
}).strict();

// Node's maintained scrypt implementation. At these parameters a derivation costs
// roughly 270 ms and 128 MB, so concurrency stays capped to bound peak memory — but
// callers queue rather than fail. A cohort signing in together is normal traffic, not
// an attack, and the previous `>= 2 throw 429` gate turned it into a wall of errors on
// a completely healthy server. Load is shed only at the queue-depth cap, which takes a
// genuine flood to reach.
// Each derivation allocates 128*N*r bytes = 128 MB at these parameters, so the cap is a
// memory budget: 2 slots is ~256 MB peak transient, 4 is ~512 MB. The default preserves
// the memory profile this server already had; raise it only on a host with headroom to
// spare, and remember it multiplies against everything else resident.
const MAX_CONCURRENT_HASHES = Math.min(8, Math.max(1, Number(process.env.AUTH_HASH_CONCURRENCY ?? 2)));
const MAX_QUEUE_DEPTH = 120;
let activeHashes = 0;
const waiting: Array<() => void> = [];

async function acquireHashSlot(): Promise<void> {
  if (activeHashes < MAX_CONCURRENT_HASHES) { activeHashes++; return; }
  if (waiting.length >= MAX_QUEUE_DEPTH) {
    throw new HttpError(429, 'Authentication is busy. Please retry shortly.');
  }
  await new Promise<void>(resolve => waiting.push(resolve));
  activeHashes++;
}

function releaseHashSlot(): void {
  activeHashes--;
  waiting.shift()?.();
}

async function derive(password: string, salt: string): Promise<Buffer> {
  await acquireHashSlot();
  try {
    return await new Promise<Buffer>((resolve, reject) => {
      scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 }, (error, key) => error ? reject(error) : resolve(key));
    });
  } finally { releaseHashSlot(); }
}
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(24).toString('hex');
  return `scrypt-v1$${salt}$${(await derive(password, salt)).toString('hex')}`;
}
export async function verifyPassword(password: string, stored?: string): Promise<boolean> {
  const [version, salt, key] = (stored ?? '').split('$');
  const valid = version === 'scrypt-v1' && /^[a-f0-9]{48}$/.test(salt ?? '') && /^[a-f0-9]{128}$/.test(key ?? '');
  const candidate = await derive(password, valid ? salt : '000000000000000000000000000000000000000000000000');
  return valid && timingSafeEqual(candidate, Buffer.from(key, 'hex'));
}
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const cookieName = (production: boolean) => production ? '__Host-leap_session' : 'leap_session_dev';
export function requestToken(req: Request, production: boolean): string | undefined {
  const name = cookieName(production);
  const pair = (req.headers.cookie ?? '').split(';').map(part => part.trim()).find(part => part.startsWith(`${name}=`));
  const token = pair?.slice(name.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : undefined;
}
export function isManager(actor: AuthSession, targetCity: string): boolean {
  return actor.status === 'Approved' && (actor.role === 'master_admin' || (actor.role === 'system_admin' && !!actor.city && actor.city === targetCity));
}
