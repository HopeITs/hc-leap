import type { LeaderProfile } from '../types';
import { apiRequest } from './apiClient';
import { getCurrentSession } from './authManager';

export interface DirectoryPage {
  profiles: LeaderProfile[];
  nextOffset: number | null;
  total: number;
  limit: number;
}

export interface DirectoryQuery {
  offset?: number;
  limit?: number;
  /** Matches name, surname, full name or username. */
  q?: string;
  city?: string;
  status?: 'Pending Approval' | 'Approved' | 'Rejected';
  role?: string;
}

/** Fetches one page of the directory, filtered and searched on the server. */
export async function fetchProfilePage(query: DirectoryQuery = {}): Promise<DirectoryPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const suffix = params.toString();
  return apiRequest<DirectoryPage>(`/profiles${suffix ? `?${suffix}` : ''}`);
}

/**
 * Ceiling on a whole-directory load.
 *
 * The interface still holds the directory in memory and filters it locally, which is
 * only sound while the programme fits in a browser. Rather than let that fail as a
 * mystery — a stalled page, or a 429 from the endpoint's own rate limit part-way through
 * the walk — the walk stops here and says so, and `fetchProfilePage` is the supported way
 * to go past it. Ten pages of 500 covers every plausible size of this programme with an
 * order of magnitude to spare.
 */
export const DIRECTORY_LOAD_LIMIT = 5000;

export class DirectoryTooLargeError extends Error {
  constructor(public readonly total: number) {
    super(`This programme has ${total} participants, more than this view can load at once (${DIRECTORY_LOAD_LIMIT}). Use search and filters to narrow the list.`);
    this.name = 'DirectoryTooLargeError';
  }
}

/** Loads the directory in full, up to DIRECTORY_LOAD_LIMIT. */
export async function fetchProfiles(): Promise<LeaderProfile[]> {
  const profiles: LeaderProfile[] = [];
  let offset: number | null = 0;
  do {
    const page: DirectoryPage = await fetchProfilePage({ offset });
    if (page.total > DIRECTORY_LOAD_LIMIT) throw new DirectoryTooLargeError(page.total);
    profiles.push(...page.profiles);
    offset = page.nextOffset;
  } while (offset !== null);
  return profiles;
}
/** Fetches one profile. Used to refresh a single record after changing it. */
export async function fetchProfile(id: string): Promise<LeaderProfile> {
  const result = await apiRequest<{ profile: LeaderProfile }>(`/profiles/${encodeURIComponent(id)}`);
  return result.profile;
}

export async function saveProfile(previous: LeaderProfile, next: LeaderProfile): Promise<LeaderProfile> {
  const ignored = new Set(['id', 'revision', 'role', 'status', 'email', 'fullName', 'createdAt', 'updatedAt', 'completionPercentage']);
  if (!getCurrentSession()?.isAdmin) for (const field of ['city','group','cohort','assignedCenter','assignedProfileIds','assessments','personalLeadershipEvaluation','privateAdminNotes','performanceMetrics','leaderOfTheMonthBadges','isCurrentLeaderOfTheMonth']) ignored.add(field);
  const changes = Object.fromEntries(Object.entries(next).filter(([key, value]) => !ignored.has(key) && JSON.stringify(value) !== JSON.stringify(previous[key as keyof LeaderProfile])));
  if (!Object.keys(changes).length) return previous;
  const result = await apiRequest<{ profile: LeaderProfile }>(`/profiles/${encodeURIComponent(previous.id)}`, { method: 'PATCH', body: { revision: previous.revision, changes } });
  return result.profile;
}
