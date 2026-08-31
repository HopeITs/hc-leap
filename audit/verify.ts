// Isolated audit probes. Uses synthetic in-memory storage, never browser/user storage.
import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
import { gzipSync } from 'node:zlib';
import JSON5 from 'json5';
import { DEFAULT_OWNER_PROFILE, validateOwnerOrAdminCredentials } from '../src/data/ownerAccount';
import * as auth from '../src/utils/authManager';
import { loadProfilesFromStorage, saveProfilesToStorage, sanitizeHomePhotos } from '../src/utils/storage';
import { canUserVisitProfile } from '../src/utils/visitPermissions';
import { canRoleAdjustAttendance } from '../src/utils/roles';
import { getProfileSlug } from '../src/utils/slug';
import { calculateProfileCompleteness } from '../src/utils/completeness';

class MemoryStorage {
  data = new Map<string,string>();
  failWrites = false;
  get length() { return this.data.size; }
  getItem(key:string) { return this.data.get(key) ?? null; }
  setItem(key:string,value:string) { if (this.failWrites) throw new Error('Synthetic quota exceeded'); this.data.set(key,String(value)); }
  removeItem(key:string) { this.data.delete(key); }
  key(i:number) { return [...this.data.keys()][i] ?? null; }
  clear() { this.data.clear(); }
}
const storage = new MemoryStorage();
Object.defineProperty(globalThis, 'localStorage', {value:storage,configurable:true});
const report:any = {date:new Date().toISOString(), scope:'Isolated synthetic code probes + localhost production HTTP; not live-user traffic', checks:{}};
const checks = report.checks;
const originalError = console.error;
console.error = () => {};
const sample:any = {...DEFAULT_OWNER_PROFILE,id:'audit-user',name:'Audit',surname:'Example',fullName:'Audit Example',role:'leader',status:'Pending Approval',executiveBiography:'Keep this biography',cohort:'Audit cohort',assignedCenter:'Damascus',churchOrMinistry:'Audit ministry',assignedMinistry:'Audit mission',assignedProfileIds:['audit-target'],leadershipPhilosophy:{philosophy:'Keep this'},closedPersonalReflection:{reflectionNotes:'Keep this reflection'},assessments:{discDescription:'Keep this assessment'},leaderOfTheMonthBadges:[{id:'badge',city:'Damascus',monthYear:'August 2026',isCurrent:true}],isCurrentLeaderOfTheMonth:true};
saveProfilesToStorage('audit-profiles',[sample]);
const restored=loadProfilesFromStorage('audit-profiles',[])[0];
checks.fieldsLostOnReload=Object.keys(sample).filter(key=>!(key in restored));
checks.unassignedGroupAfterReload=loadProfilesFromStorage('audit-profiles',[sample]).length;
storage.setItem('audit-profiles',JSON.stringify([{...sample,group:''}]));
checks.unassignedGroupAfterReload=loadProfilesFromStorage('audit-profiles',[])[0].group;
storage.setItem('audit-profiles',JSON.stringify([sample,null]));
checks.oneMalformedRecord= {inputValidRecords:1,restoredValidRecords:loadProfilesFromStorage('audit-profiles',[]).length};
checks.legacyAdminPasswordAccepted=validateOwnerOrAdminCredentials('admin','admin');
checks.ownerPasswordWithWrongIdentifierAccepted=validateOwnerOrAdminCredentials('unrelated-user','ownerleap');
storage.setItem(auth.AUTH_SESSION_KEY,JSON.stringify({profileId:'does-not-exist',role:'master_admin',isAdmin:true}));
checks.forgedSessionAccepted=auth.getCurrentSession()?.isAdmin===true;
storage.clear();
const reg=auth.registerNewAccount({email:'audit@example.invalid',username:'audit-only',password:'Audit-only-Password',name:'Audit',surname:'Example',fullName:'Audit Example',role:'volunteer',city:'Damascus'});
checks.rawStoredPasswordMatches=JSON.parse(storage.getItem(auth.AUTH_ACCOUNTS_KEY)!).some((x:any)=>x.id===reg.account?.id&&x.password==='Audit-only-Password');
checks.pendingVolunteerLogin=auth.authenticateUser('audit-only','Audit-only-Password').session?.status;
checks.pendingVolunteerCanVisitOthers=canUserVisitProfile('volunteer',reg.account?.id,'unrelated-profile',[]);
auth.updateAccountStatus(reg.account!.id,'Rejected');
checks.rejectedAccountCanLogin=auth.authenticateUser('audit-only','Audit-only-Password').success;
checks.unscopedCenterAdminCanAdjustAttendance=canRoleAdjustAttendance('system_admin');
checks.sameNameSlugCollision=getProfileSlug({...sample,id:'a'})===getProfileSlug({...sample,id:'b'});
checks.arabicSlugA=getProfileSlug({...sample,name:'أحمد',surname:'خالد'});
checks.arabicSlugB=getProfileSlug({...sample,name:'سامي',surname:'حسن'});
storage.failWrites=true;
checks.accountCreationReportsSuccessOnWriteFailure=auth.registerNewAccount({email:'quota@example.invalid',username:'quota-only',password:'Audit-only-Password',name:'Quota',surname:'Example',fullName:'Quota Example',role:'leader',city:'Damascus'}).success;
storage.failWrites=false;
checks.oversizePhotoReplaced=sanitizeHomePhotos([{id:'test',url:'data:image/png;base64,'+'A'.repeat(120001)}])[0].url.startsWith('https://images.unsplash.com/');
const reflection:any={...sample,personalIdentity:undefined,personalReflection:{whoAmI:'a',currentAreaOfLeadership:'b',leadershipEvolution:'c',personalValuesTest:'d',distinguishingTraits:'e'}};
saveProfilesToStorage('audit-reflection',[reflection]);
checks.completenessBeforeAndAfterReload={before:calculateProfileCompleteness(reflection),after:calculateProfileCompleteness(loadProfilesFromStorage('audit-reflection',[])[0])};
console.error=originalError;
report.bundle=fs.readdirSync('dist/assets').map(file=>{const data=fs.readFileSync('dist/assets/'+file);return {file,bytes:data.length,gzipBytes:gzipSync(data).length};});
report.http=[];
for(const path of ['/','/api/health','/api/missing','/missing-page','/server.cjs','/server.cjs.map']){
  const response=await fetch('http://localhost:4173'+path);
  await response.arrayBuffer();
  report.http.push({path,status:response.status,headers:Object.fromEntries(response.headers)});
}
const jsFile=report.bundle.find((entry:any)=>entry.bytes>1000000).file;
const response=await fetch('http://localhost:4173/assets/'+jsFile,{headers:{'Accept-Encoding':'gzip, br'}});
await response.arrayBuffer();
report.assetHeaders=Object.fromEntries(response.headers);
report.latency=[];
for(const path of ['/api/health','/']){
  await (await fetch('http://localhost:4173'+path)).arrayBuffer();
  const samples=[];
  for(let n=0;n<30;n++){const start=performance.now();await (await fetch('http://localhost:4173'+path)).arrayBuffer();samples.push(performance.now()-start);}
  samples.sort((a,b)=>a-b);
  report.latency.push({path,samples:30,concurrency:1,medianMs:samples[15],p95Ms:samples[28]});
}
report.dataSizes=[100,1000,10000].map(count=>{const list=Array.from({length:count},(_,i)=>({...sample,id:'audit-'+i}));const start=performance.now();const json=JSON.stringify(list);return {count,utf8Bytes:Buffer.byteLength(json),stringifyMs:performance.now()-start};});
fs.writeFileSync('audit/verification-results.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
const lock:any=JSON5.parse(fs.readFileSync('bun.lock','utf8'));
const packages:Record<string,string[]>={};
for(const entry of Object.values(lock.packages) as any[]){const spec=entry[0];const at=spec.lastIndexOf('@');const name=spec.slice(0,at),version=spec.slice(at+1);packages[name]??=[];if(!packages[name].includes(version))packages[name].push(version);}
try{
  const auditResponse=await fetch('https://registry.npmjs.org/-/npm/v1/security/advisories/bulk',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(packages),signal:AbortSignal.timeout(20000)});
  const advisories=await auditResponse.json();
  fs.writeFileSync('audit/dependency-advisories.json',JSON.stringify({date:new Date().toISOString(),status:auditResponse.status,packageNamesQueried:Object.keys(packages).length,advisories},null,2));
  console.log('DEPENDENCY_ADVISORIES',JSON.stringify(advisories));
}catch(error){console.log('DEPENDENCY_AUDIT_UNAVAILABLE',String(error));}
