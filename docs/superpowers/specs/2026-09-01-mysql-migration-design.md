# PostgreSQL → MySQL Migration Design

**Date:** 2026-09-01
**Status:** Approved for planning
**Scope:** Port the LEAP Profile application from PostgreSQL to MySQL/MariaDB, with a
versioned migration system. Local development targets XAMPP MariaDB 10.4.28. Production
deployment to an online MySQL host is deferred, but all SQL is written to run unchanged
on both engines.

## 1. Motivation

The application is currently PostgreSQL-native: `pg` for production, `@electric-sql/pglite`
for local development. The user requires MySQL for both local development (XAMPP) and a
future online production database.

A second, independent problem surfaced during analysis and is in scope: schema management
is a single idempotent `migrateDatabase()` function in `server/database.ts` that re-executes
`CREATE TABLE IF NOT EXISTS` on every boot. There is no version ledger, no checksum
verification, and no way to express a change to an existing table. This is replaced with a
real migration system.

## 2. Verified environment facts

All of the following were confirmed by probing the live local server, not assumed.

| Fact | Value |
| --- | --- |
| Local engine | MariaDB 10.4.28 (XAMPP), listening on 3306 |
| Server charset / collation | `utf8mb4` / `utf8mb4_general_ci` |
| Server `sql_mode` | `NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION` — **strict mode is OFF** |
| Existing local data | None. `.data/development` does not exist; no `leap*` database present. Greenfield. |
| Existing online data | Out of scope by user decision. |

The absent strict mode is a correctness hazard: without it MySQL silently truncates
oversized values instead of raising. Confirmed: an over-length insert succeeds silently by
default and fails with error 1406 once `STRICT_ALL_TABLES` is set.

## 3. Approach

**Chosen: native MySQL rewrite behind the existing `Database` interface.**

The `Database` / `Queryable` / `transaction()` contract exported by `server/database.ts`
keeps its exact shape. Only the implementation and the SQL strings change. Route handlers,
`api.ts` wiring, and test structure are preserved.

Rejected alternatives:

- **Compatibility shim** translating `$n` Postgres SQL at query time. Cannot express
  `RETURNING`, JSONB operators, or `ON CONFLICT`; hides the real dialect; fails
  unpredictably at runtime.
- **Query builder** (Kysely / Drizzle). Type-safe and portable, but a large new dependency
  and a full rewrite of all 685 lines of data access, against a codebase that deliberately
  runs without an ORM.

## 4. Connection layer

Replace `pg` and `@electric-sql/pglite` with `mysql2/promise`. A single `DATABASE_URL`
(`mysql://user:pass@host:3306/db`) serves local and online alike.

Every pooled connection is initialized with:

- `sql_mode='STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO'`
- `time_zone='+00:00'`
- `SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED` (matches the PostgreSQL default
  the code was written against; MySQL defaults to REPEATABLE READ)

  The standard-SQL statement is required here rather than setting a system variable: the
  variable is named `tx_isolation` on MariaDB 10.4 and `transaction_isolation` on MySQL 8,
  and **neither name works on both** — `tx_isolation` was removed in MySQL 8.0, and
  `transaction_isolation` does not exist on MariaDB 10.4. **Verified** on the local server:
  `SET SESSION transaction_isolation=…` fails with `ERROR 1193 Unknown system variable`,
  while the standard statement above succeeds.

Pool settings mirror the current configuration: max 10 connections, 5 s connect timeout.
`multipleStatements` remains disabled — enabling it would widen the SQL injection surface.
TLS is enabled automatically when the host is not loopback, so the online cutover needs no
code change.

The development branch of `openDatabase()` — PGlite, the `.data/development` directory, and
the `.leap-process.lock` single-process guard — is removed. A MySQL server is a shared
network service and does not need the lock file.

## 5. Schema translation

Every table is `ENGINE=InnoDB` with `CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci` pinned
**explicitly per table**. This is deliberate: the local server default is
`utf8mb4_general_ci` while MySQL 8's default is `utf8mb4_0900_ai_ci`. Those collations fold
case differently, which would change the behaviour of the `accounts.email` and
`accounts.username` unique keys between local and production. Pinning removes the divergence.

| PostgreSQL | MySQL / MariaDB | Note |
| --- | --- | --- |
| `TEXT PRIMARY KEY` (UUID) | `CHAR(36)` | MySQL cannot index `TEXT` without a prefix length |
| `TEXT` indexed / FK | `VARCHAR(n)` | sized per column |
| `TEXT` free-form | `TEXT` | |
| `JSONB` | `JSON` | `longtext` alias on MariaDB; native type on MySQL 8 |
| `TIMESTAMPTZ` | `DATETIME(3)` | avoids the `TIMESTAMP` 2038 limit |
| `NOW()` | `UTC_TIMESTAMP(3)` | explicit UTC, independent of session tz |
| `BOOLEAN` | `TINYINT(1)` | coerced back to boolean in the driver layer |
| `BYTEA` | `MEDIUMBLOB` | 16 MB capacity covers the 5 MB attachment cap |
| `BIGSERIAL` | `BIGINT AUTO_INCREMENT` | |
| `CHECK (...)` | `CHECK (...)` | enforced on MariaDB 10.2+ and MySQL 8.0.16+ |
| `CREATE INDEX IF NOT EXISTS` | plain `CREATE INDEX` | versioned migrations run once; `IF NOT EXISTS` is MariaDB-only and would not port |

### 5.1 The partial unique index

PostgreSQL enforces a single program owner with a partial index:

```sql
CREATE UNIQUE INDEX accounts_owner_idx ON accounts(is_owner) WHERE is_owner = TRUE;
```

MySQL has no partial indexes. The guarantee is preserved with a stored generated column that
is `1` for the owner and `NULL` otherwise — and since MySQL unique keys ignore `NULL`, any
number of non-owners coexist while a second owner is rejected:

```sql
owner_singleton TINYINT(1) GENERATED ALWAYS AS (IF(is_owner=1,1,NULL)) STORED,
UNIQUE KEY accounts_owner_idx (owner_singleton)
```

**Verified.** Three accounts with `is_owner=0` insert cleanly; a second `is_owner=1` fails
with `ERROR 1062 Duplicate entry '1' for key 'accounts_owner_idx'`. Note that 1062 is the
same errno as a duplicate email, so the existing single error branch in `accounts.ts`
continues to work.

## 6. Query translation

| PostgreSQL | MySQL | Sites |
| --- | --- | --- |
| `$1, $2, …` | `?` positional | ~180 |
| repeated `$1` in one statement | SQL rewritten to repeat the parameter | `api.ts` login (`email = $1 OR username = $1`) |
| `INSERT … RETURNING *` | `INSERT`, then `SELECT` by PK in the same transaction | `accounts.ts` |
| `UPDATE … RETURNING *` | `UPDATE`, assert `affectedRows`, then `SELECT` | `program.ts` publication |
| `data \|\| $1::jsonb` | `JSON_MERGE_PATCH(data, ?)` | `profiles.ts` approval, role |
| `jsonb_set(data,'{rsvps}',$1::jsonb)` | `JSON_SET(data, '$.rsvps', JSON_EXTRACT(?, '$'))` | `program.ts` RSVP |
| `id = ANY($2::text[])` | `id IN (?)` with mysql2 array expansion, empty-array guarded | 4 sites |
| `ON CONFLICT (a,b) DO UPDATE SET x = EXCLUDED.x` | `ON DUPLICATE KEY UPDATE x = VALUES(x)` | `program.ts` visit passes |
| `NOW() + INTERVAL '8 hours'` | `UTC_TIMESTAMP(3) + INTERVAL 8 HOUR` | `accounts.ts` sessions |
| `NOW() - INTERVAL '24 hours'` | `UTC_TIMESTAMP(3) - INTERVAL 24 HOUR` | `program.ts` attachment sweep |
| `EXTRACT(EPOCH FROM (NOW()-last_move_at))*1000` | `TIMESTAMPDIFF(MICROSECOND, last_move_at, UTC_TIMESTAMP(3))/1000` | `program.ts` chess timeout |
| `FOR UPDATE OF p,a` | `FOR UPDATE` | `profiles.ts` |
| error code `23505` | errno `1062` (`ER_DUP_ENTRY`) | `accounts.ts` |

### 6.1 CAST(… AS JSON) is unavailable

MariaDB 10.4 does not implement `CAST(x AS JSON)`; MySQL 8 does. The portable forms were
determined empirically:

- `JSON_MERGE_PATCH(data, ?)` accepts a bare JSON-text parameter and merges correctly.
  **Verified:** merging `{"status":"Approved"}` into `{"name":"Sam","rsvps":[]}` yields
  `{"name":"Sam","rsvps":[],"status":"Approved"}`.
- `JSON_SET(data, '$.rsvps', ?)` with a bare parameter is a **bug trap** — it stores the JSON
  text as an escaped string literal (`"rsvps": "[\"u1\"]"`), not an array. **Verified.**
  Wrapping the parameter in `JSON_EXTRACT(?, '$')` forces a parse and yields the correct
  `"rsvps": ["u1","u2"]`. This form is required wherever a structured value is written into a
  JSON document.

### 6.2 FOR UPDATE OF is unavailable

`SELECT … FOR UPDATE OF <alias>` is MySQL 8.0.1+ and MariaDB 10.6+; it is a syntax error on
10.4. **Verified:** `ERROR 1064 … near 'OF a'`. Plain `FOR UPDATE` is used instead. In the one
affected query (`profiles.ts`, a two-table join) this locks both joined tables rather than the
two named ones — the same set, so behaviour is unchanged.

## 7. Row coercion

The driver returns values differently from `pg`, and differently between MariaDB and MySQL 8.
A single normalization layer in `server/database.ts` handles all of it:

- **JSON columns.** MySQL 8 returns a parsed object; MariaDB returns a **string**, because its
  `JSON` is a `longtext` alias (**verified** via `information_schema`: `DATA_TYPE = longtext`).
  Normalizing here — parse when string, pass through when object — is the single change that
  lets identical application code run on both engines.
- **`TINYINT(1)` → boolean.** `is_owner`, `bound`, and `is_reaction` are typed `boolean` in
  TypeScript but arrive as `0`/`1`. Handled with a mysql2 `typeCast` hook.
- **`BIGINT`.** Returned as string. Existing `Number(...)` calls on the chess clock columns
  already handle this.
- **`DATETIME(3)`.** With session `time_zone='+00:00'` and the driver's `timezone: 'Z'`, values
  round-trip as correct UTC `Date` objects for the existing `new Date(...)` calls.
- **`MEDIUMBLOB`.** Returned as `Buffer`; the existing `Buffer.from(...)` call is unaffected.

## 8. Migration system

Replaces the boot-time `migrateDatabase()`.

Migrations live in `server/migrations/` as ordered, numbered modules. Applied migrations are
recorded in a ledger:

```sql
CREATE TABLE schema_migrations (
  version      VARCHAR(64)  PRIMARY KEY,
  name         VARCHAR(200) NOT NULL,
  checksum     CHAR(64)     NOT NULL,
  applied_at   DATETIME(3)  NOT NULL,
  execution_ms INT          NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

Runner behaviour:

- Acquires `GET_LOCK('leap_migrations', 10)` before doing anything, so two booting processes
  cannot apply the same migration concurrently. Released in a `finally`.
- Applies pending migrations in version order, recording each in the ledger as it completes.
- Verifies the checksum of every already-applied migration and refuses to run if one has
  changed, which catches edited history before it diverges environments.
- **DDL in MySQL causes an implicit commit and cannot be rolled back** — unlike PostgreSQL,
  where the current code wraps the whole schema in one transaction. Each migration is
  therefore applied and recorded individually, and a failure stops the run and names the
  failing version. The system does not pretend to offer atomicity it cannot deliver; recovery
  from a partial failure is by restoring a backup.

Migration `0001_initial_schema` creates the full translated schema. The existing deployment
policy is retained: migrations run automatically in development, while production requires an
explicit `MIGRATE_ON_START=false` and a separate release step.

Scripts: `npm run db:migrate` (repointed) and a new `npm run db:migrate:status`.

## 9. Testing

- Tests run against a dedicated `leap_profile_test` database, created and dropped per run, so
  they never touch development data.
- `tests/database-lifecycle.test.ts` and `tests/security-api.test.ts` are repointed; the other
  10 test files do not touch the database.
- New coverage for the migration runner: fresh apply, re-run is a no-op, checksum mismatch is
  rejected, and the advisory lock serializes concurrent runners.
- New coverage for the translated constructs that carry real risk: the owner-singleton unique
  key, the `JSON_SET` array write, the visit-pass upsert, and the chess timeout clock math.

## 10. Operations

- `scripts/backup-production.cjs`: `pg_dump` → `mysqldump --single-transaction --routines
  --triggers --hex-blob`. The existing SHA-256 sidecar and verification are retained.
- `scripts/restore-production.cjs`: `pg_restore` → `mysql`. The existing checksum check and
  `LEAP_RESTORE_CONFIRM=RESTORE` guard are retained.
- `.env.example`: `DATABASE_URL` becomes a `mysql://` URL; `DEV_DATABASE_DIR` is removed.
- `package.json`: drop `pg`, `@types/pg`, `@electric-sql/pglite`; add `mysql2`.
- Local setup creates the `leap_profile` database and a least-privilege application user.
  XAMPP's passwordless `root` is not used by the application.

## 11. Known risks

1. **MariaDB 10.4 is past end of life** (June 2024). It receives no security updates. This is
   the user's accepted choice for local development; it does not affect the production target.
2. **The online MySQL host is unverified.** No connection details exist yet, so nothing can be
   tested against it. All SQL is written to the MariaDB 10.4 ∩ MySQL 8 intersection.
3. **Divergences to re-verify at online cutover.** Known differences the design accommodates
   but which cannot be confirmed until the production host exists:
   - JSON columns return parsed objects on MySQL 8 and strings on MariaDB (handled in §7).
   - Default collation differs; pinned per table (§5) — confirm the online server does not
     override it.
   - CHECK constraint violations raise errno 4025 on MariaDB and 3819 on MySQL 8. Any code
     that branches on this errno must accept both.
   - `utf8mb4_unicode_ci` must be available on the online server.
4. **Non-transactional DDL** means a failed migration can leave the schema partially advanced.
   Mitigated by keeping each migration individually small, and by backups.

## 12. Out of scope

- Provisioning or connecting the online production database.
- Migrating existing production data.
- Any change to application behaviour, API surface, or frontend code. This port is intended to
  be behaviour-preserving; the API contract in `server/api.ts` is unchanged.
