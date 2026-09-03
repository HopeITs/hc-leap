import type { Migration } from './types';

/**
 * Moves profile photos out of the profile document.
 *
 * A photo was a base64 data URI stored inside `profiles.data`, which made every read of
 * a profile a read of its image. The directory endpoint felt this hardest: it selects a
 * page of profiles, JSON-parses each complete document, and emits twelve allowlisted
 * fields per row — so a response measured in kilobytes was costing megabytes of I/O,
 * buffer pool and parse time. Base64 also inflates the bytes by a third before InnoDB
 * ever sees them, and the whole lot landed in every backup.
 *
 * Bytes now live on the blob store beside the PDF attachments; this table holds only the
 * metadata needed to serve and cache them. `sha256` doubles as the cache validator, so a
 * photo URL changes when and only when the image does — which is what lets the response
 * carry a long max-age instead of revalidating on every directory render.
 *
 * As with 0002, the old data is not destroyed here. `profiles.data.photo` still holds
 * the data URI until `npm run db:migrate:photos` walks it out, and the read path falls
 * back to the document for any row the walk has not reached. Nothing is cleared before
 * its bytes are on disk.
 */
export const externalPhotos: Migration = {
  version: '0004',
  supersededChecksums: ['e66e69be23e5fcd4a504c6f4af5c05b1e8bcdfcc97bb4ed7747cd0a41109c788'],
  name: 'external_photos',
  statements: [
    `CREATE TABLE IF NOT EXISTS profile_photos (
       profile_id   CHAR(36)     NOT NULL,
       media_type   VARCHAR(40)  NOT NULL,
       size_bytes   INT UNSIGNED NOT NULL,
       sha256       CHAR(64)     NOT NULL,
       storage_path VARCHAR(255) NOT NULL,
       updated_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
       PRIMARY KEY (profile_id),
       CONSTRAINT profile_photos_profile_fk FOREIGN KEY (profile_id)
         REFERENCES profiles(id) ON DELETE CASCADE
     ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    // The directory pages with ORDER BY p.id LIMIT ? OFFSET ? and filters on the account
    // row. Deep pagination was walking the join to discard everything before the offset;
    // this covers the ordering and the scope predicate together.
    `CREATE INDEX accounts_directory_idx ON accounts (status, city, id)`,
  ],
};
