import type { Migration } from './types';

// Ordered registry. Append only — never edit or renumber a released migration,
// because the runner verifies the checksum of everything already applied.
export const migrations: Migration[] = [];
