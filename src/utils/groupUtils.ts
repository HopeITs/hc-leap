import { LeaderProfile } from '../types';

/**
 * Standard group format: 'G00' (G + 2 or more digits, zero-padded, e.g. G00, G01, G02, G03, G10).
 * Merges legacy 'G1' and variant names into 'G01'.
 */
export function normalizeGroupName(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Match patterns like "Group 1", "group-1", "G 1", "G-1", "g1", "G01", "1", "01", "G0", "0", "00", etc.
  const groupMatch = trimmed.match(/^(?:group[\s\-_]*)?g?[\s\-_]*(\d+)$/i);
  if (groupMatch) {
    const num = parseInt(groupMatch[1], 10);
    if (!isNaN(num)) {
      return `G${String(num).padStart(2, '0')}`;
    }
  }

  // Match G followed by digits (e.g. G1 -> G01, G01 -> G01, G10 -> G10)
  const gDigitsMatch = trimmed.match(/^G(\d+)$/i);
  if (gDigitsMatch) {
    const num = parseInt(gDigitsMatch[1], 10);
    if (!isNaN(num)) {
      return `G${String(num).padStart(2, '0')}`;
    }
  }

  // If user entered letters or custom prefix, capitalize properly
  return trimmed.toUpperCase();
}

/**
 * Sorts group names naturally (e.g., G00, G01, G02, G03... G10, G11...)
 */
export function sortGroupNames(groups: string[]): string[] {
  return [...groups].sort((a, b) => {
    const aMatch = a.match(/^G(\d+)$/i);
    const bMatch = b.match(/^G(\d+)$/i);
    if (aMatch && bMatch) {
      return parseInt(aMatch[1], 10) - parseInt(bMatch[1], 10);
    }
    return a.localeCompare(b);
  });
}

/**
 * Normalizes and deduplicates a list of group names, ensuring the G00 format
 * and merging G1 into G01.
 */
export function migrateGroupList(rawGroups: string[]): string[] {
  const normalized = rawGroups.map((g) => normalizeGroupName(g)).filter(Boolean);
  const uniqueSet = new Set<string>(['G01', 'G02', 'G03', ...normalized]);
  return sortGroupNames(Array.from(uniqueSet));
}

/**
 * Migrates a list of profiles, normalizing all group values to the G00 format.
 * (e.g. any profile with 'G1' or 'g1' is merged into 'G01').
 */
export function migrateProfilesGroups(profiles: LeaderProfile[]): {
  profiles: LeaderProfile[];
  hasChanges: boolean;
} {
  let hasChanges = false;
  const migrated = profiles.map((profile) => {
    const currentGroup = profile.group || '';
    const normalized = normalizeGroupName(currentGroup);
    if (currentGroup !== normalized) {
      hasChanges = true;
      return {
        ...profile,
        group: normalized || 'G01',
      };
    }
    return profile;
  });

  return { profiles: migrated, hasChanges };
}

/**
 * Formats group label for UI displays in Arabic or English
 */
export function formatGroupBadge(group?: string | null, isArabic: boolean = false): string {
  const norm = normalizeGroupName(group);
  if (!norm) {
    return isArabic ? 'بدون مجموعة' : 'NO GROUP';
  }
  return isArabic ? `المجموعة ${norm}` : norm;
}
