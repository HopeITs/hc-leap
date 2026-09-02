import type { LeaderProfile } from '../types';
import { apiRequest } from './apiClient';
import { getCurrentSession } from './authManager';

export async function fetchProfiles(): Promise<LeaderProfile[]> {
  const profiles: LeaderProfile[] = [];
  let offset: number | null = 0;
  do {
    const page: { profiles: LeaderProfile[]; nextOffset: number | null } = await apiRequest(`/profiles?offset=${offset}`);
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
