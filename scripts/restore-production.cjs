const {spawn}=require('node:child_process');
const {readFile}=require('node:fs/promises');
const {createReadStream}=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');

function connectionArgs(databaseUrl){
  const url=new URL(databaseUrl);
  const database=url.pathname.replace(/^\//,'');
  if(!database)throw new Error('RESTORE_DATABASE_URL must include a database name.');
  return {args:['--host',url.hostname,'--port',url.port||'3306','--user',decodeURIComponent(url.username)],
    database,password:decodeURIComponent(url.password)};
}

async function main(){
  const file=process.env.RESTORE_FILE,databaseUrl=process.env.RESTORE_DATABASE_URL;
  if(process.env.LEAP_RESTORE_CONFIRM!=='RESTORE')throw new Error('Set LEAP_RESTORE_CONFIRM=RESTORE for this destructive operation.');
  if(!file||!databaseUrl)throw new Error('RESTORE_FILE and RESTORE_DATABASE_URL are required.');
  const expected=(await readFile(`${file}.sha256`,'utf8')).trim().split(/\s+/)[0];
  const actual=createHash('sha256').update(await readFile(file)).digest('hex');
  if(expected!==actual)throw new Error('Backup checksum does not match. Restore aborted.');
  const {args,database,password}=connectionArgs(databaseUrl);
  // LEAP_MYSQL_CLIENT overrides the binary when the client tools are not on PATH,
  // e.g. LEAP_MYSQL_CLIENT="C:/xampp/mysql/bin/mysql.exe".
  const binary=process.env.LEAP_MYSQL_CLIENT||'mysql';
  await run(binary,[...args,'--default-character-set=utf8mb4',database],path.resolve(file),password);
  console.log(JSON.stringify({event:'restore_complete',file:path.resolve(file),sha256:actual}));
}
function run(command,args,inputFile,password){return new Promise((resolve,reject)=>{
  const child=spawn(command,args,{stdio:['pipe','inherit','inherit'],shell:false,env:{...process.env,MYSQL_PWD:password}});
  createReadStream(inputFile).pipe(child.stdin);
  child.once('error',reject);
  child.once('exit',code=>code===0?resolve():reject(new Error(`${command} exited with ${code}`)));
});}
main().catch(error=>{console.error(error.message);process.exit(1);});
