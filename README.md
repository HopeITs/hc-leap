# LEAP Profiles

React/TypeScript interface with an Express API and MySQL/MariaDB persistence. Profiles, approvals, calendar entries, site settings, visit permissions, submissions, protected PDF attachments, and competitive chess use authenticated server APIs.

**Do not deploy this checkout as a completed production system or enter real sensitive participant information yet.** The application code is in good order — the quality gate runs 203 tests against a real database in CI, and the findings from the August audit are closed apart from the two listed below. What remains is not code: production infrastructure and TLS, a restore drill actually performed, monitoring, an account-recovery and MFA story, historical-data review, and a real-device responsive and accessibility pass. See the [remediation tracker](audit/REMEDIATION-TRACKER.md) for the current state of each finding.

Two known limitations are deliberate and documented rather than fixed: `AdminApprovalView` and `ProfileWizard` are single files of roughly 3,000 and 2,700 lines, and the Arabic interface is written as inline conditionals at around 950 call sites rather than through `src/utils/translations.ts`. Both are maintenance debt, neither is a correctness or security problem, and both are large enough to deserve their own change.

## Local development

Use Node 24 LTS and npm 11.9.0. `package-lock.json` is the sole dependency lockfile; the stale Bun lockfile was removed. Build tools are development dependencies. Vite is pinned to patched version 6.4.3 and is loaded only in development.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. If PowerShell blocks or misresolves `npm.ps1`, use `npm.cmd`.

`DATABASE_URL` is required in every environment. There is no embedded database fallback: the server refuses to start without a MySQL or MariaDB connection string. See [docs/local-mysql-setup.md](docs/local-mysql-setup.md) for provisioning the local `leap_profile` and `leap_profile_test` databases and the least-privilege `leap_app` account. Development binds to loopback by default.

Uploaded PDFs are stored on disk, not in the database. `LEAP_STORAGE_DIR` must be an
absolute path **outside** the web document root; the server refuses to start otherwise,
because anything under `htdocs`/`www`/`public_html` is served to the network. After
applying migration 0002 on an existing database, run `npm run db:migrate:attachments`
to walk any bytes still held in `attachments.content` out to disk. That walk is
idempotent and resumable, and it never clears a row before its file is written.

Profile photos live on the same store. After migration 0004, run
`npm run db:migrate:photos` to walk any photo still embedded as a base64 data URI in a
profile document out to disk. Same guarantees: idempotent, resumable, and a document is
cleared only once its bytes are committed. A deployment that has applied 0004 but not
yet run the walk keeps serving photos from the document, so the two steps do not have to
happen together. Until the walk completes, photo responses are revalidated rather than
cached, because only a migrated photo has the digest that makes its URL immutable.

Schema changes are versioned migrations under `server/migrations/`, applied by `npm run db:migrate` and listed by `npm run db:migrate:status`. Applied migrations are checksummed, so editing a released migration is refused; express the change as a new one. Development applies migrations on start; production does so only when `MIGRATE_ON_START=true`.

A process lock prevents two development writers from opening the same database. If a process is forcibly terminated, its `.leap-process.lock` may remain. Verify that no LEAP process is using that directory before removing that specific lock file; do not remove database files to fix a startup error.

Changing the port requires a matching `APP_ORIGIN`, for example `http://localhost:4173`. Use the configured hostname consistently: `localhost` and `127.0.0.1` are different origins. Writes from other origins are deliberately rejected.

## Initial administrator

There is no default administrator password. Stop the development server before provisioning an administrator against the embedded database. Supply the following through your local environment or a git-ignored `.env` file:

```text
LEAP_ADMIN_EMAIL=<your administrator email>
LEAP_ADMIN_USERNAME=<3–40 lowercase letters, digits or underscores>
LEAP_ADMIN_PASSWORD=<a unique passphrase of at least 15 characters>
LEAP_ADMIN_NAME=<first name>
LEAP_ADMIN_SURNAME=<surname>
LEAP_ADMIN_CITY=Aleppo
```

Then run `npm run admin:create` and start the server again. This trusted terminal command creates the initial owner/account/profile atomically; it refuses a second existing administrator bootstrap. Never put real credentials in source, commit them, or pass them as command-line arguments. Clear the temporary bootstrap password from the environment after provisioning. Later role changes use the authenticated administrator workflow.

Public signups create pending accounts and matching profiles in one transaction. Pending participants can access their own onboarding profile only. Rejected accounts cannot log in. Role changes invalidate existing sessions; administrator scope is checked by the API.

## Validation

```sh
npm run check
```

Or run the individual steps:

```sh
npm run lint
npm test
npm run build
npm run check:bundle
npm audit
```

`lint` means strict TypeScript checking. The suite exercises actual API requests, database rollback, profile preservation, sessions, permissions, concurrent edits, print injection, routing, calendar exports, database locks and production HTTP middleware. Tests run against the dedicated `TEST_DATABASE_URL` database and temporary fixtures; they never read the development database or browser storage. The suite runs single-threaded (`--test-concurrency=1`) because every file shares that one database. `check:bundle` measures the entry/home JavaScript dependency graph and enforces a 200 kB gzip ceiling. This is a regression budget, not a real-device latency measurement.

The GitHub Actions workflow runs these checks and npm dependency auditing on Node 24. The GitLab mirror now depends on the same quality job succeeding. Its pre-existing force-mirror behavior is unchanged; branch protection and hosted checks still require repository-owner verification. No remote workflow or mirror was executed during this remediation.

The bundle gate also limits every individual JavaScript chunk to 500 kB raw. Charts and chess load separately inside the administration view, and PDF libraries load on export. Media in the gallery loads lazily with a local failure placeholder. The About video connects to YouTube only after a click and provides an external fallback link. Google fonts/symbols and approved remote photos remain external dependencies; these improvements do not guarantee offline availability.

Phase 2 verification and remaining decisions are documented in `audit/PHASE-2-REPORT.md`. Synthetic browser fixtures can be prepared with `node --import tsx audit/phase2-fixtures.ts` while the dedicated verification server is stopped. The fixture script targets only `.data/phase2-verification`, never the production connection or the default development database.

Client output goes to `dist/`; server output goes to `build/`. `npm start` always sets production mode. It will **refuse to start** without both a production MySQL connection and an explicit HTTPS `APP_ORIGIN`; it cannot silently fall back to Vite or embedded storage.

Public assets negotiate compression and hashed assets receive immutable caching. HTML must revalidate; API data uses `no-store` and is outside this compression layer. Helmet supplies production security headers. TLS termination and the deployed proxy configuration still require verification.

## Production configuration — not a deployment approval

Required environment:

```text
DATABASE_URL=<MySQL connection configured with validated TLS>
APP_ORIGIN=https://<your actual hostname>
PORT=3000
# Required when more than one application instance serves traffic.
REDIS_URL=rediss://<your managed Redis endpoint>
```

Use managed secrets, a least-privilege database account, encrypted storage/backups, a correctly configured HTTPS reverse proxy and external monitoring. The application never disables MySQL certificate verification itself. Non-loopback connections require TLS 1.2 or better with certificate verification enabled. Configure the connection securely; do not use `rejectUnauthorized=false` or insecure SSL modes.

With `REDIS_URL`, rate-limit counters and chess room events are shared across application instances and isolated by `APP_ORIGIN` when environments share a Redis service. Startup fails instead of silently falling back if Redis or its pub/sub connection is unavailable. Without `REDIS_URL`, the startup log explicitly reports single-instance mode; do not place multiple such processes behind a load balancer. Use `rediss://` with certificate validation for a non-loopback Redis service. An edge abuse policy and real MySQL concurrency tests are still required before approving a multiple-instance deployment. `APP_TRUST_PROXY` must be set to the exact number of reverse-proxy hops or per-client rate limiting does not work.

Backups use `mysqldump` (`npm run db:backup`, writing a `.sql` and a `.sha256` beside it) and restores verify that checksum before touching the database (`npm run db:restore`, gated on `LEAP_RESTORE_CONFIRM=RESTORE`). The `leap_app` account needs `LOCK TABLES` for a restore to complete. When the MySQL client tools are not on `PATH` — XAMPP does not add them — set `LEAP_MYSQLDUMP` and `LEAP_MYSQL_CLIENT` to the binaries. A backup you have never restored from is not a backup: run the round-trip as a drill before relying on it.

## Data and migration safety

Old browser passwords/session keys are retired. Browser profile records are **not** automatically imported or deleted. They were not authoritative and can contain manipulated privileges or malformed records. A reviewed migration/export procedure must be completed before bringing historical data into the server database. Do not treat the empty new database as proof that historical participant data has been deleted from a device.

New profile changes use revision checks: an outdated edit receives HTTP 409 rather than overwriting newer work. Profile drafts are no longer stored in browser local storage; Save reports success only after the server responds. PDF attachments use authenticated private storage, size/signature/active-content validation, and profile ownership binding.

Production startup does not run migrations by default. Run `npm run db:migrate` as a controlled release step. Back up with `npm run db:backup`; restore only into an isolated target with `npm run db:restore`. The readiness, monitoring, recovery, and rollback procedure is in `audit/OPERATIONS-RUNBOOK.md`.

All remaining findings and verification limits are tracked in `audit/REMEDIATION-TRACKER.md`.
