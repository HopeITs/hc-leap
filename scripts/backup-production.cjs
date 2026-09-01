const {spawn}=require('node:child_process');
const {mkdir,writeFile,readFile}=require('node:fs/promises');
const {createHash}=require('node:crypto');
const path=require('node:path');

async function main(){
  const databaseUrl=process.env.DATABASE_URL,backupDir=process.env.BACKUP_DIR;
  if(!databaseUrl||!backupDir)throw new Error('DATABASE_URL and BACKUP_DIR are required.');
  await mkdir(backupDir,{recursive:true});
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const file=path.resolve(backupDir,`leap-${stamp}.dump`);
  await run('pg_dump',['--format=custom','--no-owner','--no-privileges','--file',file,databaseUrl]);
  const digest=createHash('sha256').update(await readFile(file)).digest('hex');
  await writeFile(`${file}.sha256`,`${digest}  ${path.basename(file)}\n`,{encoding:'utf8'});
  console.log(JSON.stringify({event:'backup_complete',file,sha256:digest}));
}
function run(command,args){return new Promise((resolve,reject)=>{const child=spawn(command,args,{stdio:'inherit',shell:false});child.once('error',reject);child.once('exit',code=>code===0?resolve():reject(new Error(`${command} exited with ${code}`)));});}
main().catch(error=>{console.error(error.message);process.exit(1);});
