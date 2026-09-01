# PostgreSQL → MySQL Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port the LEAP Profile application from PostgreSQL to MySQL/MariaDB and replace the boot-time schema function with a versioned migration system.

**Architecture:** `mysql2/promise` replaces `pg` and `@electric-sql/pglite` behind the unchanged `Database` / `Queryable` / `transaction()` interface in `server/database.ts`. All SQL is rewritten natively to the MariaDB 10.4 ∩ MySQL 8 intersection so the future online cutover requires no code change. Schema changes move to numbered migration modules applied by a runner that holds an advisory lock and records a checksummed ledger.

**Tech Stack:** Node 24, TypeScript 5.8 (ESM), Express 4, `mysql2`, Zod 4, `node:test`, XAMPP MariaDB 10.4.28.

**Spec:** `docs/superpowers/specs/2026-09-01-mysql-migration-design.md`

## Global Constraints

- Target dialect is the **MariaDB 10.4 ∩ MySQL 8 intersection**. Never use a construct available in only one.
- **Never use `CAST(x AS JSON)`** — absent on MariaDB 10.4. Use a bare parameter for `JSON_MERGE_PATCH`, and `JSON_EXTRACT(?, '$')` for `JSON_SET`.
- **Never use `FOR UPDATE OF <alias>`** — syntax error on MariaDB 10.4. Use plain `FOR UPDATE`.
- **Never use `CREATE ... IF NOT EXISTS`** in migrations — MariaDB-only for indexes, and versioned migrations run once.
- **Never set `tx_isolation` or `transaction_isolation` as variables.** Use `SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED`.
- **Never use the `AS new` upsert alias** (MariaDB 10.5+). Use `ON DUPLICATE KEY UPDATE col = VALUES(col)`.
- Every table: `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`, stated explicitly.
- All timestamps are `DATETIME(3)`; all "now" expressions are `UTC_TIMESTAMP(3)`.
- Use `connection.execute()` (true prepared statements), never `connection.query()`, and never enable `multipleStatements`.
- The exported shape of `Database`, `Queryable`, and `transaction()` must not change.
- Behaviour-preserving port: no change to API routes, response bodies, status codes, or frontend code.
- `npm run lint` is `tsc --noEmit`. It **cannot be fully green until Task 9**, because the port
  necessarily breaks callers before the task that owns them rewires them: narrowing
  `openDatabase` to `{ url? }` in Task 2 breaks `server.ts`, `scripts/create-admin.ts`,
  `scripts/migrate-database.ts` (rewired in Task 4) and the two database-touching test files
  (rewired in Task 9). The standard for Tasks 2–8 is therefore: **no lint errors in the files
  that task owns**, and no *new* errors in files it does not own. Task 9 must end with a fully
  clean `tsc --noEmit`, and Task 10 gates on `npm run check`.

---

### Task 1: Dependencies, environment, and local database provisioning

**Files:**
- Modify: `package.json` (dependencies, devDependencies, scripts)
- Modify: `.env.example`
- Create: `scripts/setup-local-database.cjs`
- Create: `docs/local-mysql-setup.md`

**Interfaces:**
- Consumes: nothing (first task).
- Produces: a `leap_profile` database and `leap_app` user on the local server; `DATABASE_URL` in `mysql://` form; `mysql2` available to import.

- [ ] **Step 1: Swap the database dependencies**

Remove `pg` from `dependencies`, remove `@types/pg` and `@electric-sql/pglite` from `devDependencies`, and add `mysql2` to `dependencies`.

```bash
npm uninstall pg @types/pg @electric-sql/pglite
npm install mysql2@^3.24.2
```

- [ ] **Step 2: Verify the dependency swap**

```bash
npm ls mysql2 && ! npm ls pg 2>/dev/null && echo "dependency swap OK"
```

Expected: `mysql2@3.x` listed; `pg` absent.

- [ ] **Step 3: Add the migration status script**

In `package.json` `scripts`, add alongside the existing `db:migrate`:

```json
"db:migrate:status": "node --import tsx scripts/migrate-status.ts",
```

- [ ] **Step 4: Rewrite `.env.example`**

```dotenv
# Development only. Never commit a populated .env file.
PORT=3000
APP_ORIGIN=http://localhost:3000

# MySQL / MariaDB connection. Required in every environment.
DATABASE_URL=mysql://leap_app:change-me@127.0.0.1:3306/leap_profile

# Production migrations are a separate release step.
MIGRATE_ON_START=false
# BACKUP_DIR=private/off-host/mount

# Dedicated database used by `npm test`. Created and dropped per run.
TEST_DATABASE_URL=mysql://leap_app:change-me@127.0.0.1:3306/leap_profile_test

# Set these only while provisioning the initial administrator.
# LEAP_ADMIN_EMAIL=
# LEAP_ADMIN_USERNAME=
# LEAP_ADMIN_PASSWORD=
# LEAP_ADMIN_NAME=
# LEAP_ADMIN_SURNAME=
# LEAP_ADMIN_CITY=Aleppo
```

Note `DEV_DATABASE_DIR` is deleted — the embedded development database is gone.

- [ ] **Step 5: Write the provisioning script**

Create `scripts/setup-local-database.cjs`. It connects as an administrative user (prompted via env, not hardcoded) and creates the two databases plus a least-privilege application user.

```js
// Creates the local development and test databases and a least-privilege
// application user. Run once, from a trusted terminal.
// Usage: LEAP_DB_ROOT_USER=root LEAP_DB_ROOT_PASSWORD= LEAP_APP_PASSWORD=... node scripts/setup-local-database.cjs
const mysql = require('mysql2/promise');

async function main() {
  const appPassword = process.env.LEAP_APP_PASSWORD;
  if (!appPassword || appPassword.length < 16) {
    throw new Error('LEAP_APP_PASSWORD is required and must be at least 16 characters.');
  }
  const connection = await mysql.createConnection({
    host: process.env.LEAP_DB_HOST || '127.0.0.1',
    port: Number(process.env.LEAP_DB_PORT || 3306),
    user: process.env.LEAP_DB_ROOT_USER || 'root',
    password: process.env.LEAP_DB_ROOT_PASSWORD || '',
    multipleStatements: false,
  });
  try {
    for (const name of ['leap_profile', 'leap_profile_test']) {
      await connection.query(
        `CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
      );
    }
    await connection.query('CREATE USER IF NOT EXISTS ?@? IDENTIFIED BY ?', ['leap_app', '127.0.0.1', appPassword]);
    await connection.query('ALTER USER ?@? IDENTIFIED BY ?', ['leap_app', '127.0.0.1', appPassword]);
    // The application needs DDL on its own schemas so migrations can run; it gets
    // nothing anywhere else, and no privileges on the server as a whole.
    for (const name of ['leap_profile', 'leap_profile_test']) {
      await connection.query(
        `GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, REFERENCES ON \`${name}\`.* TO 'leap_app'@'127.0.0.1'`,
      );
    }
    await connection.query('FLUSH PRIVILEGES');
    console.log(JSON.stringify({ event: 'local_database_ready', databases: ['leap_profile', 'leap_profile_test'], user: 'leap_app@127.0.0.1' }));
  } finally {
    await connection.end();
  }
}
main().catch(error => { console.error(error.message); process.exit(1); });
```

- [ ] **Step 6: Run the provisioning script and verify**

```bash
LEAP_APP_PASSWORD='local-dev-password-2026' node scripts/setup-local-database.cjs
```

Expected: a JSON line `{"event":"local_database_ready",...}`.

Then confirm the user can actually connect and has no access outside its schemas:

```bash
"C:/xampp/mysql/bin/mysql.exe" -h 127.0.0.1 -u leap_app -p -e "SHOW DATABASES;"
```

Note the bare `-p` with no value attached: it makes the client prompt for the password rather than exposing it in the process table. Never append the password to `-p`.

Expected: `information_schema`, `leap_profile`, `leap_profile_test` only. If other databases appear, the grant is too broad — fix before continuing.

- [ ] **Step 7: Write the setup documentation**

Create `docs/local-mysql-setup.md` documenting: starting MariaDB from the XAMPP control panel, running the provisioning command above, copying `.env.example` to `.env` and filling `DATABASE_URL` / `TEST_DATABASE_URL` with the chosen password, and running `npm run db:migrate`. State explicitly that the application never uses the `root` account.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json .env.example scripts/setup-local-database.cjs docs/local-mysql-setup.md
git commit -m "build: replace postgres dependencies with mysql2 and provision local databases"
```

---

### Task 2: MySQL connection layer

**Files:**
- Modify: `server/database.ts` (replace `openDatabase`; leave `migrateDatabase` untouched for now so the tree keeps compiling)
- Create: `tests/mysql-connection.test.ts`

**Interfaces:**
- Consumes: `DATABASE_URL` from Task 1.
- Produces:
  - `openDatabase(options: { url?: string }): Promise<Database>` — unchanged `Database` shape.
  - `parseJson<T>(value: unknown): T` — normalizes a JSON column value across engines.
  - `inList(values: readonly unknown[]): { clause: string; values: unknown[] }` — builds a safe `IN (...)` placeholder list.
  - `isDuplicateKeyError(error: unknown): boolean` — errno 1062.

**Note on the JSON normalizer.** The spec (§7) describes a single automatic normalization layer. During planning this proved impossible to do reliably in a `typeCast` hook: MySQL 8 reports JSON columns with field type `JSON`, but MariaDB reports them as `BLOB`/longtext, indistinguishable from an ordinary `TEXT` column. The behaviour is therefore defined once in `database.ts` as the exported `parseJson` helper and applied at the five sites that read JSON columns. `TINYINT(1)` → boolean *is* reliably detectable and stays automatic in `typeCast`.

- [ ] **Step 1: Write the failing test**

Create `tests/mysql-connection.test.ts`:

```ts
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, parseJson, inList, isDuplicateKeyError, type Database } from '../server/database';

const url = process.env.TEST_DATABASE_URL;
let db: Database;

before(async () => {
  assert(url, 'TEST_DATABASE_URL must be set to run database tests.');
  db = await openDatabase({ url });
  await db.query('DROP TABLE IF EXISTS connection_probe');
  await db.query(`CREATE TABLE connection_probe (
    id CHAR(36) PRIMARY KEY, flag TINYINT(1) NOT NULL, payload JSON NOT NULL, label VARCHAR(10) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
});
after(async () => { if (db) { await db.query('DROP TABLE IF EXISTS connection_probe'); await db.close(); } });

test('strict mode rejects oversized values instead of truncating them', async () => {
  await assert.rejects(
    () => db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)',
      ['a', 1, '{}', 'x'.repeat(50)]),
    /Data too long/,
  );
});

test('TINYINT(1) columns are returned as booleans', async () => {
  await db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)', ['b', 1, '{}', 'ok']);
  const { rows } = await db.query<{ flag: boolean }>('SELECT flag FROM connection_probe WHERE id=?', ['b']);
  assert.equal(rows[0].flag, true);
});

test('parseJson normalizes a JSON column on either engine', async () => {
  await db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)',
    ['c', 0, JSON.stringify({ name: 'Sam', tags: ['x'] }), 'ok']);
  const { rows } = await db.query<{ payload: unknown }>('SELECT payload FROM connection_probe WHERE id=?', ['c']);
  assert.deepEqual(parseJson<{ name: string; tags: string[] }>(rows[0].payload), { name: 'Sam', tags: ['x'] });
});

test('a failed transaction rolls back every statement in it', async () => {
  await assert.rejects(() => db.transaction(async tx => {
    await tx.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)', ['d', 0, '{}', 'ok']);
    throw new Error('deliberate failure');
  }));
  const { rows } = await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM connection_probe WHERE id=?', ['d']);
  assert.equal(Number(rows[0].n), 0);
});

test('inList builds a safe placeholder list and guards the empty case', () => {
  assert.deepEqual(inList(['x', 'y']), { clause: '(?,?)', values: ['x', 'y'] });
  assert.deepEqual(inList([]), { clause: '(NULL)', values: [] });
});

test('isDuplicateKeyError recognizes errno 1062', async () => {
  await db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)', ['e', 0, '{}', 'ok']);
  const error = await db.query('INSERT INTO connection_probe(id,flag,payload,label) VALUES (?,?,?,?)',
    ['e', 0, '{}', 'ok']).then(() => null, (caught: unknown) => caught);
  assert.ok(isDuplicateKeyError(error));
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npm test -- tests/mysql-connection.test.ts
```

Expected: FAIL — `parseJson`, `inList`, and `isDuplicateKeyError` are not exported from `server/database.ts`.

- [ ] **Step 3: Rewrite the connection layer**

Replace the imports and the whole `openDatabase` function in `server/database.ts`. Leave `migrateDatabase` in place untouched; Task 4 deletes it.

```ts
import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';

export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, values?: unknown[]): Promise<{ rows: T[] }>;
}
export interface Database extends Queryable {
  transaction<T>(operation: (tx: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/**
 * MySQL 8 returns JSON columns already parsed; MariaDB returns a string because
 * its JSON type is a longtext alias. The two are indistinguishable on the wire,
 * so JSON columns are normalized explicitly at each read site.
 */
export function parseJson<T>(value: unknown): T {
  return (typeof value === 'string' ? JSON.parse(value) : value) as T;
}

/** Builds an `IN (...)` placeholder list. Empty input yields a clause that matches nothing. */
export function inList(values: readonly unknown[]): { clause: string; values: unknown[] } {
  if (values.length === 0) return { clause: '(NULL)', values: [] };
  return { clause: `(${values.map(() => '?').join(',')})`, values: [...values] };
}

/** MySQL raises errno 1062 (ER_DUP_ENTRY) for any unique-key violation. */
export function isDuplicateKeyError(error: unknown): boolean {
  return (error as { errno?: number } | null)?.errno === 1062;
}

// Session state every connection must carry. XAMPP ships without strict mode, which
// silently truncates oversized values; READ COMMITTED matches the isolation level the
// application logic was written against. The isolation level is set with the standard
// statement because the system variable is named differently on each engine and neither
// name works on both.
const SESSION_SETUP = [
  "SET SESSION sql_mode='STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO'",
  "SET SESSION time_zone='+00:00'",
  'SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED',
];

export function poolOptions(url: string) {
  const parsed = new URL(url);
  const loopback = ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname);
  return {
    uri: url,
    connectionLimit: 10,
    connectTimeout: 5000,
    waitForConnections: true,
    // Widening the parser to multiple statements would turn any injection into a
    // second statement. It stays off.
    multipleStatements: false,
    timezone: 'Z',
    dateStrings: false,
    supportBigNumbers: true,
    bigNumberStrings: true,
    // TINYINT(1) is the boolean storage for is_owner, bound and is_reaction.
    typeCast: (field: { type: string; length: number; string: () => string | null }, next: () => unknown) => {
      if (field.type === 'TINY' && field.length === 1) {
        const value = field.string();
        return value === null ? null : value === '1';
      }
      return next();
    },
    ...(loopback ? {} : { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }),
  };
}

async function applySessionSetup(connection: PoolConnection): Promise<void> {
  for (const statement of SESSION_SETUP) await connection.query(statement);
}

export async function openDatabase(options: { url?: string } = {}): Promise<Database> {
  const url = options.url;
  if (!url) throw new Error('DATABASE_URL is required. There is no embedded database fallback.');

  const pool: Pool = mysql.createPool(poolOptions(url) as never);
  // Every pooled connection, including replacements created later, gets the session state.
  pool.on('connection', connection => { void applySessionSetup(connection as PoolConnection); });

  const runOn = async <T>(target: { execute: (sql: string, values: unknown[]) => Promise<[unknown, unknown]> },
    sql: string, values: unknown[] = []) => {
    const [rows] = await target.execute(sql, values);
    return { rows: (Array.isArray(rows) ? rows : []) as T[] };
  };

  return {
    query: <T>(sql: string, values: unknown[] = []) => runOn<T>(pool as never, sql, values),
    async transaction<T>(operation: (tx: Queryable) => Promise<T>): Promise<T> {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        try {
          const result = await operation({
            query: <R>(sql: string, values: unknown[] = []) => runOn<R>(connection as never, sql, values),
          });
          await connection.commit();
          return result;
        } catch (error) {
          await connection.rollback();
          throw error;
        }
      } finally { connection.release(); }
    },
    close: () => pool.end(),
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npm test -- tests/mysql-connection.test.ts
```

Expected: all six tests PASS.

- [ ] **Step 5: Confirm the tree still type-checks**

```bash
npm run lint
```

Expected: no errors. (`migrateDatabase` still contains PostgreSQL SQL, which compiles as plain strings; Task 4 removes it.)

- [ ] **Step 6: Commit**

```bash
git add server/database.ts tests/mysql-connection.test.ts
git commit -m "feat(db): replace the postgres connection layer with mysql2"
```

---

### Task 3: Migration runner and ledger

**Files:**
- Create: `server/migrations/types.ts`
- Create: `server/migrations/index.ts`
- Create: `server/migrate.ts`
- Create: `scripts/migrate-status.ts`
- Modify: `scripts/migrate-database.ts`
- Create: `tests/migration-runner.test.ts`

**Interfaces:**
- Consumes: `poolOptions` from Task 2 (for its session settings shape).
- Produces:
  - `interface Migration { version: string; name: string; statements: string[] }`
  - `migrations: Migration[]` — the ordered registry (empty until Task 4).
  - `runMigrations(url: string, options?: { migrations?: Migration[]; log?: (line: string) => void }): Promise<{ applied: string[]; pending: string[] }>`
  - `migrationStatus(url: string, options?: { migrations?: Migration[] }): Promise<{ version: string; name: string; applied: boolean }[]>`

The runner opens its **own single connection**, not a pool: `GET_LOCK` is connection-scoped, so a pooled query could release the lock on a different connection than the one that took it.

- [ ] **Step 1: Write the failing test**

Create `tests/migration-runner.test.ts`:

```ts
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, type Database } from '../server/database';
import { runMigrations, migrationStatus } from '../server/migrate';
import type { Migration } from '../server/migrations/types';

const url = process.env.TEST_DATABASE_URL;
let db: Database;

const first: Migration = { version: '0001', name: 'create_widgets',
  statements: ['CREATE TABLE widgets (id CHAR(36) PRIMARY KEY, label VARCHAR(80) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'] };
const second: Migration = { version: '0002', name: 'add_widget_note',
  statements: ['ALTER TABLE widgets ADD COLUMN note VARCHAR(200) NULL'] };

before(async () => { assert(url, 'TEST_DATABASE_URL must be set.'); db = await openDatabase({ url }); });
after(async () => { if (db) await db.close(); });
beforeEach(async () => {
  await db.query('DROP TABLE IF EXISTS widgets');
  await db.query('DROP TABLE IF EXISTS schema_migrations');
});

test('a fresh database applies every migration in order', async () => {
  const result = await runMigrations(url!, { migrations: [first, second] });
  assert.deepEqual(result.applied, ['0001', '0002']);
  const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations ORDER BY version');
  assert.deepEqual(rows.map(r => r.version), ['0001', '0002']);
});

test('re-running an up-to-date database applies nothing', async () => {
  await runMigrations(url!, { migrations: [first, second] });
  const result = await runMigrations(url!, { migrations: [first, second] });
  assert.deepEqual(result.applied, []);
});

test('a new migration appended later is applied on its own', async () => {
  await runMigrations(url!, { migrations: [first] });
  const result = await runMigrations(url!, { migrations: [first, second] });
  assert.deepEqual(result.applied, ['0002']);
});

test('an edited applied migration is refused', async () => {
  await runMigrations(url!, { migrations: [first] });
  const tampered: Migration = { ...first, statements: [...first.statements, 'SELECT 1'] };
  await assert.rejects(() => runMigrations(url!, { migrations: [tampered] }), /checksum/i);
});

test('a failing migration stops the run and names the version', async () => {
  const broken: Migration = { version: '0002', name: 'broken', statements: ['THIS IS NOT SQL'] };
  await assert.rejects(() => runMigrations(url!, { migrations: [first, broken] }), /0002/);
  const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations');
  assert.deepEqual(rows.map(r => r.version), ['0001'], 'the successful migration stays recorded');
});

test('migrationStatus reports applied and pending versions', async () => {
  await runMigrations(url!, { migrations: [first] });
  const status = await migrationStatus(url!, { migrations: [first, second] });
  assert.deepEqual(status, [
    { version: '0001', name: 'create_widgets', applied: true },
    { version: '0002', name: 'add_widget_note', applied: false },
  ]);
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npm test -- tests/migration-runner.test.ts
```

Expected: FAIL — `server/migrate.ts` does not exist.

- [ ] **Step 3: Define the migration type and registry**

Create `server/migrations/types.ts`:

```ts
export interface Migration {
  /** Zero-padded, ordered, unique. Never reuse or renumber after release. */
  version: string;
  /** Human-readable snake_case summary of the change. */
  name: string;
  /** Executed in order. Each runs as its own statement; MySQL commits DDL implicitly. */
  statements: string[];
}
```

Create `server/migrations/index.ts`:

```ts
import type { Migration } from './types';

// Ordered registry. Append only — never edit or renumber a released migration,
// because the runner verifies the checksum of everything already applied.
export const migrations: Migration[] = [];
```

- [ ] **Step 4: Write the runner**

Create `server/migrate.ts`:

```ts
import { createHash } from 'node:crypto';
import mysql, { type Connection } from 'mysql2/promise';
import { migrations as registry } from './migrations/index';
import type { Migration } from './migrations/types';

const LOCK_NAME = 'leap_migrations';
const LOCK_TIMEOUT_SECONDS = 10;

const LEDGER = `CREATE TABLE IF NOT EXISTS schema_migrations (
  version      VARCHAR(64)  NOT NULL,
  name         VARCHAR(200) NOT NULL,
  checksum     CHAR(64)     NOT NULL,
  applied_at   DATETIME(3)  NOT NULL,
  execution_ms INT          NOT NULL,
  PRIMARY KEY (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

export function checksumOf(migration: Migration): string {
  return createHash('sha256').update(migration.statements.join(';\n')).digest('hex');
}

function assertUniqueVersions(list: Migration[]): void {
  const seen = new Set<string>();
  for (const migration of list) {
    if (seen.has(migration.version)) throw new Error(`Duplicate migration version ${migration.version}.`);
    seen.add(migration.version);
  }
}

async function connect(url: string): Promise<Connection> {
  const connection = await mysql.createConnection({ uri: url, multipleStatements: false, timezone: 'Z' });
  await connection.query(
    "SET SESSION sql_mode='STRICT_ALL_TABLES,NO_ENGINE_SUBSTITUTION,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO'");
  await connection.query("SET SESSION time_zone='+00:00'");
  return connection;
}

interface LedgerRow { version: string; checksum: string }

async function readLedger(connection: Connection): Promise<Map<string, string>> {
  await connection.query(LEDGER);
  const [rows] = await connection.query('SELECT version, checksum FROM schema_migrations');
  return new Map((rows as LedgerRow[]).map(row => [row.version, row.checksum]));
}

export async function runMigrations(
  url: string,
  options: { migrations?: Migration[]; log?: (line: string) => void } = {},
): Promise<{ applied: string[]; pending: string[] }> {
  const list = [...(options.migrations ?? registry)].sort((a, b) => a.version.localeCompare(b.version));
  assertUniqueVersions(list);
  const log = options.log ?? (() => {});
  const connection = await connect(url);
  try {
    // GET_LOCK is scoped to this connection, which is why the runner does not use the pool.
    const [lockRows] = await connection.query('SELECT GET_LOCK(?, ?) AS acquired', [LOCK_NAME, LOCK_TIMEOUT_SECONDS]);
    if (Number((lockRows as { acquired: number | null }[])[0]?.acquired) !== 1) {
      throw new Error('Another migration run holds the lock. Retry once it finishes.');
    }
    try {
      const ledger = await readLedger(connection);
      for (const migration of list) {
        const recorded = ledger.get(migration.version);
        if (recorded !== undefined && recorded !== checksumOf(migration)) {
          throw new Error(
            `Migration ${migration.version} (${migration.name}) has a checksum mismatch. ` +
            'An already-applied migration was edited. Restore the original file; ' +
            'express the change as a new migration instead.');
        }
      }
      const applied: string[] = [];
      for (const migration of list) {
        if (ledger.has(migration.version)) continue;
        const started = Date.now();
        try {
          // Statements run individually: MySQL commits DDL implicitly, so there is no
          // transaction to wrap them in and no rollback to offer.
          for (const statement of migration.statements) await connection.query(statement);
        } catch (error) {
          throw new Error(
            `Migration ${migration.version} (${migration.name}) failed: ${(error as Error).message}. ` +
            'The schema may be partially advanced. Restore from a backup before retrying.',
            { cause: error });
        }
        await connection.query(
          'INSERT INTO schema_migrations(version,name,checksum,applied_at,execution_ms) VALUES (?,?,?,UTC_TIMESTAMP(3),?)',
          [migration.version, migration.name, checksumOf(migration), Date.now() - started]);
        applied.push(migration.version);
        log(`applied ${migration.version} ${migration.name}`);
      }
      return { applied, pending: [] };
    } finally {
      await connection.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
    }
  } finally {
    await connection.end();
  }
}

export async function migrationStatus(
  url: string,
  options: { migrations?: Migration[] } = {},
): Promise<{ version: string; name: string; applied: boolean }[]> {
  const list = [...(options.migrations ?? registry)].sort((a, b) => a.version.localeCompare(b.version));
  const connection = await connect(url);
  try {
    const ledger = await readLedger(connection);
    return list.map(migration => ({ version: migration.version, name: migration.name, applied: ledger.has(migration.version) }));
  } finally {
    await connection.end();
  }
}
```

- [ ] **Step 5: Repoint the migration scripts**

Replace `scripts/migrate-database.ts` entirely:

```ts
import 'dotenv/config';
import { runMigrations } from '../server/migrate';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required.');
const result = await runMigrations(url, { log: line => console.log(line) });
console.log(JSON.stringify({ event: 'migration_complete', applied: result.applied }));
```

Create `scripts/migrate-status.ts`:

```ts
import 'dotenv/config';
import { migrationStatus } from '../server/migrate';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required.');
for (const row of await migrationStatus(url)) {
  console.log(`${row.applied ? 'applied' : 'pending'}  ${row.version}  ${row.name}`);
}
```

- [ ] **Step 6: Run the test to verify it passes**

```bash
npm test -- tests/migration-runner.test.ts
```

Expected: all six tests PASS.

- [ ] **Step 7: Commit**

```bash
git add server/migrate.ts server/migrations/ scripts/migrate-database.ts scripts/migrate-status.ts tests/migration-runner.test.ts
git commit -m "feat(db): add versioned migration runner with checksum ledger and advisory lock"
```

---

### Task 4: Initial schema migration

**Files:**
- Create: `server/migrations/0001_initial_schema.ts`
- Modify: `server/migrations/index.ts`
- Modify: `server/database.ts` (delete `migrateDatabase`)
- Modify: `server.ts`
- Modify: `scripts/create-admin.ts`
- Create: `tests/schema-constraints.test.ts`

**Interfaces:**
- Consumes: `Migration` from Task 3.
- Produces: the full translated schema; `migrations` registry now contains `0001`. `migrateDatabase` no longer exists — callers use `runMigrations`.

- [ ] **Step 1: Write the failing test**

Create `tests/schema-constraints.test.ts`. These cover the four translations that carry real risk of silent misbehaviour.

```ts
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openDatabase, parseJson, isDuplicateKeyError, type Database } from '../server/database';
import { runMigrations } from '../server/migrate';

const url = process.env.TEST_DATABASE_URL;
let db: Database;

async function newAccount(isOwner = false) {
  const id = randomUUID();
  await db.query(
    `INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'scrypt-v1$x$y', 'A', 'B', 'leader', 'Aleppo', 'Approved', isOwner]);
  return id;
}

before(async () => {
  assert(url, 'TEST_DATABASE_URL must be set.');
  db = await openDatabase({ url });
  for (const table of ['chess_messages','chess_rooms','chess_invitations','attachments','submissions',
    'visit_passes','site_settings','program_entries','audit_events','sessions','profiles','accounts','schema_migrations']) {
    await db.query(`DROP TABLE IF EXISTS ${table}`);
  }
  await runMigrations(url!);
});
after(async () => { if (db) await db.close(); });
beforeEach(async () => {
  await db.query('DELETE FROM program_entries');
  await db.query('DELETE FROM visit_passes');
  await db.query('DELETE FROM profiles');
  await db.query('DELETE FROM accounts');
});

test('only one account may be the program owner', async () => {
  await newAccount(true);
  await newAccount(false);
  await newAccount(false);
  const error = await newAccount(true).then(() => null, (caught: unknown) => caught);
  assert.ok(isDuplicateKeyError(error), 'a second owner must be rejected with errno 1062');
});

test('CHECK constraints reject an invalid role', async () => {
  await assert.rejects(() => db.query(
    `INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [randomUUID(), 'x@example.invalid', 'xuser', 'h', 'A', 'B', 'not_a_role', 'Aleppo', 'Approved', false]));
});

test('JSON_SET writes a real array, not an escaped string', async () => {
  const author = await newAccount();
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'T', rsvps: [] }), author, 'published']);
  await db.query(`UPDATE program_entries SET data=JSON_SET(data,'$.rsvps',JSON_EXTRACT(?,'$')) WHERE id=?`,
    [JSON.stringify(['u1', 'u2']), id]);
  const { rows } = await db.query<{ data: unknown }>('SELECT data FROM program_entries WHERE id=?', [id]);
  assert.deepEqual(parseJson<{ rsvps: string[] }>(rows[0].data).rsvps, ['u1', 'u2']);
});

test('JSON_MERGE_PATCH merges a partial document', async () => {
  const id = await newAccount();
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)', [id, JSON.stringify({ name: 'Sam', status: 'Pending Approval' })]);
  await db.query('UPDATE profiles SET data=JSON_MERGE_PATCH(data,?) WHERE id=?', [JSON.stringify({ status: 'Approved' }), id]);
  const { rows } = await db.query<{ data: unknown }>('SELECT data FROM profiles WHERE id=?', [id]);
  assert.deepEqual(parseJson<{ name: string; status: string }>(rows[0].data), { name: 'Sam', status: 'Approved' });
});

test('the visit pass upsert replaces the row for an existing pair', async () => {
  const a = await newAccount(); const b = await newAccount();
  const upsert = `INSERT INTO visit_passes(id,requester_id,target_id,pass_type,status,duration,message)
    VALUES (?,?,?,?,?,?,?)
    ON DUPLICATE KEY UPDATE id=VALUES(id),pass_type=VALUES(pass_type),status=VALUES(status),
      duration=VALUES(duration),message=VALUES(message),requested_at=UTC_TIMESTAMP(3)`;
  await db.query(upsert, ['v1', a, b, 'request', 'pending', '1_week', 'first']);
  await db.query(upsert, ['v2', a, b, 'invitation', 'approved', '1_month', 'second']);
  const { rows } = await db.query<{ id: string; status: string; message: string }>('SELECT id,status,message FROM visit_passes');
  assert.equal(rows.length, 1);
  assert.deepEqual({ id: rows[0].id, status: rows[0].status, message: rows[0].message },
    { id: 'v2', status: 'approved', message: 'second' });
});

test('a foreign key blocks an orphaned profile', async () => {
  await assert.rejects(() => db.query('INSERT INTO profiles(id,data) VALUES (?,?)', [randomUUID(), '{}']));
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npm test -- tests/schema-constraints.test.ts
```

Expected: FAIL — no tables exist; the registry is empty.

- [ ] **Step 3: Write the initial schema migration**

Create `server/migrations/0001_initial_schema.ts`. This is the direct translation of the former `migrateDatabase` body.

```ts
import type { Migration } from './types';

const TABLE = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

export const initialSchema: Migration = {
  version: '0001',
  name: 'initial_schema',
  statements: [
    `CREATE TABLE accounts (
      id CHAR(36) NOT NULL,
      email VARCHAR(254) NOT NULL,
      username VARCHAR(64) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(80) NOT NULL,
      surname VARCHAR(80) NOT NULL,
      role VARCHAR(20) NOT NULL,
      city VARCHAR(40) NOT NULL,
      status VARCHAR(20) NOT NULL,
      is_owner TINYINT(1) NOT NULL DEFAULT 0,
      -- MySQL has no partial indexes. This column is 1 for the owner and NULL for
      -- everyone else; because unique keys ignore NULL, it permits many non-owners
      -- while rejecting a second owner.
      owner_singleton TINYINT(1) GENERATED ALWAYS AS (IF(is_owner=1,1,NULL)) STORED,
      created_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      PRIMARY KEY (id),
      UNIQUE KEY accounts_email_idx (email),
      UNIQUE KEY accounts_username_idx (username),
      UNIQUE KEY accounts_owner_idx (owner_singleton),
      KEY accounts_scope_idx (city, status, role),
      CONSTRAINT accounts_role_chk CHECK (role IN ('master_admin','system_admin','leader','trainer','volunteer','guest')),
      CONSTRAINT accounts_status_chk CHECK (status IN ('Pending Approval','Approved','Rejected'))
    ) ${TABLE}`,

    `CREATE TABLE profiles (
      id CHAR(36) NOT NULL,
      data JSON NOT NULL,
      revision INT NOT NULL DEFAULT 1,
      updated_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      PRIMARY KEY (id),
      CONSTRAINT profiles_account_fk FOREIGN KEY (id) REFERENCES accounts(id) ON DELETE CASCADE
    ) ${TABLE}`,

    `CREATE TABLE sessions (
      token_hash CHAR(64) NOT NULL,
      account_id CHAR(36) NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      expires_at DATETIME(3) NOT NULL,
      PRIMARY KEY (token_hash),
      KEY sessions_account_idx (account_id),
      KEY sessions_expiry_idx (expires_at),
      CONSTRAINT sessions_account_fk FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    ) ${TABLE}`,

    `CREATE TABLE audit_events (
      id BIGINT NOT NULL AUTO_INCREMENT,
      actor_id CHAR(36) NULL,
      action VARCHAR(80) NOT NULL,
      target_id CHAR(36) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      PRIMARY KEY (id)
    ) ${TABLE}`,

    `CREATE TABLE program_entries (
      id CHAR(36) NOT NULL,
      kind VARCHAR(20) NOT NULL,
      data JSON NOT NULL,
      author_id CHAR(36) NOT NULL,
      publication_status VARCHAR(20) NOT NULL DEFAULT 'pending',
      revision INT NOT NULL DEFAULT 1,
      created_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      PRIMARY KEY (id),
      KEY program_entries_scope_idx (kind, publication_status, created_at),
      KEY program_entries_author_idx (author_id),
      CONSTRAINT program_entries_author_fk FOREIGN KEY (author_id) REFERENCES accounts(id) ON DELETE RESTRICT,
      CONSTRAINT program_entries_kind_chk CHECK (kind IN ('event','initiative')),
      CONSTRAINT program_entries_status_chk CHECK (publication_status IN ('pending','published','rejected'))
    ) ${TABLE}`,

    `CREATE TABLE site_settings (
      singleton_id INT NOT NULL,
      data JSON NOT NULL,
      revision INT NOT NULL DEFAULT 1,
      updated_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      PRIMARY KEY (singleton_id),
      CONSTRAINT site_settings_singleton_chk CHECK (singleton_id = 1)
    ) ${TABLE}`,

    `CREATE TABLE visit_passes (
      id CHAR(36) NOT NULL,
      requester_id CHAR(36) NOT NULL,
      target_id CHAR(36) NOT NULL,
      pass_type VARCHAR(20) NOT NULL,
      status VARCHAR(20) NOT NULL,
      duration VARCHAR(20) NULL,
      message TEXT NOT NULL,
      requested_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      approved_at DATETIME(3) NULL,
      expires_at DATETIME(3) NULL,
      PRIMARY KEY (id),
      UNIQUE KEY visit_passes_pair_idx (requester_id, target_id),
      KEY visit_passes_participants_idx (requester_id, target_id, status),
      KEY visit_passes_target_idx (target_id),
      CONSTRAINT visit_passes_requester_fk FOREIGN KEY (requester_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT visit_passes_target_fk FOREIGN KEY (target_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT visit_passes_type_chk CHECK (pass_type IN ('request','invitation')),
      CONSTRAINT visit_passes_status_chk CHECK (status IN ('pending','approved','rejected','revoked')),
      CONSTRAINT visit_passes_duration_chk CHECK (duration IS NULL OR duration IN ('1_day','3_days','1_week','1_month','permanent'))
    ) ${TABLE}`,

    `CREATE TABLE submissions (
      id CHAR(36) NOT NULL,
      actor_id CHAR(36) NOT NULL,
      kind VARCHAR(30) NOT NULL,
      payload JSON NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'received',
      created_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      PRIMARY KEY (id),
      KEY submissions_queue_idx (kind, status, created_at),
      KEY submissions_actor_idx (actor_id),
      CONSTRAINT submissions_actor_fk FOREIGN KEY (actor_id) REFERENCES accounts(id) ON DELETE RESTRICT,
      CONSTRAINT submissions_kind_chk CHECK (kind IN ('contact','resource_notify','resource_suggestion','lobby_notify','lobby_suggestion')),
      CONSTRAINT submissions_status_chk CHECK (status IN ('received','reviewed','resolved'))
    ) ${TABLE}`,

    `CREATE TABLE attachments (
      id CHAR(36) NOT NULL,
      owner_id CHAR(36) NOT NULL,
      attachment_kind VARCHAR(30) NOT NULL,
      original_name VARCHAR(160) NOT NULL,
      media_type VARCHAR(40) NOT NULL,
      size_bytes INT NOT NULL,
      sha256 CHAR(64) NOT NULL,
      content MEDIUMBLOB NOT NULL,
      bound TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      PRIMARY KEY (id),
      KEY attachments_owner_idx (owner_id, created_at),
      CONSTRAINT attachments_owner_fk FOREIGN KEY (owner_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT attachments_kind_chk CHECK (attachment_kind IN ('smart_goals','crystal_assessment')),
      CONSTRAINT attachments_media_chk CHECK (media_type = 'application/pdf'),
      CONSTRAINT attachments_size_chk CHECK (size_bytes BETWEEN 5 AND 5242880)
    ) ${TABLE}`,

    `CREATE TABLE chess_invitations (
      id CHAR(36) NOT NULL,
      sender_id CHAR(36) NOT NULL,
      target_id CHAR(36) NOT NULL,
      time_control VARCHAR(10) NOT NULL,
      preferred_color VARCHAR(10) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      room_id CHAR(36) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      responded_at DATETIME(3) NULL,
      PRIMARY KEY (id),
      KEY chess_invitations_participant_idx (sender_id, target_id, status, created_at),
      KEY chess_invitations_target_idx (target_id),
      CONSTRAINT chess_invitations_sender_fk FOREIGN KEY (sender_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT chess_invitations_target_fk FOREIGN KEY (target_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT chess_invitations_time_chk CHECK (time_control IN ('none','1m','3m','5m','10m')),
      CONSTRAINT chess_invitations_color_chk CHECK (preferred_color IN ('white','black','random')),
      CONSTRAINT chess_invitations_status_chk CHECK (status IN ('pending','accepted','declined','cancelled')),
      CONSTRAINT chess_invitations_distinct_chk CHECK (sender_id <> target_id)
    ) ${TABLE}`,

    `CREATE TABLE chess_rooms (
      id CHAR(36) NOT NULL,
      white_id CHAR(36) NOT NULL,
      black_id CHAR(36) NOT NULL,
      invitation_id CHAR(36) NULL,
      time_control VARCHAR(10) NOT NULL,
      pgn TEXT NOT NULL,
      fen VARCHAR(120) NOT NULL,
      turn CHAR(1) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      winner VARCHAR(10) NULL,
      end_reason VARCHAR(40) NULL,
      draw_offered_by CHAR(1) NULL,
      revision INT NOT NULL DEFAULT 1,
      white_remaining_ms BIGINT NULL,
      black_remaining_ms BIGINT NULL,
      last_move_at DATETIME(3) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      completed_at DATETIME(3) NULL,
      PRIMARY KEY (id),
      UNIQUE KEY chess_rooms_invitation_idx (invitation_id),
      KEY chess_rooms_participant_idx (white_id, black_id, status, updated_at),
      KEY chess_rooms_black_idx (black_id),
      CONSTRAINT chess_rooms_white_fk FOREIGN KEY (white_id) REFERENCES accounts(id) ON DELETE RESTRICT,
      CONSTRAINT chess_rooms_black_fk FOREIGN KEY (black_id) REFERENCES accounts(id) ON DELETE RESTRICT,
      CONSTRAINT chess_rooms_invitation_fk FOREIGN KEY (invitation_id) REFERENCES chess_invitations(id) ON DELETE SET NULL,
      CONSTRAINT chess_rooms_time_chk CHECK (time_control IN ('none','1m','3m','5m','10m')),
      CONSTRAINT chess_rooms_turn_chk CHECK (turn IN ('w','b')),
      CONSTRAINT chess_rooms_status_chk CHECK (status IN ('active','completed')),
      CONSTRAINT chess_rooms_winner_chk CHECK (winner IS NULL OR winner IN ('w','b','draw')),
      CONSTRAINT chess_rooms_draw_chk CHECK (draw_offered_by IS NULL OR draw_offered_by IN ('w','b')),
      CONSTRAINT chess_rooms_distinct_chk CHECK (white_id <> black_id)
    ) ${TABLE}`,

    `CREATE TABLE chess_messages (
      id CHAR(36) NOT NULL,
      room_id CHAR(36) NOT NULL,
      sender_id CHAR(36) NOT NULL,
      message VARCHAR(500) NOT NULL,
      is_reaction TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT UTC_TIMESTAMP(3),
      PRIMARY KEY (id),
      KEY chess_messages_room_idx (room_id, created_at),
      KEY chess_messages_sender_idx (sender_id),
      CONSTRAINT chess_messages_room_fk FOREIGN KEY (room_id) REFERENCES chess_rooms(id) ON DELETE CASCADE,
      CONSTRAINT chess_messages_sender_fk FOREIGN KEY (sender_id) REFERENCES accounts(id) ON DELETE CASCADE
    ) ${TABLE}`,
  ],
};
```

Note the `pgn TEXT NOT NULL` and `message TEXT NOT NULL` columns have no `DEFAULT ''`: MySQL forbids defaults on `TEXT`. Every insert in the application already supplies these values explicitly, except `chess_rooms.pgn`, which Task 7 changes to pass `''`.

- [ ] **Step 4: Register the migration**

Replace the body of `server/migrations/index.ts`:

```ts
import type { Migration } from './types';
import { initialSchema } from './0001_initial_schema';

// Ordered registry. Append only — never edit or renumber a released migration,
// because the runner verifies the checksum of everything already applied.
export const migrations: Migration[] = [initialSchema];
```

- [ ] **Step 5: Delete the old schema function**

Remove the entire `migrateDatabase` function from `server/database.ts` (it is the last export in the file).

- [ ] **Step 6: Rewire the server**

In `server.ts`, replace the import and the migration call.

```ts
import { openDatabase } from './server/database';
import { runMigrations } from './server/migrate';
```

Then replace the database setup block:

```ts
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required. There is no embedded database fallback.');
  if (!production || process.env.MIGRATE_ON_START === 'true') await runMigrations(databaseUrl);
  const db = await openDatabase({ url: databaseUrl });
  try {
```

Delete the now-unused `directory: process.env.DEV_DATABASE_DIR` argument and the old `if (!production || ...) await migrateDatabase(db);` line.

- [ ] **Step 7: Rewire the admin provisioning script**

In `scripts/create-admin.ts`, replace the first three lines after the imports:

```ts
import 'dotenv/config';
import { openDatabase } from '../server/database';
import { runMigrations } from '../server/migrate';
import { registerAccount } from '../server/accounts';

// Run from a trusted terminal. Never expose this operation as a public endpoint.
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required.');
await runMigrations(url);
const db = await openDatabase({ url });
try {
```

Delete the `await migrateDatabase(db);` line that followed. The rest of the file is unchanged.

- [ ] **Step 8: Run the test to verify it passes**

```bash
npm test -- tests/schema-constraints.test.ts
```

Expected: all seven tests PASS. In particular the owner test must fail the *fourth* insert, not the second.

- [ ] **Step 9: Apply the migration to the development database and inspect it**

```bash
npm run db:migrate && npm run db:migrate:status
```

Expected: `applied 0001 initial_schema`, then `applied  0001  initial_schema`.

- [ ] **Step 10: Commit**

```bash
git add server/migrations/ server/database.ts server.ts scripts/create-admin.ts tests/schema-constraints.test.ts
git commit -m "feat(db): add the initial mysql schema migration and retire the boot-time schema function"
```

---

### Task 5: Port `server/accounts.ts`

**Files:**
- Modify: `server/accounts.ts`
- Create: `tests/accounts-mysql.test.ts`

**Interfaces:**
- Consumes: `openDatabase`, `isDuplicateKeyError` (Task 2); `runMigrations` (Task 3).
- Produces: unchanged exports — `sessionFor`, `createSession`, `findSession`, `registerAccount`, `AccountRow`.

Translations in this file: `$n` → `?`; `NOW()` → `UTC_TIMESTAMP(3)`; `INTERVAL '8 hours'` → `INTERVAL 8 HOUR`; `INSERT ... RETURNING *` → insert-then-select; PostgreSQL error `23505` → `isDuplicateKeyError`.

- [ ] **Step 1: Write the failing test**

Create `tests/accounts-mysql.test.ts`:

```ts
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, type Database } from '../server/database';
import { runMigrations } from '../server/migrate';
import { registerAccount, createSession, findSession } from '../server/accounts';

const url = process.env.TEST_DATABASE_URL;
let db: Database;
const input = { name: 'Test', surname: 'Owner', username: 'bootstrapowner', email: 'owner@example.invalid',
  password: 'Synthetic owner test password!', city: 'Aleppo', role: 'leader' } as const;

before(async () => { assert(url, 'TEST_DATABASE_URL must be set.'); await runMigrations(url!); db = await openDatabase({ url }); });
after(async () => { if (db) await db.close(); });
beforeEach(async () => { await db.query('DELETE FROM sessions'); await db.query('DELETE FROM audit_events'); await db.query('DELETE FROM profiles'); await db.query('DELETE FROM accounts'); });

test('owner provisioning is atomic, unique and mints no browser session', async () => {
  await registerAccount(db, input, undefined, true);
  const account = (await db.query<{ role: string; status: string; is_owner: boolean }>(
    'SELECT role,status,is_owner FROM accounts')).rows[0];
  assert.deepEqual(account, { role: 'master_admin', status: 'Approved', is_owner: true });
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM sessions')).rows[0].count), 0);
  await assert.rejects(() => registerAccount(db, { ...input, username: 'secondowner', email: 'second@example.invalid' }, undefined, true));
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM accounts')).rows[0].count), 1);
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM profiles')).rows[0].count), 1);
});

test('a duplicate email is reported as a 409, not a 500', async () => {
  await registerAccount(db, input, undefined, true);
  const error = await registerAccount(db, { ...input, username: 'otheruser' }).then(() => null, (caught: unknown) => caught);
  assert.equal((error as { status?: number })?.status, 409);
});

test('registration returns the stored account row', async () => {
  const result = await registerAccount(db, input, undefined, true);
  assert.equal(result.session.email, input.email);
  assert.equal(result.session.role, 'master_admin');
  assert.equal(result.profile.revision, 1);
});

test('a session resolves to its account and expires in the future', async () => {
  const created = await registerAccount(db, input, undefined, true);
  const token = await db.transaction(tx => createSession(tx, created.session.profileId));
  const session = await findSession(db, token);
  assert.equal(session?.email, input.email);
  const { rows } = await db.query<{ ahead: number }>(
    'SELECT COUNT(*) AS ahead FROM sessions WHERE expires_at > UTC_TIMESTAMP(3)');
  assert.equal(Number(rows[0].ahead), 1);
});

test('creating a session purges the previous token and expired rows', async () => {
  const created = await registerAccount(db, input, undefined, true);
  const first = await db.transaction(tx => createSession(tx, created.session.profileId));
  await db.transaction(tx => createSession(tx, created.session.profileId, first));
  assert.equal(await findSession(db, first), null);
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM sessions')).rows[0].count), 1);
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npm test -- tests/accounts-mysql.test.ts
```

Expected: FAIL — the queries still use `$1` placeholders, which MySQL rejects as a syntax error.

- [ ] **Step 3: Port the queries**

In `server/accounts.ts`, update the import and the three query-bearing functions.

```ts
import { hashPassword, hashToken, HttpError, registrationSchema } from './security';
import type { Database, Queryable } from './database';
import { isDuplicateKeyError } from './database';
```

`createSession`:

```ts
export async function createSession(tx: Queryable, accountId: string, oldToken?: string) {
  const token = randomBytes(32).toString('hex');
  if (oldToken) await tx.query('DELETE FROM sessions WHERE token_hash = ?', [hashToken(oldToken)]);
  await tx.query('DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP(3)');
  await tx.query(
    'INSERT INTO sessions(token_hash, account_id, expires_at) VALUES (?, ?, UTC_TIMESTAMP(3) + INTERVAL 8 HOUR)',
    [hashToken(token), accountId]);
  return token;
}
```

`findSession`:

```ts
export async function findSession(db: Queryable, token?: string): Promise<AuthSession | null> {
  if (!token) return null;
  const result = await db.query<AccountRow>(`SELECT a.* FROM accounts a JOIN sessions s ON a.id = s.account_id
    WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP(3) AND a.status <> 'Rejected'`, [hashToken(token)]);
  return result.rows[0] ? sessionFor(result.rows[0]) : null;
}
```

In `registerAccount`, replace the transaction body and the catch clause. MySQL has no `RETURNING`, so the row is read back by primary key inside the same transaction.

```ts
    return await db.transaction(async tx => {
      await tx.query(`INSERT INTO accounts
        (id,email,username,password_hash,name,surname,role,city,status,is_owner)
        VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [id,value.email,value.username,passwordHash,value.name,value.surname,role,value.city,status,bootstrapOwner]);
      // MySQL has no RETURNING; the row is read back inside the same transaction.
      const { rows } = await tx.query<AccountRow>('SELECT * FROM accounts WHERE id = ?', [id]);
      await tx.query('INSERT INTO profiles(id,data) VALUES (?,?)', [id, JSON.stringify(profile)]);
      const token = bootstrapOwner ? '' : await createSession(tx, id, oldToken);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'account.register',?)", [id, id]);
      return { session: sessionFor(rows[0]), profile: { ...profile, revision: 1 }, token };
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new HttpError(409, 'That email or username is already registered.');
    throw error;
  }
```

Note the audit insert now passes `id` twice: PostgreSQL allowed `$1` to be reused, MySQL's `?` is strictly positional.

- [ ] **Step 4: Run the test to verify it passes**

```bash
npm test -- tests/accounts-mysql.test.ts
```

Expected: all five tests PASS.

- [ ] **Step 5: Confirm no PostgreSQL placeholders remain in this file**

```bash
grep -n '\$[0-9]' server/accounts.ts || echo "clean"
```

Expected: `clean`.

- [ ] **Step 6: Commit**

```bash
git add server/accounts.ts tests/accounts-mysql.test.ts
git commit -m "refactor(db): port accounts queries to mysql"
```

---

### Task 6: Port `server/api.ts`

**Files:**
- Modify: `server/api.ts:39` (login), `server/api.ts:50` (logout), `server/api.ts` health/ready probes
- Test: covered by `tests/security-api.test.ts` after Task 9 repoints it; verified directly here

**Interfaces:**
- Consumes: ported `accounts.ts` (Task 5).
- Produces: unchanged route behaviour.

This file has three query sites. The login query is the one that needs care: PostgreSQL reuses `$1` for two comparisons, and MySQL's `?` is positional, so the parameter must be supplied twice.

- [ ] **Step 1: Port the three queries**

Login:

```ts
    const { rows } = await db.query<AccountRow>('SELECT * FROM accounts WHERE email = ? OR username = ?',
      [input.identifier, input.identifier]);
```

Logout:

```ts
    if (token) await db.query('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
```

The `/health` and `/ready` probes use `SELECT 1 FROM accounts LIMIT 1`, which is already valid MySQL — leave them unchanged.

- [ ] **Step 2: Verify no placeholders remain and the tree type-checks**

```bash
grep -n '\$[0-9]' server/api.ts || echo "clean"
npm run lint
```

Expected: `clean`, then no type errors.

- [ ] **Step 3: Write a login round-trip test**

Append to `tests/accounts-mysql.test.ts`:

```ts
test('login resolves an account by either email or username', async () => {
  await registerAccount(db, input, undefined, true);
  for (const identifier of [input.email, input.username]) {
    const { rows } = await db.query<{ id: string }>('SELECT * FROM accounts WHERE email = ? OR username = ?',
      [identifier, identifier]);
    assert.equal(rows.length, 1, `identifier ${identifier} must resolve exactly one account`);
  }
});
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npm test -- tests/accounts-mysql.test.ts
```

Expected: all six tests PASS.

- [ ] **Step 5: Commit**

```bash
git add server/api.ts tests/accounts-mysql.test.ts
git commit -m "refactor(db): port api auth queries to mysql positional parameters"
```

---

### Task 7: Port `server/profiles.ts`

**Files:**
- Modify: `server/profiles.ts`
- Create: `tests/profiles-mysql.test.ts`

**Interfaces:**
- Consumes: `parseJson`, `inList` (Task 2).
- Produces: unchanged `profileRoutes(db, production)` export.

Translations: `$n` → `?` (with the reused `$1` in the directory query expanded); `FOR UPDATE OF p,a` → `FOR UPDATE`; `data || $1::jsonb` → `JSON_MERGE_PATCH(data, ?)`; `id=ANY($2::text[])` → `inList`; `NOW()` → `UTC_TIMESTAMP(3)`; JSON column reads wrapped in `parseJson`.

- [ ] **Step 1: Write the failing test**

Create `tests/profiles-mysql.test.ts`:

```ts
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openDatabase, parseJson, inList, type Database } from '../server/database';
import { runMigrations } from '../server/migrate';

const url = process.env.TEST_DATABASE_URL;
let db: Database;

async function seed(city = 'Aleppo', status = 'Approved', role = 'leader') {
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'A', 'B', role, city, status, false]);
  await db.query('INSERT INTO profiles(id,data) VALUES (?,?)',
    [id, JSON.stringify({ id, name: 'A', surname: 'B', city, role, status })]);
  return id;
}

before(async () => { assert(url, 'TEST_DATABASE_URL must be set.'); await runMigrations(url!); db = await openDatabase({ url }); });
after(async () => { if (db) await db.close(); });
beforeEach(async () => { await db.query('DELETE FROM attachments'); await db.query('DELETE FROM profiles'); await db.query('DELETE FROM accounts'); });

test('the approval merge patch preserves unrelated profile fields', async () => {
  const id = await seed();
  await db.query('UPDATE profiles SET data=JSON_MERGE_PATCH(data,?),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',
    [JSON.stringify({ status: 'Rejected' }), id]);
  const { rows } = await db.query<{ data: unknown; revision: number }>('SELECT data,revision FROM profiles WHERE id=?', [id]);
  const data = parseJson<{ name: string; status: string }>(rows[0].data);
  assert.equal(data.status, 'Rejected');
  assert.equal(data.name, 'A', 'unrelated fields must survive the patch');
  assert.equal(rows[0].revision, 2);
});

test('an attachment ownership lookup uses a safe IN list', async () => {
  const owner = await seed();
  const ids = [randomUUID(), randomUUID()];
  for (const id of ids) {
    await db.query(`INSERT INTO attachments(id,owner_id,attachment_kind,original_name,media_type,size_bytes,sha256,content)
      VALUES (?,?,?,?,?,?,?,?)`,
      [id, owner, 'smart_goals', 'd.pdf', 'application/pdf', 100, 'a'.repeat(64), Buffer.from('%PDF-x')]);
  }
  const list = inList(ids);
  const { rows } = await db.query<{ id: string }>(
    `SELECT id FROM attachments WHERE owner_id=? AND id IN ${list.clause}`, [owner, ...list.values]);
  assert.equal(rows.length, 2);
});

test('an empty IN list matches nothing rather than erroring', async () => {
  const list = inList([]);
  const { rows } = await db.query<{ id: string }>(`SELECT id FROM attachments WHERE id IN ${list.clause}`, list.values);
  assert.equal(rows.length, 0);
});

test('the directory query returns the actor plus approved peers', async () => {
  const actor = await seed('Aleppo', 'Approved', 'leader');
  await seed('Aleppo', 'Approved', 'leader');
  await seed('Homs', 'Pending Approval', 'leader');
  const { rows } = await db.query<{ id: string }>(
    `SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner
     FROM profiles p JOIN accounts a ON a.id = p.id
     WHERE a.id = ? OR (? = 'Approved' AND (
       ? = 'master_admin' OR (? = 'system_admin' AND a.city = ?) OR
       (? NOT IN ('master_admin','system_admin') AND a.status = 'Approved')))
     ORDER BY p.id LIMIT ? OFFSET ?`,
    [actor, 'Approved', 'leader', 'leader', 'Aleppo', 'leader', 101, 0]);
  assert.equal(rows.length, 2, 'the pending profile in another city must be excluded');
});

test('a row-locking select works without the OF clause', async () => {
  const id = await seed();
  const locked = await db.transaction(async tx => {
    const { rows } = await tx.query<{ revision: number }>(
      `SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner FROM profiles p
       JOIN accounts a ON a.id = p.id WHERE p.id = ? FOR UPDATE`, [id]);
    return rows[0].revision;
  });
  assert.equal(locked, 1);
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npm test -- tests/profiles-mysql.test.ts
```

Expected: FAIL — `inList` assertions pass but the migration-dependent inserts fail if Task 4 was skipped; if Task 4 is complete this task's tests pass and only the source port remains. Confirm the failures are the ones you expect before continuing.

- [ ] **Step 3: Port the directory query**

In `server/profiles.ts`, add `parseJson` and `inList` to the `./database` import, then replace the `router.get('/')` query. The reused `$1`/`$2`/`$3` parameters become repeated positional arguments.

```ts
    const { rows } = await db.query<ProfileRow>(`SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner
      FROM profiles p JOIN accounts a ON a.id = p.id
      WHERE a.id = ? OR (? = 'Approved' AND (
        ? = 'master_admin' OR (? = 'system_admin' AND a.city = ?) OR
        (? NOT IN ('master_admin','system_admin') AND a.status = 'Approved')))
      ORDER BY p.id LIMIT ? OFFSET ?`,
      [actor.profileId, actor.status, actor.role, actor.role, actor.city, actor.role, limit + 1, offset]);
    res.json({ profiles: rows.slice(0, limit).map(row => present({ ...row, data: parseJson(row.data) }, actor)),
      nextOffset: rows.length > limit ? offset + limit : null });
```

- [ ] **Step 4: Port the profile update transaction**

Replace the locking select, the attachment queries, and the two writes in `router.patch('/:id')`.

```ts
      const { rows } = await tx.query<ProfileRow>(`SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner FROM profiles p
        JOIN accounts a ON a.id = p.id WHERE p.id = ? FOR UPDATE`, [req.params.id]);
      const row = rows[0] ? { ...rows[0], data: parseJson<LeaderProfile>(rows[0].data) } : undefined;
```

`FOR UPDATE OF p,a` is not valid on MariaDB 10.4; plain `FOR UPDATE` locks both joined tables, which is the same set of rows.

Attachment binding and cleanup:

```ts
      if(attachmentIds.length){
        const owned=inList(attachmentIds);
        const found=await tx.query<{id:string}>(
          `SELECT id FROM attachments WHERE owner_id=? AND id IN ${owned.clause}`,[data.id,...owned.values]);
        if(found.rows.length!==new Set(attachmentIds).size)throw new HttpError(403,'One or more attachments are unavailable.');
        await tx.query(`UPDATE attachments SET bound=TRUE WHERE owner_id=? AND id IN ${owned.clause}`,[data.id,...owned.values]);
      }
```

```ts
      if(removedAttachmentIds.length){
        const removed=inList(removedAttachmentIds);
        await tx.query(`DELETE FROM attachments WHERE owner_id=? AND id IN ${removed.clause}`,[data.id,...removed.values]);
      }
```

Final writes:

```ts
      await tx.query('UPDATE profiles SET data=?, revision=revision+1, updated_at=UTC_TIMESTAMP(3) WHERE id=?', [JSON.stringify(data), data.id]);
      await tx.query('UPDATE accounts SET name=?,surname=?,city=? WHERE id=?', [data.name, data.surname, data.city, data.id]);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'profile.update',?)", [actor.profileId, data.id]);
```

- [ ] **Step 5: Port the approval and role routes**

In `router.patch('/:id/approval')`:

```ts
      const { rows } = await tx.query<AccountRow>('SELECT * FROM accounts WHERE id=? FOR UPDATE', [req.params.id]);
      ...
      await tx.query('UPDATE accounts SET status=? WHERE id=?', [status,target.id]);
      await tx.query('UPDATE profiles SET data=JSON_MERGE_PATCH(data,?),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?', [JSON.stringify({ status }),target.id]);
      if (status === 'Rejected') await tx.query('DELETE FROM sessions WHERE account_id=?', [target.id]);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,?,?)", [actor.profileId,`account.${status.toLowerCase()}`,target.id]);
```

In `router.patch('/:id/role')`:

```ts
      const { rows } = await tx.query<AccountRow>('SELECT * FROM accounts WHERE id=? FOR UPDATE', [req.params.id]);
      ...
      await tx.query('UPDATE accounts SET role=? WHERE id=?', [role,target.id]);
      await tx.query('UPDATE profiles SET data=JSON_MERGE_PATCH(data,?),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?', [JSON.stringify({ role }),target.id]);
      await tx.query('DELETE FROM sessions WHERE account_id=?', [target.id]);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'account.role',?)", [actor.profileId,target.id]);
```

`JSON_MERGE_PATCH` takes the JSON text parameter directly — do not wrap it in `CAST(... AS JSON)`, which MariaDB 10.4 does not support.

- [ ] **Step 6: Run the tests to verify they pass**

```bash
npm test -- tests/profiles-mysql.test.ts
grep -n '\$[0-9]' server/profiles.ts || echo "clean"
npm run lint
```

Expected: all five tests PASS, `clean`, no type errors.

- [ ] **Step 7: Commit**

```bash
git add server/profiles.ts tests/profiles-mysql.test.ts
git commit -m "refactor(db): port profile queries to mysql json functions and positional parameters"
```

---

### Task 8: Port `server/program.ts`

**Files:**
- Modify: `server/program.ts`
- Create: `tests/program-mysql.test.ts`

**Interfaces:**
- Consumes: `parseJson`, `inList` (Task 2).
- Produces: unchanged `programRoutes(db, production)` export.

This is the largest file. Translations: `$n` → `?`; `jsonb_set` → `JSON_SET` + `JSON_EXTRACT`; `ON CONFLICT` → `ON DUPLICATE KEY UPDATE`; `UPDATE ... RETURNING *` → update-then-select; `= ANY($1::text[])` → `inList`; `INTERVAL '24 hours'` → `INTERVAL 24 HOUR`; `EXTRACT(EPOCH FROM ...)` → `TIMESTAMPDIFF(MICROSECOND, ...)`; `NOW()` → `UTC_TIMESTAMP(3)`; JSON reads wrapped in `parseJson`; boolean literal parameter in the entries query.

- [ ] **Step 1: Write the failing test**

Create `tests/program-mysql.test.ts`:

```ts
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Chess } from 'chess.js';
import { openDatabase, parseJson, type Database } from '../server/database';
import { runMigrations } from '../server/migrate';

const url = process.env.TEST_DATABASE_URL;
let db: Database;

async function seed() {
  const id = randomUUID();
  await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, `${id}@example.invalid`, id.slice(0, 20), 'h', 'A', 'B', 'leader', 'Aleppo', 'Approved', false]);
  return id;
}

before(async () => { assert(url, 'TEST_DATABASE_URL must be set.'); await runMigrations(url!); db = await openDatabase({ url }); });
after(async () => { if (db) await db.close(); });
beforeEach(async () => {
  for (const table of ['chess_messages','chess_rooms','chess_invitations','submissions','visit_passes','program_entries','site_settings','accounts']) {
    await db.query(`DELETE FROM ${table}`);
  }
});

test('an RSVP toggle stores a JSON array, never an escaped string', async () => {
  const author = await seed();
  const id = randomUUID();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [id, 'event', JSON.stringify({ title: 'T', rsvps: [author] }), author, 'published']);
  await db.query(`UPDATE program_entries SET data=JSON_SET(data,'$.rsvps',JSON_EXTRACT(?,'$')),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?`,
    [JSON.stringify([]), id]);
  const { rows } = await db.query<{ data: unknown }>('SELECT data FROM program_entries WHERE id=?', [id]);
  const data = parseJson<{ rsvps: unknown }>(rows[0].data);
  assert.ok(Array.isArray(data.rsvps), 'rsvps must be a JSON array');
  assert.equal((data.rsvps as unknown[]).length, 0);
});

test('the entries visibility filter accepts a boolean manager flag', async () => {
  const author = await seed();
  await db.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES (?,?,?,?,?)',
    [randomUUID(), 'event', '{"title":"hidden"}', author, 'pending']);
  const asStranger = await db.query<{ id: string }>(
    `SELECT * FROM program_entries WHERE publication_status='published' OR author_id=? OR ?=TRUE ORDER BY created_at DESC LIMIT 500`,
    [randomUUID(), false]);
  assert.equal(asStranger.rows.length, 0);
  const asManager = await db.query<{ id: string }>(
    `SELECT * FROM program_entries WHERE publication_status='published' OR author_id=? OR ?=TRUE ORDER BY created_at DESC LIMIT 500`,
    [randomUUID(), true]);
  assert.equal(asManager.rows.length, 1);
});

test('the settings singleton upserts and increments its revision', async () => {
  await db.query('INSERT INTO site_settings(singleton_id,data) VALUES (1,?)', [JSON.stringify({ videoUrl: 'https://x.invalid' })]);
  await db.query('UPDATE site_settings SET data=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE singleton_id=1',
    [JSON.stringify({ videoUrl: 'https://y.invalid' })]);
  const { rows } = await db.query<{ data: unknown; revision: number }>('SELECT data,revision FROM site_settings WHERE singleton_id=1');
  assert.equal(parseJson<{ videoUrl: string }>(rows[0].data).videoUrl, 'https://y.invalid');
  assert.equal(rows[0].revision, 2);
});

test('the chess timeout sweep uses portable clock arithmetic', async () => {
  const white = await seed(); const black = await seed();
  const room = randomUUID();
  const chess = new Chess();
  await db.query(`INSERT INTO chess_rooms(id,white_id,black_id,time_control,pgn,fen,turn,white_remaining_ms,black_remaining_ms,last_move_at)
    VALUES (?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(3) - INTERVAL 90 SECOND)`,
    [room, white, black, '1m', '', chess.fen(), 'w', 60000, 60000]);
  await db.query(`UPDATE chess_rooms SET status='completed',winner=CASE turn WHEN 'w' THEN 'b' ELSE 'w' END,
    end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3)
    WHERE id=? AND status='active' AND last_move_at IS NOT NULL
      AND ((turn='w' AND white_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000)
        OR (turn='b' AND black_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000))`, [room]);
  const { rows } = await db.query<{ status: string; winner: string }>('SELECT status,winner FROM chess_rooms WHERE id=?', [room]);
  assert.deepEqual({ status: rows[0].status, winner: rows[0].winner }, { status: 'completed', winner: 'b' });
});

test('an unexpired clock is left running by the sweep', async () => {
  const white = await seed(); const black = await seed();
  const room = randomUUID();
  await db.query(`INSERT INTO chess_rooms(id,white_id,black_id,time_control,pgn,fen,turn,white_remaining_ms,black_remaining_ms,last_move_at)
    VALUES (?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(3) - INTERVAL 2 SECOND)`,
    [room, white, black, '10m', '', new Chess().fen(), 'w', 600000, 600000]);
  await db.query(`UPDATE chess_rooms SET status='completed' WHERE id=? AND status='active' AND last_move_at IS NOT NULL
      AND ((turn='w' AND white_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000)
        OR (turn='b' AND black_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000))`, [room]);
  const { rows } = await db.query<{ status: string }>('SELECT status FROM chess_rooms WHERE id=?', [room]);
  assert.equal(rows[0].status, 'active');
});

test('the unbound attachment sweep uses a portable interval', async () => {
  const owner = await seed();
  await db.query(`INSERT INTO attachments(id,owner_id,attachment_kind,original_name,media_type,size_bytes,sha256,content,bound,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(3) - INTERVAL 48 HOUR)`,
    [randomUUID(), owner, 'smart_goals', 'd.pdf', 'application/pdf', 100, 'a'.repeat(64), Buffer.from('%PDF-x'), false]);
  await db.query('DELETE FROM attachments WHERE bound=FALSE AND created_at<UTC_TIMESTAMP(3) - INTERVAL 24 HOUR');
  const { rows } = await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM attachments');
  assert.equal(Number(rows[0].n), 0);
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npm test -- tests/program-mysql.test.ts
```

Expected: FAIL until the schema from Task 4 is present and the file is ported. Note the test asserts against inline SQL, so it validates the dialect independently of the source port.

- [ ] **Step 3: Port the entry routes**

Add `parseJson` and `inList` to the `./database` import in `server/program.ts`. Then:

`GET /entries` — the `$2=TRUE` manager flag becomes a positional boolean, and each row's JSON is normalized:

```ts
    const {rows}=await db.query<EntryRow>(`SELECT * FROM program_entries WHERE publication_status='published' OR author_id=? OR ?=TRUE ORDER BY created_at DESC LIMIT 500`,[actor.profileId,manager(actor)]);
    const events:CalendarEvent[]=[],initiatives:InitiativeItem[]=[];
    for(const row of rows){const value={...parseJson<Record<string,unknown>>(row.data),id:row.id,publicationStatus:row.publication_status,revision:row.revision};if(row.kind==='event')events.push(value as unknown as CalendarEvent);else initiatives.push(value as unknown as InitiativeItem);}
```

`POST /entries`:

```ts
    await db.transaction(async tx=>{await tx.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES(?,?,?,?,?)',[id,input.kind,JSON.stringify(data),actor.profileId,publication]);await audit(tx,actor.profileId,`program.${input.kind}.create`,id);});
```

`PATCH /entries/:id/publication` — MySQL has no `RETURNING`, so the update is followed by a read:

```ts
    const updated=await db.transaction(async tx=>{
      await tx.query(`UPDATE program_entries SET publication_status=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?`,[status,req.params.id]);
      const {rows}=await tx.query<EntryRow>('SELECT id FROM program_entries WHERE id=?',[req.params.id]);
      if(!rows[0])throw new HttpError(404,'Entry not found.');
      await audit(tx,actor.profileId,`program.entry.${status}`,req.params.id);
      return true;});
    if(updated)res.json({success:true});
```

`POST /events/:id/rsvp` — `jsonb_set` becomes `JSON_SET`, and the parameter must pass through `JSON_EXTRACT` or it is stored as an escaped string:

```ts
    const updated=await db.transaction(async tx=>{const result=await tx.query<EntryRow>(`SELECT * FROM program_entries WHERE id=? AND kind='event' AND publication_status='published' FOR UPDATE`,[req.params.id]);const raw=result.rows[0];if(!raw)throw new HttpError(404,'Published event not found.');const row={...raw,data:parseJson<Record<string,unknown>>(raw.data)};const current=Array.isArray(row.data.rsvps)?(row.data.rsvps as unknown[]).filter(id=>typeof id==='string') as string[]:[];const next=current.includes(actor.profileId)?current.filter(id=>id!==actor.profileId):[...new Set([...current,actor.profileId])];await tx.query(`UPDATE program_entries SET data=JSON_SET(data,'$.rsvps',JSON_EXTRACT(?,'$')),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?`,[JSON.stringify(next),row.id]);await audit(tx,actor.profileId,'program.event.rsvp',row.id);return next;});
```

Also update the `audit` helper:

```ts
async function audit(tx:Queryable,actor:string,action:string,target?:string){await tx.query('INSERT INTO audit_events(actor_id,action,target_id) VALUES(?,?,?)',[actor,action,target??null]);}
```

- [ ] **Step 4: Port the settings, visits and submissions routes**

Settings:

```ts
  router.get('/settings',run(async(_req,res)=>{const {rows}=await db.query<{data:unknown;revision:number}>('SELECT data,revision FROM site_settings WHERE singleton_id=1');res.json({settings:rows[0]?parseJson<SiteSettings>(rows[0].data):null,revision:rows[0]?.revision??0});}));
```

In `PUT /settings`, replace the three writes:

```ts
    const existing=await tx.query<{revision:number}>('SELECT revision FROM site_settings WHERE singleton_id=1 FOR UPDATE');
    ...
    if(revision===0)await tx.query('INSERT INTO site_settings(singleton_id,data) VALUES(1,?)',[JSON.stringify(input.settings)]);
    else await tx.query('UPDATE site_settings SET data=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE singleton_id=1',[JSON.stringify(input.settings)]);
```

`GET /visits` — the reused `$1` becomes two parameters and the `ANY` array becomes an `IN` list:

```ts
  router.get('/visits',run(async(_req,res,actor)=>{const {rows}=await db.query<VisitRow>('SELECT * FROM visit_passes WHERE requester_id=? OR target_id=? ORDER BY requested_at DESC LIMIT 500',[actor.profileId,actor.profileId]);const ids=[...new Set(rows.flatMap(row=>[row.requester_id,row.target_id]))];const list=inList(ids);const people=ids.length?await db.query<AccountPublic>(`SELECT id,name,surname,email,role FROM accounts WHERE id IN ${list.clause}`,list.values):{rows:[]};const map=new Map(people.rows.map(person=>[person.id,person]));res.json({passes:rows.map(row=>visitPresent(row,map))});}));
```

`POST /visits` — `ON CONFLICT ... EXCLUDED` becomes `ON DUPLICATE KEY UPDATE ... VALUES()`. The `AS new` alias form is MariaDB 10.5+, so `VALUES()` is the only portable choice:

```ts
    await db.transaction(async tx=>{await tx.query(`INSERT INTO visit_passes(id,requester_id,target_id,pass_type,status,duration,message,approved_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE id=VALUES(id),pass_type=VALUES(pass_type),status=VALUES(status),duration=VALUES(duration),message=VALUES(message),requested_at=UTC_TIMESTAMP(3),approved_at=VALUES(approved_at),expires_at=VALUES(expires_at)`,[id,requester,target,input.type,status,input.duration,input.message,status==='approved'?new Date():null,expires]);await audit(tx,actor.profileId,`visit.${input.type}`,id);});
```

`PATCH /visits/:id` and `POST /submissions`:

```ts
    const result=await db.query<VisitRow>('SELECT * FROM visit_passes WHERE id=?',[req.params.id]);
    ...
    await tx.query('UPDATE visit_passes SET status=?,duration=?,approved_at=?,expires_at=? WHERE id=?',[input.status,duration,input.status==='approved'?new Date():null,expires,pass.id]);
```

```ts
    await tx.query('INSERT INTO submissions(id,actor_id,kind,payload) VALUES(?,?,?,?)',[id,actor.profileId,input.kind,JSON.stringify(input)]);
```

- [ ] **Step 5: Port the attachment routes**

```ts
    if(ownerId!==actor.profileId){const owner=await db.query<{city:string;is_owner:boolean}>('SELECT city,is_owner FROM accounts WHERE id=? AND status=?',[ownerId,'Approved']);
```

```ts
    await db.transaction(async tx=>{await tx.query('DELETE FROM attachments WHERE bound=FALSE AND created_at<UTC_TIMESTAMP(3) - INTERVAL 24 HOUR');await tx.query('INSERT INTO attachments(id,owner_id,attachment_kind,original_name,media_type,size_bytes,sha256,content) VALUES(?,?,?,?,?,?,?,?)',[id,ownerId,kind,name,'application/pdf',req.body.length,hash,req.body]);await audit(tx,actor.profileId,'attachment.upload',id);});
```

```ts
  router.get('/attachments/:id',run(async(req,res,actor)=>{const id=z.string().uuid().parse(req.params.id);const result=await db.query<AttachmentRow&{city:string}>(`SELECT f.*,a.city FROM attachments f JOIN accounts a ON a.id=f.owner_id WHERE f.id=?`,[id]);
```

- [ ] **Step 6: Port the chess routes**

`GET /chess` — both reused `$1` parameters are doubled:

```ts
  router.get('/chess',run(async(_req,res,actor)=>{const invites=await db.query<ChessInvitationRow>(`${chessInvitationQuery} WHERE i.sender_id=? OR i.target_id=? ORDER BY i.created_at DESC LIMIT 100`,[actor.profileId,actor.profileId]);const rooms=await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.white_id=? OR r.black_id=? ORDER BY r.updated_at DESC LIMIT 50`,[actor.profileId,actor.profileId]);res.json({invitations:invites.rows.map(presentInvitation),rooms:rooms.rows.map(row=>presentRoom(row))});}));
```

`POST /chess/invitations` — the duplicate check reuses both parameters twice:

```ts
    const target=await db.query<{id:string}>('SELECT id FROM accounts WHERE id=? AND status=?',[input.targetId,'Approved']);
    if(!target.rows[0])throw new HttpError(404,'Approved participant not found.');
    const duplicate=await db.query<{id:string}>("SELECT id FROM chess_invitations WHERE status='pending' AND ((sender_id=? AND target_id=?) OR (sender_id=? AND target_id=?))",[actor.profileId,input.targetId,input.targetId,actor.profileId]);
    ...
    await tx.query('INSERT INTO chess_invitations(id,sender_id,target_id,time_control,preferred_color) VALUES(?,?,?,?,?)',[id,actor.profileId,input.targetId,input.timeControl,input.preferredColor]);
    ...
    const created=await db.query<ChessInvitationRow>(`${chessInvitationQuery} WHERE i.id=?`,[id]);
```

`PATCH /chess/invitations/:id` — note `$8,$8` reused the initial clock for both players, and `pgn` must now be supplied explicitly because MySQL forbids a `DEFAULT` on a `TEXT` column:

```ts
      const invitation=(await tx.query<ChessInvitationRow>('SELECT * FROM chess_invitations WHERE id=? FOR UPDATE',[req.params.id])).rows[0];
      ...
      await tx.query('INSERT INTO chess_rooms(id,white_id,black_id,invitation_id,time_control,pgn,fen,turn,white_remaining_ms,black_remaining_ms) VALUES(?,?,?,?,?,?,?,?,?,?)',[roomId,whiteId,blackId,invitation.id,invitation.time_control,'',chess.fen(),chess.turn(),initialTime,initialTime]);
      ...
      await tx.query('UPDATE chess_invitations SET status=?,room_id=?,responded_at=UTC_TIMESTAMP(3) WHERE id=?',[input.status,roomId??null,invitation.id]);
      ...
      const room=(await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.id=?`,[result])).rows[0];
```

`GET /chess/rooms/:id` — the timeout sweep and the participant lookup:

```ts
    await db.query(`UPDATE chess_rooms SET status='completed',winner=CASE turn WHEN 'w' THEN 'b' ELSE 'w' END,end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=? AND status='active' AND last_move_at IS NOT NULL AND ((turn='w' AND white_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000) OR (turn='b' AND black_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000))`,[req.params.id]);
    const room=(await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.id=? AND (r.white_id=? OR r.black_id=?)`,[req.params.id,actor.profileId,actor.profileId])).rows[0];
    ...
    const messages=await db.query<ChessMessageRow>('SELECT m.*,a.name sender_name,a.surname sender_surname FROM chess_messages m JOIN accounts a ON a.id=m.sender_id WHERE m.room_id=? ORDER BY m.created_at ASC LIMIT 200',[room.id]);
```

`POST /chess/rooms/:id/moves` — the room lock, the timeout write, and the move write:

```ts
      const room=(await tx.query<ChessRoomRow>('SELECT * FROM chess_rooms WHERE id=? FOR UPDATE',[req.params.id])).rows[0];
      ...
      await tx.query("UPDATE chess_rooms SET status='completed',winner=?,end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3),white_remaining_ms=?,black_remaining_ms=? WHERE id=?",[room.turn==='w'?'b':'w',Math.max(0,whiteMs),Math.max(0,blackMs),room.id]);
      ...
      await tx.query('UPDATE chess_rooms SET pgn=?,fen=?,turn=?,status=?,winner=?,end_reason=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=?,draw_offered_by=NULL,white_remaining_ms=?,black_remaining_ms=?,last_move_at=CASE WHEN ?=TRUE THEN NULL ELSE UTC_TIMESTAMP(3) END WHERE id=?',[game.pgn(),game.fen(),game.turn(),outcome?'completed':'active',outcome?.winner??null,outcome?.reason??null,outcome?new Date():null,Math.max(0,whiteMs),Math.max(0,blackMs),!!outcome,room.id]);
```

`POST /chess/rooms/:id/actions` and `POST /chess/rooms/:id/messages`:

```ts
      const room=(await tx.query<ChessRoomRow>('SELECT * FROM chess_rooms WHERE id=? FOR UPDATE',[req.params.id])).rows[0];
      ...
      if(action==='resign')await tx.query("UPDATE chess_rooms SET status='completed',winner=?,end_reason='resignation',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=?",[color==='w'?'b':'w',room.id]);
      else if(action==='offer_draw')await tx.query('UPDATE chess_rooms SET draw_offered_by=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[color,room.id]);
      else{...await tx.query("UPDATE chess_rooms SET status='completed',winner='draw',end_reason='draw_agreement',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=?",[room.id]);}
      ...
    const room=(await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.id=?`,[req.params.id])).rows[0];
```

```ts
    const room=await db.query<{id:string}>('SELECT id FROM chess_rooms WHERE id=? AND (white_id=? OR black_id=?)',[req.params.id,actor.profileId,actor.profileId]);
    ...
    await tx.query('INSERT INTO chess_messages(id,room_id,sender_id,message,is_reaction) VALUES(?,?,?,?,?)',[id,req.params.id,actor.profileId,input.message,input.isReaction]);
```

- [ ] **Step 7: Run the tests to verify they pass**

```bash
npm test -- tests/program-mysql.test.ts
grep -n '\$[0-9]' server/program.ts || echo "clean"
npm run lint
```

Expected: all six tests PASS, `clean`, no type errors.

- [ ] **Step 8: Verify no PostgreSQL constructs remain anywhere in the server**

```bash
grep -rniE 'jsonb|::text|::jsonb|ON CONFLICT|EXCLUDED\.|RETURNING|= *ANY\(|EXTRACT\(EPOCH|FOR UPDATE OF|INTERVAL +.[0-9]+ [a-z]+.|BYTEA|BIGSERIAL|TIMESTAMPTZ' server/ || echo "no postgres constructs remain"
```

Expected: `no postgres constructs remain`.

- [ ] **Step 9: Commit**

```bash
git add server/program.ts tests/program-mysql.test.ts
git commit -m "refactor(db): port program, visit, attachment and chess queries to mysql"
```

---

### Task 9: Repoint the existing test suite

**Files:**
- Modify: `tests/database-lifecycle.test.ts`
- Modify: `tests/security-api.test.ts:24-47`
- Create: `tests/helpers/database.ts`

**Interfaces:**
- Consumes: everything from Tasks 2–8.
- Produces: `withTestDatabase()` helper used by the two database-touching test files.

The first test in `database-lifecycle.test.ts` asserts that the embedded database rejects a second writer and releases a lock file. That behaviour no longer exists — MySQL is a shared network service. The test is replaced rather than adapted.

- [ ] **Step 1: Write the shared test helper**

Create `tests/helpers/database.ts`:

```ts
import assert from 'node:assert/strict';
import { openDatabase, type Database } from '../../server/database';
import { runMigrations } from '../../server/migrate';

const TABLES = ['chess_messages','chess_rooms','chess_invitations','attachments','submissions',
  'visit_passes','site_settings','program_entries','audit_events','sessions','profiles','accounts'];

export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  assert(url, 'TEST_DATABASE_URL must be set. See docs/local-mysql-setup.md.');
  return url;
}

/** Opens the test database with the schema applied and every table empty. */
export async function openTestDatabase(): Promise<Database> {
  const url = testDatabaseUrl();
  await runMigrations(url);
  const db = await openDatabase({ url });
  await truncateAll(db);
  return db;
}

/** Empties every application table. Foreign key checks are suspended for the sweep only. */
export async function truncateAll(db: Database): Promise<void> {
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  try { for (const table of TABLES) await db.query(`DELETE FROM ${table}`); }
  finally { await db.query('SET FOREIGN_KEY_CHECKS=1'); }
}
```

- [ ] **Step 2: Replace the lifecycle test**

Replace `tests/database-lifecycle.test.ts` entirely:

```ts
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, type Database } from '../server/database';
import { runMigrations } from '../server/migrate';
import { registerAccount } from '../server/accounts';
import { openTestDatabase, truncateAll, testDatabaseUrl } from './helpers/database';

let db: Database;
before(async () => { db = await openTestDatabase(); });
after(async () => { if (db) await db.close(); });
beforeEach(async () => { await truncateAll(db); });

test('opening a database without a connection string is refused', async () => {
  await assert.rejects(() => openDatabase({}), /DATABASE_URL is required/);
});

test('the schema is present and recorded in the migration ledger', async () => {
  const { rows } = await db.query<{ version: string }>('SELECT version FROM schema_migrations ORDER BY version');
  assert.ok(rows.some(row => row.version === '0001'), 'the initial schema migration must be recorded');
  await db.query('SELECT 1 FROM accounts LIMIT 1');
});

test('re-running migrations against a current database changes nothing', async () => {
  const result = await runMigrations(testDatabaseUrl());
  assert.deepEqual(result.applied, []);
});

test('owner provisioning is atomic, unique and does not mint a browser session', async () => {
  const input = { name: 'Test', surname: 'Owner', username: 'bootstrapowner', email: 'owner@example.invalid',
    password: 'Synthetic owner test password!', city: 'Aleppo', role: 'leader' } as const;
  await registerAccount(db, input, undefined, true);
  const account = (await db.query<{ role: string; status: string; is_owner: boolean }>(
    'SELECT role,status,is_owner FROM accounts')).rows[0];
  assert.deepEqual(account, { role: 'master_admin', status: 'Approved', is_owner: true });
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM sessions')).rows[0].count), 0);
  await assert.rejects(() => registerAccount(db, { ...input, username: 'secondowner', email: 'second@example.invalid' }, undefined, true));
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM accounts')).rows[0].count), 1);
  assert.equal(Number((await db.query<{ count: number }>('SELECT COUNT(*) AS count FROM profiles')).rows[0].count), 1);
});
```

- [ ] **Step 3: Repoint the security API test setup**

In `tests/security-api.test.ts`, change the import block and the `before` hook's first two lines and two insert statements. Everything else in the file is untouched.

```ts
import { openTestDatabase, truncateAll } from './helpers/database';
```

Remove `openDatabase` and `migrateDatabase` from the `../server/database` import, keeping `type Database`.

In `before`, replace the first two lines:

```ts
  db = await openTestDatabase();
  await truncateAll(db);
```

Replace the two seed inserts:

```ts
    await db.query('INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner) VALUES (?,?,?,?,?,?,?,?,?,?)', [id,`${key}@example.invalid`,key,hash,key,'Synthetic',role,city,status,key === 'owner']);
    await db.query('INSERT INTO profiles(id,data) VALUES (?,?)', [id,JSON.stringify(profile)]);
```

- [ ] **Step 4: Run the full test suite**

```bash
npm test
```

Expected: every test file passes. Fix any failure before continuing — do not proceed with a red suite.

- [ ] **Step 5: Commit**

```bash
git add tests/
git commit -m "test: repoint the database test suite at mysql"
```

---

### Task 10: Backup and restore, and final verification

**Files:**
- Modify: `scripts/backup-production.cjs`
- Modify: `scripts/restore-production.cjs`
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-09-01-mysql-migration-design.md` (record the §7 refinement)

**Interfaces:**
- Consumes: everything above.
- Produces: a fully ported, verified tree.

- [ ] **Step 1: Port the backup script**

In `scripts/backup-production.cjs`, replace the dump invocation. `mysqldump` takes connection flags rather than a URL, and writes to stdout, so the file is captured by redirecting the child's output.

```js
const {spawn}=require('node:child_process');
const {mkdir,writeFile,readFile}=require('node:fs/promises');
const {createWriteStream}=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');

function connectionArgs(databaseUrl){
  const url=new URL(databaseUrl);
  const database=url.pathname.replace(/^\//,'');
  if(!database)throw new Error('DATABASE_URL must include a database name.');
  const args=['--host',url.hostname,'--port',url.port||'3306','--user',decodeURIComponent(url.username)];
  // The password is passed through the environment, never as an argv entry, because
  // process arguments are readable by other users on the host.
  return {args,database,password:decodeURIComponent(url.password)};
}

async function main(){
  const databaseUrl=process.env.DATABASE_URL,backupDir=process.env.BACKUP_DIR;
  if(!databaseUrl||!backupDir)throw new Error('DATABASE_URL and BACKUP_DIR are required.');
  await mkdir(backupDir,{recursive:true});
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const file=path.resolve(backupDir,`leap-${stamp}.sql`);
  const {args,database,password}=connectionArgs(databaseUrl);
  // XAMPP does not put its client tools on PATH. LEAP_MYSQLDUMP overrides the binary,
  // e.g. LEAP_MYSQLDUMP="C:/xampp/mysql/bin/mysqldump.exe".
  const binary=process.env.LEAP_MYSQLDUMP||'mysqldump';
  await run(binary,[...args,'--single-transaction','--routines','--triggers','--hex-blob',
    '--default-character-set=utf8mb4','--no-tablespaces',database],file,password);
  const digest=createHash('sha256').update(await readFile(file)).digest('hex');
  await writeFile(`${file}.sha256`,`${digest}  ${path.basename(file)}\n`,{encoding:'utf8'});
  console.log(JSON.stringify({event:'backup_complete',file,sha256:digest}));
}
function run(command,args,outputFile,password){return new Promise((resolve,reject)=>{
  const child=spawn(command,args,{stdio:['ignore','pipe','inherit'],shell:false,env:{...process.env,MYSQL_PWD:password}});
  const sink=createWriteStream(outputFile);
  child.stdout.pipe(sink);
  child.once('error',reject);
  child.once('exit',code=>{sink.end();sink.once('close',()=>code===0?resolve():reject(new Error(`${command} exited with ${code}`)));});
});}
main().catch(error=>{console.error(error.message);process.exit(1);});
```

- [ ] **Step 2: Port the restore script**

In `scripts/restore-production.cjs`, keep the checksum verification and the confirmation guard exactly as they are, and replace only the restore invocation.

```js
const {spawn}=require('node:child_process');
const {readFile}=require('node:fs/promises');
const {createReadStream}=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');

function connectionArgs(databaseUrl){
  const url=new URL(databaseUrl);
  const database=url.pathname.replace(/^\//,'');
  if(!database)throw new Error('RESTORE_DATABASE_URL must include a database name.');
  return {args:['--host',url.hostname,'--port',url.port||'3306','--user',decodeURIComponent(url.username)],
    database,password:decodeURIComponent(url.password)};
}

async function main(){
  const file=process.env.RESTORE_FILE,databaseUrl=process.env.RESTORE_DATABASE_URL;
  if(process.env.LEAP_RESTORE_CONFIRM!=='RESTORE')throw new Error('Set LEAP_RESTORE_CONFIRM=RESTORE for this destructive operation.');
  if(!file||!databaseUrl)throw new Error('RESTORE_FILE and RESTORE_DATABASE_URL are required.');
  const expected=(await readFile(`${file}.sha256`,'utf8')).trim().split(/\s+/)[0];
  const actual=createHash('sha256').update(await readFile(file)).digest('hex');
  if(expected!==actual)throw new Error('Backup checksum does not match. Restore aborted.');
  const {args,database,password}=connectionArgs(databaseUrl);
  // LEAP_MYSQL_CLIENT overrides the binary when the client tools are not on PATH,
  // e.g. LEAP_MYSQL_CLIENT="C:/xampp/mysql/bin/mysql.exe".
  const binary=process.env.LEAP_MYSQL_CLIENT||'mysql';
  await run(binary,[...args,'--default-character-set=utf8mb4',database],path.resolve(file),password);
  console.log(JSON.stringify({event:'restore_complete',file:path.resolve(file),sha256:actual}));
}
function run(command,args,inputFile,password){return new Promise((resolve,reject)=>{
  const child=spawn(command,args,{stdio:['pipe','inherit','inherit'],shell:false,env:{...process.env,MYSQL_PWD:password}});
  createReadStream(inputFile).pipe(child.stdin);
  child.once('error',reject);
  child.once('exit',code=>code===0?resolve():reject(new Error(`${command} exited with ${code}`)));
});}
main().catch(error=>{console.error(error.message);process.exit(1);});
```

- [ ] **Step 3: Verify a backup and restore round-trip against the test database**

XAMPP's client tools are not on PATH on this machine (verified), so both commands below
set the binary explicitly.

```bash
BACKUP_DIR=".data/backup-check" DATABASE_URL="$TEST_DATABASE_URL" LEAP_MYSQLDUMP="C:/xampp/mysql/bin/mysqldump.exe" node scripts/backup-production.cjs
```

Expected: a JSON line with a `sha256`. Confirm the dump contains the schema:

```bash
grep -c "CREATE TABLE" .data/backup-check/leap-*.sql
```

Expected: `12`.

Then restore it back over the same database and confirm the tests still pass:

```bash
LEAP_RESTORE_CONFIRM=RESTORE RESTORE_FILE="$(ls .data/backup-check/leap-*.sql | head -1)" RESTORE_DATABASE_URL="$TEST_DATABASE_URL" LEAP_MYSQL_CLIENT="C:/xampp/mysql/bin/mysql.exe" node scripts/restore-production.cjs
npm test
```

Expected: `restore_complete`, then a green suite.

- [ ] **Step 4: Update the README**

Update every reference to PostgreSQL, `pg_dump`, `pg_restore`, `DEV_DATABASE_DIR`, and the embedded development database. Point the setup section at `docs/local-mysql-setup.md`, and document `npm run db:migrate` / `npm run db:migrate:status` as the schema workflow. State that production keeps `MIGRATE_ON_START=false` and runs migrations as a separate release step.

- [ ] **Step 5: Record the spec refinement**

In the design spec, amend §7 to note that the JSON normalization is an exported `parseJson` helper applied at read sites rather than an automatic `typeCast` hook, because MariaDB reports JSON columns as `BLOB`/longtext and they cannot be distinguished from ordinary text columns on the wire. `TINYINT(1)` → boolean remains automatic.

- [ ] **Step 6: Run the full verification gate**

```bash
npm run check
```

This runs `lint`, `test`, `build`, `check:bundle`, and `npm audit --audit-level=low`. Expected: all stages pass. If `npm audit` reports a finding introduced by `mysql2`, resolve it before finishing rather than suppressing it.

- [ ] **Step 7: Confirm the application boots and serves**

```bash
npm run dev
```

In a second terminal:

```bash
curl -s localhost:3000/api/live && curl -s localhost:3000/api/ready
```

Expected: `{"status":"alive"}` and `{"status":"ready"}`. Stop the server afterwards.

- [ ] **Step 8: Clean up the verification artifacts and commit**

```bash
rm -rf .data/backup-check
git add scripts/backup-production.cjs scripts/restore-production.cjs README.md docs/superpowers/specs/2026-09-01-mysql-migration-design.md
git commit -m "chore: port backup and restore to mysqldump and refresh the documentation"
```

---

## Self-Review

**Spec coverage.** Every spec section maps to a task: §4 connection layer → Task 2; §5 schema translation and the partial unique index → Task 4; §6 query translation, including the `CAST(… AS JSON)` and `FOR UPDATE OF` findings → Tasks 5–8; §7 row coercion → Task 2, with the documented refinement recorded in Task 10 Step 5; §8 migration system → Tasks 3–4; §9 testing → Tasks 2–9; §10 operations → Tasks 1 and 10; §11 risk 3 (cutover divergences) is documented rather than implemented, which is correct since the online host does not yet exist.

**Deviation from the spec.** §7 describes automatic JSON normalization in a single layer. That is not reliably achievable — MariaDB reports JSON columns indistinguishably from text columns — so the behaviour is defined once in `database.ts` and applied at the five read sites. Task 10 Step 5 records this in the spec.

**Naming consistency.** `parseJson`, `inList`, `isDuplicateKeyError`, `poolOptions`, `openDatabase`, `runMigrations`, `migrationStatus`, `checksumOf`, `openTestDatabase`, `truncateAll`, and `testDatabaseUrl` are each defined in exactly one task and used with the same signature everywhere after.

**Deliberate ordering.** Task 2 leaves the obsolete `migrateDatabase` in place so `npm run lint` stays green; Task 4 deletes it in the same commit that supplies its replacement and rewires both callers.

---

## Execution deviations

Recorded during execution on 1 September 2026. The plan is otherwise followed verbatim.

**Task 9 Step 1 was pulled forward into Task 7.** Tasks 4, 5 and 7 each add a test file, and each
file's own single-file command passes — but the files assume exclusive ownership of the test
database, so running them together fails three ways: `schema-constraints` dropped every table in
its `before()` and pulled them out from under the other files (`ER_NO_SUCH_TABLE`), cross-file
`DELETE FROM accounts` raced (`ER_ROW_IS_REFERENCED_2`), and `migration-runner` left its fixture
`0001 create_widgets` in the shared ledger so every later `runMigrations()` failed the checksum
guard. The defect is invisible until `npm test` runs the whole suite, which is the Phase 1 gate.

Fixes applied:
- `tests/helpers/database.ts` (the Task 9 Step 1 helper) created early; `schema-constraints`,
  `accounts-mysql` and `profiles-mysql` now use `openTestDatabase()` and `truncateAll()` instead
  of hand-rolled drop/delete blocks. Task 9 Step 1 is therefore already complete when reached.
- `npm test` gained `--test-concurrency=1`. The suite shares one MySQL database, so file-level
  parallelism is not safe regardless of the helper.
- `migration-runner.test.ts` gained an `after()` hook that drops its fixture tables and the ledger,
  then re-runs the real migrations, because its fixtures deliberately reuse version `0001`.

**Task 4 note.** `tests/schema-constraints.test.ts` is described in the plan as seven tests; it is
six. No assertion was dropped — the count in the plan text was wrong.

**Task 10 notes.**
- The plan expected `grep -c "CREATE TABLE"` on the dump to report 12. It reports 13: the
  `schema_migrations` ledger introduced in Task 3 is a real table and is correctly included in
  the backup, so a restore brings back the schema version along with the data.
- The restore failed on first attempt with `ERROR 1044 ... Access denied`. `mysqldump` emits
  `LOCK TABLES` statements for fast reload and the least-privilege `leap_app` account had no
  such grant, so a restore would stop part-way and leave the database half-populated. The grant
  was added to `scripts/setup-local-database.cjs`. This is exactly the class of failure a drill
  exists to find, and it would have been discovered during a real incident otherwise.
- The drill performed was a full destroy-and-restore, not a dry run: a fixture row was seeded,
  backed up, every table dropped (verified 0 tables remaining), then restored and the fixture
  marker, row counts and migration ledger all verified intact. The checksum guard and the
  `LEAP_RESTORE_CONFIRM` guard were each confirmed to refuse.
