import type { Migration } from './types';

/**
 * Moves attachment bytes out of the database and onto the blob store.
 *
 * Storing 5 MB PDFs as MEDIUMBLOB rows bloats every backup, pollutes the InnoDB buffer
 * pool with data no query ever filters on, and holds a pool connection for the duration
 * of each download. The row keeps the metadata; the bytes live on disk.
 *
 * The column is added here but the old one is NOT dropped in the same migration. Rows
 * still holding bytes must be walked out to disk first — see `migrateAttachmentBytes` in
 * server/attachmentStorage.ts, which the release procedure runs between 0002 and 0003.
 * Dropping the column in one step would destroy any data the walk had not yet copied.
 */
export const externalAttachments: Migration = {
  version: '0002',
  name: 'external_attachments',
  statements: [
    `ALTER TABLE attachments
       ADD COLUMN storage_path VARCHAR(255) NULL AFTER sha256`,
    // content becomes nullable so a migrated row can release its bytes before the
    // column is dropped, and so new inserts never supply it.
    `ALTER TABLE attachments
       MODIFY COLUMN content MEDIUMBLOB NULL`,
  ],
};
