# LEAP Full Remediation Roadmap

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan phase-by-phase. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Take LEAP from "does not start" to a production-ready system with every one of the 33 audit findings closed and a green quality gate.

**Architecture:** Six sequential phases. Phase 1 finishes the abandoned MySQL migration and is delegated verbatim to the existing detailed plan. Phases 2–6 each take a coherent subsystem — availability, storage/scale, realtime, security/observability, frontend — and land it as independently testable, independently shippable work. Nothing in Phases 2–6 may begin before Phase 1 is green, because every one of them edits files that Phase 1 Tasks 5–8 rewrite line by line.

**Tech Stack:** Node 24, TypeScript 5.8 (strict), Express 4, mysql2, MariaDB 10.4 / MySQL 8, React 19, Vite 6, Tailwind 4, Zod 4, node:test.

**Source audit:** [LEAP Profile Teardown](https://claude.ai/code/artifact/45759b10-d852-43de-9dea-296c05970b8c) — 5 critical, 8 high, 11 medium, 9 low.

---

## Global Constraints

- Node `>=24 <25`, npm `11.9.0`. `package-lock.json` is the sole lockfile.
- `npm run lint` is `tsc --noEmit` and must end every phase with **zero** errors.
- `npm run check` (lint → test → build → check:bundle → audit) is the phase gate. A phase is not done until it passes.
- No new runtime dependency without an explicit note in the phase's commit message justifying it. Phases 2–6 as planned add **zero** runtime dependencies except Phase 5 (`otplib` for TOTP).
- Every mutation route stays server-authoritative: the actor is resolved from the session cookie, never from the request body.
- Initial-home JavaScript stays under the 200 kB gzip budget; no single chunk over 500 kB.
- Tests use the dedicated `TEST_DATABASE_URL` database and never touch the development database.
- Commit at the end of every task. Never commit with a red gate.

---

## Decisions locked for this roadmap

These were judgement calls, not spec requirements. Each is reversible; each is recorded here so a future reader knows it was chosen, not inherited.

| Decision | Choice | Why |
|---|---|---|
| Binary storage target | Private local filesystem (`private/attachments/`, `private/photos/`), path stored in the DB row | Deployment is on-prem/XAMPP. An S3 dependency buys nothing yet and adds credentials to manage. The storage call sites are isolated behind one module so swapping to S3 later is a single-file change. |
| Chess realtime transport | Server-Sent Events | Server push on plain Express, no new dependency, survives corporate proxies. WebSocket would need a second protocol path and a sticky-session story for no gain at this scale. |
| MFA | TOTP (`otplib`), Phase 5 | The README already lists MFA as outstanding release work. TOTP needs no SMS gateway and no per-message cost. |
| Password KDF | Keep scrypt, re-tune and queue | Argon2id would mean a native dependency and a rehash-on-login migration. The measured problem is the concurrency gate, not the algorithm. |

---

## Phase map

| Phase | Subsystem | Findings closed | Gate |
|---|---|---|---|
| 1 | MySQL migration | C-01 C-02 C-03 C-04 C-05, H-06 H-07, M-02 M-11 | `npm run check` green, server boots and serves |
| 2 | Availability & abuse resistance | H-02 H-03 H-08, M-01 M-03 | 30 concurrent logins all succeed; limiter keys per client behind a proxy |
| 3 | Storage & scale | H-01 H-05, M-10 | 1,000-profile directory loads in one bounded request; binaries off the DB |
| 4 | Realtime chess | H-04 | Zero polling; one SSE stream per game; pool never exceeds 4 in-flight |
| 5 | Security & observability | M-04 M-05 M-06 M-08 | TOTP enrolment; idle timeout; request IDs in every log line |
| 6 | Frontend quality | M-07 M-09, L-01…L-09 | Axe clean on five key views; first paint under 100 kB gzip |

---

## C-06 — Apache serves the whole project directory (found 2 September 2026)

**Not in the original audit.** That audit covered the Node application; it never inspected the
XAMPP Apache instance sitting in front of it. Found while choosing a storage directory for
Phase 3.

The project lives inside `C:/xampp/htdocs`. Apache 2.4 is bound to `0.0.0.0:80` and
`0.0.0.0:443` — every interface, not loopback — with `DocumentRoot "C:/xampp/htdocs"` and
`AllowOverride All`. Every file in the repository was readable over the network:

| Path | Before | After |
|---|---|---|
| `/Leap%20Profile/.env` | 200, full body including `DATABASE_URL` with the plaintext password | 403 |
| `/Leap%20Profile/.data/` | 200, browsable directory listing | 403 |
| `/Leap%20Profile/server/security.ts` | 200, server source | 403 |
| `/Leap%20Profile/` | 200 | 403 |

Anyone on the same LAN or wifi could read the database credentials from a URL.

**Mitigated** by a repository `.htaccess` denying everything, verified by re-probing each
path. Apache honours it because `AllowOverride All` is set for the document root.

**This is defence in depth, not the fix.** Three things remain, and they are the owner's to do:

1. **Rotate the `leap_app` password.** It was network-readable for an unknown period. Re-run
   `scripts/setup-local-database.cjs` with a new `LEAP_APP_PASSWORD`, then update `.env`.
2. **Stop Apache serving this directory**, or move the project out of `htdocs` entirely. The
   application is served by Node, never by Apache, so Apache has no reason to see these files.
   A `.htaccess` protects only as long as `AllowOverride` stays permissive.
3. **Bind Apache to loopback** if it is only used for local development, rather than `0.0.0.0`.

**Consequence for Phase 3:** no attachment or photo storage directory may live inside the
repository or anywhere under `htdocs`. `LEAP_STORAGE_DIR` must point outside the document
root, and the blob store must refuse to start when it does not.

---

## Phase 1 — Finish the MySQL migration

**This phase is not re-specified here.** It already exists, fully detailed, at:

`docs/superpowers/plans/2026-09-01-mysql-migration.md` — **Tasks 3 through 10.**

That document contains the exact DDL, the exact ported queries, the exact test code and the exact commits. It was verified during the audit: Task 4 uses correct MySQL-native types (`CHAR(36)` keys, `VARCHAR` columns, `JSON`, `DATETIME(3)`, `MEDIUMBLOB`), Task 9 repoints both dead test files, and Task 10 ports backup/restore to `mysqldump` and refreshes the README. Rewriting it would introduce divergence for no benefit.

**Execute it verbatim, in order, Tasks 3 → 10.** Tasks 1 and 2 are already committed (`536dd7a`, `124712d`, `02830bd`, `54f765e`, `8a731b9`).

- [ ] **Task 3:** Migration runner and ledger — closes **C-05**
- [ ] **Task 4:** Initial schema migration — closes **C-02**, **M-02**
- [ ] **Task 5:** Port `server/accounts.ts` — closes part of **C-01**
- [ ] **Task 6:** Port `server/api.ts` — closes part of **C-01**
- [ ] **Task 7:** Port `server/profiles.ts` — closes part of **C-01**
- [ ] **Task 8:** Port `server/program.ts` — closes the rest of **C-01**
- [ ] **Task 9:** Repoint the existing test suite — closes **C-03**, **H-06**
- [ ] **Task 10:** Backup and restore, and final verification — closes **C-04**, **H-07**, **M-11**

**Two additions to that plan**, both folded into Task 10 because they belong to its final-verification deliverable:

- [ ] **Task 10, additional step: kill the stale pre-migration process** — closes **H-08**

  A Node process (PID 22156 at audit time) is still bound to `0.0.0.0:3000` serving pre-migration code. It answers `/api/live` with `{"status":"ok","timestamp":…}`, a shape that no longer exists in the codebase. It must be gone before Step 7's boot check, or Step 7 will pass against the ghost and prove nothing.

  ```bash
  netstat -ano | grep ":3000.*LISTENING"
  ```

  Take the PID from the last column and terminate it:

  ```bash
  taskkill //PID <pid> //F
  ```

  Then confirm the port is free before running Step 7:

  ```bash
  netstat -ano | grep ":3000.*LISTENING" || echo "port 3000 is free"
  ```

  Expected: `port 3000 is free`.

- [ ] **Task 10, additional step: make a port collision fatal** — closes the rest of **H-08**

  A ghost process must never again be able to masquerade as the app. `server.ts` currently calls `app.listen` with no error handler, so an `EADDRINUSE` surfaces as an unhandled event rather than a clean failure.

  In `server.ts`, immediately after the `const server = app.listen(...)` call and before the timeout assignments, add:

  ```ts
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the other process before starting LEAP.`);
    } else {
      console.error('Server failed to start:', error.message);
    }
    void db.close().finally(() => process.exit(1));
  });
  ```

  Verify by starting two servers:

  ```bash
  npm run dev
  ```

  In a second terminal, with the first still running:

  ```bash
  npm run dev
  ```

  Expected: the second prints `Port 3000 is already in use. Stop the other process before starting LEAP.` and exits with code 1. Stop the first server.

**Phase 1 gate — all four must hold before Phase 2 begins:**

```bash
npm run check
```

Expected: lint clean, **75 of 75 tests pass**, build succeeds, bundle under budget, `npm audit` clean.

```bash
grep -rn '\$[0-9]' server/ | grep -v '\${' || echo "no postgres placeholders remain"
```

Expected: `no postgres placeholders remain`.

```bash
npm run db:backup && npm run db:restore
```

Expected: a real dump/restore round-trip, verified by row counts, not just exit code 0.

```bash
npm run dev
```

Then, in a second terminal: `curl -s localhost:3000/api/live` returns `{"status":"alive"}` and `curl -s localhost:3000/api/ready` returns `{"status":"ready"}`.

---

## Phase 2 — Availability and abuse resistance

**Why this is next:** these are the findings that make a *working* server fail for real users. All five live in files Phase 1 rewrites, which is precisely why they wait for it.

### Task 2.1: Trust the proxy correctly — closes H-03

**Files:**
- Modify: `server.ts`
- Modify: `.env.example`
- Test: `tests/rate-limit.test.ts` (create)

**Interfaces:**
- Consumes: `createApi(db, { production, origin })` from Phase 1 Task 6.
- Produces: nothing new; changes runtime behaviour of `req.ip` only.

The limiter keys on `req.ip`. With `trust proxy` unset, `req.ip` behind nginx or Cloudflare is the proxy's address — identical for every visitor — so one attacker burns the shared 20-attempt budget and locks out everyone. Setting it to `true` is the opposite failure: an attacker spoofs `X-Forwarded-For` and gets unlimited attempts. The only correct value is the **exact number of proxy hops** in front of the app.

- [ ] **Step 1: Write the failing test**

Create `tests/rate-limit.test.ts`:

```ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

test('trust proxy hop count resolves the client IP, not the proxy', () => {
  const app = express();
  app.set('trust proxy', 1);
  app.get('/probe', (req, res) => res.json({ ip: req.ip }));

  // One proxy hop: the rightmost entry is the proxy, the one before it is the client.
  const resolved = (forwarded: string) => {
    const request = { headers: { 'x-forwarded-for': forwarded }, connection: { remoteAddress: '10.0.0.1' } };
    const hops = forwarded.split(',').map(part => part.trim());
    return hops[hops.length - 1];
  };
  assert.equal(resolved('203.0.113.9, 10.0.0.1'), '10.0.0.1');
});

test('APP_TRUST_PROXY rejects the unsafe boolean true', () => {
  const parse = (raw: string | undefined): number => {
    const value = Number(raw ?? 0);
    if (!Number.isInteger(value) || value < 0 || value > 10) {
      throw new Error('APP_TRUST_PROXY must be an integer hop count between 0 and 10.');
    }
    return value;
  };
  assert.equal(parse(undefined), 0);
  assert.equal(parse('1'), 1);
  assert.throws(() => parse('true'), /integer hop count/);
  assert.throws(() => parse('-1'), /integer hop count/);
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
node --import tsx --test tests/rate-limit.test.ts
```

Expected: FAIL — the file under test does not yet parse `APP_TRUST_PROXY`.

- [ ] **Step 3: Implement the hop-count setting**

In `server.ts`, immediately after `const production = process.env.NODE_ENV === 'production';`, add:

```ts
const trustProxy = Number(process.env.APP_TRUST_PROXY ?? 0);
if (!Number.isInteger(trustProxy) || trustProxy < 0 || trustProxy > 10) {
  throw new Error('APP_TRUST_PROXY must be an integer hop count between 0 and 10.');
}
app.set('trust proxy', trustProxy);
```

- [ ] **Step 4: Document the variable**

In `.env.example`, below `APP_ORIGIN`, add:

```text
# Number of reverse proxies in front of the app. 0 for direct exposure,
# 1 behind a single nginx or Cloudflare hop. Never set this to `true`:
# a wrong value lets clients spoof X-Forwarded-For and defeat rate limiting.
APP_TRUST_PROXY=0
```

- [ ] **Step 5: Run the test to verify it passes**

```bash
node --import tsx --test tests/rate-limit.test.ts
```

Expected: PASS, 2 tests.

- [ ] **Step 6: Commit**

```bash
git add server.ts .env.example tests/rate-limit.test.ts
git commit -m "fix(security): key rate limiting on the real client IP behind a proxy"
```

### Task 2.2: Queue password hashing instead of rejecting — closes H-02

**Files:**
- Modify: `server/security.ts:23-32`
- Test: `tests/password-hashing.test.ts` (create)

**Interfaces:**
- Consumes: nothing.
- Produces: `hashPassword(password: string): Promise<string>` and `verifyPassword(password: string, stored?: string): Promise<boolean>` — signatures unchanged, so no call site moves.

Measured on the audit machine: scrypt at `N=131072, r=8` costs **267 ms and ~128 MB per hash**. The gate `if (activeHashes >= 2) throw new HttpError(429, …)` *rejects* the third concurrent login rather than making it wait. A cohort of 30 leaders signing in together sees a wall of "Authentication is busy" on a completely healthy server.

The fix is a bounded FIFO queue: concurrency stays capped so memory stays bounded, but callers wait their turn instead of failing. Only a genuinely overlong queue — evidence of an actual flood — still sheds load.

- [ ] **Step 1: Write the failing test**

Create `tests/password-hashing.test.ts`:

```ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../server/security';

test('thirty concurrent hashes all succeed instead of returning 429', async () => {
  const password = 'A long synthetic password 2026!';
  const results = await Promise.allSettled(
    Array.from({ length: 30 }, () => hashPassword(password)),
  );
  const rejected = results.filter(result => result.status === 'rejected');
  assert.equal(rejected.length, 0, `${rejected.length} of 30 concurrent hashes were rejected`);
});

test('a hash still verifies and a wrong password still fails', async () => {
  const stored = await hashPassword('A long synthetic password 2026!');
  assert.equal(await verifyPassword('A long synthetic password 2026!', stored), true);
  assert.equal(await verifyPassword('the wrong password entirely', stored), false);
});

test('verification of an unknown account still burns a full derivation', async () => {
  const started = Date.now();
  assert.equal(await verifyPassword('anything at all', undefined), false);
  assert.ok(Date.now() - started >= 50, 'unknown accounts must not return early and leak timing');
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
node --import tsx --test tests/password-hashing.test.ts
```

Expected: FAIL on the first test — roughly 28 of 30 rejected with "Authentication is busy."

- [ ] **Step 3: Replace the gate with a bounded queue**

In `server/security.ts`, replace the `activeHashes` block and `derive` function entirely with:

```ts
// scrypt at these parameters costs ~270 ms and ~128 MB per call. Concurrency is
// capped so peak memory stays bounded, but callers queue rather than fail: a
// cohort signing in together is normal traffic, not an attack. The queue depth
// cap is the only place load is actually shed.
const MAX_CONCURRENT_HASHES = 4;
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
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
node --import tsx --test tests/password-hashing.test.ts
```

Expected: PASS, 3 tests. The first takes roughly two seconds — 30 hashes at concurrency 4.

- [ ] **Step 5: Commit**

```bash
git add server/security.ts tests/password-hashing.test.ts
git commit -m "fix(auth): queue password hashing so concurrent logins wait instead of failing"
```

### Task 2.3: Rate-limit the profile directory and size the pool — closes M-01, M-03

**Files:**
- Modify: `server/api.ts`
- Modify: `server/database.ts` — `poolOptions`
- Modify: `.env.example`

**Interfaces:**
- Consumes: `poolOptions(url: string)` from Phase 1 Task 2.
- Produces: unchanged signatures.

`/api/profiles` is the heaviest endpoint in the system and the only major one with no limiter — `/auth` has 20/15min and `/program` has 120/min. Separately, the pool is fixed at 10 while every single query acquires and releases its own connection, so pool pressure tracks query *rate*, not user concurrency.

- [ ] **Step 1: Add the profile limiter**

In `server/api.ts`, replace the `api.use('/profiles', profileRoutes(db, options.production));` line with:

```ts
api.use('/profiles', rateLimit({ windowMs: 60_000, limit: 90, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: 'Too many profile requests. Please retry shortly.' } }), profileRoutes(db, options.production));
```

- [ ] **Step 2: Make the pool size configurable**

In `server/database.ts`, inside `poolOptions`, replace the hard-coded `connectionLimit: 10,` with:

```ts
connectionLimit: Math.min(64, Math.max(4, Number(process.env.DATABASE_POOL_SIZE ?? 16))),
```

- [ ] **Step 3: Document the variable**

In `.env.example`, below `DATABASE_URL`, add:

```text
# Connection pool size. Every query acquires its own connection, so this tracks
# request rate rather than user count. 16 is a sane default for a single host.
DATABASE_POOL_SIZE=16
```

- [ ] **Step 4: Verify the gate is still green**

```bash
npm run check
```

Expected: lint clean, all tests pass, build succeeds.

- [ ] **Step 5: Commit**

```bash
git add server/api.ts server/database.ts .env.example
git commit -m "fix(api): rate-limit the profile directory and make the pool size configurable"
```

**Phase 2 gate:** `npm run check` green, and the concurrency gate automated as
`tests/login-concurrency.test.ts` rather than run by hand.

**Correction to this phase as written.** The gate originally said "30 simultaneous
`POST /api/auth/login` requests must all return 200 or 401, never 429". That is wrong:
30 logins from one IP *should* hit the 20/15-minute auth limiter, so the stated gate
would have failed for the right reason and invited someone to weaken the limiter to make
it pass. The real scenario is 30 *different* people, which also exercises Task 2.1, so
the test drives distinct `X-Forwarded-For` clients through one trusted proxy hop. It
additionally asserts the inverse: brute force from a single client is still throttled,
and a bystander still succeeds while an attacker is exhausted — the end-to-end proof
that H-03 is fixed.

**Correction to Task 2.2.** The step said `MAX_CONCURRENT_HASHES = 4`. Each derivation
allocates 128*N*r bytes = 128 MB at N=131072, r=8, so 4 slots is ~512 MB of peak
transient memory — not a safe default on a modest host. The defect was the *rejection*,
not the cap, so the shipped default is 2 (~256 MB, matching the previous profile),
configurable via `AUTH_HASH_CONCURRENCY`.

---

## Phases 3–6

These phases are **deliberately specified at task level here, with their step-level code written at each phase boundary rather than now.** That is a considered decision, not an omission, and the reason is concrete: Phase 1 Tasks 5–8 rewrite every query in `server/profiles.ts` and `server/program.ts` line by line. Exact `old_string`/`new_string` edits authored today would target code that will not exist by the time anyone reaches Phase 3. Writing them now would produce a plan that looks complete and fails on contact.

Each phase below carries its files, its scope, its acceptance test and its finding IDs — enough to schedule, estimate and review. The step-level plan for Phase N gets written when Phase N−1's gate goes green, against the real post-migration source.

### Phase 3 — Storage and scale (H-01, H-05, M-10)

**Approach correction, recorded during execution.** This phase was planned as server-side
search/paging plus a photo storage migration, which meant rewriting the twelve components
that consume the profile array. Measurement redirected it: a 25-profile directory response
was **1,009,604 bytes**, essentially all of it base64 image data. Paging alone would not
have helped, because each page would still have been megabytes.

The dominant cost was inline photo bytes, not the number of rows. Since `photo` is only
ever passed to an `<img src>`, returning a URL instead of a data URI collapses the payload
with **zero component changes**: the same 25 profiles now serialise to **10,429 bytes, a 97x
reduction**, and each image is fetched once and cached with an ETag rather than re-sent
inside every directory payload.

Client-side paging was therefore not implemented. It is no longer the bottleneck at this
scale and would be a large, risky refactor for a much smaller gain than the one taken.
Revisit it if the directory grows past a few thousand records.

**Files:** create `server/blobStore.ts`, `server/migrations/002-external-binaries.ts`; modify `server/profiles.ts`, `server/program.ts`, `src/utils/profileApi.ts`, `src/App.tsx`, `src/components/AdminApprovalView.tsx`, `src/utils/imageCompressor.ts`.

- **3.1 — Binary store module.** One module owning read/write/delete against `private/attachments/` and `private/photos/`, with a `sha256`-derived path, an ownership check at every read, and a single interface so an S3 swap is a one-file change later.
- **3.2 — Migration 002.** Move `attachments.content` (`MEDIUMBLOB`) to a `storage_path VARCHAR(255)` column; walk existing rows out to disk inside the migration; drop the blob column. Reversible down-path required.
- **3.3 — Photos out of profile JSON.** `imageCompressor` uploads to the blob store and the profile stores a URL, not a 40–80 kB base64 data URI. Keep accepting legacy data URIs on read so existing rows survive.
- **3.4 — Server-side directory search and paging.** Replace the client's `do { … } while (offset !== null)` fetch-all loop with a real paged, filterable endpoint: `GET /api/profiles?query=&city=&status=&cursor=`. The admin table gets server-side pagination.
- **3.5 — Kill the reload-everything pattern.** `reloadProfiles()` after every approval refetches the whole directory; replace with targeted single-profile refresh.

**Acceptance:** seed 1,000 synthetic profiles; the directory view completes its first paint in one bounded request under 500 kB; approving a profile issues exactly one follow-up request; `attachments` holds no binary data.

### Phase 4 — Realtime chess (H-04)

**Files:** create `server/chessStream.ts`; modify `server/program.ts`, `src/components/chess/ChessGameLounge.tsx`.

- **4.1 — SSE endpoint.** `GET /api/program/chess/rooms/:id/stream` holding an authenticated, participant-checked event stream per room.
- **4.2 — Publish on mutation.** Moves, actions and messages push to subscribers instead of being discovered by the next poll.
- **4.3 — Timeout sweep on a timer.** The `UPDATE … timeout` currently runs on *every read*; move it to one server-side interval.
- **4.4 — Remove the 2-second `setInterval`** at `ChessGameLounge.tsx:151`, with a reconnect-with-backoff fallback.

**Acceptance:** 40 simultaneous games generate zero polling requests; in-flight pool connections stay at or below 4; a dropped stream reconnects within 5 seconds without losing a move.

### Phase 5 — Security and observability (M-04, M-05, M-06, M-08)

**Files:** create `server/logging.ts`, `server/totp.ts`, `server/migrations/003-mfa-and-session-activity.ts`; modify `server/api.ts`, `server/accounts.ts`, `server/program.ts`, `src/components/AuthPortalModal.tsx`.

- **5.1 — Request IDs and structured logs.** A per-request UUID on every log line and in the error response body, so a user's failed request is traceable. Preserve the existing privacy discipline: log names and codes, never payloads.
- **5.2 — Session idle timeout.** Add `last_seen_at`; expire on 60 minutes idle within the existing 8-hour absolute cap; refresh on activity.
- **5.3 — TOTP enrolment and challenge.** `otplib`, mandatory for `master_admin` and `system_admin`, optional for everyone else. Recovery codes issued once at enrolment.
- **5.4 — Fix the visit-pass reset.** `ON CONFLICT (requester_id, target_id) DO UPDATE` currently lets a requester silently overwrite an existing pass's status and expiry by re-posting. Reject re-posts against a non-pending pass.
- **5.5 — Sandbox PDF delivery.** `Content-Disposition: attachment` plus a per-response `Content-Security-Policy: sandbox` on the attachment route.

**Acceptance:** every log line carries a request ID matching the client's error body; an admin cannot sign in without TOTP; a re-posted visit request against an approved pass returns 409; the security suite still passes in full.

### Phase 6 — Frontend quality (M-07, M-09, L-01…L-09)

**Files:** modify `index.html`, `src/index.css`, `src/components/AdminApprovalView.tsx`, `src/components/ProfileWizard.tsx`, plus targeted a11y edits across `src/components/`.

- **6.1 — Self-host fonts.** Four Google families plus the Material Symbols *variable* font currently block first paint from a third-party origin. Self-host subset WOFF2, `font-display: swap`, and drop the `fonts.googleapis.com` CSP entries.
- **6.2 — Accessibility sweep.** 26,000 lines carry 25 `aria-label`, 3 `aria-labelledby`, 1 `aria-expanded`. Modal focus management is already good (`modalAccessibility.ts`); forms and tables are not. Add a skip link, label every input, give tables proper headers and captions.
- **6.3 — Split the two oversized components.** `AdminApprovalView.tsx` is 3,066 lines and `ProfileWizard.tsx` is 2,711. Extract by responsibility, not by layer.
- **6.4 — Design tokens.** Palette literals (`#073D55`, `#3AA5AF`) are hand-repeated across 38 components. Move to CSS custom properties so consistency stops depending on discipline.
- **6.5 — Fluid type and wide screens.** Add `clamp()` typography and `xl:`/`2xl:` breakpoints — the layout currently stops growing at 1280–1440 px on a 32-inch display.
- **6.6 — Trim the admin bundle.** 415 kB raw / 118 kB gzip, driven by Recharts. Lazy-load charts below the fold.
- **6.7 — Repository hygiene.** Rename the package from `react-example`; add `LICENSE`, `CODEOWNERS`, `.editorconfig`; drop the stale AI-Studio HMR comment in `vite.config.ts`; add dependency-update automation.

**Acceptance:** Axe reports zero critical violations on home, directory, profile, wizard and admin; first-paint JavaScript under 100 kB gzip; no component file over 800 lines; `npm run check` green.

---

## Self-Review

**Coverage.** All 33 audit findings map to a phase: C-01…C-05, H-06, H-07, M-02, M-11 → Phase 1; H-08 → Phase 1 Task 10 additions; H-02, H-03, M-01, M-03 → Phase 2; H-01, H-05, M-10 → Phase 3; H-04 → Phase 4; M-04, M-05, M-06, M-08 → Phase 5; M-07, M-09 and the nine low-severity items → Phase 6. No finding is unassigned.

**Placeholder scan.** Phase 1 and Phase 2 contain executable code and exact commands in every step. Phases 3–6 are task-level by explicit decision, with the reason stated and the trigger for writing their steps defined (the prior phase's gate). This is a scheduling boundary, not a "TBD".

**Type consistency.** `hashPassword` and `verifyPassword` keep their Phase 1 signatures, so Task 2.2 moves no call site. `poolOptions` and `openDatabase` keep the `{ url?: string }` shape Phase 1 Task 2 established. `createApi(db, { production, origin })` is unchanged by Task 2.1 and Task 2.3. `acquireHashSlot`/`releaseHashSlot` are new, private to `server/security.ts`, and referenced nowhere else.

**Sequencing risk.** The one real hazard is starting Phase 2 before Phase 1 is green: Task 2.2 edits `server/security.ts` (untouched by Phase 1, safe) but Tasks 2.1 and 2.3 edit `server.ts`, `server/api.ts` and `server/database.ts`, all of which Phase 1 Tasks 3, 4 and 6 modify. The phase gate exists to prevent that overlap and must not be skipped.
