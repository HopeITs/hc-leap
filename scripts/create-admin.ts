import 'dotenv/config';
import { openDatabase, migrateDatabase } from '../server/database';
import { registerAccount } from '../server/accounts';

// Run from a trusted terminal. Never expose this operation as a public endpoint.
const db = await openDatabase({ url: process.env.DATABASE_URL, production: process.env.NODE_ENV === 'production', directory: process.env.DEV_DATABASE_DIR });
try {
  await migrateDatabase(db);
  const { rows } = await db.query<{ count: string }>("SELECT COUNT(*) AS count FROM accounts WHERE role = 'master_admin'");
  if (Number(rows[0].count) > 0) throw new Error('An administrator already exists. Use the authenticated administration workflow.');
  await registerAccount(db, {
    email: process.env.LEAP_ADMIN_EMAIL ?? '', username: process.env.LEAP_ADMIN_USERNAME ?? '',
    password: process.env.LEAP_ADMIN_PASSWORD ?? '', name: process.env.LEAP_ADMIN_NAME ?? 'Program',
    surname: process.env.LEAP_ADMIN_SURNAME ?? 'Administrator', city: process.env.LEAP_ADMIN_CITY ?? 'Aleppo', role: 'leader',
  }, undefined, true);
  console.log('Initial administrator created. Sign in using the credentials supplied to this command.');
} finally { await db.close(); }
