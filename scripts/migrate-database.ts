import 'dotenv/config';
import {migrateDatabase,openDatabase} from '../server/database';

if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL is required.');
const db=await openDatabase({url:process.env.DATABASE_URL,production:true});
try{await migrateDatabase(db);console.log('Database migration completed.');}finally{await db.close();}
