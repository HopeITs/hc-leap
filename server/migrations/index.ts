import type { Migration } from './types';
import { initialSchema } from './0001_initial_schema';
import { externalAttachments } from './0002_external_attachments';
import { sessionActivity } from './0003_session_activity';
import { externalPhotos } from './0004_external_photos';
import { passwordResets } from './0005_password_resets';
import { profileGroupIndex } from './0006_profile_group_index';

// Ordered registry. Append only — never edit or renumber a released migration,
// because the runner verifies the checksum of everything already applied.
export const migrations: Migration[] = [initialSchema, externalAttachments, sessionActivity, externalPhotos, passwordResets, profileGroupIndex];
