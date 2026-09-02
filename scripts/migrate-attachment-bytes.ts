import 'dotenv/config';
import { openDatabase } from '../server/database';
import { resolveStorageDir, createBlobStore } from '../server/blobStore';
import { migrateAttachmentBytes } from '../server/attachmentStorage';

// Run after `npm run db:migrate` applies 0002, and before any migration drops
// attachments.content. Safe to re-run: it is idempotent and resumable.
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required.');
const store = createBlobStore(resolveStorageDir(process.env.LEAP_STORAGE_DIR));
const db = await openDatabase({ url });
try {
  const result = await migrateAttachmentBytes(db, store, { log: line => console.log(line) });
  console.log(JSON.stringify({ event: 'attachment_bytes_migrated', ...result }));
} finally {
  await db.close();
}
