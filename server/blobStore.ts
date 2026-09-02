import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';

/**
 * Directory segments that indicate a web server document root. Writing uploads into one
 * publishes them: finding C-06 established that this project sits inside the Apache
 * document root, where every file was readable over the network. The store refuses to be
 * pointed at such a directory rather than trusting the deployment to be configured well.
 */
const WEB_ROOT_SEGMENTS = ['htdocs', 'www', 'public_html', 'wwwroot', 'public', 'web', 'httpdocs'];

/**
 * Validates LEAP_STORAGE_DIR and returns it resolved.
 *
 * This is deliberately fail-closed. An unset or unsafe value throws at startup rather
 * than silently defaulting, because every default that would be convenient here is also
 * inside the repository, and the repository is inside the document root.
 */
export function resolveStorageDir(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (!value) {
    throw new Error('LEAP_STORAGE_DIR is required. Point it at a directory outside the web document root.');
  }
  if (!path.isAbsolute(value)) {
    throw new Error('LEAP_STORAGE_DIR must be an absolute path; a relative path resolves inside the project.');
  }
  const resolved = path.resolve(value);
  const segments = resolved.split(/[\\/]+/).filter(Boolean).map(segment => segment.toLowerCase());
  const offending = segments.find(segment => WEB_ROOT_SEGMENTS.includes(segment));
  if (offending) {
    throw new Error(
      `LEAP_STORAGE_DIR must not sit inside a web document root (found "${offending}" in the path). ` +
      'Uploaded files there are served to anyone who can reach the web server.');
  }
  const project = path.resolve(process.cwd());
  if (resolved === project || resolved.startsWith(project + path.sep)) {
    throw new Error('LEAP_STORAGE_DIR must not sit inside the project directory.');
  }
  return resolved;
}

export interface BlobStore {
  /** Writes a blob and returns the relative path to record in the database. */
  put(id: string, body: Buffer): Promise<string>;
  get(storagePath: string): Promise<Buffer>;
  /** Removes a blob. Removing something already gone is not an error. */
  remove(storagePath: string): Promise<void>;
}

/**
 * Joins a caller-supplied relative path onto the root and refuses anything that escapes
 * it. The stored paths come from our own `put`, but they travel through the database, so
 * they are treated as untrusted input on the way back in.
 */
function safeJoin(root: string, storagePath: string): string {
  if (typeof storagePath !== 'string' || !storagePath || path.isAbsolute(storagePath)) {
    throw new Error('Invalid blob path.');
  }
  const resolved = path.resolve(root, storagePath);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error('Blob path resolves outside the storage directory.');
  }
  return resolved;
}

export function createBlobStore(storageDir: string): BlobStore {
  const root = path.resolve(storageDir);
  return {
    async put(id, body) {
      // Sharded by the first two characters of the id: a single directory holding tens of
      // thousands of files is slow to enumerate on every filesystem worth supporting.
      const shard = id.replace(/[^0-9a-f]/gi, '').slice(0, 2).toLowerCase().padEnd(2, '0');
      const relative = path.posix.join(shard, `${id}.bin`);
      const target = safeJoin(root, relative);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, body);
      return relative;
    },
    async get(storagePath) {
      return readFile(safeJoin(root, storagePath));
    },
    async remove(storagePath) {
      await rm(safeJoin(root, storagePath), { force: true });
    },
  };
}
