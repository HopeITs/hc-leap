# Deploying LEAP Profiles to Vercel

A **temporary tryout** deployment. This document is deliberately explicit about what does
not survive the move, because the honest answer is "most of it does, and three things
don't". For the permanent deployment on your own server, use
[`deployment.md`](deployment.md) and the artefacts in [`deploy/`](../deploy) instead —
nothing here replaces them, and nothing here has to be undone to go back.

## What changed in the code

Everything added for Vercel is additive and switched on by an environment variable, so
`npm run dev` and a long-lived server deployment behave exactly as they did before.

| File | What it is |
| --- | --- |
| `server/app.ts` | Configuration, database, cluster and API assembly, shared by both entry points so they cannot drift |
| `server.ts` | Now sources the app from `server/app.ts`; still owns listening, client serving and shutdown |
| `api/index.ts` | The serverless handler. No listening, no client serving, no background timers |
| `api/cron/*.ts` | The two sweeps that a serverless host has no timer to run |
| `server/cron.ts` | Constant-time bearer check protecting those scheduled endpoints |
| `server/blobStore.ts` | Adds a Vercel Blob adapter alongside the disk store, chosen by `BLOB_READ_WRITE_TOKEN` |
| `server/database.ts` | Adds `DATABASE_CA_CERT`, so a managed database's TLS can be verified rather than disabled |
| `vercel.json` | Build, routing, function sizing, cron schedules and the security headers Express no longer sets |

## What degrades, and why

Read this before deciding the tryout is representative.

**1. Chess clocks settle late.** On a long-lived server a five-second timer completes any
game whose clock ran out. A serverless process is frozen between requests, so that timer
never fires; `api/cron/chess-timeouts.ts` runs it on a schedule instead. Vercel's cron
floor is **once per day on Hobby** and **once per minute on Pro** — and a per-minute
expression *fails deployment* on Hobby, which is why the committed schedule is hourly-safe
and documented below. The per-move check is unaffected: a timeout still settles instantly
the moment either player tries to move. The delay is only visible in a game both players
have abandoned.

**2. The chess event stream reconnects constantly.** A function has a maximum duration, so
a Server-Sent Events connection is cut and re-established rather than held open. The client
handles this already — `EventSource` retries after 3 s and the stream route sends the
current position on every connect — so the board stays correct; it is simply chattier and
burns more compute than a held connection.

**3. Redis is required, not optional.** On one long-lived process the rate limiters and the
chess relay work in memory. On Vercel, two players are routinely on different instances,
and without a shared relay neither sees the other's moves — the game is correct in the
database and frozen on both screens. `REDIS_URL` is what makes chess work at all here.
The same applies to rate limits: without Redis every ceiling is multiplied by the number
of live instances.

**4. Uploads are capped at 4 MB rather than 5 MB.** Vercel rejects a request body over
4.5 MB at the edge, before any application code runs. `MAX_ATTACHMENT_BYTES` lowers the
application's own ceiling below that so the refusal comes from the app and explains itself,
instead of an opaque platform error.

Everything else — sign-in, profiles, the wizard, approvals, the calendar, initiatives,
visit passes, photo and PDF upload and download, Arabic and RTL — ports unchanged.

## Before you start

Three services. All have a free tier; none needs a card.

| Service | Purpose | Why this one |
| --- | --- | --- |
| **Aiven for MySQL** | The database | Real MySQL 8, not a compatibility layer. The schema uses foreign keys, CHECK constraints, a stored generated column over JSON, `SELECT … FOR UPDATE` and per-connection `SET SESSION sql_mode` — all of which the 361 tests assume |
| **Vercel Blob** | Profile photos and PDFs | Serverless has no durable disk. Attached from the Vercel dashboard, which injects the token automatically |
| **Upstash Redis** | Rate limits and the chess relay | See point 3 above |

Note two Aiven free-tier limits: **1 GB of storage** (fine — photos and PDFs live in Blob,
so the database holds only text), and **free services are powered off after prolonged
inactivity**, so the first request after a quiet spell may be slow.

## Step 1 — Database

1. Create an **Aiven for MySQL** free service. Note the **Service URI** and download the
   project's **CA certificate** (`ca.pem`).
2. Base64-encode the certificate so it survives being pasted into a dashboard field —
   dashboard editors mangle PEM newlines, and the resulting failure is opaque:

```bash
node -e "console.log(require('fs').readFileSync('ca.pem','utf8').toString('base64'))"
```

Keep both values for step 4.

## Step 2 — Run the migrations

Migrations do **not** run on deploy. Several cold starts racing the same schema change is
its own outage, so a deployed database is migrated deliberately, from your machine.

In PowerShell, from the project root — the shell values take precedence over `.env`:

```bash
$env:DATABASE_URL="mysql://avnadmin:PASSWORD@HOST:PORT/defaultdb"; $env:DATABASE_CA_CERT="PASTE_BASE64_CA"; npm run db:migrate
```

Then confirm:

```bash
$env:DATABASE_URL="mysql://avnadmin:PASSWORD@HOST:PORT/defaultdb"; $env:DATABASE_CA_CERT="PASTE_BASE64_CA"; npm run db:migrate:status
```

## Step 3 — Create the programme owner

Once only. The command refuses if a `master_admin` already exists.

```bash
$env:DATABASE_URL="mysql://avnadmin:PASSWORD@HOST:PORT/defaultdb"; $env:DATABASE_CA_CERT="PASTE_BASE64_CA"; $env:LEAP_ADMIN_EMAIL="you@example.com"; $env:LEAP_ADMIN_USERNAME="owner"; $env:LEAP_ADMIN_PASSWORD="a-long-passphrase-of-at-least-fifteen-characters"; npm run admin:create
```

Close the terminal afterwards so the password does not sit in shell history.

## Step 4 — Create the Vercel project

Your `origin` remote is GitLab, which Vercel connects to natively — no GitHub needed.

1. **Add New → Project**, connect the GitLab repository, pick the branch you want live.
2. Framework preset: **Other**. Leave build command and output directory alone —
   `vercel.json` sets them (`vite build` → `dist`).
3. Node.js version: **24.x** (the default for new projects, and what `engines` requires).
4. Before the first deploy, go to **Storage** and attach:
   - a **Blob** store — this injects `BLOB_READ_WRITE_TOKEN` for you, do not set it by hand
   - an **Upstash Redis** store, or create one at upstash.com and copy its `rediss://` URL

## Step 5 — Environment variables

Set these under **Settings → Environment Variables**, scoped to **Production**.

| Variable | Value | Required |
| --- | --- | --- |
| `APP_ORIGIN` | `https://your-project.vercel.app` — exact, HTTPS, no trailing path | Yes |
| `APP_TRUST_PROXY` | `1` | Yes |
| `DATABASE_URL` | The Aiven Service URI | Yes |
| `DATABASE_CA_CERT` | The base64 CA from step 1 | Yes |
| `DATABASE_POOL_SIZE` | `4` | Yes |
| `REDIS_URL` | The Upstash `rediss://` URL | Yes |
| `CRON_SECRET` | 32 random bytes, see below | Yes |
| `MAX_ATTACHMENT_BYTES` | `4194304` | Yes |
| `BLOB_READ_WRITE_TOKEN` | *Injected by Vercel when you attach the Blob store* | Automatic |
| `SESSION_IDLE_MINUTES` | `60` | Optional |
| `AUTH_HASH_CONCURRENCY` | `2`; raise to `4` for faster cohort sign-in at 2× peak memory | Optional |

Generate the cron secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**`DATABASE_POOL_SIZE=4` is not arbitrary.** Aiven's free tier allows 76 connections in
total and every serverless instance opens its own pool, so the per-instance ceiling is
what keeps the sum underneath it. Raising it is how you get intermittent
"too many connections" errors under load.

**Do not set `LEAP_STORAGE_DIR`.** It is ignored when a Blob token is present, and setting
it only invites confusion about where files actually go.

### A note on preview deployments

Every mutating request is checked against `APP_ORIGIN`. Preview deployments get their own
URL, so with a single production `APP_ORIGIN` every write on a preview returns **403**.
That is the origin check doing its job, not a bug. Either test on production, or set a
preview-scoped `APP_ORIGIN` to that preview's URL.

## Step 6 — Deploy and verify

Deploy, then work down this list. Each line checks something a previous step could have
got wrong.

```bash
curl -s https://your-project.vercel.app/api/live
```

- [ ] `/api/live` returns `{"status":"alive"}` — the function boots
- [ ] `/api/health` returns `{"status":"ready"}` — the database and its TLS are reachable
- [ ] The home page loads and the fonts render — static hosting and CSP are right
- [ ] Browser devtools shows `content-security-policy` on the **HTML** response, not just on `/api` — this is the header Express no longer sets, so it is the one worth checking
- [ ] Sign in as the owner — sessions, `__Host-` cookie and scrypt work
- [ ] Deploy logs show `single instance` **absent** and a Redis mode instead — `REDIS_URL` took effect
- [ ] Upload a profile photo, reload, and confirm it still renders — Vercel Blob is wired
- [ ] Upload a PDF over 4 MB and confirm the error names the size limit rather than failing opaquely
- [ ] **Settings → Cron Jobs** lists both jobs; run each manually and expect `200`

## Cron schedules

The committed schedules deploy successfully on **Hobby**, which rejects any cron
expression that would run more than once a day — a stricter expression fails at
deploy time, not at runtime, which is exactly what happens if `chess-timeouts` is
ever set to run hourly instead of daily:

```json
{ "path": "/api/cron/chess-timeouts",    "schedule": "8 3 * * *" }
{ "path": "/api/cron/sweep-attachments", "schedule": "17 3 * * *" }
```

Both run once daily, a few minutes apart. On **Pro**, change the first to `* * * * *`
for per-minute chess timeouts, which is the closest this gets to the five-second sweep
a long-lived server runs — on Hobby, an abandoned game's clock can sit unsettled for
most of a day before the daily run reaches it.

## Going back to your own server

Nothing has to be undone.

1. Do not set `BLOB_READ_WRITE_TOKEN`; set `LEAP_STORAGE_DIR` to an absolute path outside
   the web document root. `resolveBlobStore` picks the disk store automatically.
2. Do not set `MAX_ATTACHMENT_BYTES`; the 5 MB default returns.
3. `server.ts` starts background timers itself, so the cron endpoints simply stop being
   called. They are harmless if left deployed and refuse every request without the secret.
4. Copy any files out of Vercel Blob into the storage directory before switching, or the
   rows will point at blobs the disk store cannot read.

Deployment artefacts for that path are already written: `deploy/nginx.conf`,
`deploy/leap.service`, `deploy/leap-backup.{service,timer}` and
[`docs/deployment.md`](deployment.md).
