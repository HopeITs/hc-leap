export interface Migration {
  /** Zero-padded, ordered, unique. Never reuse or renumber after release. */
  version: string;
  /** Human-readable snake_case summary of the change. */
  name: string;
  /** Executed in order. Each runs as its own statement; MySQL commits DDL implicitly. */
  statements: string[];
  /**
   * Checksums this migration is known to have had before, and which a database is
   * allowed to still carry.
   *
   * The checksum guard exists to catch an applied migration being edited, because a
   * database that ran the old text and a database that runs the new one end up with
   * different schemas and nothing says so. That is the right default and it stays.
   *
   * It cannot be the whole rule, though, because a migration can be *wrong* — not
   * "improvable", but unable to execute at all on a supported engine. `0001` was:
   * `DEFAULT UTC_TIMESTAMP(3)` is accepted by MariaDB, which permits an arbitrary
   * expression as a column default, and rejected outright by MySQL, which allows only
   * `CURRENT_TIMESTAMP`. Every MariaDB deployment was fine and no MySQL deployment
   * could create the first table. Expressing that as a new migration is impossible:
   * a fresh MySQL database fails on `0001` and never reaches one.
   *
   * So the correction is made in place and the old checksum recorded here. Listing it
   * is a deliberate, reviewable act — the guard still fires for any edit nobody
   * declared. A superseded checksum must only ever be used where the old and new
   * statements leave an existing database in the same state, which is the case here:
   * with `time_zone='+00:00'` on every connection, which `openDatabase` and the
   * migration runner both set, `CURRENT_TIMESTAMP(3)` and `UTC_TIMESTAMP(3)` are the
   * same instant, so a database created either way is identical in behaviour.
   */
  supersededChecksums?: readonly string[];
}
