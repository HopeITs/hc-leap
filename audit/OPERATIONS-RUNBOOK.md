# LEAP production operations runbook

This is the required release procedure. It does not prove that hosting, PostgreSQL, DNS, TLS, monitoring, or backup scheduling has been provisioned.

## Service objectives

- Target availability: 99.9% monthly, excluding announced maintenance.
- Recovery point objective: 1 hour. Schedule encrypted PostgreSQL backups at least hourly and retain daily copies for 35 days in a separate account or region.
- Recovery time objective: 4 hours. Run an isolated restore drill at least quarterly and record duration, checksum, row counts, and smoke results.
- Alert within 5 minutes when `/api/live` fails, `/api/ready` fails, HTTP 5xx exceeds 1% for 5 minutes, p95 latency exceeds 1 second for 10 minutes, the last backup is older than 2 hours, disk exceeds 80%, or database connections exceed 80% of the pool.

## Release gate

1. Build a reviewed, protected revision. Run `npm ci` and `npm run check` on Node 24.
2. Set `DATABASE_URL` and `BACKUP_DIR`, then run `npm run db:backup`. Copy the dump and checksum to protected off-host storage.
3. Restore that dump to an isolated PostgreSQL database using `RESTORE_DATABASE_URL`, `RESTORE_FILE`, and `LEAP_RESTORE_CONFIRM=RESTORE`: `npm run db:restore`. Never target the active production database.
4. Run `DATABASE_URL=<staging database> npm run db:migrate`, then start the candidate with an HTTPS `APP_ORIGIN`. Production does not migrate automatically unless the emergency-only `MIGRATE_ON_START=true` override is set.
5. Check `/api/live`, `/api/ready`, login, a read-only profile request, a rejected unauthorized request, calendar load, and one synthetic chess room on staging.
6. Deploy with a rolling strategy. Remove an instance from the load balancer before termination; the application allows 15 seconds for requests to drain.
7. Watch availability, errors, latency, database saturation, and backup age for at least 30 minutes.

## Rollback

Roll application code back to the last known-good immutable image first. Migrations are additive; do not delete columns or tables during an incident. If data must be restored, stop writes, preserve a forensic backup, restore the verified pre-release dump into a new database, validate it, and switch the application connection. Record every operator action.

## Logging and privacy

Send stdout and stderr to centralized, access-controlled logging. Do not log passwords, session cookies, profile payloads, form bodies, PDF contents, or database URLs. Browser debug logs are diagnostic convenience and are not production monitoring.

## Infrastructure decisions still required

The owner must select the host, managed PostgreSQL service, secret manager, TLS proxy, uptime monitor, centralized logger, backup storage, and shared rate limiter. Record account owners, escalation contacts, and data residency and retention requirements before production approval.
