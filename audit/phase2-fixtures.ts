// Synthetic local verification ONLY. Never imports a production DATABASE_URL or real records.
import {openDatabase,migrateDatabase} from '../server/database';
import {registerAccount} from '../server/accounts';
const db=await openDatabase({directory:'.data/phase2-verification'});
try {
  await migrateDatabase(db);
  for(const [username,role,approved,owner] of [
    ['phase2_owner','leader',true,true],['phase2_leader','leader',true,false],['phase2_pending','volunteer',false,false],
  ] as const) {
    if((await db.query('SELECT id FROM accounts WHERE username=$1',[username])).rows.length) continue;
    const result=await registerAccount(db,{username,email:`${username}@example.invalid`,password:'Synthetic phase two passphrase 2026!',name:username,surname:'Verification',role,city:'Aleppo'},undefined,owner);
    if(approved && !owner) {
      await db.query("UPDATE accounts SET status='Approved' WHERE id=$1",[result.profile.id]);
      await db.query("UPDATE profiles SET data=data || '{\"status\":\"Approved\"}'::jsonb WHERE id=$1",[result.profile.id]);
    }
  }
  await db.query('DELETE FROM sessions');
  console.log('Synthetic phase-two fixtures ready. Password is only for this isolated local fixture.');
} finally {await db.close();}
