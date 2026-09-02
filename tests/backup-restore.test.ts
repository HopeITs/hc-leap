import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile, appendFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import { existsSync } from 'node:fs';
import type { Database } from '../server/database';
import { openTestDatabase, truncateAll, testDatabaseUrl } from './helpers/database';

/**
 * A restore drill, not a description of one.
 *
 * The operations runbook documented backup and restore, and nobody had run them end to
 * end — a backup that has never been restored is a hypothesis. This seeds a database,
 * dumps it, destroys every table, restores from the dump and compares a content
 * fingerprint, so the claim stays true rather than staying written down.
 *
 * Skipped when the MariaDB client tools are not present, because they ship with the
 * database rather than with this project; CI has them on PATH.
 */
const mysqldump = process.env.LEAP_MYSQLDUMP ?? findClient('mysqldump');
const mysqlClient = process.env.LEAP_MYSQL_CLIENT ?? findClient('mysql');
const available = Boolean(mysqldump && mysqlClient);

function findClient(name: string): string | undefined {
  // XAMPP does not put its client tools on PATH; the scripts document the same override.
  const xampp = `C:/xampp/mysql/bin/${name}.exe`;
  if (existsSync(xampp)) return xampp;
  return process.platform === 'win32' ? undefined : name;
}

let db: Database;
let backupDir: string;

before(async () => {
  db = await openTestDatabase();
  backupDir = await mkdtemp(nodePath.join(tmpdir(), 'leap-drill-'));
});
after(async () => { if (db) await db.close(); });
beforeEach(async () => { await truncateAll(db); });

function runScript(script: string, env: Record<string, string>): Promise<{ code: number; out: string; err: string }> {
  return new Promise(resolve => {
    const child = spawn(process.execPath, [nodePath.resolve('scripts', script)],
      { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.stderr.on('data', chunk => { err += chunk; });
    child.once('exit', code => resolve({ code: code ?? -1, out, err }));
  });
}

/** Row counts plus the actual column values, so a restore cannot pass by shape alone. */
async function fingerprint() {
  const accounts = await db.query<Record<string, unknown>>(
    'SELECT id,name,surname,status,city,role FROM accounts ORDER BY id');
  const profiles = await db.query<{ id: string; data: unknown }>('SELECT id,data FROM profiles ORDER BY id');
  return createHash('sha256')
    .update(JSON.stringify(accounts.rows))
    .update(JSON.stringify(profiles.rows.map(row =>
      [row.id, typeof row.data === 'string' ? row.data : JSON.stringify(row.data)])))
    .digest('hex');
}

async function seed(count = 12) {
  for (let index = 0; index < count; index++) {
    const id = randomUUID();
    // Arabic and an apostrophe on purpose: a dump that mangles the character set or
    // mis-quotes a value shows up as a fingerprint mismatch rather than silently.
    const name = index % 3 === 0 ? 'مريم' : "O'Brien";
    const surname = index % 4 === 0 ? 'الحداد' : `Sayegh${index}`;
    await db.query(`INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner)
      VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id, `${id}@example.invalid`, `drill${index}`, 'hash', name, surname, 'leader',
       ['Aleppo', 'Damascus', 'Homs'][index % 3],
       index % 5 === 0 ? 'Pending Approval' : 'Approved', false]);
    await db.query('INSERT INTO profiles(id,data) VALUES (?,?)', [id, JSON.stringify({
      id, name, surname, fullName: `${name} ${surname}`, city: 'Aleppo', role: 'leader',
      status: 'Approved', photo: '', group: 'G01',
      leadershipQuote: 'قيادة الخدمة — "servant leadership", they said.' })]);
  }
}

async function latestBackup() {
  const files = (await readdir(backupDir)).filter(name => name.endsWith('.sql')).sort();
  return nodePath.join(backupDir, files[files.length - 1]);
}

test('a backup restores to a byte-identical database', { skip: !available }, async () => {
  await seed();
  const before = await fingerprint();

  const backup = await runScript('backup-production.cjs', {
    DATABASE_URL: testDatabaseUrl(), BACKUP_DIR: backupDir, LEAP_MYSQLDUMP: mysqldump!,
  });
  assert.equal(backup.code, 0, backup.err);
  assert.match(backup.out, /backup_complete/);

  const file = await latestBackup();
  // The checksum sidecar is what makes the restore refusable; it must exist and match.
  const recorded = (await readFile(`${file}.sha256`, 'utf8')).trim().split(/\s+/)[0];
  assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'), recorded);

  // Destroy, rather than empty: a restore has to rebuild the schema, not just the rows.
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  for (const table of ['chess_messages','chess_rooms','chess_invitations','attachments','submissions',
    'visit_passes','site_settings','program_entries','audit_events','sessions','profile_photos',
    'profiles','accounts','schema_migrations']) {
    await db.query(`DROP TABLE IF EXISTS ${table}`);
  }
  await db.query('SET FOREIGN_KEY_CHECKS=1');

  const restore = await runScript('restore-production.cjs', {
    RESTORE_FILE: file, RESTORE_DATABASE_URL: testDatabaseUrl(),
    LEAP_RESTORE_CONFIRM: 'RESTORE', LEAP_MYSQL_CLIENT: mysqlClient!,
  });
  assert.equal(restore.code, 0, restore.err);

  assert.equal(await fingerprint(), before,
    'restored rows must match exactly, Arabic text and quoting included');
});

test('a restore refuses a backup whose checksum does not match', { skip: !available }, async () => {
  await seed(2);
  await runScript('backup-production.cjs', {
    DATABASE_URL: testDatabaseUrl(), BACKUP_DIR: backupDir, LEAP_MYSQLDUMP: mysqldump!,
  });
  const file = await latestBackup();
  const tampered = nodePath.join(backupDir, 'tampered.sql');
  await writeFile(tampered, await readFile(file));
  await writeFile(`${tampered}.sha256`, await readFile(`${file}.sha256`));
  await appendFile(tampered, '\n-- injected after the checksum was taken\n');

  const restore = await runScript('restore-production.cjs', {
    RESTORE_FILE: tampered, RESTORE_DATABASE_URL: testDatabaseUrl(),
    LEAP_RESTORE_CONFIRM: 'RESTORE', LEAP_MYSQL_CLIENT: mysqlClient!,
  });
  assert.notEqual(restore.code, 0);
  assert.match(restore.err, /checksum does not match/i);
});

test('a restore refuses to run without explicit confirmation', { skip: !available }, async () => {
  const restore = await runScript('restore-production.cjs', {
    RESTORE_FILE: nodePath.join(backupDir, 'anything.sql'),
    RESTORE_DATABASE_URL: testDatabaseUrl(), LEAP_MYSQL_CLIENT: mysqlClient!,
  });
  assert.notEqual(restore.code, 0);
  assert.match(restore.err, /LEAP_RESTORE_CONFIRM/);
});

test('a backup refuses to run without a destination', { skip: !available }, async () => {
  const backup = await runScript('backup-production.cjs', {
    DATABASE_URL: testDatabaseUrl(), BACKUP_DIR: '', LEAP_MYSQLDUMP: mysqldump!,
  });
  assert.notEqual(backup.code, 0);
  assert.match(backup.err, /DATABASE_URL and BACKUP_DIR are required/);
});
