# Deploying LEAP Profiles

This is the runbook that finding L-05 said did not exist. The application was engineered
to be deployed well — it refuses to start without an explicit HTTPS origin, refuses a
boolean `trust proxy`, refuses a storage directory inside a web document root, refuses a
credential file beside itself, refuses a missing client build — and none of that had ever
been exercised, because there was no deployment.

Everything referenced here lives in [`deploy/`](../deploy).

---

## 1. What you need before you start

| Requirement | Why |
|---|---|
| A Linux host with Node 24.x | `package.json` pins `>=24 <25`. |
| MariaDB 11.4 or MySQL 8 | The schema is tested against MariaDB 11.4 in CI. |
| A domain and a TLS certificate | The application **refuses to start** in production unless `APP_ORIGIN` is an explicit `https://` origin. |
| A writable directory outside any web root | For uploaded PDFs and profile photos. |
| An off-host mount for backups | A backup on the same disk as the database protects against a mistaken `DELETE` and nothing else. |
| Redis (optional) | Only if you run more than one instance. See §7. |

---

## 2. Lay out the host

```bash
sudo useradd --system --home /opt/leap --shell /usr/sbin/nologin leap
sudo mkdir -p /opt/leap /etc/leap /var/lib/leap/storage /var/backups/leap
sudo chown -R leap:leap /opt/leap /var/lib/leap/storage /var/backups/leap
sudo chmod 750 /etc/leap
```

`/var/lib/leap/storage` must not sit under `htdocs`, `www`, `public_html`, `wwwroot`,
`httpdocs`, `public` or `web`, and must not sit inside `/opt/leap`. The application
checks all of that at startup and refuses to run otherwise, because uploads written into
a served directory are published to anyone who can reach the web server.

---

## 3. Configuration

Write `/etc/leap/leap.env`, owned by root, mode `0640`, group `leap`:

```ini
NODE_ENV=production
PORT=3000
HOST=127.0.0.1

# Must be https, and scheme+host+port only — no path, no trailing slash.
APP_ORIGIN=https://leap.example.org

# The exact number of reverse proxies in front of this process. One nginx = 1.
# Adding Cloudflare in front of that nginx makes it 2.
#
# This is the single most consequential line in the file. Rate limiting keys on the
# client IP: too low and every visitor looks like the proxy, so one client exhausts
# everyone's budget; set to `true` and any client can spoof X-Forwarded-For and hand
# itself an unlimited one. The application rejects boolean values outright for that
# reason — only a hop count is accepted.
APP_TRUST_PROXY=1

DATABASE_URL=mysql://leap_app:CHANGE_ME@127.0.0.1:3306/leap_profile
DATABASE_POOL_SIZE=16

LEAP_STORAGE_DIR=/var/lib/leap/storage
BACKUP_DIR=/var/backups/leap

# Migrations are a separate, deliberate release step. See §5.
MIGRATE_ON_START=false

SESSION_IDLE_MINUTES=60

# Concurrent password derivations. Each costs about 270 ms and 128 MB, so this is a
# memory budget, not a speed dial: 2 slots is roughly 256 MB of transient peak. It also
# sets your sign-in throughput — see §8 before you pick a number.
AUTH_HASH_CONCURRENCY=2
```

Then:

```bash
sudo chown root:leap /etc/leap/leap.env && sudo chmod 640 /etc/leap/leap.env
```

Never put this file in `/opt/leap`. The application scans its own working directory at
startup and refuses to run in production if it finds a credential file there.

---

## 4. Database

```sql
CREATE DATABASE leap_profile CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'leap_app'@'127.0.0.1' IDENTIFIED BY 'a long random password';
GRANT SELECT, INSERT, UPDATE, DELETE ON leap_profile.* TO 'leap_app'@'127.0.0.1';
-- Needed only while migrations run. See the note in §5.
GRANT CREATE, ALTER, INDEX, DROP, REFERENCES ON leap_profile.* TO 'leap_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

If the database is not on `127.0.0.1`, the connection requires TLS 1.2+ with a verified
certificate — the pool enables it automatically for any non-loopback host.

---

## 5. Release

```bash
sudo -u leap git -C /opt/leap fetch --all
sudo -u leap git -C /opt/leap checkout <tag>
sudo -u leap npm ci --omit=dev --ignore-scripts
sudo -u leap npm run build          # client bundle + server bundle

# Migrations, as their own step, with a backup taken first.
sudo -u leap npm run db:backup
sudo -u leap npm run db:migrate:status
sudo -u leap npm run db:migrate

sudo systemctl restart leap
```

Migrations run separately rather than at boot because a failed migration during startup
leaves you with a process that will not start *and* a schema that is partly advanced. The
runner verifies the checksum of every already-applied migration and refuses to continue if
one has been edited, so a rewritten migration fails loudly instead of silently diverging.

`npm run build` must succeed before restarting: the server refuses to start in production
if `dist/index.html` is missing, rather than serving a blank page.

---

## 6. Services

```bash
sudo cp deploy/leap.service /etc/systemd/system/
sudo cp deploy/leap-backup.service deploy/leap-backup.timer /etc/systemd/system/
sudo cp deploy/nginx.conf /etc/nginx/sites-available/leap
sudo ln -sf /etc/nginx/sites-available/leap /etc/nginx/sites-enabled/leap

sudo systemctl daemon-reload
sudo systemctl enable --now leap leap-backup.timer
sudo nginx -t && sudo systemctl reload nginx
```

Check it came up:

```bash
curl -fsS https://leap.example.org/api/live    # {"status":"alive"}
curl -fsS https://leap.example.org/api/ready   # {"status":"ready"} — includes the database
journalctl -u leap -n 50
```

`/api/live` answers without touching the database and is the right probe for a restart
policy. `/api/ready` runs a query and is the right probe for a load balancer deciding
whether to send traffic.

---

## 7. Running more than one instance

Set `REDIS_URL` on every instance. Without it each process keeps its own rate-limit
counters and its own chess event stream, which is correct for one instance and silently
wrong for two: every ceiling is multiplied by the instance count, and a board freezes for
whichever player's connection landed on the other process.

The application connects at startup and **fails loudly** rather than falling back, because
a deployment that believes it is clustered and is not is worse than one that will not
start. It logs which mode it chose:

```
{"event":"server.cluster","mode":"single instance (no REDIS_URL): ..."}
```

Use `rediss://` for anything not on loopback.

One further caveat, documented in `server/directorySummary.ts`: the directory's summary
cache is per-process. A write on one instance leaves another instance's cache stale for up
to five seconds. That is bounded and acceptable; if you scale past a couple of instances,
move that cache to Redis too.

---

## 8. Capacity, and the one number to measure first

Password hashing is scrypt at N=131072 — roughly **270 ms and 128 MB per derivation**.
With `AUTH_HASH_CONCURRENCY=2` that is about **7 sign-ins per second per instance**.
Requests beyond it queue rather than fail, and load is shed only at a queue depth of 120.

This is a deliberate trade-off, not an oversight, and it is the number to know before
launch day. A cohort of 200 people signing in at the same moment will queue for roughly
half a minute. Raising the concurrency costs 128 MB per slot.

**Load-test the sign-in path against your real host before the first cohort arrives**, and
set the number from what you measure rather than from this paragraph.

---

## 9. Backups, and proving they restore

The timer writes `leap-<timestamp>.sql` and a `.sha256` beside it, nightly, keeping 30
days. The restore script refuses a file whose digest does not match and refuses to run
without explicit confirmation.

A backup that has never been restored is a hypothesis. CI runs a restore drill against
synthetic data on every push, which proves the script works — it does not prove *your*
database can be recovered. Do this once, on a scratch host, before launch and once a
quarter after:

```bash
# On a host that is NOT production.
DATABASE_URL=mysql://leap_app:...@127.0.0.1:3306/leap_restore_drill \
  node scripts/restore-production.cjs /var/backups/leap/leap-<timestamp>.sql --confirm
```

Then sign in against it and open a profile. Write down the date you did it.

---

## 10. Monitoring

The minimum that makes an outage visible before a participant reports it:

| Signal | Where | Alert when |
|---|---|---|
| Liveness | `GET /api/live` every 30 s | two consecutive failures |
| Readiness | `GET /api/ready` every 60 s | two consecutive failures (this is usually the database) |
| TLS expiry | certificate | fewer than 14 days remaining |
| Disk | `/var/lib/leap/storage`, `/var/backups/leap` | above 80% |
| Restarts | `systemctl show leap -p NRestarts` | any increase |
| Errors | `journalctl -u leap` for `"event":"request.error"` | any sustained rate |
| Backup | `leap-backup.service` result | any failed run, or no new file in 26 hours |

Error logs carry a `requestId` and the error's *name* only — never its message, because
messages can quote user input and this data is sensitive. The same `requestId` is returned
to the client, which is what lets you find a participant's failed request without logging
anything about them.

---

## 11. Rolling back

```bash
sudo -u leap git -C /opt/leap checkout <previous tag>
sudo -u leap npm ci --omit=dev --ignore-scripts
sudo -u leap npm run build
sudo systemctl restart leap
```

Migrations do not roll back. A release that changed the schema has to be rolled forward
with a new migration, or restored from the backup taken in §5 — which is why that backup
is a step and not a suggestion.

---

## 12. What this runbook does not cover

Stated plainly, because a runbook that implies more coverage than it has is worse than a
short one:

- **No load test has been run.** §8 is arithmetic from the hashing parameters, not a
  measurement.
- **No restore has been performed against real data.** CI proves the script, not your data.
- **No penetration test.** The application's own security work is reviewed and tested; the
  deployed host is not.
- **Log aggregation and alert routing are not configured.** §10 lists the signals; wiring
  them to something that wakes a person is still to do.
- **No secret rotation procedure.** Decide who holds the database password and how it is
  changed before the first person leaves the project.
