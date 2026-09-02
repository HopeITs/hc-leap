import type { Migration } from './types';
import { initialSchema } from './0001_initial_schema';
import { externalAttachments } from './0002_external_attachments';

// Ordered registry. Append only — never edit or renumber a released migration,
// because the runner verifies the checksum of everything already applied.
export const migrations: Migration[] = [initialSchema, externalAttachments];
