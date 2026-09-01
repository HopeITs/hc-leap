import 'dotenv/config';
import { migrationStatus } from '../server/migrate';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required.');
for (const row of await migrationStatus(url)) {
  console.log(`${row.applied ? 'applied' : 'pending'}  ${row.version}  ${row.name}`);
}
