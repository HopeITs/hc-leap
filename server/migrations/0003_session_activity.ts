import type { Migration } from './types';

/**
 * Adds idle tracking to sessions.
 *
 * Sessions previously had only an absolute 8-hour expiry, so a token stolen in the first
 * minute stayed valid for the rest of the day regardless of whether the real user was
 * still around. `last_seen_at` lets an idle session expire early while the absolute cap
 * still applies. Existing rows inherit their creation time, which is the most
 * conservative reading: they are treated as idle since they were issued.
 */
export const sessionActivity: Migration = {
  version: '0003',
  name: 'session_activity',
  statements: [
    'ALTER TABLE sessions ADD COLUMN last_seen_at DATETIME(3) NULL AFTER created_at',
    'UPDATE sessions SET last_seen_at = created_at WHERE last_seen_at IS NULL',
    'CREATE INDEX sessions_last_seen_idx ON sessions(last_seen_at)',
  ],
};
