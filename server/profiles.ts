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

interface ProfileRow { data: LeaderProfile; revision: number; role: LeaderProfile['role']; status: LeaderProfile['status']; city: string; is_owner: boolean }
const personalFields = ['name','surname','fatherName','motherName','birthLocation','birthDate','gender','address','mobileWhatsapp','photo',
  'nationalId','executiveBiography','leadershipQuote','leadershipRoleModel','leadershipPhilosophy','education','trainingCourses',
  'workExperiences','leadershipExperiences','personalIdentity','personalReflection','closedPersonalReflection','spiritualGrowth',
  'strategicAspect','acquiredExperiences','teamPerformance','churchOrMinistry','assignedMinistry'] as const;
const managedFields = ['city','group','cohort','assignedCenter','assignedProfileIds','assessments','personalLeadershipEvaluation',
  'privateAdminNotes','performanceMetrics','leaderOfTheMonthBadges','isCurrentLeaderOfTheMonth'] as const;

/**
 * Photos are stored as base64 data URIs inside the profile document, which is fine at
 * rest and ruinous in a list response: 25 profiles measured at 1,009,604 bytes, almost
 * all of it image. Every response references the photo by URL instead, so the browser
 * fetches and caches each one once rather than re-downloading all of them inside every
 * directory payload. The value is still a plain string in an <img src>, so nothing
 * downstream changes.
 */
function photoReference(profile: { id: string; photo?: string }): string {
  const photo = profile.photo ?? '';
  if (!photo) return '';
  // An already-external URL is passed through; only embedded bytes are replaced.
  return /^data:/i.test(photo) ? `/api/profiles/${profile.id}/photo` : photo;
}

/** Splits a stored data URI into its media type and bytes. */
export function decodePhoto(photo: string | undefined): { mediaType: string; bytes: Buffer } | null {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/=\s]+)$/i.exec(photo ?? '');
  if (!match) return null;
  const bytes = Buffer.from(match[2], 'base64');
  return bytes.length ? { mediaType: match[1].toLowerCase(), bytes } : null;
}

function present(row: ProfileRow, actor: AuthSession): LeaderProfile & { revision: number } {
  const profile = { ...row.data, role: row.role, status: row.status, city: row.city, revision: row.revision };
  profile.photo = photoReference(profile);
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

export function profileRoutes(db: Database, production: boolean, storage: BlobStore) {
  const router = express.Router();
  const run = (fn: (req: express.Request, res: express.Response, actor: AuthSession) => Promise<unknown>) =>
    (req: express.Request, res: express.Response, next: express.NextFunction) => {
      void (async () => {
        const actor = await findSession(db, requestToken(req, production));
        if (!actor) throw new HttpError(401, 'Please sign in.');
        return fn(req, res, actor);
      })().catch(next);
    };
  router.get('/', run(async (req, res, actor) => {
    const limit = 100;
    const offset = z.coerce.number().int().min(0).max(1000000).parse(req.query.offset ?? 0);
    const { rows } = await db.query<ProfileRow>(`SELECT p.data,p.revision,a.role,a.status,a.city,a.is_owner
      FROM profiles p JOIN accounts a ON a.id = p.id
      WHERE a.id = ? OR (? = 'Approved' AND (
        ? = 'master_admin' OR (? = 'system_admin' AND a.city = ?) OR
        (? NOT IN ('master_admin','system_admin') AND a.status = 'Approved')))
      ORDER BY p.id LIMIT ? OFFSET ?`,
      [actor.profileId, actor.status, actor.role, actor.role, actor.city, actor.role, limit + 1, offset]);
    res.json({ profiles: rows.slice(0, limit).map(row => present({ ...row, data: parseJson(row.data) }, actor)),
      nextOffset: rows.length > limit ? offset + limit : null });
  }));
  router.get('/:id/photo', run(async (req, res, actor) => {
    const id = z.string().uuid().parse(req.params.id);
    const { rows } = await db.query<{ data: LeaderProfile; revision: number; status: string; city: string }>(
      `SELECT p.data, p.revision, a.status, a.city FROM profiles p JOIN accounts a ON a.id = p.id WHERE p.id = ?`, [id]);
    const row = rows[0];
    if (!row) throw new HttpError(404, 'Profile not found.');
    // Same visibility rule as the directory: your own photo always, anyone else's only
    // once you are approved. Pending accounts see themselves and nobody else.
    const own = actor.profileId === id;
    if (!own && actor.status !== 'Approved') throw new HttpError(403, 'Account approval is required.');
    const data = parseJson<LeaderProfile>(row.data);
    const decoded = decodePhoto(data.photo);
    if (!decoded) throw new HttpError(404, 'This profile has no photo.');
    // The revision changes whenever the profile is saved, so it is a sound validator.
    const etag = `W/"photo-${id}-${row.revision}"`;
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'private, max-age=60, must-revalidate');
    if (req.headers['if-none-match'] === etag) { res.status(304).end(); return; }
    res.setHeader('Content-Type', decoded.mediaType);
    res.setHeader('Content-Length', String(decoded.bytes.length));
    res.send(decoded.bytes);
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
    res.json({ profile: present({ ...row, data: parseJson(row.data) }, actor) });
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
      data.completionPercentage = calculateProfileCompleteness(data);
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
      return present({ ...row, data, city: data.city, revision: row.revision + 1 }, actor);
    });
    for (const storagePath of detachedPaths) await storage.remove(storagePath).catch(() => {});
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
    res.json({ success: true });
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
    res.json({ success: true });
  }));
  return router;
}
