import { useCallback, useMemo, useRef, useState } from 'react';

import type { LeaderProfile } from '../types';
import {
  fetchProfile,
  fetchProfilePage,
  type DirectoryPage,
  type DirectoryQuery,
  type DirectorySummary,
} from './profileApi';

const EMPTY_SUMMARY: DirectorySummary = {
  statusCounts: { pending: 0, approved: 0, rejected: 0 },
  roleCounts: { master_admin: 0, system_admin: 0, leader: 0, trainer: 0, volunteer: 0, guest: 0 },
  cities: [],
  groups: [],
  groupCounts: {},
};

const EMPTY_PAGE: DirectoryPage = {
  profiles: [],
  nextOffset: null,
  offset: 0,
  total: 0,
  limit: 24,
  summary: EMPTY_SUMMARY,
};

const RETAINED_PROFILE_LIMIT = 32;

function retainProfile(current: LeaderProfile[], profile: LeaderProfile): LeaderProfile[] {
  return [profile, ...current.filter(entry => entry.id !== profile.id)].slice(0, RETAINED_PROFILE_LIMIT);
}

export interface ProfileDirectoryController {
  page: DirectoryPage;
  profiles: LeaderProfile[];
  loading: boolean;
  error: string | null;
  loadPage(query?: DirectoryQuery): Promise<DirectoryPage>;
  refreshPage(): Promise<DirectoryPage>;
  ensureProfile(id: string): Promise<LeaderProfile>;
  replaceProfile(profile: LeaderProfile): void;
  clear(): void;
}

/**
 * Keeps the visible page separate from a small cache of profiles needed by the active
 * route. Paging through the directory therefore has a fixed memory ceiling instead of
 * quietly rebuilding the old whole-roster array in another form.
 */
export function useProfileDirectory(): ProfileDirectoryController {
  const [page, setPage] = useState<DirectoryPage>(EMPTY_PAGE);
  const [retainedProfiles, setRetainedProfiles] = useState<LeaderProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestSequence = useRef(0);
  const profileGeneration = useRef(0);
  const currentQuery = useRef<DirectoryQuery>({ limit: 24 });
  const profileSnapshot = useRef<LeaderProfile[]>([]);
  const profileRequests = useRef(new Map<string, Promise<LeaderProfile>>());

  const profiles = useMemo(() => {
    const byId = new Map(retainedProfiles.map(profile => [profile.id, profile]));
    for (const profile of page.profiles) if (!byId.has(profile.id)) byId.set(profile.id, profile);
    return [...byId.values()];
  }, [page.profiles, retainedProfiles]);
  profileSnapshot.current = profiles;

  const loadPage = useCallback(async (query: DirectoryQuery = {}) => {
    const requestId = ++requestSequence.current;
    const normalizedQuery = { limit: 24, ...query };
    currentQuery.current = normalizedQuery;
    setLoading(true);
    setError(null);
    try {
      const next = await fetchProfilePage(normalizedQuery);
      // Search typing can resolve out of order. Only the latest request may replace the
      // visible page, otherwise an older result flashes back over the user's new query.
      if (requestId === requestSequence.current) setPage(next);
      return next;
    } catch (reason) {
      if (requestId === requestSequence.current) {
        setError(reason instanceof Error ? reason.message : 'The directory could not be loaded.');
      }
      throw reason;
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, []);

  const refreshPage = useCallback(() => loadPage(currentQuery.current), [loadPage]);

  const ensureProfile = useCallback(async (id: string) => {
    const existing = profileSnapshot.current.find(profile => profile.id === id);
    if (existing) return existing;
    const pending = profileRequests.current.get(id);
    if (pending) return pending;
    const generation = profileGeneration.current;
    const request = fetchProfile(id).then(profile => {
      if (generation === profileGeneration.current) {
        setRetainedProfiles(current => retainProfile(current, profile));
      }
      return profile;
    }).finally(() => profileRequests.current.delete(id));
    profileRequests.current.set(id, request);
    return request;
  }, []);

  const replaceProfile = useCallback((profile: LeaderProfile) => {
    setRetainedProfiles(current => retainProfile(current, profile));
    setPage(current => ({
      ...current,
      profiles: current.profiles.map(entry => entry.id === profile.id ? profile : entry),
    }));
  }, []);

  const clear = useCallback(() => {
    requestSequence.current += 1;
    profileGeneration.current += 1;
    profileRequests.current.clear();
    currentQuery.current = { limit: 24 };
    setPage(EMPTY_PAGE);
    setRetainedProfiles([]);
    setLoading(false);
    setError(null);
  }, []);

  return { page, profiles, loading, error, loadPage, refreshPage, ensureProfile, replaceProfile, clear };
}
