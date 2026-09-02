import type { Database } from './database';
import type { BlobStore } from './blobStore';

interface PendingRow { id: string; content: Buffer | Uint8Array | null }

/**
 * Copies attachment bytes still held in the database out to the blob store.
 *
 * Run after migration 0002 and before any migration that drops `attachments.content`.
 * It is idempotent and resumable: rows are selected by `content IS NOT NULL`, and each
 * row is cleared only after its bytes are safely on disk, so an interrupted run leaves
 * every remaining row exactly as it was. Nothing is deleted that was not first written.
 */
export async function migrateAttachmentBytes(
  db: Database,
  store: BlobStore,
  options: { batchSize?: number; log?: (line: string) => void } = {},
): Promise<{ moved: number; alreadyExternal: number }> {
  const batchSize = options.batchSize ?? 25;
  const log = options.log ?? (() => {});
  let moved = 0;

  const external = await db.query<{ n: number }>(
    'SELECT COUNT(*) AS n FROM attachments WHERE storage_path IS NOT NULL');
  const alreadyExternal = Number(external.rows[0]?.n ?? 0);

  for (;;) {
    const { rows } = await db.query<PendingRow>(
      'SELECT id, content FROM attachments WHERE content IS NOT NULL ORDER BY id LIMIT ?', [batchSize]);
    if (rows.length === 0) break;

    for (const row of rows) {
      const body = Buffer.isBuffer(row.content) ? row.content : Buffer.from(row.content ?? []);
      // Write first, clear second. A crash between the two leaves an orphan file, which
      // is harmless; the reverse order would lose the only copy of the bytes.
      const storagePath = await store.put(row.id, body);
      await db.query('UPDATE attachments SET storage_path=?, content=NULL WHERE id=?', [storagePath, row.id]);
      moved++;
      log(`moved ${row.id} (${body.length} bytes) to ${storagePath}`);
    }
  }
  return { moved, alreadyExternal };
}

/**
 * Reads an attachment's bytes from wherever they currently live.
 *
 * Rows migrated to the blob store carry a `storage_path`; rows that predate the walk
 * still carry `content`. Supporting both means a deployment that has applied 0002 but
 * not yet run the walk keeps serving downloads instead of returning errors.
 */
export async function readAttachmentBytes(
  store: BlobStore,
  row: { storage_path?: string | null; content?: Buffer | Uint8Array | null },
): Promise<Buffer> {
  if (row.storage_path) return store.get(row.storage_path);
  if (row.content) return Buffer.isBuffer(row.content) ? row.content : Buffer.from(row.content);
  throw new Error('Attachment has neither stored bytes nor a storage path.');
}
