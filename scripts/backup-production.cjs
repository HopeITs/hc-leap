const {spawn}=require('node:child_process');
const {mkdir,writeFile,readFile}=require('node:fs/promises');
const {createWriteStream}=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');

function connectionArgs(databaseUrl){
  const url=new URL(databaseUrl);
  const database=url.pathname.replace(/^\//,'');
  if(!database)throw new Error('DATABASE_URL must include a database name.');
  const args=['--host',url.hostname,'--port',url.port||'3306','--user',decodeURIComponent(url.username)];
  // The password is passed through the environment, never as an argv entry, because
  // process arguments are readable by other users on the host.
  return {args,database,password:decodeURIComponent(url.password)};
}

async function main(){
  const databaseUrl=process.env.DATABASE_URL,backupDir=process.env.BACKUP_DIR;
  if(!databaseUrl||!backupDir)throw new Error('DATABASE_URL and BACKUP_DIR are required.');
  await mkdir(backupDir,{recursive:true});
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const file=path.resolve(backupDir,`leap-${stamp}.sql`);
  const {args,database,password}=connectionArgs(databaseUrl);
  // XAMPP does not put its client tools on PATH. LEAP_MYSQLDUMP overrides the binary,
  // e.g. LEAP_MYSQLDUMP="C:/xampp/mysql/bin/mysqldump.exe".
  const binary=process.env.LEAP_MYSQLDUMP||'mysqldump';
  await run(binary,[...args,'--single-transaction','--routines','--triggers','--hex-blob',
    '--default-character-set=utf8mb4','--no-tablespaces',database],file,password);
  const digest=createHash('sha256').update(await readFile(file)).digest('hex');
  await writeFile(`${file}.sha256`,`${digest}  ${path.basename(file)}\n`,{encoding:'utf8'});
  console.log(JSON.stringify({event:'backup_complete',file,sha256:digest}));
}
function run(command,args,outputFile,password){return new Promise((resolve,reject)=>{
  const child=spawn(command,args,{stdio:['ignore','pipe','inherit'],shell:false,env:{...process.env,MYSQL_PWD:password}});
  const sink=createWriteStream(outputFile);
  child.stdout.pipe(sink);
  child.once('error',reject);
  child.once('exit',code=>{sink.end();sink.once('close',()=>code===0?resolve():reject(new Error(`${command} exited with ${code}`)));});
});}
main().catch(error=>{console.error(error.message);process.exit(1);});
