export interface Migration {
  /** Zero-padded, ordered, unique. Never reuse or renumber after release. */
  version: string;
  /** Human-readable snake_case summary of the change. */
  name: string;
  /** Executed in order. Each runs as its own statement; MySQL commits DDL implicitly. */
  statements: string[];
}
