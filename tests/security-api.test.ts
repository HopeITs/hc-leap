import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Server } from 'node:http';
import { openDatabase, parseJson, type Database } from '../server/database';
import { openTestDatabase, truncateAll } from './helpers/database';
import { createApi } from '../server/api';
import { createBlobStore } from '../server/blobStore';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import { createSession } from '../server/accounts';
import { hashPassword } from '../server/security';

let db: Database;
let server: Server;
let base: string;
const origin = 'http://audit.local';
const password = 'A long synthetic password 2026!';
const people: Record<string, { id: string; cookie: string; profile: Record<string, unknown> }> = {};

async function request(path: string, method = 'GET', body?: unknown, cookie = '', headers: Record<string,string> = {}) {
  const response = await fetch(base + path, { method, headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: cookie, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json();
  return { status: response.status, data, cookie: response.headers.get('set-cookie')?.split(';')[0] ?? '', headers: response.headers };
}
before(async () => {
  db = await openTestDatabase();
  await truncateAll(db);
  const hash = await hashPassword(password);
  for (const [key, role, city, status] of [
    ['owner','master_admin','Aleppo','Approved'], ['center','system_admin','Aleppo','Approved'],
    ['leader','leader','Aleppo','Approved'], ['foreign','leader','Homs','Approved'],
    ['volunteer','volunteer','Aleppo','Approved'], ['pending','volunteer','Aleppo','Pending Approval'],
    ['trainer','trainer','Aleppo','Approved'], ['rejected','leader','Aleppo','Rejected'],
  ]) {
    const id = randomUUID();
    const profile = { id, name: key, surname: 'Synthetic', fullName: `${key} Synthetic`, city, role, status,
      email: `${key}@example.invalid`, fatherName: '', motherName: '', birthLocation: '', birthDate: '', gender: 'Male',
      address: 'PRIVATE_ADDRESS', nationalId: 'PRIVATE_ID', mobileWhatsapp: '', photo: '', group: '',
      privateAdminNotes: { adminNotesAndEvaluation: 'PRIVATE_MANAGEMENT_NOTE', trainersNotes: 'TRAINER_NOTE' },
      closedPersonalReflection: { identity: 'PRIVATE_REFLECTION' }, assessments: { disc: 'test' },
      completionPercentage: 0, createdAt: '', updatedAt: '' };
    await db.query('INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner) VALUES (?,?,?,?,?,?,?,?,?,?)', [id,`${key}@example.invalid`,key,hash,key,'Synthetic',role,city,status,key === 'owner']);
    await db.query('INSERT INTO profiles(id,data) VALUES (?,?)', [id,JSON.stringify(profile)]);
    people[key] = { id, profile, cookie: `leap_session_dev=${await createSession(db,id)}` };
  }
  const app = express(); app.use('/api',createApi(db,{ production:false, origin, storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(),"leap-api-"))) }));
  server = app.listen(0,'127.0.0.1');
  await new Promise<void>(resolve => server.once('listening',resolve));
  const address = server.address();
  assert(address && typeof address !== 'string');
  base = `http://127.0.0.1:${address.port}/api`;
});
after(async () => { if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); } if (db) await db.close(); });

test('protected data rejects missing and forged browser credentials', async () => {
  assert.equal((await request('/profiles')).status,401);
  assert.equal((await request('/profiles','GET',undefined,'leap_session_dev='+'a'.repeat(64))).status,401);
  assert.equal((await request('/profiles','GET',undefined,'leap_is_admin_v1=true; leap_user_role_v1=master_admin')).status,401);
});
test('liveness and readiness are distinct and require a migrated database', async()=>{
  assert.deepEqual((await request('/live')).data,{status:'alive'});
  assert.deepEqual((await request('/ready')).data,{status:'ready'});
});
test('cross-origin writes and unsupported media are rejected', async () => {
  assert.equal((await request('/auth/login','POST',{},'',{Origin:'https://attacker.invalid'})).status,403);
  assert.equal((await request('/auth/login','POST',{},'',{'X-Leap-Request':''})).status,403);
  assert.equal((await request('/auth/login','POST',{},'',{'Content-Type':'text/plain'})).status,403);
});
test('public signup rejects administrative roles and unexpected status fields', async () => {
  const input = { name:'Test',surname:'Account',username:'forgedadmin',email:'forged@example.invalid',password,role:'master_admin',city:'Aleppo' };
  assert.equal((await request('/auth/register','POST',input)).status,400);
  assert.equal((await request('/auth/register','POST',{...input,role:'leader',status:'Approved'})).status,400);
});
test('signup atomically persists the matching profile, hashes passwords and survives session refresh', async () => {
  const input = {name:'New',surname:'Participant',username:'newparticipant',email:'new@example.invalid',password,role:'volunteer',city:'Homs'};
  const result = await request('/auth/register','POST',input);
  assert.equal(result.status,201);
  assert.equal(result.data.session.profileId,result.data.profile.id);
  assert.equal(result.data.profile.status,'Pending Approval');
  assert.match(result.headers.get('set-cookie') ?? '',/HttpOnly/i);
  assert.match(result.headers.get('set-cookie') ?? '',/SameSite=Strict/i);
  assert.equal(JSON.stringify(result.data).includes(password),false);
  const saved = await db.query<{ password_hash:string }>('SELECT password_hash FROM accounts WHERE id=?',[result.data.profile.id]);
  assert.match(saved.rows[0].password_hash,/^scrypt-v1\$/);
  assert.notEqual(saved.rows[0].password_hash,password);
  const refreshed = await request('/auth/session','GET',undefined,result.cookie);
  assert.equal(refreshed.data.session.profileId,result.data.profile.id);
  const profiles = await request('/profiles','GET',undefined,result.cookie);
  assert.deepEqual(profiles.data.profiles.map((p:{id:string})=>p.id),[result.data.profile.id]);
  assert.equal((await request('/auth/register','POST',input)).status,409);
  assert.equal(Number((await db.query<{count:string}>("SELECT COUNT(*) AS count FROM accounts WHERE username='newparticipant'")).rows[0].count),1);
});
test('login rotates sessions and logout makes captured tokens unusable', async () => {
  const initial = people.volunteer.cookie;
  const login = await request('/auth/login','POST',{identifier:'volunteer',password},initial);
  assert.equal(login.status,200); assert.notEqual(login.cookie,initial);
  assert.equal((await request('/profiles','GET',undefined,initial)).status,401);
  assert.equal((await request('/auth/logout','POST',{},login.cookie)).status,200);
  assert.equal((await request('/profiles','GET',undefined,login.cookie)).status,401);
  people.volunteer.cookie = `leap_session_dev=${await createSession(db,people.volunteer.id)}`;
});
test('pending participants see only themselves; rejected accounts cannot log in', async () => {
  const result = await request('/profiles','GET',undefined,people.pending.cookie);
  assert.deepEqual(result.data.profiles.map((p:{id:string})=>p.id),[people.pending.id]);
  assert.equal((await request('/auth/login','POST',{identifier:'rejected',password})).status,401);
});
test('directory and own-profile responses omit unauthorized private fields', async () => {
  const result = await request('/profiles','GET',undefined,people.volunteer.cookie);
  const other = result.data.profiles.find((p:{id:string})=>p.id === people.leader.id);
  assert(other); assert.equal(other.nationalId,''); assert.equal(other.privateAdminNotes,undefined);
  assert.equal(other.closedPersonalReflection,undefined);
  const own = result.data.profiles.find((p:{id:string})=>p.id === people.volunteer.id);
  assert.equal(own.privateAdminNotes,undefined);
  const trainer = await request('/profiles','GET',undefined,people.trainer.cookie);
  const viewed = trainer.data.profiles.find((p:{id:string})=>p.id === people.leader.id);
  assert.equal(viewed.nationalId,''); assert.equal(viewed.privateAdminNotes.adminNotesAndEvaluation,undefined);
  assert.equal(viewed.privateAdminNotes.trainersNotes,'TRAINER_NOTE');
});
test('city administrators cannot read or approve another city', async () => {
  const result = await request('/profiles','GET',undefined,people.center.cookie);
  assert.equal(result.data.profiles.some((p:{id:string})=>p.id === people.foreign.id),false);
  assert.equal((await request(`/profiles/${people.foreign.id}/approval`,'PATCH',{status:'Approved'},people.center.cookie)).status,403);
});
test('roles, approval and private notes cannot be changed through profile writes', async () => {
  for (const changes of [{role:'master_admin'},{status:'Approved'},{privateAdminNotes:{adminNotesAndEvaluation:'tampered'}}]) {
    assert.equal((await request(`/profiles/${people.leader.id}`,'PATCH',{revision:1,changes},people.leader.cookie)).status,403);
  }
  assert.equal((await request(`/profiles/${people.foreign.id}`,'PATCH',{revision:1,changes:{name:'Stolen'}},people.leader.cookie)).status,403);
  assert.equal((await request(`/profiles/${people.leader.id}/role`,'PATCH',{role:'master_admin'},people.center.cookie)).status,403);
  assert.equal((await request(`/profiles/${people.pending.id}/approval`,'PATCH',{status:'Approved'},people.pending.cookie)).status,403);
});
test('profile updates preserve untouched fields and reject stale revisions', async () => {
  const result = await request(`/profiles/${people.leader.id}`,'PATCH',{revision:1,changes:{leadershipQuote:'Updated safely'}},people.leader.cookie);
  assert.equal(result.status,200); assert.equal(result.data.profile.revision,2);
  const stored = await db.query<{data:unknown}>('SELECT data FROM profiles WHERE id=?',[people.leader.id]);
  const storedData = parseJson<Record<string,unknown>>(stored.rows[0].data);
  assert.deepEqual(storedData.assessments,{disc:'test'});
  assert.equal((storedData.privateAdminNotes as Record<string,string>).adminNotesAndEvaluation,'PRIVATE_MANAGEMENT_NOTE');
  assert.equal((await request(`/profiles/${people.leader.id}`,'PATCH',{revision:1,changes:{name:'Outdated'}},people.leader.cookie)).status,409);
});
test('two concurrent edits cannot silently overwrite each other', async () => {
  const responses = await Promise.all(['First','Second'].map(name=>request(`/profiles/${people.foreign.id}`,'PATCH',{revision:1,changes:{name}},people.foreign.cookie)));
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
});
test('all eleven previously discarded fields survive an authorized save and reload', async () => {
  const changes = { cohort:'Cohort 2026', executiveBiography:'Explicit biography', assignedCenter:'Aleppo',
    churchOrMinistry:'Ministry', assignedMinistry:'Team', assignedProfileIds:[people.leader.id],
    leadershipPhilosophy:{philosophy:'Serve'}, closedPersonalReflection:{reflectionNotes:'Private'},
    assessments:{discDescription:'Assessment'}, leaderOfTheMonthBadges:[{id:'award-1',city:'Aleppo',monthYear:'2026-08',isCurrent:true}],
    isCurrentLeaderOfTheMonth:true };
  const result = await request(`/profiles/${people.owner.id}`,'PATCH',{revision:1,changes},people.owner.cookie);
  assert.equal(result.status,200);
  const loaded = await request('/profiles','GET',undefined,people.owner.cookie);
  const profile = loaded.data.profiles.find((p:{id:string})=>p.id === people.owner.id);
  for (const [key,value] of Object.entries(changes)) assert.deepEqual(profile[key],value,key);
});
test('invalid field types and null records cannot poison an existing profile', async () => {
  for (const changes of [{trainingCourses:{}},{education:null},{name:[]},{gender:'invalid'}]) {
    assert.equal((await request(`/profiles/${people.leader.id}`,'PATCH',{revision:2,changes},people.leader.cookie)).status,400);
  }
  const loaded = await request('/profiles','GET',undefined,people.leader.cookie);
  const profile = loaded.data.profiles.find((p:{id:string})=>p.id === people.leader.id);
  assert.equal(profile.revision,2);
  assert.equal(profile.name,'leader');
});
test('approval activates server access and rejection revokes existing sessions', async () => {
  assert.equal((await request(`/profiles/${people.pending.id}/approval`,'PATCH',{status:'Approved'},people.owner.cookie)).status,200);
  assert.equal((await request('/auth/session','GET',undefined,people.pending.cookie)).data.session.status,'Approved');
  assert.equal((await request(`/profiles/${people.pending.id}/approval`,'PATCH',{status:'Rejected'},people.owner.cookie)).status,200);
  assert.equal((await request('/profiles','GET',undefined,people.pending.cookie)).status,401);
});
test('privilege changes revoke previous sessions and protect the owner', async () => {
  assert.equal((await request(`/profiles/${people.trainer.id}/role`,'PATCH',{role:'leader'},people.owner.cookie)).status,200);
  assert.equal((await request('/profiles','GET',undefined,people.trainer.cookie)).status,401);
  assert.equal((await request(`/profiles/${people.owner.id}/role`,'PATCH',{role:'leader'},people.owner.cookie)).status,403);
});
test('database rollback leaves no orphan account when profile creation fails', async () => {
  // MariaDB 10.4 has no ->> operator; JSON_UNQUOTE(JSON_EXTRACT()) is the portable form.
  await db.query("ALTER TABLE profiles ADD CONSTRAINT reject_rollback_fixture CHECK (JSON_UNQUOTE(JSON_EXTRACT(data,'$.name')) <> 'RollbackFixture')");
  const result = await request('/auth/register','POST',{name:'RollbackFixture',surname:'Test',username:'rollbackfixture',email:'rollback@example.invalid',password,role:'leader',city:'Aleppo'});
  assert.equal(result.status,500);
  assert.equal(Number((await db.query<{count:string}>("SELECT COUNT(*) AS count FROM accounts WHERE username='rollbackfixture'")).rows[0].count),0);
  // The fixture constraint is schema-level, so truncateAll cannot remove it. Drop it
  // here or it survives into the next run and the ALTER fails as a duplicate name.
  await db.query('ALTER TABLE profiles DROP CONSTRAINT reject_rollback_fixture');
});
test('unknown API routes return JSON 404 and production storage fails closed', async () => {
  assert.equal((await request('/missing')).status,404);
  await assert.rejects(()=>openDatabase({}),/DATABASE_URL/);
});
test('program entries are server-authored and require administrator publication', async () => {
  const entry={title:'Restricted calendar test',description:'Synthetic',date:'2027-01-10',category:'Training Session',city:'Aleppo',location:'Test hall',status:'Upcoming'};
  const forged=await request('/program/entries','POST',{kind:'event',entry:{...entry,organizerProfileId:people.foreign.id}},people.leader.cookie);
  assert.equal(forged.status,400);
  const created=await request('/program/entries','POST',{kind:'event',entry},people.leader.cookie);
  assert.equal(created.status,201);assert.equal(created.data.entry.organizerProfileId,people.leader.id);assert.equal(created.data.entry.publicationStatus,'pending');
  const id=created.data.entry.id;
  assert.equal((await request('/program/entries','GET',undefined,people.foreign.cookie)).data.events.some((item:{id:string})=>item.id===id),false);
  assert.equal((await request(`/program/entries/${id}/publication`,'PATCH',{status:'published'},people.leader.cookie)).status,403);
  assert.equal((await request(`/program/entries/${id}/publication`,'PATCH',{status:'published'},people.owner.cookie)).status,200);
  assert.equal((await request('/program/entries','GET',undefined,people.foreign.cookie)).data.events.some((item:{id:string})=>item.id===id),true);
  const rsvp=await request(`/program/events/${id}/rsvp`,'POST',{},people.foreign.cookie);
  assert.deepEqual(new Set(rsvp.data.rsvps),new Set([people.leader.id,people.foreign.id]));
});
test('visit decisions derive participants from the session and target owner', async () => {
  const created=await request('/program/visits','POST',{type:'request',otherProfileId:people.foreign.id,duration:'1_week',message:'Synthetic request'},people.leader.cookie);
  assert.equal(created.status,201);
  const leaderView=await request('/program/visits','GET',undefined,people.leader.cookie);
  const pass=leaderView.data.passes.find((item:{targetProfileId:string})=>item.targetProfileId===people.foreign.id);
  assert(pass);assert.equal(pass.requesterId,people.leader.id);assert.equal(pass.status,'pending');
  assert.equal((await request(`/program/visits/${pass.id}`,'PATCH',{status:'approved',duration:'1_week'},people.leader.cookie)).status,403);
  assert.equal((await request(`/program/visits/${pass.id}`,'PATCH',{status:'approved',duration:'1_week'},people.foreign.cookie)).status,200);
  const targetView=await request('/program/visits','GET',undefined,people.foreign.cookie);
  assert.equal(targetView.data.passes.find((item:{id:string})=>item.id===pass.id).status,'approved');
});
test('settings use administrator authority and optimistic revisions', async () => {
  const settings={videoUrl:'https://www.youtube.com/embed/12345678901',homePhotos:[],currentLeadersOfTheMonth:{},leaderOfTheMonthHistory:[],aboutUs:{heroTitle:'About',heroSubtitle:'Subtitle',programBriefTitle:'Brief',programBriefText:'Text',growthTitle:'Growth',growthText:'Text',philosophyQuote:'Quote',platformTitle:'Platform',platformText:'Text',objectiveTitle:'Objective',objectiveText:'Text',pillars:[]}};
  assert.equal((await request('/program/settings','PUT',{settings,revision:0},people.center.cookie)).status,403);
  const saved=await request('/program/settings','PUT',{settings,revision:0},people.owner.cookie);
  assert.equal(saved.status,200);assert.equal(saved.data.revision,1);
  assert.equal((await request('/program/settings','PUT',{settings,revision:0},people.owner.cookie)).status,409);
  assert.equal((await request('/program/settings','GET',undefined,people.leader.cookie)).data.settings.aboutUs.heroTitle,'About');
});
test('submission success is an acknowledged, audited server receipt', async () => {
  const response=await request('/program/submissions','POST',{kind:'contact',name:'Synthetic sender',email:'sender@example.invalid',subject:'Question',message:'Stored safely'},people.leader.cookie);
  assert.equal(response.status,202);assert.match(response.data.receiptId,/^[0-9a-f-]{36}$/);
  const stored=await db.query<{actor_id:string;status:string}>('SELECT actor_id,status FROM submissions WHERE id=?',[response.data.receiptId]);
  assert.equal(stored.rows[0].actor_id,people.leader.id);assert.equal(stored.rows[0].status,'received');
  const audit=await db.query<{count:string}>("SELECT COUNT(*) AS count FROM audit_events WHERE action='submission.received' AND target_id=?",[response.data.receiptId]);
  assert.equal(Number(audit.rows[0].count),1);
});
test('PDF attachments are private, validated and bound to their profile', async () => {
  const upload = async (content: string, cookie: string, ownerId = people.leader.id) => {
    const response = await fetch(base + '/program/attachments', { method:'POST', headers:{
      Origin:origin,'Content-Type':'application/pdf','X-Leap-Request':'1','X-Leap-Attachment-Kind':'smart_goals',
      'X-Leap-Attachment-Owner':ownerId,'X-Leap-Filename':encodeURIComponent('goals.pdf'),Cookie:cookie,
    }, body:Buffer.from(content,'latin1') });
    return {response,data:await response.json()};
  };
  assert.equal((await upload('%PDF-1.4\n/JavaScript evil',people.leader.cookie)).response.status,400);
  assert.equal((await upload('%PDF-1.4\nsynthetic document\n%%EOF',people.foreign.cookie)).response.status,403);
  const stored=await upload('%PDF-1.4\nsynthetic safe document\n%%EOF',people.leader.cookie);
  assert.equal(stored.response.status,201);assert.match(stored.data.attachment.sha256,/^[a-f0-9]{64}$/);
  const ownerRead=await fetch(base+stored.data.attachment.url.replace('/api',''),{headers:{Cookie:people.leader.cookie}});
  assert.equal(ownerRead.status,200);assert.equal(ownerRead.headers.get('content-type'),'application/pdf');
  const foreignRead=await fetch(base+stored.data.attachment.url.replace('/api',''),{headers:{Cookie:people.foreign.cookie}});
  assert.equal(foreignRead.status,403);
  const updated=await request(`/profiles/${people.leader.id}`,'PATCH',{revision:2,changes:{strategicAspect:{smartGoalsPdfName:'goals.pdf',smartGoalsPdfUrl:stored.data.attachment.url}}},people.leader.cookie);
  assert.equal(updated.status,200);
  const bound=await db.query<{bound:boolean}>('SELECT bound FROM attachments WHERE id=?',[stored.data.attachment.id]);
  assert.equal(bound.rows[0].bound,true);
});
test('competitive chess invitations, turns, moves and chat are server-authoritative', async () => {
  const created=await request('/program/chess/invitations','POST',{targetId:people.foreign.id,timeControl:'5m',preferredColor:'white'},people.leader.cookie);
  assert.equal(created.status,201);assert.equal(created.data.invitation.senderId,people.leader.id);
  assert.equal((await request(`/program/chess/invitations/${created.data.invitation.id}`,'PATCH',{status:'accepted'},people.leader.cookie)).status,403);
  const accepted=await request(`/program/chess/invitations/${created.data.invitation.id}`,'PATCH',{status:'accepted'},people.foreign.cookie);
  assert.equal(accepted.status,200);assert.equal(accepted.data.room.whitePlayer.id,people.leader.id);assert.equal(accepted.data.room.revision,1);
  const roomId=accepted.data.room.roomId;
  assert.equal((await request(`/program/chess/rooms/${roomId}/moves`,'POST',{from:'e2',to:'e4',revision:1},people.volunteer.cookie)).status,403);
  assert.equal((await request(`/program/chess/rooms/${roomId}/moves`,'POST',{from:'e2',to:'e5',revision:1},people.leader.cookie)).status,400);
  const firstMove=await request(`/program/chess/rooms/${roomId}/moves`,'POST',{from:'e2',to:'e4',revision:1},people.leader.cookie);
  assert.equal(firstMove.status,200);assert.equal(firstMove.data.room.turn,'b');assert.deepEqual(firstMove.data.room.history,['e4']);
  assert.equal((await request(`/program/chess/rooms/${roomId}/moves`,'POST',{from:'d2',to:'d4',revision:2},people.leader.cookie)).status,403);
  assert.equal((await request(`/program/chess/rooms/${roomId}/messages`,'POST',{message:'forged spectator',isReaction:false},people.volunteer.cookie)).status,404);
  assert.equal((await request(`/program/chess/rooms/${roomId}/messages`,'POST',{message:'Good game',isReaction:false},people.foreign.cookie)).status,201);
  const loaded=await request(`/program/chess/rooms/${roomId}`,'GET',undefined,people.leader.cookie);
  assert.equal(loaded.data.room.chatMessages[0].text,'Good game');
});
