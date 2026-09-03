import type { Migration } from './types';

/**
 * Indexes the participant's group (finding L-04).
 *
 * `profiles.data` is a JSON column carrying the whole profile document, and the group
 * lives inside it. The directory reached in with
 * `JSON_UNQUOTE(JSON_EXTRACT(p.data,'$.group'))` in three places on every request — the
 * group filter, the DISTINCT that builds the filter options, and the GROUP BY behind the
 * administration chart. None of them could use an index, because there was nothing to
 * index: each was a full scan that deserialised every profile document in the table.
 *
 * The answers were always correct. That is what made it invisible — at two hundred
 * profiles nobody would notice, and the directory is the first page every participant
 * loads, so it is also the first thing that falls over at ten thousand.
 *
 * A STORED generated column rather than a real column the application writes: a column
 * the save path has to remember to update is a column that eventually disagrees with the
 * document it describes, and this project already keeps `accounts.name`/`surname`/`city`
 * in step by hand. The database derives this one, so it cannot drift.
 *
 * `LEFT(..., 255)` bounds the value. The API caps a group at 40 characters, so truncation
 * never happens in practice — but a generated column that overflows its type raises an
 * error under STRICT_ALL_TABLES, and that error would surface as a profile that cannot be
 * saved. A read optimisation must not be able to block a write.
 */
export const profileGroupIndex: Migration = {
  version: '0006',
  name: 'profile_group_index',
  statements: [
    `ALTER TABLE profiles ADD COLUMN group_name VARCHAR(255)
       GENERATED ALWAYS AS (LEFT(JSON_UNQUOTE(JSON_EXTRACT(data, '$.group')), 255)) STORED`,
    'CREATE INDEX profiles_group_idx ON profiles(group_name)',
  ],
};
