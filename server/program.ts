import {randomUUID,createHash,randomInt} from 'node:crypto';
import express from 'express';
import {z} from 'zod';
import {Chess} from 'chess.js';
import type {Database, Queryable} from './database';
import type {BlobStore} from './blobStore';
import {readAttachmentBytes} from './attachmentStorage';
import {findActiveContent} from './pdfScan';
import {createChessStream, type ChessStream} from './chessStream';
import {parseJson, inList} from './database';
import type {AuthSession} from '../src/types/auth';
import type {CalendarEvent, InitiativeItem, ProfileVisitPass, SiteSettings, VisitDuration} from '../src/types';
import {findSession} from './accounts';
import {citySchema, HttpError, requestToken} from './security';

/**
 * Largest PDF this deployment accepts, in bytes.
 *
 * 5 MB everywhere by default, which is what the upload was written and tested against.
 * It is configurable because a serverless host can impose a lower ceiling of its own —
 * Vercel rejects a request body over 4.5 MB at the platform edge, before any of this
 * code runs. Left at 5 MB there, a participant uploading a 4.8 MB scan would get an
 * opaque platform error with no explanation and no way to act on it. Set below the
 * platform limit, the refusal comes from here instead and says what is wrong.
 */
const MAX_ATTACHMENT_BYTES = Math.min(
  5 * 1024 * 1024,
  Math.max(256 * 1024, Number(process.env.MAX_ATTACHMENT_BYTES ?? 5 * 1024 * 1024)),
);

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
}, 'Invalid calendar date.');
const city = z.union([citySchema,z.enum(['All Cities','Online'])]);
const eventSchema = z.object({
  title:text(160),description:z.string().trim().max(5000),date,time:optionalText(80),timeZone:optionalText(80),
  category:z.enum(['Initiative Launch','Training Session','Spiritual Retreat','Community Outreach','Workshop','Youth Seminar','Leadership Forum','Evaluation']),
  city,location:text(240),initiativeId:optionalText(80),initiativeTitle:optionalText(160),
  status:z.enum(['Upcoming','Ongoing','Completed','Cancelled']).default('Upcoming'),targetAudience:optionalText(500),
}).strict();
const initiativeSchema = z.object({
  title:text(160),description:text(5000),city:z.union([citySchema,z.literal('All Cities')]),category:text(160),
  startDate:date,targetCompletionDate:date,status:z.enum(['Active','Planning','Completed','On Hold']).default('Planning'),
  progressPercentage:z.number().int().min(0).max(100).default(0),keyObjectives:z.array(text(500)).max(30).default([]),
  upcomingMilestones:z.array(z.object({title:text(240),date,completed:z.boolean()}).strict()).max(50).default([]),
}).strict().refine(value=>value.targetCompletionDate>=value.startDate,{message:'Target date must not precede start date.'});
const photoSchema=z.object({id:text(80),url:z.url().refine(value=>/^https?:\/\//i.test(value),'Only HTTP(S) images are allowed.'),title:optionalText(160),caption:optionalText(1000)}).strict();
const pillarSchema=z.object({id:text(80),icon:text(80),title:text(160),description:text(1000)}).strict();
const quoteSchema=z.object({id:text(80),quote:text(1000),quoteAr:optionalText(1000),author:text(160),authorAr:optionalText(160),category:text(160),categoryAr:optionalText(160),isBiblical:z.boolean().optional()}).strict();
const settingsSchema=z.object({
  videoUrl:z.url().refine(value=>/^https:\/\//i.test(value),'Use an HTTPS video URL.'),homeWelcomeTitle:optionalText(240),
  homeWelcomeSubtitle:optionalText(240),homeWelcomeMessage:optionalText(5000),homeWelcomeTitleAr:optionalText(240),homeWelcomeSubtitleAr:optionalText(240),homeWelcomeMessageAr:optionalText(5000),homePhotos:z.array(photoSchema).max(20).optional(),
  currentLeadersOfTheMonth:z.record(z.string(),z.string().uuid()).optional(),leaderOfTheMonthHistory:z.array(z.object({
    id:text(80),profileId:z.string().uuid(),leaderName:text(160),city:citySchema,monthYear:text(80),isCurrent:z.boolean(),citation:optionalText(1000),
  }).strict()).max(120).optional(),aboutUs:z.object({heroTitle:text(240),heroSubtitle:text(1000),programBriefTitle:text(240),
    programBriefText:text(5000),growthTitle:text(240),growthText:text(5000),philosophyQuote:text(5000),platformTitle:text(240),
    platformText:text(5000),objectiveTitle:text(240),objectiveText:text(5000),pillars:z.array(pillarSchema).max(12)}).strict(),
  contactUs:z.object({title:text(240),subtitle:text(500),description:text(3000),email:z.email().max(254),phoneWhatsapp:text(40),
    address:text(500),workingHours:text(500),chcWebsiteUrl:z.url(),leapPublicUrl:z.url()}).strict().optional(),
  defaultAvatarStyle:z.enum(['minimal-silhouette','slate-minimal','modern-soft','classic-outline','abstract-geometric']).optional(),
  leadershipGroups:z.array(z.string().regex(/^G\d{2,3}$/)).max(200).optional(),quotes:z.array(quoteSchema).max(100).optional(),
}).strict();
const durationSchema=z.enum(['1_day','3_days','1_week','1_month','permanent']);
const submissionSchema=z.discriminatedUnion('kind',[
  z.object({kind:z.literal('contact'),name:text(120),email:z.email().max(254).optional(),subject:optionalText(200),message:text(5000)}).strict(),
  z.object({kind:z.enum(['resource_notify','lobby_notify']),email:z.email().max(254)}).strict(),
  z.object({kind:z.enum(['resource_suggestion','lobby_suggestion']),message:text(3000)}).strict(),
]);
interface EntryRow {id:string;kind:'event'|'initiative';data:Record<string,unknown>;author_id:string;publication_status:'pending'|'published'|'rejected';revision:number}
interface AccountPublic {id:string;name:string;surname:string;email:string;role:ProfileVisitPass['requesterRole']}
interface VisitRow {id:string;requester_id:string;target_id:string;pass_type:'request'|'invitation';status:ProfileVisitPass['status'];duration?:VisitDuration;message:string;requested_at:string;approved_at?:string;expires_at?:string}
interface AttachmentRow {id:string;owner_id:string;original_name:string;content:Uint8Array|null;storage_path:string|null;size_bytes:number}
interface ChessInvitationRow {id:string;sender_id:string;target_id:string;time_control:'none'|'1m'|'3m'|'5m'|'10m';preferred_color:'white'|'black'|'random';status:'pending'|'accepted'|'declined'|'cancelled';room_id?:string;created_at:string;sender_name:string;sender_surname:string;target_name:string;target_surname:string}
interface ChessRoomRow {id:string;white_id:string;black_id:string;time_control:'none'|'1m'|'3m'|'5m'|'10m';pgn:string;fen:string;turn:'w'|'b';status:'active'|'completed';winner:'w'|'b'|'draw'|null;end_reason:string|null;draw_offered_by:'w'|'b'|null;revision:number;white_remaining_ms:number|string|null;black_remaining_ms:number|string|null;last_move_at:string|null;created_at:string;updated_at:string;white_name:string;white_surname:string;black_name:string;black_surname:string}
interface ChessMessageRow {id:string;sender_id:string;message:string;is_reaction:boolean;created_at:string;sender_name:string;sender_surname:string}

async function approvedActor(db: Queryable, req: express.Request, production: boolean): Promise<AuthSession> {
  const actor=await findSession(db,requestToken(req,production));
  if(!actor) throw new HttpError(401,'Please sign in.');
  if(actor.status!=='Approved') throw new HttpError(403,'Account approval is required.');
  return actor;
}
const manager=(actor:AuthSession)=>actor.status==='Approved'&&(actor.role==='master_admin'||actor.role==='system_admin');
function visitPresent(row:VisitRow,people:Map<string,AccountPublic>):ProfileVisitPass {
  const requester=people.get(row.requester_id);const target=people.get(row.target_id);
  return {id:row.id,requesterId:row.requester_id,targetProfileId:row.target_id,type:row.pass_type,status:row.status,
    requesterName:requester?`${requester.name} ${requester.surname}`:'Unavailable participant',requesterRole:requester?.role??'guest',
    requesterEmail:requester?.email,targetLeaderName:target?`${target.name} ${target.surname}`:undefined,message:row.message,
    duration:row.duration,requestedAt:new Date(row.requested_at).toISOString(),approvedAt:row.approved_at?new Date(row.approved_at).toISOString():undefined,
    expiresAt:row.expires_at?new Date(row.expires_at).toISOString():undefined};
}
async function audit(tx:Queryable,actor:string,action:string,target?:string){await tx.query('INSERT INTO audit_events(actor_id,action,target_id) VALUES(?,?,?)',[actor,action,target??null]);}
const timeControlSchema=z.enum(['none','1m','3m','5m','10m']);
const colorPreferenceSchema=z.enum(['white','black','random']);
const chessInvitationQuery=`SELECT i.*,s.name sender_name,s.surname sender_surname,t.name target_name,t.surname target_surname FROM chess_invitations i JOIN accounts s ON s.id=i.sender_id JOIN accounts t ON t.id=i.target_id`;
// A room whose clock has run out while nobody was looking. Extracted so the periodic
// sweep and the per-move check cannot drift apart.
const CHESS_TIMEOUT_PREDICATE=`status='active' AND last_move_at IS NOT NULL AND time_control<>'none'
  AND ((turn='w' AND white_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000)
    OR (turn='b' AND black_remaining_ms<=TIMESTAMPDIFF(MICROSECOND,last_move_at,UTC_TIMESTAMP(3))/1000))`;
const chessRoomQuery=`SELECT r.*,w.name white_name,w.surname white_surname,b.name black_name,b.surname black_surname FROM chess_rooms r JOIN accounts w ON w.id=r.white_id JOIN accounts b ON b.id=r.black_id`;
function presentInvitation(row:ChessInvitationRow){return{id:row.id,senderId:row.sender_id,senderName:`${row.sender_name} ${row.sender_surname}`.trim(),targetId:row.target_id,targetName:`${row.target_name} ${row.target_surname}`.trim(),timeControl:row.time_control,preferredColor:row.preferred_color,status:row.status,createdAt:new Date(row.created_at).toISOString(),roomId:row.room_id??''};}
function presentRoom(row:ChessRoomRow,messages:ChessMessageRow[]=[]){const game=new Chess();if(row.pgn)game.loadPgn(row.pgn);let whiteMs=Number(row.white_remaining_ms??0),blackMs=Number(row.black_remaining_ms??0);if(row.status==='active'&&row.last_move_at&&row.time_control!=='none'){const elapsed=Math.max(0,Date.now()-new Date(row.last_move_at).getTime());if(row.turn==='w')whiteMs=Math.max(0,whiteMs-elapsed);else blackMs=Math.max(0,blackMs-elapsed);}return{roomId:row.id,mode:'invite-online',pgn:row.pgn,fen:row.fen,turn:row.turn,isGameOver:row.status==='completed',gameResult:row.end_reason,winner:row.winner,whitePlayer:{id:row.white_id,name:`${row.white_name} ${row.white_surname}`.trim()},blackPlayer:{id:row.black_id,name:`${row.black_name} ${row.black_surname}`.trim()},timeControl:row.time_control,whiteTimeRemaining:Math.ceil(whiteMs/1000),blackTimeRemaining:Math.ceil(blackMs/1000),history:game.history(),chatMessages:messages.map(item=>({id:item.id,senderId:item.sender_id,senderName:`${item.sender_name} ${item.sender_surname}`.trim(),text:item.message,timestamp:new Date(item.created_at).toISOString(),isReaction:item.is_reaction})),drawOfferedBy:row.draw_offered_by,createdAt:new Date(row.created_at).toISOString(),revision:row.revision};}

/**
 * A finished game, in the shape the results and ranks views already render.
 *
 * Ratings are derived from these records, so this is the authoritative history of
 * competitive play: it is the same `chess_rooms` rows the game engine writes, never a
 * separate scoreboard that could disagree with them.
 */
function presentResult(row:ChessRoomRow){
  const game=new Chess();
  if(row.pgn)try{game.loadPgn(row.pgn);}catch{/* a truncated PGN still yields a valid result */}
  const history=game.history();
  const winner=row.winner==='draw'?'draw':row.winner==='w'?'w':'b';
  return{
    id:row.id,
    whitePlayer:{id:row.white_id,name:`${row.white_name} ${row.white_surname}`.trim()},
    blackPlayer:{id:row.black_id,name:`${row.black_name} ${row.black_surname}`.trim()},
    winner,
    resultScore:winner==='draw'?'1/2-1/2':winner==='w'?'1-0':'0-1',
    endReason:row.end_reason??'checkmate',
    reasonText:row.end_reason??'',
    timeControl:row.time_control,
    movesCount:history.length,
    history,
    date:new Date(row.updated_at).toISOString(),
    mode:'invite-online' as const,
  };
}
function chessTimeMs(value:'none'|'1m'|'3m'|'5m'|'10m'){return value==='none'?null:{'1m':60_000,'3m':180_000,'5m':300_000,'10m':600_000}[value];}
function chessOutcome(game:Chess):{winner:'w'|'b'|'draw';reason:string}|null{if(!game.isGameOver())return null;if(game.isCheckmate())return{winner:game.turn()==='w'?'b':'w',reason:'checkmate'};if(game.isStalemate())return{winner:'draw',reason:'stalemate'};if(game.isThreefoldRepetition())return{winner:'draw',reason:'threefold_repetition'};if(game.isInsufficientMaterial())return{winner:'draw',reason:'insufficient_material'};return{winner:'draw',reason:'fifty_move_rule'};}

/**
 * Completes every game whose clock ran out while nobody was looking.
 *
 * Lifted out of `programRoutes` so it has two callers with one body. A long-lived server
 * runs it on a 5-second timer; a serverless deployment has no timer that survives between
 * requests and calls it from a scheduled request instead. The predicate is re-checked
 * inside the UPDATE, so two callers racing cannot both complete the same room.
 *
 * `onCompleted` is how the timer variant pushes the finished board to anyone streaming
 * it. A scheduled caller has no subscribers of its own and passes nothing.
 */
export async function sweepChessTimeouts(
  db: Database,
  onCompleted?: (roomId: string) => Promise<void>,
): Promise<number> {
  const due = await db.query<{id:string}>(`SELECT id FROM chess_rooms WHERE ${CHESS_TIMEOUT_PREDICATE}`);
  let completed = 0;
  for (const row of due.rows) {
    await db.query(`UPDATE chess_rooms SET status='completed',winner=CASE turn WHEN 'w' THEN 'b' ELSE 'w' END,end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=? AND ${CHESS_TIMEOUT_PREDICATE}`,[row.id]);
    completed++;
    if (onCompleted) await onCompleted(row.id);
  }
  return completed;
}

/**
 * Removes uploads that were never attached to a profile.
 *
 * A PDF is written to storage before the profile save that would bind it, so an abandoned
 * upload leaves a row and a blob behind. Blobs go first: a row deleted before its blob
 * would leave an orphan nothing can ever find again to reclaim.
 *
 * Lifted out of `programRoutes` for the same reason as the sweep above — one body, two
 * schedulers.
 */
export async function sweepUnboundAttachments(db: Database, storage: BlobStore): Promise<number> {
  const stale = await db.query<{id:string;storage_path:string|null}>(
    'SELECT id,storage_path FROM attachments WHERE bound=FALSE AND created_at<UTC_TIMESTAMP(3) - INTERVAL 24 HOUR LIMIT 200');
  if (!stale.rows.length) return 0;
  for (const row of stale.rows) if (row.storage_path) await storage.remove(row.storage_path).catch(() => {});
  const ids = inList(stale.rows.map(row => row.id));
  await db.query(`DELETE FROM attachments WHERE bound=FALSE AND id IN ${ids.clause}`, ids.values);
  return stale.rows.length;
}

export function programRoutes(db:Database,production:boolean,storage:BlobStore,stream:ChessStream=createChessStream(),options:{backgroundTasks?:boolean}={}){
  const router=express.Router();

  /** Pushes the current room state to everyone watching it. */
  const publishRoom=async(roomId:string)=>{
    if(!stream.subscriberCount(roomId))return;
    const room=(await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.id=?`,[roomId])).rows[0];
    if(!room)return;
    const messages=await db.query<ChessMessageRow>('SELECT m.*,a.name sender_name,a.surname sender_surname FROM chess_messages m JOIN accounts a ON a.id=m.sender_id WHERE m.room_id=? ORDER BY m.created_at ASC LIMIT 200',[roomId]);
    stream.publish(roomId,'room',{room:presentRoom(room,messages.rows)});
  };

  // The timeout sweep used to run inside every room read, which only worked because
  // clients polled. With clients holding a stream instead, nothing would ever notice an
  // expired clock, so it runs on its own timer and pushes the result.
  //
  // `backgroundTasks: false` is for a serverless host, where a timer created during one
  // request is frozen with the process the moment that request ends and will not fire.
  // There the same body runs from a scheduled request instead — see sweepChessTimeouts.
  const backgroundTasks = options.backgroundTasks !== false;
  const sweep = backgroundTasks ? setInterval(()=>{void sweepChessTimeouts(db,publishRoom).catch(error=>
    console.error('chess timeout sweep failed',{name:error instanceof Error?error.name:'UnknownError'}));},5_000) : undefined;
  sweep?.unref?.();
  const attachmentSweep = backgroundTasks ? setInterval(()=>{void sweepUnboundAttachments(db,storage).catch(error=>
    console.error('attachment sweep failed',{name:error instanceof Error?error.name:'UnknownError'}));},60*60*1000) : undefined;
  attachmentSweep?.unref?.();

  /**
   * Resolves attendee ids to display names.
   *
   * An RSVP is stored as a profile id. The client used to translate those against the
   * whole roster it held in memory; now that it holds one page, a lookup for anyone off
   * that page failed and the interface printed the raw UUID at the reader. Names belong
   * with the data that references them, so they are resolved here in one query.
   */
  const resolveRsvpNames=async(events:CalendarEvent[])=>{
    const ids=new Set<string>();
    for(const event of events)for(const id of event.rsvps??[])if(typeof id==='string')ids.add(id);
    if(!ids.size)return {} as Record<string,string>;
    const wanted=inList([...ids]);
    const {rows}=await db.query<{id:string;name:string;surname:string}>(
      `SELECT id,name,surname FROM accounts WHERE id IN ${wanted.clause}`,wanted.values);
    return Object.fromEntries(rows.map(row=>[row.id,`${row.name} ${row.surname}`.trim()]));
  };

  const run=(fn:(req:express.Request,res:express.Response,actor:AuthSession)=>Promise<unknown>)=>(req:express.Request,res:express.Response,next:express.NextFunction)=>{
    void approvedActor(db,req,production).then(actor=>fn(req,res,actor)).catch(next);
  };
  /**
   * Calendar events and initiatives visible to this actor.
   *
   * Previously a bare LIMIT 500 with no continuation: entry 501 existed in the database
   * and was invisible in the interface, with nothing to say so. A programme running for
   * a few years passes that quietly. The page now reports its own bounds, so a caller
   * can continue and the interface can tell a user there is more.
   */
  router.get('/entries',run(async(req,res,actor)=>{
    const query=z.object({
      limit:z.coerce.number().int().min(1).max(500).default(500),
      offset:z.coerce.number().int().min(0).max(100_000).default(0),
    }).strict().parse(req.query);
    const scope=`publication_status='published' OR author_id=? OR ?=TRUE`;
    const scopeValues=[actor.profileId,manager(actor)];
    const {rows}=await db.query<EntryRow>(
      `SELECT * FROM program_entries WHERE ${scope} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...scopeValues,query.limit+1,query.offset]);
    const page=rows.slice(0,query.limit);
    const events:CalendarEvent[]=[],initiatives:InitiativeItem[]=[];
    for(const row of page){const value={...parseJson<Record<string,unknown>>(row.data),id:row.id,publicationStatus:row.publication_status,revision:row.revision};if(row.kind==='event')events.push(value as unknown as CalendarEvent);else initiatives.push(value as unknown as InitiativeItem);}
    const total=await db.query<{n:number}>(`SELECT COUNT(*) AS n FROM program_entries WHERE ${scope}`,scopeValues);
    res.json({events,initiatives,rsvpNames:await resolveRsvpNames(events),nextOffset:rows.length>query.limit?query.offset+query.limit:null,total:Number(total.rows[0]?.n??page.length)});
  }));
  router.post('/entries',run(async(req,res,actor)=>{
    const input=z.discriminatedUnion('kind',[z.object({kind:z.literal('event'),entry:eventSchema}).strict(),z.object({kind:z.literal('initiative'),entry:initiativeSchema}).strict()]).parse(req.body);
    const id=randomUUID();const publication=manager(actor)?'published':'pending';
    const data=input.kind==='event'?{...input.entry,organizerProfileId:actor.profileId,organizerName:actor.fullName,rsvps:[actor.profileId]}:{...input.entry,leadProfileId:actor.profileId,leadName:actor.fullName};
    await db.transaction(async tx=>{await tx.query('INSERT INTO program_entries(id,kind,data,author_id,publication_status) VALUES(?,?,?,?,?)',[id,input.kind,JSON.stringify(data),actor.profileId,publication]);await audit(tx,actor.profileId,`program.${input.kind}.create`,id);});
    res.status(201).json({entry:{...data,id,publicationStatus:publication,revision:1}});
  }));
  router.patch('/entries/:id/publication',run(async(req,res,actor)=>{
    if(!manager(actor))throw new HttpError(403,'Administrator approval is required.');
    const {status}=z.object({status:z.enum(['published','rejected'])}).strict().parse(req.body);
    await db.transaction(async tx=>{
      // Read and lock before writing. The previous order issued the UPDATE first and only
      // then checked whether the row existed — correct, because the 404 rolled the
      // transaction back, but it took a write lock on a row it had not confirmed and read
      // backwards to anyone maintaining it (finding L-11).
      const {rows}=await tx.query<EntryRow>('SELECT id FROM program_entries WHERE id=? FOR UPDATE',[req.params.id]);
      if(!rows[0])throw new HttpError(404,'Entry not found.');
      await tx.query(`UPDATE program_entries SET publication_status=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?`,[status,req.params.id]);
      await audit(tx,actor.profileId,`program.entry.${status}`,req.params.id);
    });
    res.json({success:true});
  }));
  router.post('/events/:id/rsvp',run(async(req,res,actor)=>{
    const updated=await db.transaction(async tx=>{const result=await tx.query<EntryRow>(`SELECT * FROM program_entries WHERE id=? AND kind='event' AND publication_status='published' FOR UPDATE`,[req.params.id]);const raw=result.rows[0];if(!raw)throw new HttpError(404,'Published event not found.');const row={...raw,data:parseJson<Record<string,unknown>>(raw.data)};const current=Array.isArray(row.data.rsvps)?(row.data.rsvps as unknown[]).filter(id=>typeof id==='string') as string[]:[];
      const leaving=current.includes(actor.profileId);
      // A cancelled or finished event stops taking attendees, but never traps the people
      // already on its list: joining is refused, withdrawing stays open. Checking only
      // for publication let a cancelled event keep collecting people who believed they
      // were attending something that was not happening (finding L-11).
      const closed=row.data.status==='Cancelled'||row.data.status==='Completed';
      if(closed&&!leaving)throw new HttpError(409,row.data.status==='Cancelled'?'This event has been cancelled and is no longer taking attendees.':'This event has already finished and is no longer taking attendees.');
      const next=leaving?current.filter(id=>id!==actor.profileId):[...new Set([...current,actor.profileId])];await tx.query(`UPDATE program_entries SET data=JSON_SET(data,'$.rsvps',JSON_EXTRACT(?,'$')),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?`,[JSON.stringify(next),row.id]);await audit(tx,actor.profileId,'program.event.rsvp',row.id);return next;});res.json({rsvps:updated,rsvpNames:await resolveRsvpNames([{rsvps:updated} as CalendarEvent])});
  }));
  router.get('/settings',run(async(_req,res)=>{const {rows}=await db.query<{data:unknown;revision:number}>('SELECT data,revision FROM site_settings WHERE singleton_id=1');res.json({settings:rows[0]?parseJson<SiteSettings>(rows[0].data):null,revision:rows[0]?.revision??0});}));
  router.put('/settings',run(async(req,res,actor)=>{if(actor.role!=='master_admin')throw new HttpError(403,'Only the program administrator can change global settings.');const input=z.object({settings:settingsSchema,revision:z.number().int().min(0)}).strict().parse(req.body);const result=await db.transaction(async tx=>{const existing=await tx.query<{revision:number}>('SELECT revision FROM site_settings WHERE singleton_id=1 FOR UPDATE');const revision=existing.rows[0]?.revision??0;if(revision!==input.revision)throw new HttpError(409,'Settings changed elsewhere. Reload before saving.');if(revision===0)await tx.query('INSERT INTO site_settings(singleton_id,data) VALUES(1,?)',[JSON.stringify(input.settings)]);else await tx.query('UPDATE site_settings SET data=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE singleton_id=1',[JSON.stringify(input.settings)]);await audit(tx,actor.profileId,'settings.update','1');return revision+1;});res.json({settings:input.settings,revision:result});}));
  router.get('/visits',run(async(_req,res,actor)=>{const {rows}=await db.query<VisitRow>('SELECT * FROM visit_passes WHERE requester_id=? OR target_id=? ORDER BY requested_at DESC LIMIT 500',[actor.profileId,actor.profileId]);const ids=[...new Set(rows.flatMap(row=>[row.requester_id,row.target_id]))];const list=inList(ids);const people=ids.length?await db.query<AccountPublic>(`SELECT id,name,surname,email,role FROM accounts WHERE id IN ${list.clause}`,list.values):{rows:[]};const map=new Map(people.rows.map(person=>[person.id,person]));res.json({passes:rows.map(row=>visitPresent(row,map))});}));
  router.post('/visits',run(async(req,res,actor)=>{const input=z.object({type:z.enum(['request','invitation']),otherProfileId:z.string().uuid(),duration:durationSchema.default('1_week'),message:z.string().trim().max(1000).default('')}).strict().parse(req.body);if(input.otherProfileId===actor.profileId)throw new HttpError(400,'Cannot create a visit pass for yourself.');const exists=await db.query<{id:string}>('SELECT id FROM accounts WHERE id=? AND status=?',[input.otherProfileId,'Approved']);if(!exists.rows[0])throw new HttpError(404,'Approved participant not found.');const requester=input.type==='request'?actor.profileId:input.otherProfileId;const target=input.type==='request'?input.otherProfileId:actor.profileId;
    // Re-posting used to overwrite whatever pass already existed for this pair, so a
    // requester could silently reset an approved or rejected decision back to pending
    // and re-trigger it. Only a pass that has not been decided may be replaced.
    const settled=await db.query<{status:string}>('SELECT status FROM visit_passes WHERE requester_id=? AND target_id=?',[requester,target]);
    if(settled.rows[0]&&settled.rows[0].status!=='pending'){
      throw new HttpError(409,`This visit pass has already been ${settled.rows[0].status}. Ask the profile owner to change it.`);
    }const id=randomUUID();const status=input.type==='invitation'?'approved':'pending';const expires=status==='approved'?durationDate(input.duration):null;await db.transaction(async tx=>{await tx.query(`INSERT INTO visit_passes(id,requester_id,target_id,pass_type,status,duration,message,approved_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE id=VALUES(id),pass_type=VALUES(pass_type),status=VALUES(status),duration=VALUES(duration),message=VALUES(message),requested_at=UTC_TIMESTAMP(3),approved_at=VALUES(approved_at),expires_at=VALUES(expires_at)`,[id,requester,target,input.type,status,input.duration,input.message,status==='approved'?new Date():null,expires]);await audit(tx,actor.profileId,`visit.${input.type}`,id);});res.status(201).json({success:true});}));
  router.patch('/visits/:id',run(async(req,res,actor)=>{const input=z.object({status:z.enum(['approved','rejected','revoked']),duration:durationSchema.optional()}).strict().parse(req.body);const result=await db.query<VisitRow>('SELECT * FROM visit_passes WHERE id=?',[req.params.id]);const pass=result.rows[0];if(!pass)throw new HttpError(404,'Visit pass not found.');if(input.status==='revoked'){if(actor.profileId!==pass.requester_id&&actor.profileId!==pass.target_id)throw new HttpError(403,'Cannot revoke this pass.');}else if(actor.profileId!==pass.target_id)throw new HttpError(403,'Only the profile owner can decide this request.');const duration=input.duration??pass.duration??'1_week';const expires=input.status==='approved'?durationDate(duration):null;await db.transaction(async tx=>{await tx.query('UPDATE visit_passes SET status=?,duration=?,approved_at=?,expires_at=? WHERE id=?',[input.status,duration,input.status==='approved'?new Date():null,expires,pass.id]);await audit(tx,actor.profileId,`visit.${input.status}`,pass.id);});res.json({success:true});}));
  router.post('/submissions',run(async(req,res,actor)=>{const input=submissionSchema.parse(req.body);const id=randomUUID();await db.transaction(async tx=>{await tx.query('INSERT INTO submissions(id,actor_id,kind,payload) VALUES(?,?,?,?)',[id,actor.profileId,input.kind,JSON.stringify(input)]);await audit(tx,actor.profileId,'submission.received',id);});res.status(202).json({receiptId:id,status:'received'});}));
  router.post('/attachments',express.raw({type:'application/pdf',limit:MAX_ATTACHMENT_BYTES}),run(async(req,res,actor)=>{
    const kind=z.enum(['smart_goals','crystal_assessment']).parse(req.get('X-Leap-Attachment-Kind'));
    const ownerId=z.string().uuid().parse(req.get('X-Leap-Attachment-Owner')??actor.profileId);
    if(ownerId!==actor.profileId){const owner=await db.query<{city:string;is_owner:boolean}>('SELECT city,is_owner FROM accounts WHERE id=? AND status=?',[ownerId,'Approved']);const target=owner.rows[0];if(!target)throw new HttpError(404,'Profile owner not found.');if(target.is_owner||actor.role!=='master_admin'&&(actor.role!=='system_admin'||actor.city!==target.city))throw new HttpError(403,'You cannot upload attachments for this profile.');}
    let name='document.pdf';try{name=decodeURIComponent(req.get('X-Leap-Filename')??name);}catch{throw new HttpError(400,'Invalid file name.');}
    name=z.string().trim().min(1).max(160).refine(value=>value.toLowerCase().endsWith('.pdf'),'Use a PDF filename.').parse(name.replace(/[\u0000-\u001f\u007f]/g,''));
    if(!Buffer.isBuffer(req.body)||req.body.length<5||req.body.length>MAX_ATTACHMENT_BYTES||req.body.subarray(0,5).toString('ascii')!=='%PDF-')throw new HttpError(400,`The file is not a valid PDF or exceeds ${Math.floor(MAX_ATTACHMENT_BYTES/(1024*1024))} MB.`);
    const active=findActiveContent(req.body);
    if(active)throw new HttpError(400,`Active or embedded PDF content is not accepted (found /${active}).`);
    const id=randomUUID(),hash=createHash('sha256').update(req.body).digest('hex');
    const storagePath=await storage.put(id,req.body);
    // The stale-upload sweep used to run here, scanning the whole attachments table on
    // every upload to do work that is not this request's business. It runs on its own
    // timer now; see sweepUnboundAttachments.
    await db.transaction(async tx=>{await tx.query('INSERT INTO attachments(id,owner_id,attachment_kind,original_name,media_type,size_bytes,sha256,storage_path) VALUES(?,?,?,?,?,?,?,?)',[id,ownerId,kind,name,'application/pdf',req.body.length,hash,storagePath]);await audit(tx,actor.profileId,'attachment.upload',id);});
    res.status(201).json({attachment:{id,name,url:`/api/program/attachments/${id}`,size:req.body.length,sha256:hash}});
  }));
  router.get('/attachments/:id',run(async(req,res,actor)=>{const id=z.string().uuid().parse(req.params.id);const result=await db.query<AttachmentRow&{city:string}>(`SELECT f.*,a.city FROM attachments f JOIN accounts a ON a.id=f.owner_id WHERE f.id=?`,[id]);const file=result.rows[0];if(!file)throw new HttpError(404,'Attachment not found.');if(file.owner_id!==actor.profileId&&!(actor.role==='master_admin'||(actor.role==='system_admin'&&actor.city===file.city)))throw new HttpError(403,'You cannot access this attachment.');const bytes=await readAttachmentBytes(storage,file);
    res.setHeader('Content-Type','application/pdf');
    res.setHeader('Content-Length',String(bytes.length));
    // Uploaded documents are user content. Rendering them inline puts them in the
    // application's own origin, so a PDF viewer bug becomes a same-origin problem. The
    // sandbox header and an attachment disposition keep them out of that context; the
    // upload scan for /JavaScript and friends stays as the first line of defence.
    res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Disposition',`attachment; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(file.original_name)}`);
    res.send(bytes);}));
  /**
   * Every finished game in the programme, newest first.
   *
   * Deliberately not scoped to the caller: a leaderboard that showed each participant a
   * different set of games would not be a leaderboard. Only the two names, the result and
   * the moves are exposed — the same things any spectator of a tournament sees — and only
   * to approved accounts, which `run` already enforces.
   */
  router.get('/chess/results',run(async(req,res)=>{
    const query=z.object({
      limit:z.coerce.number().int().min(1).max(500).default(200),
      offset:z.coerce.number().int().min(0).max(100_000).default(0),
    }).strict().parse(req.query);
    const {rows}=await db.query<ChessRoomRow>(
      `${chessRoomQuery} WHERE r.status='completed' AND r.winner IS NOT NULL ORDER BY r.completed_at DESC, r.id DESC LIMIT ? OFFSET ?`,
      [query.limit+1,query.offset]);
    const page=rows.slice(0,query.limit);
    const total=await db.query<{n:number}>("SELECT COUNT(*) AS n FROM chess_rooms WHERE status='completed' AND winner IS NOT NULL");
    res.json({results:page.map(presentResult),nextOffset:rows.length>query.limit?query.offset+query.limit:null,total:Number(total.rows[0]?.n??page.length)});
  }));
  router.get('/chess',run(async(_req,res,actor)=>{const invites=await db.query<ChessInvitationRow>(`${chessInvitationQuery} WHERE i.sender_id=? OR i.target_id=? ORDER BY i.created_at DESC LIMIT 100`,[actor.profileId,actor.profileId]);const rooms=await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.white_id=? OR r.black_id=? ORDER BY r.updated_at DESC LIMIT 50`,[actor.profileId,actor.profileId]);res.json({invitations:invites.rows.map(presentInvitation),rooms:rooms.rows.map(row=>presentRoom(row))});}));
  router.post('/chess/invitations',run(async(req,res,actor)=>{const input=z.object({targetId:z.string().uuid(),timeControl:timeControlSchema,preferredColor:colorPreferenceSchema}).strict().parse(req.body);if(input.targetId===actor.profileId)throw new HttpError(400,'Choose another participant.');const target=await db.query<{id:string}>('SELECT id FROM accounts WHERE id=? AND status=?',[input.targetId,'Approved']);if(!target.rows[0])throw new HttpError(404,'Approved participant not found.');const duplicate=await db.query<{id:string}>("SELECT id FROM chess_invitations WHERE status='pending' AND ((sender_id=? AND target_id=?) OR (sender_id=? AND target_id=?))",[actor.profileId,input.targetId,input.targetId,actor.profileId]);if(duplicate.rows[0])throw new HttpError(409,'A pending invitation already exists.');const id=randomUUID();await db.transaction(async tx=>{await tx.query('INSERT INTO chess_invitations(id,sender_id,target_id,time_control,preferred_color) VALUES(?,?,?,?,?)',[id,actor.profileId,input.targetId,input.timeControl,input.preferredColor]);await audit(tx,actor.profileId,'chess.invitation.create',id);});const created=await db.query<ChessInvitationRow>(`${chessInvitationQuery} WHERE i.id=?`,[id]);res.status(201).json({invitation:presentInvitation(created.rows[0])});}));
  router.patch('/chess/invitations/:id',run(async(req,res,actor)=>{const input=z.object({status:z.enum(['accepted','declined'])}).strict().parse(req.body);const result=await db.transaction(async tx=>{const invitation=(await tx.query<ChessInvitationRow>('SELECT * FROM chess_invitations WHERE id=? FOR UPDATE',[req.params.id])).rows[0];if(!invitation)throw new HttpError(404,'Invitation not found.');if(invitation.target_id!==actor.profileId)throw new HttpError(403,'Only the invited participant can respond.');if(invitation.status!=='pending')throw new HttpError(409,'Invitation has already been answered.');let roomId:string|undefined;if(input.status==='accepted'){roomId=randomUUID();const senderWhite=invitation.preferred_color==='white'||(invitation.preferred_color==='random'&&randomInt(2)===0);const whiteId=senderWhite?invitation.sender_id:invitation.target_id;const blackId=senderWhite?invitation.target_id:invitation.sender_id;const chess=new Chess(),initialTime=chessTimeMs(invitation.time_control);await tx.query('INSERT INTO chess_rooms(id,white_id,black_id,invitation_id,time_control,pgn,fen,turn,white_remaining_ms,black_remaining_ms) VALUES(?,?,?,?,?,?,?,?,?,?)',[roomId,whiteId,blackId,invitation.id,invitation.time_control,'',chess.fen(),chess.turn(),initialTime,initialTime]);}await tx.query('UPDATE chess_invitations SET status=?,room_id=?,responded_at=UTC_TIMESTAMP(3) WHERE id=?',[input.status,roomId??null,invitation.id]);await audit(tx,actor.profileId,`chess.invitation.${input.status}`,invitation.id);return roomId;});if(!result)return res.json({success:true});const room=(await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.id=?`,[result])).rows[0];res.json({room:presentRoom(room)});}));
  router.get('/chess/rooms/:id/stream',run(async(req,res,actor)=>{
    const id=z.string().uuid().parse(req.params.id);
    const room=(await db.query<{id:string}>('SELECT id FROM chess_rooms WHERE id=? AND (white_id=? OR black_id=?)',[id,actor.profileId,actor.profileId])).rows[0];
    if(!room)throw new HttpError(404,'Chess room not found.');
    stream.subscribe(id,res);
    // Send the current position immediately so a subscriber never renders an empty board
    // while waiting for the other player to do something.
    const current=(await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.id=?`,[id])).rows[0];
    const messages=await db.query<ChessMessageRow>('SELECT m.*,a.name sender_name,a.surname sender_surname FROM chess_messages m JOIN accounts a ON a.id=m.sender_id WHERE m.room_id=? ORDER BY m.created_at ASC LIMIT 200',[id]);
    if(current)res.write(`event: room\ndata: ${JSON.stringify({room:presentRoom(current,messages.rows)})}\n\n`);
  }));
  router.get('/chess/rooms/:id',run(async(req,res,actor)=>{
    // Scoped to the caller's own games. Keyed on the room id alone this was an
    // unauthorized write: any approved account could force a timeout forfeit on any
    // room id it could guess. The 5-second sweeper above is the general path; this
    // only spares a participant one stale board on the read that follows expiry.
    await db.query(`UPDATE chess_rooms SET status='completed',winner=CASE turn WHEN 'w' THEN 'b' ELSE 'w' END,end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=? AND (white_id=? OR black_id=?) AND ${CHESS_TIMEOUT_PREDICATE}`,[req.params.id,actor.profileId,actor.profileId]);const room=(await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.id=? AND (r.white_id=? OR r.black_id=?)`,[req.params.id,actor.profileId,actor.profileId])).rows[0];if(!room)throw new HttpError(404,'Chess room not found.');const messages=await db.query<ChessMessageRow>('SELECT m.*,a.name sender_name,a.surname sender_surname FROM chess_messages m JOIN accounts a ON a.id=m.sender_id WHERE m.room_id=? ORDER BY m.created_at ASC LIMIT 200',[room.id]);res.json({room:presentRoom(room,messages.rows)});}));
  router.post('/chess/rooms/:id/moves',run(async(req,res,actor)=>{const input=z.object({from:z.string().regex(/^[a-h][1-8]$/),to:z.string().regex(/^[a-h][1-8]$/),promotion:z.enum(['q','r','b','n']).optional(),revision:z.number().int().positive()}).strict().parse(req.body);const updated=await db.transaction(async tx=>{const room=(await tx.query<ChessRoomRow>('SELECT * FROM chess_rooms WHERE id=? FOR UPDATE',[req.params.id])).rows[0];if(!room)throw new HttpError(404,'Chess room not found.');if(room.status!=='active')throw new HttpError(409,'This game has ended.');if(room.revision!==input.revision)throw new HttpError(409,'The game changed. Reload the latest position.');const actorColor=actor.profileId===room.white_id?'w':actor.profileId===room.black_id?'b':null;if(!actorColor)throw new HttpError(403,'You are not a participant in this game.');if(room.turn!==actorColor)throw new HttpError(403,'It is not your turn.');let whiteMs=Number(room.white_remaining_ms??0),blackMs=Number(room.black_remaining_ms??0);if(room.time_control!=='none'&&room.last_move_at){const elapsed=Math.max(0,Date.now()-new Date(room.last_move_at).getTime());if(room.turn==='w')whiteMs-=elapsed;else blackMs-=elapsed;if((room.turn==='w'?whiteMs:blackMs)<=0){await tx.query("UPDATE chess_rooms SET status='completed',winner=?,end_reason='timeout',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3),white_remaining_ms=?,black_remaining_ms=? WHERE id=?",[room.turn==='w'?'b':'w',Math.max(0,whiteMs),Math.max(0,blackMs),room.id]);await audit(tx,actor.profileId,'chess.timeout',room.id);return room.id;}}const game=new Chess();if(room.pgn)game.loadPgn(room.pgn);let move;try{move=game.move({from:input.from,to:input.to,promotion:input.promotion??'q'});}catch{throw new HttpError(400,'Illegal chess move.');}if(!move)throw new HttpError(400,'Illegal chess move.');const outcome=chessOutcome(game);await tx.query('UPDATE chess_rooms SET pgn=?,fen=?,turn=?,status=?,winner=?,end_reason=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=?,draw_offered_by=NULL,white_remaining_ms=?,black_remaining_ms=?,last_move_at=CASE WHEN ?=TRUE THEN NULL ELSE UTC_TIMESTAMP(3) END WHERE id=?',[game.pgn(),game.fen(),game.turn(),outcome?'completed':'active',outcome?.winner??null,outcome?.reason??null,outcome?new Date():null,Math.max(0,whiteMs),Math.max(0,blackMs),!!outcome,room.id]);await audit(tx,actor.profileId,'chess.move',room.id);return room.id;});const room=(await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.id=?`,[updated])).rows[0];await publishRoom(updated);res.json({room:presentRoom(room)});}));
  router.post('/chess/rooms/:id/actions',run(async(req,res,actor)=>{const {action}=z.object({action:z.enum(['resign','offer_draw','accept_draw'])}).strict().parse(req.body);await db.transaction(async tx=>{const room=(await tx.query<ChessRoomRow>('SELECT * FROM chess_rooms WHERE id=? FOR UPDATE',[req.params.id])).rows[0];if(!room)throw new HttpError(404,'Chess room not found.');if(room.status!=='active')throw new HttpError(409,'This game has ended.');const color=actor.profileId===room.white_id?'w':actor.profileId===room.black_id?'b':null;if(!color)throw new HttpError(403,'You are not a participant in this game.');if(action==='resign')await tx.query("UPDATE chess_rooms SET status='completed',winner=?,end_reason='resignation',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=?",[color==='w'?'b':'w',room.id]);else if(action==='offer_draw')await tx.query('UPDATE chess_rooms SET draw_offered_by=?,revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[color,room.id]);else{if(!room.draw_offered_by||room.draw_offered_by===color)throw new HttpError(409,'There is no opponent draw offer to accept.');await tx.query("UPDATE chess_rooms SET status='completed',winner='draw',end_reason='draw_agreement',revision=revision+1,updated_at=UTC_TIMESTAMP(3),completed_at=UTC_TIMESTAMP(3) WHERE id=?",[room.id]);}await audit(tx,actor.profileId,`chess.${action}`,room.id);});const room=(await db.query<ChessRoomRow>(`${chessRoomQuery} WHERE r.id=?`,[req.params.id])).rows[0];await publishRoom(req.params.id);res.json({room:presentRoom(room)});}));
  router.post('/chess/rooms/:id/messages',run(async(req,res,actor)=>{const input=z.object({message:z.string().trim().min(1).max(500),isReaction:z.boolean().default(false)}).strict().parse(req.body);const room=await db.query<{id:string}>('SELECT id FROM chess_rooms WHERE id=? AND (white_id=? OR black_id=?)',[req.params.id,actor.profileId,actor.profileId]);if(!room.rows[0])throw new HttpError(404,'Chess room not found.');const id=randomUUID();await db.transaction(async tx=>{await tx.query('INSERT INTO chess_messages(id,room_id,sender_id,message,is_reaction) VALUES(?,?,?,?,?)',[id,req.params.id,actor.profileId,input.message,input.isReaction]);await audit(tx,actor.profileId,'chess.message',req.params.id);});await publishRoom(req.params.id);res.status(201).json({message:{id,senderId:actor.profileId,senderName:actor.fullName,text:input.message,timestamp:new Date().toISOString(),isReaction:input.isReaction}});}));
  return router;
}

function durationDate(duration:VisitDuration):Date|null{if(duration==='permanent')return null;const days={'1_day':1,'3_days':3,'1_week':7,'1_month':30}[duration];return new Date(Date.now()+days*86400000);}
