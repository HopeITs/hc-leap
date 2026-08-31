# LEAP Profiles

React/TypeScript interface with an Express API. Authentication and profiles now use server-side PostgreSQL-compatible persistence. Other modules are still being migrated: see [remediation tracker](<C:/xampp/htdocs/Leap Profile/audit/REMEDIATION-TRACKER.md>).

**This remediation is in progress. Do not deploy this checkout as a completed production system or enter real sensitive participant information yet.** Calendar, visits, site settings, secure document uploads, recovery/MFA, operations and the remaining UI audit items are not finished.

## Local development

Use Node 24 LTS and npm. `package-lock.json` is the active npm lockfile. The older Bun lockfile is retained for now and is not the installation source for this implementation.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. If PowerShell blocks or misresolves `npm.ps1`, use `npm.cmd`.

Without `DATABASE_URL`, development uses PGlite (embedded PostgreSQL) in `.data/development`. This directory is private, git-ignored, and must not be served publicly. It is for one development process, not production or multiple server instances. Development binds to loopback by default.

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
npm run lint
npm test
npm run build
npm run check:bundle
npm audit
```

`lint` means strict TypeScript checking. The suite exercises actual API requests, database rollback, profile preservation, sessions, permissions, concurrent edits, print injection, routing, calendar exports, database locks and production HTTP middleware. Tests use isolated PostgreSQL-compatible instances and temporary fixtures; they never read the development database or browser storage. `check:bundle` measures the entry/home JavaScript dependency graph and enforces a 200 kB gzip ceiling. This is a regression budget, not a real-device latency measurement.

The GitHub Actions workflow runs these checks and npm dependency auditing on Node 24. It has been added locally; an actual hosted CI run has not been observed.

Client output goes to `dist/`; server output goes to `build/`. `npm start` always sets production mode. It will **refuse to start** without both a production PostgreSQL connection and an explicit HTTPS `APP_ORIGIN`; it cannot silently fall back to Vite or embedded storage.

Public assets negotiate compression and hashed assets receive immutable caching. HTML must revalidate; API data uses `no-store` and is outside this compression layer. Helmet supplies production security headers. TLS termination and the deployed proxy configuration still require verification.

## Production configuration — not a deployment approval

Required environment:

```text
DATABASE_URL=<PostgreSQL connection configured with validated TLS>
APP_ORIGIN=https://<your actual hostname>
PORT=3000
```

Use managed secrets, a least-privilege database account, encrypted storage/backups, a correctly configured HTTPS reverse proxy and external monitoring. The application never disables PostgreSQL certificate verification itself. Configure the connection securely; do not use `rejectUnauthorized=false` or insecure SSL modes.

The current login limiter is per process. A shared limiter/edge policy and real PostgreSQL concurrency tests are still needed for a multiple-instance deployment. Automatic startup migrations are currently suitable for the development workflow; a controlled production migration/rollback procedure remains part of the operations work.

## Data and migration safety

Old browser passwords/session keys are retired. Browser profile records are **not** automatically imported or deleted. They were not authoritative and can contain manipulated privileges or malformed records. A reviewed migration/export procedure must be completed before bringing historical data into the server database. Do not treat the empty new database as proof that historical participant data has been deleted from a device.

New profile changes use revision checks: an outdated edit receives HTTP 409 rather than overwriting newer work. Profile drafts are no longer stored in browser local storage; Save reports success only after the server responds. Secure document attachment storage remains unfinished, so embedded PDF uploads are rejected rather than silently stored in browser records.

All remaining findings and verification limits are tracked in `audit/REMEDIATION-TRACKER.md`.
