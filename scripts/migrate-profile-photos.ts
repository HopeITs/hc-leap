import 'dotenv/config';
import { openDatabase } from '../server/database';
import { resolveStorageDir, createBlobStore } from '../server/blobStore';
import { migrateProfilePhotos } from '../server/photoStorage';

// Run after `npm run db:migrate` applies 0004. Walks any photo still embedded in a
// profile document out to the blob store. Safe to re-run: idempotent and resumable, and
// a document is only cleared once its bytes are committed to disk. Profiles whose image
// cannot be decoded are reported and left untouched rather than silently dropped.
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required.');
const store = createBlobStore(resolveStorageDir(process.env.LEAP_STORAGE_DIR));
const db = await openDatabase({ url });
try {
  const result = await migrateProfilePhotos(db, store, { log: line => console.log(line) });
  console.log(JSON.stringify({ event: 'profile_photos_migrated', ...result }));
  if (result.skipped > 0) {
    console.error(`${result.skipped} profile photo(s) could not be moved. They still render from the document; re-run after fixing them.`);
  }
} finally {
  await db.close();
}
