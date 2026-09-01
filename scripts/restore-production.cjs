const {spawn}=require('node:child_process');
const {readFile}=require('node:fs/promises');
const {createHash}=require('node:crypto');
const path=require('node:path');

async function main(){
  const file=process.env.RESTORE_FILE,databaseUrl=process.env.RESTORE_DATABASE_URL;
  if(process.env.LEAP_RESTORE_CONFIRM!=='RESTORE')throw new Error('Set LEAP_RESTORE_CONFIRM=RESTORE for this destructive operation.');
  if(!file||!databaseUrl)throw new Error('RESTORE_FILE and RESTORE_DATABASE_URL are required.');
  const expected=(await readFile(`${file}.sha256`,'utf8')).trim().split(/\s+/)[0];
  const actual=createHash('sha256').update(await readFile(file)).digest('hex');
  if(expected!==actual)throw new Error('Backup checksum does not match. Restore aborted.');
  await run('pg_restore',['--exit-on-error','--single-transaction','--clean','--if-exists','--no-owner','--no-privileges','--dbname',databaseUrl,path.resolve(file)]);
  console.log(JSON.stringify({event:'restore_complete',file:path.resolve(file),sha256:actual}));
}
function run(command,args){return new Promise((resolve,reject)=>{const child=spawn(command,args,{stdio:'inherit',shell:false});child.once('error',reject);child.once('exit',code=>code===0?resolve():reject(new Error(`${command} exited with ${code}`)));});}
main().catch(error=>{console.error(error.message);process.exit(1);});
