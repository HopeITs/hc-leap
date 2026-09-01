# Local MySQL / MariaDB setup

LEAP Profile runs on MySQL/MariaDB. This document explains how to provision a
local database for development and testing using the MariaDB instance shipped
with XAMPP.

## 1. Start MariaDB

Open the XAMPP Control Panel and click **Start** next to **MySQL** (this
starts the bundled MariaDB server). Confirm it is listening on
`127.0.0.1:3306`.

## 2. Provision the databases and application user

Run the provisioning script once, from a trusted terminal, as the
administrative (`root`) account. The script creates two databases
(`leap_profile` and `leap_profile_test`) and a dedicated, least-privilege
`leap_app` user scoped to only those two schemas.

```bash
LEAP_DB_ROOT_USER=root LEAP_DB_ROOT_PASSWORD= LEAP_APP_PASSWORD='choose-a-strong-password-16+chars' node scripts/setup-local-database.cjs
```

- `LEAP_DB_ROOT_USER` / `LEAP_DB_ROOT_PASSWORD` are the administrative
  credentials used only to run this script. On a default XAMPP install,
  `root` has no password, so `LEAP_DB_ROOT_PASSWORD` is left empty.
- `LEAP_APP_PASSWORD` is the password the application itself will use. It
  must be at least 16 characters.

On success the script prints a single JSON line:

```json
{"event":"local_database_ready","databases":["leap_profile","leap_profile_test"],"user":"leap_app@127.0.0.1"}
```

**The application never uses the `root` account.** All application traffic
(including migrations) authenticates as `leap_app`, which only has
`SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, REFERENCES` on
`leap_profile` and `leap_profile_test` — nothing on any other database and no
server-wide privileges.

You can confirm this scope directly:

```bash
"C:/xampp/mysql/bin/mysql.exe" -h 127.0.0.1 -u leap_app -p -e "SHOW DATABASES;"
```

Note the bare `-p` with no value attached: it makes the client prompt for the
password on the terminal instead of taking it as a command-line argument.
Never append the password directly to `-p` (e.g. `-p'the-password'`) — command-line
arguments are visible to any other user on the host via the process table
(`ps`, Task Manager, etc.), so an inline password leaks the credential to
anyone else with access to the machine.

This should list only `information_schema`, `leap_profile`, and
`leap_profile_test`. If any other database appears, the grant is too broad —
re-run the provisioning script after fixing it, or revoke and re-grant
manually before continuing.

## 3. Configure the application's environment

Copy `.env.example` to `.env` and fill in `DATABASE_URL` and
`TEST_DATABASE_URL` with the password you chose above:

```bash
cp .env.example .env
```

```dotenv
DATABASE_URL=mysql://leap_app:choose-a-strong-password-16+chars@127.0.0.1:3306/leap_profile
TEST_DATABASE_URL=mysql://leap_app:choose-a-strong-password-16+chars@127.0.0.1:3306/leap_profile_test
```

`.env` is git-ignored and must never be committed.

## 4. Run migrations

```bash
npm run db:migrate
```

This applies the schema to `leap_profile` using the `leap_app` credentials
from `DATABASE_URL`. `npm test` uses `TEST_DATABASE_URL` against
`leap_profile_test` instead.
