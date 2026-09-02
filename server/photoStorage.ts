import { createHash } from 'node:crypto';
import type { Database, Queryable } from './database';
import type { BlobStore } from './blobStore';
import { parseJson } from './database';
import { HttpError } from './security';
import type { LeaderProfile } from '../src/types';

/** Metadata row for a profile photo. The bytes live on the blob store. */
export interface PhotoRow {
  profile_id: string;
  media_type: string;
  size_bytes: number;
  sha256: string;
  storage_path: string;
}

/**
 * Largest image accepted, after the client-side compressor has run.
 *
 * The profile document validator already caps any single string at 500 kB, and base64
 * costs a third on top of the real bytes, so this is close to the effective ceiling that
 * was already in force — stated explicitly here rather than implied by an encoding.
 */
export const MAX_PHOTO_BYTES = 400 * 1024;

const DATA_URI = /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/=\s]+)$/i;

/** Splits a stored data URI into its media type and bytes. */
export function decodePhoto(photo: string | undefined): { mediaType: string; bytes: Buffer } | null {
  const match = DATA_URI.exec(photo ?? '');
  if (!match) return null;
  const bytes = Buffer.from(match[2], 'base64');
  return bytes.length ? { mediaType: match[1].toLowerCase(), bytes } : null;
}

/** True when the value is an embedded image rather than an external URL or a marker. */
export const isEmbeddedPhoto = (photo: unknown): photo is string =>
  typeof photo === 'string' && DATA_URI.test(photo);

/**
 * Builds the URL a client uses to fetch a photo.
 *
 * The digest in the query string is what makes the response cacheable for a long time
 * without ever serving a stale face: the URL changes if and only if the image changes.
 * Profile revision would also work but changes on every unrelated edit.
 */
export const photoUrl = (profileId: string, sha256: string): string =>
  `/api/profiles/${profileId}/photo?v=${sha256.slice(0, 16)}`;

/**
 * Writes a photo's bytes to the blob store and records the metadata.
 *
 * Returns the path of any file this replaced, for the caller to remove *after* its
 * transaction commits — deleting inside the transaction would strand the row if the
 * transaction later rolled back.
 */
export async function storePhoto(
  tx: Queryable,
  store: BlobStore,
  profileId: string,
  dataUri: string,
): Promise<{ sha256: string; replaced?: string }> {
  const decoded = decodePhoto(dataUri);
  if (!decoded) throw new HttpError(400, 'The photo must be a PNG, JPEG or WebP image.');
  if (decoded.bytes.length > MAX_PHOTO_BYTES) {
    throw new HttpError(413, 'That photo is too large. Choose an image under 400 kB.');
  }
  const sha256 = createHash('sha256').update(decoded.bytes).digest('hex');
  const existing = await tx.query<{ storage_path: string; sha256: string }>(
    'SELECT storage_path, sha256 FROM profile_photos WHERE profile_id=?', [profileId]);
  const previous = existing.rows[0];
  // Re-uploading the same image is a no-op rather than a churn of identical blobs.
  if (previous?.sha256 === sha256) return { sha256 };

  // Keyed on the digest, so a rewrite never lands on the path still referenced by the
  // row it is replacing.
  const storagePath = await store.put(`${profileId.replace(/-/g, '')}${sha256.slice(0, 8)}`, decoded.bytes);
  await tx.query(
    `INSERT INTO profile_photos (profile_id, media_type, size_bytes, sha256, storage_path, updated_at)
     VALUES (?,?,?,?,?,UTC_TIMESTAMP(3))
     ON DUPLICATE KEY UPDATE media_type=VALUES(media_type), size_bytes=VALUES(size_bytes),
       sha256=VALUES(sha256), storage_path=VALUES(storage_path), updated_at=UTC_TIMESTAMP(3)`,
    [profileId, decoded.mediaType, decoded.bytes.length, sha256, storagePath]);
  return { sha256, replaced: previous?.storage_path };
}

/** Removes a profile's photo, returning the blob path the caller should delete on commit. */
export async function clearPhoto(tx: Queryable, profileId: string): Promise<string | undefined> {
  const { rows } = await tx.query<{ storage_path: string }>(
    'SELECT storage_path FROM profile_photos WHERE profile_id=?', [profileId]);
  if (!rows[0]) return undefined;
  await tx.query('DELETE FROM profile_photos WHERE profile_id=?', [profileId]);
  return rows[0].storage_path;
}

/**
 * Reads a photo's bytes from wherever they currently live.
 *
 * A deployment that has applied 0004 but not yet run the walk still has data URIs inside
 * the profile document, so the document is the fallback. Once the walk completes this
 * branch stops being reached and no profile read ever touches image bytes again.
 */
export async function readPhoto(
  db: Queryable,
  store: BlobStore,
  profileId: string,
): Promise<{ mediaType: string; bytes: Buffer; sha256: string } | null> {
  const { rows } = await db.query<PhotoRow>(
    'SELECT * FROM profile_photos WHERE profile_id=?', [profileId]);
  const row = rows[0];
  if (row) {
    return { mediaType: row.media_type, bytes: await store.get(row.storage_path), sha256: row.sha256 };
  }
  const legacy = await db.query<{ data: LeaderProfile }>('SELECT data FROM profiles WHERE id=?', [profileId]);
  if (!legacy.rows[0]) return null;
  const decoded = decodePhoto(parseJson<LeaderProfile>(legacy.rows[0].data).photo);
  if (!decoded) return null;
  return { ...decoded, sha256: createHash('sha256').update(decoded.bytes).digest('hex') };
}

/**
 * Copies photos still embedded in profile documents out to the blob store.
 *
 * Idempotent and resumable, in the same shape as `migrateAttachmentBytes`: each document
 * is cleared only after its bytes are on disk and its metadata row is committed, so an
 * interrupted run leaves every remaining profile exactly as it was.
 */
export async function migrateProfilePhotos(
  db: Database,
  store: BlobStore,
  options: { batchSize?: number; log?: (line: string) => void } = {},
): Promise<{ moved: number; skipped: number; alreadyExternal: number }> {
  const batchSize = options.batchSize ?? 25;
  const log = options.log ?? (() => {});
  let moved = 0;
  let skipped = 0;
  let lastId = '';

  const external = await db.query<{ n: number }>('SELECT COUNT(*) AS n FROM profile_photos');
  const alreadyExternal = Number(external.rows[0]?.n ?? 0);

  for (;;) {
    // Paged by id rather than by a "needs work" predicate, because a profile that cannot
    // be moved (an unreadable image) must not be selected again forever.
    const { rows } = await db.query<{ id: string; data: LeaderProfile }>(
      'SELECT id, data FROM profiles WHERE id > ? ORDER BY id LIMIT ?', [lastId, batchSize]);
    if (rows.length === 0) break;
    lastId = rows[rows.length - 1].id;

    for (const row of rows) {
      const data = parseJson<LeaderProfile>(row.data);
      if (!isEmbeddedPhoto(data.photo)) continue;
      try {
        await db.transaction(async tx => {
          await storePhoto(tx, store, row.id, data.photo as string);
          // The document keeps an empty photo: the URL is derived from the metadata row.
          await tx.query(
            `UPDATE profiles SET data=JSON_SET(data,'$.photo',''), updated_at=UTC_TIMESTAMP(3) WHERE id=?`,
            [row.id]);
        });
        moved++;
        log(`moved photo for ${row.id}`);
      } catch (error) {
        skipped++;
        log(`skipped ${row.id}: ${error instanceof Error ? error.message : 'unreadable image'}`);
      }
    }
  }
  return { moved, skipped, alreadyExternal };
}
