import 'dotenv/config';
import { openDatabase } from '../server/database';
import { runMigrations } from '../server/migrate';

/**
 * Drops every table in the test database and reapplies the migrations from nothing.
 *
 * A test file that manipulates the schema directly — `migration-runner.test.ts` drives
 * the runner with fixture migrations and rebuilds afterwards — can leave the database
 * half-built if it fails partway. Every later run then fails in `before`, which reads as
 * dozens of unrelated broken tests rather than as one dirty database. This is the reset.
 *
 * Refuses to touch anything but TEST_DATABASE_URL, so it cannot be pointed at real data.
 */
async function main() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is required. This script only ever resets the test database.');
  if (process.env.DATABASE_URL && process.env.DATABASE_URL === url) {
    throw new Error('TEST_DATABASE_URL must not be the same database as DATABASE_URL.');
  }

  const db = await openDatabase({ url });
  const { rows } = await db.query<{ t: string }>(
    'SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()');
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  for (const row of rows) await db.query(`DROP TABLE IF EXISTS \`${row.t}\``);
  await db.query('SET FOREIGN_KEY_CHECKS=1');
  await db.close();

  const result = await runMigrations(url);
  console.log(`Dropped ${rows.length} tables. Applied: ${result.applied.join(', ') || 'none'}.`);
}

main().then(() => process.exit(0)).catch(error => { console.error(error); process.exit(1); });
