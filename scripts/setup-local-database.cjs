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
        // LOCK TABLES is required by mysqldump output on restore; without it a restore
        // fails part-way with ERROR 1044 and leaves the database half-populated.
        `GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, REFERENCES, LOCK TABLES ON \`${name}\`.* TO 'leap_app'@'127.0.0.1'`,
      );
    }
    await connection.query('FLUSH PRIVILEGES');
    console.log(JSON.stringify({ event: 'local_database_ready', databases: ['leap_profile', 'leap_profile_test'], user: 'leap_app@127.0.0.1' }));
  } finally {
    await connection.end();
  }
}
main().catch(error => { console.error(error.message); process.exit(1); });
