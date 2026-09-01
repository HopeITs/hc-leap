import 'dotenv/config';
import { runMigrations } from '../server/migrate';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required.');
const result = await runMigrations(url, { log: line => console.log(line) });
console.log(JSON.stringify({ event: 'migration_complete', applied: result.applied }));
