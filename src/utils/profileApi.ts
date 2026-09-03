import type { LeaderProfile } from '../types';
import { apiRequest } from './apiClient';
import { getCurrentSession } from './authManager';

export interface DirectoryPage {
  profiles: LeaderProfile[];
  nextOffset: number | null;
  offset: number;
  total: number;
  limit: number;
  summary: DirectorySummary;
}

export interface GroupCounts {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

export interface DirectorySummary {
  statusCounts: { pending: number; approved: number; rejected: number };
  roleCounts: Record<'master_admin' | 'system_admin' | 'leader' | 'trainer' | 'volunteer' | 'guest', number>;
  cities: string[];
  groups: string[];
  /**
   * Participants per group by status, keyed by group name with everyone ungrouped under
   * 'Unassigned'. Counted on the server because the administration chart describes the
   * whole programme, and computing it from the visible page made it disagree with the
   * totals printed beside it.
   */
  groupCounts: Record<string, GroupCounts>;
}

export interface DirectoryQuery {
  offset?: number;
  limit?: number;
  /** Matches name, surname, full name or username. */
  q?: string;
  city?: string;
  status?: 'Pending Approval' | 'Approved' | 'Rejected';
  role?: string;
  roleGroup?: 'admins' | 'volunteers';
  group?: string;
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

export interface IssuedPasswordReset {
  /** The single-use recovery token. The server returns it once and never stores it. */
  token: string;
  expiresAt: string;
  expiresInMinutes: number;
}

/**
 * Asks the server for a recovery token for an account (finding L-02).
 *
 * Administrator-issued rather than emailed, because no address in this system was ever
 * verified — see `server/passwordReset.ts` for the full reasoning. The caller is
 * responsible for showing the token exactly once and never persisting it.
 */
export async function issuePasswordReset(profileId: string): Promise<IssuedPasswordReset> {
  return apiRequest<IssuedPasswordReset>(`/profiles/${encodeURIComponent(profileId)}/password-reset`, {
    method: 'POST', body: {},
  });
}
