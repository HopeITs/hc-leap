import { LeaderProfile } from '../types';
import { ChessMatchResult, ChessPlayerRank, ChessRankTier } from '../types/chess';
import { notifyChessUpdate } from './chessEngine';

export const CHESS_RESULTS_STORAGE_KEY = 'leap_chess_match_results_v1';
export const CHESS_RANKS_STORAGE_KEY = 'leap_chess_player_ranks_v1';

export function getTierFromRating(rating: number): ChessRankTier {
  if (rating >= 2200) return 'LEAP Grandmaster';
  if (rating >= 2000) return 'Master Candidate';
  if (rating >= 1800) return 'Senior Strategist';
  if (rating >= 1600) return 'Tactical Leader';
  if (rating >= 1400) return 'Challenger';
  return 'Apprentice';
}

/**
 * Returns stored match results
 */
export function getStoredMatchResults(_profiles: LeaderProfile[] = []): ChessMatchResult[] {
  try {
    const raw = localStorage.getItem(CHESS_RESULTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(isRecordedMatch);
      }
    }
  } catch {}

  return [];
}

/**
 * How many practice games this browser keeps.
 *
 * The list only ever grew, so a heavy user eventually filled the storage quota and every
 * subsequent write threw — silently, because the catch below swallows it. Practice games
 * are a personal recent-history panel, not a record, so the oldest ones age out.
 */
export const MAX_PRACTICE_MATCHES = 200;

/**
 * Records a practice game — against the engine, or two people on one device.
 *
 * Online games are not stored here. They are written by the server as part of the game
 * itself and read back from `/program/chess/results`, which is what makes the standings
 * the same for everyone. See ChessGameLounge, which routes only non-online modes here.
 */
export function addMatchResult(result: ChessMatchResult) {
  try {
    const existing = getStoredMatchResults();
    const updated = [result, ...existing].slice(0, MAX_PRACTICE_MATCHES);
    localStorage.setItem(CHESS_RESULTS_STORAGE_KEY, JSON.stringify(updated));
    notifyChessUpdate('room');
    return updated;
  } catch {
    return [];
  }
}

/**
 * Clears this browser's practice games without inventing replacements.
 *
 * Scoped to practice deliberately: the programme's online record lives on the server and
 * is not one participant's to erase from a results screen.
 */
export function clearPracticeMatches() {
  try {
    const initial: ChessMatchResult[] = [];
    localStorage.setItem(CHESS_RESULTS_STORAGE_KEY, JSON.stringify(initial));
    notifyChessUpdate('room');
    return initial;
  } catch {
    return [];
  }
}

/**
 * Builds the standings from a set of finished games.
 *
 * Seeded from the *matches*, not from the profile list. The client holds one page of the
 * directory now, so seeding from profiles ranked only whoever happened to be on that
 * page: the table changed as an administrator paged through the roster, and a player on
 * page three was simply absent from the standings. Every competitor named in a match is
 * ranked; `profiles` only enriches a row with a photo, city and role when that person
 * happens to be loaded.
 *
 * Someone who has never played is therefore not listed. That is what a leaderboard is,
 * and it is the only definition that stays the same for every viewer.
 */
export function computePlayerRanks(
  profiles: LeaderProfile[],
  matchResults?: ChessMatchResult[]
): ChessPlayerRank[] {
  const matches = matchResults || getStoredMatchResults(profiles);

  // Base map of stats per competitor
  const statsMap: Record<
    string,
    {
      profile: Partial<LeaderProfile> & { id: string };
      rating: number;
      wins: number;
      losses: number;
      draws: number;
      totalGames: number;
      streak: number;
      lastPlayedDate: string;
    }
  > = {};

  // A provisional baseline is not an achievement; all results start at zero.
  const byId = new Map(profiles.map(profile => [profile.id, profile]));
  const ensure = (id: string, fallbackName?: string) => {
    const existing = statsMap[id];
    if (existing) {
      // A profile that loaded after the entry was created still gets to enrich it.
      const loaded = byId.get(id);
      if (loaded) existing.profile = loaded;
      return existing;
    }
    const loaded = byId.get(id);
    return statsMap[id] = {
      profile: loaded ?? { id, fullName: fallbackName || 'Participant' },
      rating: 1200, wins: 0, losses: 0, draws: 0, totalGames: 0, streak: 0, lastPlayedDate: '',
    };
  };

  // Apply actual recorded matches
  const unique = new Map(matches.filter(isRecordedMatch).map(match => [match.id,match]));
  [...unique.values()].sort((a,b)=>a.date.localeCompare(b.date)).forEach((m) => {
    const wId = m.whitePlayer?.id;
    const bId = m.blackPlayer?.id;

    if (wId) {
      ensure(wId, m.whitePlayer?.name);
      statsMap[wId].totalGames += 1;
      statsMap[wId].lastPlayedDate = m.date;
      if (m.winner === 'w') {
        statsMap[wId].wins += 1;
        statsMap[wId].rating += 16;
        statsMap[wId].streak = statsMap[wId].streak > 0 ? statsMap[wId].streak + 1 : 1;
      } else if (m.winner === 'b') {
        statsMap[wId].losses += 1;
        statsMap[wId].rating = Math.max(1000, statsMap[wId].rating - 14);
        statsMap[wId].streak = statsMap[wId].streak < 0 ? statsMap[wId].streak - 1 : -1;
      } else {
        statsMap[wId].draws += 1;
        statsMap[wId].streak = 0;
        statsMap[wId].rating += 2;
      }
    }

    if (bId) {
      ensure(bId, m.blackPlayer?.name);
      statsMap[bId].totalGames += 1;
      statsMap[bId].lastPlayedDate = m.date;
      if (m.winner === 'b') {
        statsMap[bId].wins += 1;
        statsMap[bId].rating += 16;
        statsMap[bId].streak = statsMap[bId].streak > 0 ? statsMap[bId].streak + 1 : 1;
      } else if (m.winner === 'w') {
        statsMap[bId].losses += 1;
        statsMap[bId].rating = Math.max(1000, statsMap[bId].rating - 14);
        statsMap[bId].streak = statsMap[bId].streak < 0 ? statsMap[bId].streak - 1 : -1;
      } else {
        statsMap[bId].draws += 1;
        statsMap[bId].streak = 0;
        statsMap[bId].rating += 2;
      }
    }
  });

  // Convert to array and sort by rating descending
  const list = Object.values(statsMap).map((entry) => {
    const winRate = entry.totalGames > 0 ? Math.round((entry.wins / entry.totalGames) * 100) : 0;
    return {
      rank: 0,
      profileId: entry.profile.id,
      name: entry.profile.fullName || 'Participant',
      role: entry.profile.role,
      city: entry.profile.city || '',
      photo: entry.profile.photo,
      gender: entry.profile.gender,
      rating: Math.round(entry.rating),
      tier: getTierFromRating(entry.rating),
      wins: entry.wins,
      losses: entry.losses,
      draws: entry.draws,
      totalGames: entry.totalGames,
      winRate,
      streak: entry.streak,
      lastPlayedDate: entry.lastPlayedDate,
    };
  });

  list.sort((a, b) => {
    if (b.rating !== a.rating) return b.rating - a.rating;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.winRate - a.winRate;
  });

  // Assign 1-indexed ranks
  return list.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

function isRecordedMatch(value: unknown): value is ChessMatchResult {
  if (!value || typeof value !== 'object') return false;
  const match = value as Partial<ChessMatchResult>;
  return typeof match.id === 'string' && !match.id.startsWith('match-seed-') &&
    typeof match.date === 'string' && Number.isFinite(Date.parse(match.date)) &&
    ['w','b','draw'].includes(match.winner ?? '') && Array.isArray(match.history) &&
    typeof match.whitePlayer?.id === 'string' && typeof match.blackPlayer?.id === 'string';
}
