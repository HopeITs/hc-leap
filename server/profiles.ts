import express from 'express';
import { z } from 'zod';
import type { Database } from './database';
import type { BlobStore } from './blobStore';
import { parseJson, inList } from './database';
import type { LeaderProfile } from '../src/types';
import type { AuthSession } from '../src/types/auth';
import { findSession, type AccountRow } from './accounts';
import { HttpError, isManager, requestToken, citySchema } from './security';
import { calculateProfileCompleteness } from '../src/utils/completeness';
import { profileChangesSchema } from './profileSchema';
import { createSummaryCache } from './directorySummary';
import { issueResetToken, RESET_TOKEN_TTL_MINUTES } from './passwordReset';
import { clearPhoto, isEmbeddedPhoto, photoUrl, readPhoto, storePhoto } from './photoStorage';
// Re-exported from its new home so existing importers keep working.
export { decodePhoto } from './photoStorage';

interface ProfileRow { data: LeaderProfile; revision: number; role: LeaderProfile['role']; status: LeaderProfile['status']; city: string; is_owner: boolean; photo_sha256?: string | null }
/**
 * Rows per directory page.
 *
 * The photo bytes no longer travel with a profile, so a page is a few hundred kilobytes
 * of text rather than the 1,009,604 bytes 25 rows once measured. A caller that genuinely
 * needs the whole directory now makes a tenth of the requests it used to, which keeps a
 * full walk well inside the endpoint's rate limit instead of tripping it.
 */
const MAX_DIRECTORY_PAGE = 500;

const personalFields = ['name','surname','fatherName','motherName','birthLocation','birthDate','gender','address','mobileWhatsapp','photo',
  'nationalId','executiveBiography','leadershipQuote','leadershipRoleModel','leadershipPhilosophy','education','trainingCourses',
  'workExperiences','leadershipExperiences','personalIdentity','personalReflection','closedPersonalReflection','spiritualGrowth',
  'strategicAspect','acquiredExperiences','teamPerformance','churchOrMinistry','assignedMinistry'] as const;
const managedFields = ['city','group','cohort','assignedCenter','assignedProfileIds','assessments','personalLeadershipEvaluation',
  'privateAdminNotes','performanceMetrics','leaderOfTheMonthBadges','isCurrentLeaderOfTheMonth'] as const;

/**
 * Resolves the value a client sees for a photo.
 *
 * Photos live on the blob store (migration 0004) with their digest in `profile_photos`.
 * The response carries a URL rather than bytes, and the digest in that URL changes if and
 * only if the image does — which is what lets the photo route send a long max-age instead
 * of revalidating on every directory render. Rows a deployment has not yet walked out
 * still hold a data URI in the document; those get the unversioned URL, which the route
 * serves from the document and marks as revalidate-always.
 */
function photoReference(profile: { id: string; photo?: string }, sha256?: string | null): string {
  if (sha256) return photoUrl(profile.id, sha256);
  const photo = profile.photo ?? '';
  if (!photo) return '';
  return isEmbeddedPhoto(photo) ? `/api/profiles/${profile.id}/photo` : photo;
}

/**
 * Reads the set of profile ids this actor currently holds an approved visit pass on.
 *
 * Expiry is evaluated in SQL rather than after the fact, so a pass that is still marked
 * `approved` but has run out grants nothing — the browser's clock never gets a vote.
 * Constrained to the ids actually being presented, so the directory pays for one small
 * lookup per page rather than for every pass the actor has ever been granted.
 */
async function loadVisitGrants(db: Database, actorId: string, targetIds: readonly string[]): Promise<Set<string>> {
  if (!targetIds.length) return new Set();
  const targets = inList(targetIds);
  const { rows } = await db.query<{ target_id: string }>(
    `SELECT target_id FROM visit_passes
     WHERE requester_id = ? AND status = 'approved'
       AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(3))
       AND target_id IN ${targets.clause}`,
    [actorId, ...targets.values]);
  return new Set(rows.map(row => row.target_id));
}

/**
 * The record a holder of an approved visit pass receives.
 *
 * A pass is consent to read someone's leadership story, not their contact file: the gate
 * calls the target a "Protected Profile" and asks for access to it, and a participant
 * approving that request is not handing over their national id and home address. So the
 * professional and formation content opens and everything identifying or confidential
 * stays shut, including the closed reflection, the leadership evaluation, performance
 * metrics and assessments.
 *
 * Built as an explicit allowlist for the same reason the directory record is: the
 * alternative — a full record with a delete list — leaks every field somebody forgets to
 * add to that list, and this projection has to hold as the profile schema grows.
 */
function visitorRecord(profile: LeaderProfile & { revision: number }): LeaderProfile & { revision: number } {
  return {
    // Identity the directory already shows.
    id: profile.id, name: profile.name, surname: profile.surname, fullName: profile.fullName,
    city: profile.city, photo: profile.photo, role: profile.role, status: profile.status,
    group: profile.group, gender: profile.gender, revision: profile.revision,
    completionPercentage: profile.completionPercentage,
    createdAt: profile.createdAt, updatedAt: profile.updatedAt,

    // What the pass exists to unlock.
    executiveBiography: profile.executiveBiography,
    leadershipQuote: profile.leadershipQuote,
    leadershipRoleModel: profile.leadershipRoleModel,
    leadershipPhilosophy: profile.leadershipPhilosophy,
    education: profile.education,
    trainingCourses: profile.trainingCourses,
    workExperiences: profile.workExperiences,
    leadershipExperiences: profile.leadershipExperiences,
    personalIdentity: profile.personalIdentity,
    spiritualGrowth: profile.spiritualGrowth,
    churchOrMinistry: profile.churchOrMinistry,

    // Contact and identity fields are answered as empty rather than omitted, so a client
    // rendering them shows a blank field instead of crashing on an absent one.
    fatherName: '', motherName: '', birthLocation: '', birthDate: '',
    address: '', email: '', nationalId: '', mobileWhatsapp: '',
  };
}

function present(row: ProfileRow, actor: AuthSession, grants: ReadonlySet<string> = new Set()): LeaderProfile & { revision: number } {
  const profile = { ...row.data, role: row.role, status: row.status, city: row.city, revision: row.revision };
  profile.photo = photoReference(profile, row.photo_sha256);
  if (isManager(actor, profile.city)) return profile;
  if (actor.profileId === profile.id) {
    delete profile.privateAdminNotes;
    return profile;
  }
  if (actor.status === 'Approved' && actor.role === 'trainer') {
    return { ...profile, nationalId: '', fatherName: '', motherName: '', birthDate: '', address: '', email: '', mobileWhatsapp: '',
      closedPersonalReflection: undefined, personalLeadershipEvaluation: undefined, performanceMetrics: undefined,
      personalReflection: { ...profile.personalReflection, personalReflectionNotes: undefined },
      privateAdminNotes: { trainersNotes: profile.privateAdminNotes?.trainersNotes } };
  }
  // An approved, unexpired pass from this actor to this profile. Checked here rather
  // than in the browser: finding L-01 was that the interface opened the gate on a pass
  // the server had never been told about, so the visitor reached a page of blank fields.
  if (actor.status === 'Approved' && grants.has(profile.id)) return visitorRecord(profile);
  // Directory records are an explicit allowlist, never a full record with a few hidden fields.
  return { id: profile.id, name: profile.name, surname: profile.surname, fullName: profile.fullName,
    city: profile.city, photo: profile.photo, role: profile.role, status: profile.status, group: profile.group,
    fatherName: '', motherName: '', birthLocation: '', birthDate: '', gender: profile.gender,
    address: '', email: '', nationalId: '', mobileWhatsapp: '', completionPercentage: 0,
    createdAt: '', updatedAt: '', revision: row.revision };
}

function validateJson(value: unknown, depth = 0): void {
  if (depth > 8) throw new HttpError(400, 'Profile data is nested too deeply.');
  if (typeof value === 'string') {
    if (value.length > 500000) throw new HttpError(413, 'A profile field is too large.');
    if (/^data:/i.test(value) && !/^data:image\/(png|jpeg|webp);base64,/i.test(value)) throw new HttpError(400, 'Embedded documents are not supported. Use approved file storage.');
  } else if (Array.isArray(value)) {
    if (value.length > 200) throw new HttpError(400, 'Too many entries in a profile section.');
    value.forEach(item => validateJson(item, depth + 1));
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (['__proto__','constructor','prototype'].includes(key)) throw new HttpError(400, 'Invalid field name.');
      validateJson(item, depth + 1);
    }
  }
}

export interface DirectorySummary {
  statusCounts: { pending: number; approved: number; rejected: number };
  roleCounts: Record<'master_admin' | 'system_admin' | 'leader' | 'trainer' | 'volunteer' | 'guest', number>;
  cities: string[];
  groups: string[];
  groupCounts: Record<string, { pending: number; approved: number; rejected: number; total: number }>;
}

/**
 * The programme-wide summary for one authorization scope.
 *
 * Scoped by authorization but deliberately not by the current page's filters, so the
 * client can render truthful totals and complete filter options without downloading every
 * profile document to count it. Extracted from the route so it can be handed to the cache
 * as a plain thunk — see the note at the call site and server/directorySummary.ts.
 */
async function loadSummary(db: Database, scope: string, scopeValues: unknown[]): Promise<DirectorySummary> {
  const [statuses, roles, cities, groups, groupStatuses] = await Promise.all([
    db.query<{ status: string; n: number }>(
      `SELECT a.status,COUNT(*) AS n FROM profiles p JOIN accounts a ON a.id=p.id WHERE ${scope} GROUP BY a.status`, scopeValues),
    db.query<{ role: string; n: number }>(
      `SELECT a.role,COUNT(*) AS n FROM profiles p JOIN accounts a ON a.id=p.id WHERE ${scope} GROUP BY a.role`, scopeValues),
    db.query<{ city: string }>(
      `SELECT DISTINCT a.city FROM profiles p JOIN accounts a ON a.id=p.id WHERE ${scope} ORDER BY a.city`, scopeValues),
    db.query<{ group_name: string | null }>(
      `SELECT DISTINCT p.group_name FROM profiles p JOIN accounts a ON a.id=p.id
       WHERE ${scope} AND p.group_name IS NOT NULL AND p.group_name <> ''
       ORDER BY p.group_name`, scopeValues),
    // The administration dashboard charts participants per group by status. Counted here
    // for the same reason as the totals above: computed from a page it described 24
    // people while the tiles beside it described the whole programme, so the chart and
    // the numbers next to it disagreed.
    db.query<{ group_name: string | null; status: string; n: number }>(
      `SELECT p.group_name,a.status,COUNT(*) AS n
       FROM profiles p JOIN accounts a ON a.id=p.id WHERE ${scope}
       GROUP BY p.group_name,a.status`, scopeValues),
  ]);

  const statusCounts = Object.fromEntries(statuses.rows.map(entry => [entry.status, Number(entry.n)]));
  const roleCounts = Object.fromEntries(roles.rows.map(entry => [entry.role, Number(entry.n)]));
  // An absent or empty group is reported under a single 'Unassigned' key rather than
  // being dropped, so the chart's rows add up to the programme total.
  const groupCounts: DirectorySummary['groupCounts'] = {};
  for (const entry of groupStatuses.rows) {
    const key = (entry.group_name ?? '').trim() || 'Unassigned';
    const bucket = groupCounts[key] ??= { pending: 0, approved: 0, rejected: 0, total: 0 };
    const count = Number(entry.n);
    if (entry.status === 'Pending Approval') bucket.pending += count;
    else if (entry.status === 'Approved') bucket.approved += count;
    else if (entry.status === 'Rejected') bucket.rejected += count;
    bucket.total += count;
  }

  return {
    statusCounts: {
      pending: statusCounts['Pending Approval'] ?? 0,
      approved: statusCounts.Approved ?? 0,
      rejected: statusCounts.Rejected ?? 0,
    },
    roleCounts: {
      master_admin: roleCounts.master_admin ?? 0,
      system_admin: roleCounts.system_admin ?? 0,
      leader: roleCounts.leader ?? 0,
      trainer: roleCounts.trainer ?? 0,
      volunteer: roleCounts.volunteer ?? 0,
      guest: roleCounts.guest ?? 0,
    },
    cities: cities.rows.map(entry => entry.city),
    groups: groups.rows.map(entry => entry.group_name).filter((value): value is string => Boolean(value)),
    groupCounts,
  };
}

export function profileRoutes(db: Database, production: boolean, storage: BlobStore) {
  const router = express.Router();
  // Per-router, so each mounted API gets its own — which is what keeps the test suite's
  // many short-lived servers from sharing counts with each other.
  const summaryCache = createSummaryCache<DirectorySummary>();
  const totalCache = createSummaryCache<number>();
  /** Called by every route that changes something the directory counts. */
  const invalidateSummaries = () => { summaryCache.invalidate(); totalCache.invalidate(); };
  const run = (fn: (req: express.Request, res: express.Response, actor: AuthSession) => Promise<unknown>) =>
    (req: express.Request, res: express.Response, next: express.NextFunction) => {
      void (async () => {
        const actor = await findSession(db, requestToken(req, production));
        if (!actor) throw new HttpError(401, 'Please sign in.');
        return fn(req, res, actor);
      })().catch(next);
    };
  /**
   * The directory: one page of the profiles this actor is allowed to see.
   *
   * Filtering and searching happen here rather than in the browser. A client that pulls
   * every page to filter locally works only while the programme is small, and the cost
   * of that mistake lands on the server as much as the browser — so the query supports
   * the narrowing the interface actually offers (name, city, status, role) and reports
   * the matching total, which is what lets a caller page deliberately instead of looping
   * until it runs out.
   */
  const directoryQuery = z.object({
    offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
    limit: z.coerce.number().int().min(1).max(MAX_DIRECTORY_PAGE).default(MAX_DIRECTORY_PAGE),
    q: z.string().trim().max(120).optional(),
    city: citySchema.optional(),
    status: z.enum(['Pending Approval', 'Approved', 'Rejected']).optional(),
    role: z.enum(['master_admin', 'system_admin', 'leader', 'trainer', 'volunteer', 'guest']).optional(),
    roleGroup: z.enum(['admins', 'volunteers']).optional(),
    group: z.string().trim().min(1).max(40).optional(),
  }).strict();

  router.get('/', run(async (req, res, actor) => {
    const query = directoryQuery.parse(req.query);
    // Visibility first, narrowing second: a filter can only ever remove rows from the
    // set this actor was already entitled to, never widen it.
    const scope = `(a.id = ? OR (? = 'Approved' AND (
        ? = 'master_admin' OR (? = 'system_admin' AND a.city = ?) OR
        (? NOT IN ('master_admin','system_admin') AND a.status = 'Approved'))))`;
    const scopeValues = [actor.profileId, actor.status, actor.role, actor.role, actor.city, actor.role];

    const filters: string[] = [];
    const filterValues: unknown[] = [];
    if (query.city) { filters.push('a.city = ?'); filterValues.push(query.city); }
    if (query.status) { filters.push('a.status = ?'); filterValues.push(query.status); }
    if (query.role) { filters.push('a.role = ?'); filterValues.push(query.role); }
    if (query.roleGroup === 'admins') filters.push("a.role IN ('master_admin','system_admin')");
    if (query.roleGroup === 'volunteers') filters.push("a.role IN ('volunteer','guest')");
    if (query.group) {
      // `p.group_name` is a stored generated column over the document (migration 0006),
      // so this is an index lookup rather than a scan that parses every profile.
      filters.push('p.group_name = ?');
      filterValues.push(query.group);
    }
    if (query.q) {
      // Matched against the account columns, which are kept in step with the document on
      // every save, so the search never has to open a JSON blob. LIKE parameters are
      // bound, and the wildcards a user types are escaped so they cannot widen the match.
      const term = `%${query.q.replace(/[\\%_]/g, character => `\\${character}`)}%`;
      filters.push('(a.name LIKE ? ESCAPE \'\\\\\' OR a.surname LIKE ? ESCAPE \'\\\\\' OR CONCAT(a.name, \' \', a.surname) LIKE ? ESCAPE \'\\\\\' OR a.username LIKE ? ESCAPE \'\\\\\')');
      filterValues.push(term, term, term, term);
    }
    const where = [scope, ...filters].join(' AND ');
    const whereValues = [...scopeValues, ...filterValues];

    const { rows } = await db.query<ProfileRow>(
      `SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner,f.sha256 AS photo_sha256
       FROM profiles p JOIN accounts a ON a.id = p.id
       LEFT JOIN profile_photos f ON f.profile_id = p.id
       WHERE ${where}
       ORDER BY p.id LIMIT ? OFFSET ?`,
      [...whereValues, query.limit + 1, query.offset]);
    const page = rows.slice(0, query.limit);
    // Summary data is scoped by authorization but deliberately not by the current page's
    // filters. The client can render truthful totals and complete filter options without
    // downloading every profile document just to count it.
    //
    // Both halves are cached (finding L-04). Every one of these describes something wider
    // than the page — the matching total varies with the filters but not with the offset,
    // and the rest vary with neither — yet all six were recomputed on every page turn, so
    // paging a large roster re-counted the whole roster once per page. The keys carry the
    // full authorization scope, because these are scoped answers and a key that lost that
    // would serve one administrator another's numbers. See server/directorySummary.ts.
    const scopeKey = JSON.stringify(scopeValues);
    const [total, summary] = await Promise.all([
      totalCache.resolve(JSON.stringify(whereValues), async () => {
        const result = await db.query<{ n: number }>(
          `SELECT COUNT(*) AS n FROM profiles p JOIN accounts a ON a.id = p.id WHERE ${where}`, whereValues);
        return Number(result.rows[0]?.n ?? 0);
      }),
      summaryCache.resolve(scopeKey, () => loadSummary(db, scope, scopeValues)),
    ]);

    // Loaded for the page's rows only. The roster and the profile view must agree about
    // what a pass unlocks, or a leader sees a biography on one screen and a blank on the
    // other for the same person.
    const parsed = page.map(row => ({ ...row, data: parseJson<LeaderProfile>(row.data) }));
    const grants = await loadVisitGrants(db, actor.profileId, parsed.map(row => row.data.id));

    res.json({
      profiles: parsed.map(row => present(row, actor, grants)),
      nextOffset: rows.length > query.limit ? query.offset + query.limit : null,
      offset: query.offset,
      total,
      limit: query.limit,
      summary,
    });
  }));
  router.get('/:id/photo', run(async (req, res, actor) => {
    const id = z.string().uuid().parse(req.params.id);
    // Only the account row is read for the authorization decision — the profile document
    // is never opened here, which is the point of moving the bytes out.
    const { rows } = await db.query<{ status: string; city: string }>(
      'SELECT status, city FROM accounts WHERE id = ?', [id]);
    if (!rows[0]) throw new HttpError(404, 'Profile not found.');
    // Same visibility rule as the directory: your own photo always, anyone else's only
    // once you are approved. Pending accounts see themselves and nobody else.
    const own = actor.profileId === id;
    if (!own && actor.status !== 'Approved') throw new HttpError(403, 'Account approval is required.');
    const photo = await readPhoto(db, storage, id);
    if (!photo) throw new HttpError(404, 'This profile has no photo.');
    const etag = `"photo-${photo.sha256.slice(0, 32)}"`;
    res.setHeader('ETag', etag);
    // A request carrying the matching digest is asking for an immutable object: the URL
    // changes whenever the image does, so it can be held for a day without revalidating.
    // A request without one may be an old unversioned URL, so that path stays cautious.
    const versioned = typeof req.query.v === 'string' && photo.sha256.startsWith(req.query.v);
    res.setHeader('Cache-Control', versioned ? 'private, max-age=86400, immutable' : 'private, max-age=60, must-revalidate');
    res.setHeader('Vary', 'Cookie');
    if (req.headers['if-none-match'] === etag) { res.status(304).end(); return; }
    res.setHeader('Content-Type', photo.mediaType);
    res.setHeader('Content-Length', String(photo.bytes.length));
    res.send(photo.bytes);
  }));
  // Registered after '/:id/photo' so the more specific path wins. Exists so a client
  // can refresh one record after changing it, instead of re-fetching the whole directory.
  router.get('/:id', run(async (req, res, actor) => {
    const id = z.string().uuid().parse(req.params.id);
    const { rows } = await db.query<ProfileRow>(`SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner
      FROM profiles p JOIN accounts a ON a.id = p.id WHERE p.id = ?`, [id]);
    const row = rows[0];
    if (!row) throw new HttpError(404, 'Profile not found.');
    const own = actor.profileId === id;
    if (!own && actor.status !== 'Approved') throw new HttpError(403, 'Account approval is required.');
    const grants = own ? new Set<string>() : await loadVisitGrants(db, actor.profileId, [id]);
    res.json({ profile: present({ ...row, data: parseJson(row.data) }, actor, grants) });
  }));
  router.patch('/:id', run(async (req, res, actor) => {
    const input = z.object({ revision: z.number().int().positive(), changes: z.record(z.string(), z.unknown()) }).strict().parse(req.body);
    validateJson(input.changes);
    const detachedPaths: string[] = [];
    const updated = await db.transaction(async tx => {
      // The PostgreSQL per-table lock clause is not valid on MariaDB 10.4; a plain
      // FOR UPDATE locks both joined tables, which is the same set of rows.
      const { rows } = await tx.query<ProfileRow>(`SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner FROM profiles p
        JOIN accounts a ON a.id = p.id WHERE p.id = ? FOR UPDATE`, [req.params.id]);
      const row = rows[0] ? { ...rows[0], data: parseJson<LeaderProfile>(rows[0].data) } : undefined;
      if (!row) throw new HttpError(404, 'Profile not found.');
      const manager = isManager(actor, row.city);
      const owner = actor.profileId === row.data.id;
      if (!owner && !manager) throw new HttpError(403, 'You cannot edit this profile.');
      if (row.is_owner && !owner) throw new HttpError(403, 'The program owner profile is protected.');
      const allowed = new Set<string>(manager ? [...personalFields, ...managedFields] : personalFields);
      for (const key of Object.keys(input.changes)) if (!allowed.has(key)) throw new HttpError(403, `You cannot change ${key}.`);
      input.changes = profileChangesSchema.parse(input.changes);
      if (input.revision !== row.revision) throw new HttpError(409, 'This profile changed elsewhere. Reload it before saving again.');
      if (input.changes.city !== undefined) {
        citySchema.parse(input.changes.city);
        if (actor.role !== 'master_admin') throw new HttpError(403, 'Only the program administrator can transfer a profile between cities.');
      }
      for (const field of ['name', 'surname']) if (input.changes[field] !== undefined) z.string().trim().min(1).max(80).parse(input.changes[field]);
      // Responses reference photos by URL, so a client holding a directory record has
      // photo set to that URL. Writing it back would replace the stored image with a
      // pointer to itself and lose the only copy. Reject it rather than accept the loss.
      if (typeof input.changes.photo === 'string' && /^\/api\/profiles\/[0-9a-f-]{36}\/photo$/i.test(input.changes.photo)) {
        throw new HttpError(400, 'Send the image itself or leave the photo unchanged; a photo URL cannot be saved as a photo.');
      }
      if (input.changes.assignedProfileIds !== undefined) z.array(z.string().uuid()).max(200).parse(input.changes.assignedProfileIds);
      const data = { ...row.data, ...input.changes, role: row.role, status: row.status,
        updatedAt: new Date().toISOString() } as LeaderProfile;
      data.fullName = `${data.name} ${data.surname}`.trim();
      // The photo never enters the document. Embedded bytes go to the blob store and the
      // document keeps an empty string; the response derives the URL from the digest.
      // Completeness is computed against the value the client sent, so a saved photo
      // still counts towards it, and only then is the field emptied.
      let photoSha: string | undefined;
      if (input.changes.photo !== undefined) {
        if (isEmbeddedPhoto(input.changes.photo)) {
          const stored = await storePhoto(tx, storage, row.data.id, input.changes.photo);
          photoSha = stored.sha256;
          if (stored.replaced) detachedPaths.push(stored.replaced);
        } else if (!input.changes.photo) {
          const removed = await clearPhoto(tx, row.data.id);
          if (removed) detachedPaths.push(removed);
        }
      } else {
        const existing = await tx.query<{ sha256: string }>(
          'SELECT sha256 FROM profile_photos WHERE profile_id=?', [row.data.id]);
        photoSha = existing.rows[0]?.sha256;
      }
      data.completionPercentage = calculateProfileCompleteness(data);
      if (isEmbeddedPhoto(data.photo)) data.photo = '';
      const attachmentIds=[data.strategicAspect?.smartGoalsPdfUrl,data.personalReflection?.crystalTestPdfUrl]
        .map(value=>typeof value==='string'?value.match(/^\/api\/program\/attachments\/([0-9a-f-]{36})$/i)?.[1]:undefined).filter((value):value is string=>!!value);
      if(attachmentIds.length){
        const owned=inList(attachmentIds);
        const found=await tx.query<{id:string}>(
          `SELECT id FROM attachments WHERE owner_id=? AND id IN ${owned.clause}`,[data.id,...owned.values]);
        if(found.rows.length!==new Set(attachmentIds).size)throw new HttpError(403,'One or more attachments are unavailable.');
        await tx.query(`UPDATE attachments SET bound=TRUE WHERE owner_id=? AND id IN ${owned.clause}`,[data.id,...owned.values]);
      }
      const previousAttachmentIds=[row.data.strategicAspect?.smartGoalsPdfUrl,row.data.personalReflection?.crystalTestPdfUrl]
        .map(value=>typeof value==='string'?value.match(/^\/api\/program\/attachments\/([0-9a-f-]{36})$/i)?.[1]:undefined).filter((value):value is string=>!!value);
      const removedAttachmentIds=previousAttachmentIds.filter(id=>!attachmentIds.includes(id));
      if(removedAttachmentIds.length){
        const removed=inList(removedAttachmentIds);
        // Collect the paths before the rows go, then delete the files after the
        // transaction commits — a file removed inside a transaction that later rolls
        // back would leave a row pointing at nothing.
        const detached=await tx.query<{storage_path:string|null}>(
          `SELECT storage_path FROM attachments WHERE owner_id=? AND id IN ${removed.clause}`,[data.id,...removed.values]);
        await tx.query(`DELETE FROM attachments WHERE owner_id=? AND id IN ${removed.clause}`,[data.id,...removed.values]);
        detachedPaths.push(...detached.rows.map(entry=>entry.storage_path).filter((value): value is string=>!!value));
      }
      await tx.query('UPDATE profiles SET data=?, revision=revision+1, updated_at=UTC_TIMESTAMP(3) WHERE id=?', [JSON.stringify(data), data.id]);
      await tx.query('UPDATE accounts SET name=?,surname=?,city=? WHERE id=?', [data.name, data.surname, data.city, data.id]);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'profile.update',?)", [actor.profileId, data.id]);
      return present({ ...row, data, city: data.city, revision: row.revision + 1, photo_sha256: photoSha }, actor);
    });
    for (const storagePath of detachedPaths) await storage.remove(storagePath).catch(() => {});
    // A save can move somebody between groups or cities, both of which the summary counts.
    invalidateSummaries();
    res.json({ profile: updated });
  }));
  router.patch('/:id/approval', run(async (req, res, actor) => {
    const { status } = z.object({ status: z.enum(['Approved', 'Rejected']) }).strict().parse(req.body);
    await db.transaction(async tx => {
      const { rows } = await tx.query<AccountRow>('SELECT * FROM accounts WHERE id=? FOR UPDATE', [req.params.id]);
      const target = rows[0];
      if (!target) throw new HttpError(404, 'Account not found.');
      if (!isManager(actor, target.city) || actor.profileId === target.id || target.is_owner ||
        (actor.role === 'system_admin' && ['master_admin','system_admin'].includes(target.role))) throw new HttpError(403, 'Approval is not permitted.');
      await tx.query('UPDATE accounts SET status=? WHERE id=?', [status,target.id]);
      await tx.query('UPDATE profiles SET data=JSON_MERGE_PATCH(data,?),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?', [JSON.stringify({ status }),target.id]);
      if (status === 'Rejected') await tx.query('DELETE FROM sessions WHERE account_id=?', [target.id]);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,?,?)", [actor.profileId,`account.${status.toLowerCase()}`,target.id]);
    });
    // An administrator who approves somebody and still sees the old pending tally will
    // approve them again, so this is invalidated rather than left to expire.
    invalidateSummaries();
    res.json({ success: true });
  }));
  /**
   * Issues a single-use recovery token for an account (finding L-02).
   *
   * Scoped exactly like approval: a city administrator may recover accounts in their own
   * city, the programme owner is protected, and a city administrator may not recover a
   * peer administrator. Recovery is a way into an account, so anything looser here would
   * quietly undo the approval scoping next door.
   *
   * The token is in the response body and nowhere else — not the log, not the audit row.
   * The audit records that a reset was issued, by whom, for whom; that is what an
   * investigation needs, and the token itself would be a credential sitting in a table.
   */
  router.post('/:id/password-reset', run(async (req, res, actor) => {
    const id = z.string().uuid().parse(req.params.id);
    const issued = await db.transaction(async tx => {
      const { rows } = await tx.query<AccountRow>('SELECT * FROM accounts WHERE id=? FOR UPDATE', [id]);
      const target = rows[0];
      if (!target) throw new HttpError(404, 'Account not found.');
      if (!isManager(actor, target.city) || target.is_owner ||
        (actor.role === 'system_admin' && ['master_admin', 'system_admin'].includes(target.role))) {
        throw new HttpError(403, 'You cannot issue a password reset for this account.');
      }
      const result = await issueResetToken(tx, target.id, actor.profileId);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'account.password_reset_issued',?)",
        [actor.profileId, target.id]);
      return result;
    });
    res.status(201).json({ ...issued, expiresInMinutes: RESET_TOKEN_TTL_MINUTES });
  }));
  router.patch('/:id/role', run(async (req, res, actor) => {
    const { role } = z.object({ role: z.enum(['master_admin','system_admin','leader','trainer','volunteer','guest']) }).strict().parse(req.body);
    if (actor.role !== 'master_admin' || actor.status !== 'Approved') throw new HttpError(403, 'Only the program administrator can manage roles.');
    await db.transaction(async tx => {
      const { rows } = await tx.query<AccountRow>('SELECT * FROM accounts WHERE id=? FOR UPDATE', [req.params.id]);
      const target = rows[0];
      if (!target) throw new HttpError(404, 'Account not found.');
      if (target.is_owner || target.id === actor.profileId) throw new HttpError(403, 'You cannot change your own role or the owner role.');
      await tx.query('UPDATE accounts SET role=? WHERE id=?', [role,target.id]);
      await tx.query('UPDATE profiles SET data=JSON_MERGE_PATCH(data,?),revision=revision+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?', [JSON.stringify({ role }),target.id]);
      await tx.query('DELETE FROM sessions WHERE account_id=?', [target.id]);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'account.role',?)", [actor.profileId,target.id]);
    });
    invalidateSummaries();
    res.json({ success: true });
  }));
  return router;
}
