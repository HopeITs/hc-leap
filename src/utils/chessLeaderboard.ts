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
export function getStoredMatchResults(profiles: LeaderProfile[] = []): ChessMatchResult[] {
  try {
    const raw = localStorage.getItem(CHESS_RESULTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}

  // Generate initial seed results from loaded leader profiles
  const initial = generateSeedMatchResults(profiles);
  try {
    localStorage.setItem(CHESS_RESULTS_STORAGE_KEY, JSON.stringify(initial));
  } catch {}
  return initial;
}

/**
 * Adds a new match result and updates stored data
 */
export function addMatchResult(result: ChessMatchResult) {
  try {
    const existing = getStoredMatchResults();
    const updated = [result, ...existing];
    localStorage.setItem(CHESS_RESULTS_STORAGE_KEY, JSON.stringify(updated));
    notifyChessUpdate('room');
    return updated;
  } catch {
    return [];
  }
}

/**
 * Clears match results back to seed
 */
export function resetMatchResults(profiles: LeaderProfile[] = []) {
  try {
    const initial = generateSeedMatchResults(profiles);
    localStorage.setItem(CHESS_RESULTS_STORAGE_KEY, JSON.stringify(initial));
    notifyChessUpdate('room');
    return initial;
  } catch {
    return [];
  }
}

/**
 * Compute ranks and leaderboard for all profiles
 */
export function computePlayerRanks(
  profiles: LeaderProfile[],
  matchResults?: ChessMatchResult[]
): ChessPlayerRank[] {
  const matches = matchResults || getStoredMatchResults(profiles);

  // Base map of stats per profile
  const statsMap: Record<
    string,
    {
      profile: LeaderProfile;
      rating: number;
      wins: number;
      losses: number;
      draws: number;
      totalGames: number;
      streak: number;
      lastPlayedDate: string;
    }
  > = {};

  // Seed baseline stats for each profile with realistic leadership Elo ratings
  profiles.forEach((p, idx) => {
    // Generate deterministic baseline rating around 1400 - 2350
    const hash = (p.id + p.fullName).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const baseElo = 1350 + (hash % 900);
    const seedWins = 5 + (hash % 18);
    const seedLosses = 2 + (hash % 8);
    const seedDraws = hash % 4;

    statsMap[p.id] = {
      profile: p,
      rating: baseElo,
      wins: seedWins,
      losses: seedLosses,
      draws: seedDraws,
      totalGames: seedWins + seedLosses + seedDraws,
      streak: (hash % 5) - 1,
      lastPlayedDate: new Date(Date.now() - (hash % 14) * 86400000).toISOString(),
    };
  });

  // Apply actual recorded matches
  matches.forEach((m) => {
    const wId = m.whitePlayer?.id;
    const bId = m.blackPlayer?.id;

    if (wId && statsMap[wId]) {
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
        statsMap[wId].rating += 2;
      }
    }

    if (bId && statsMap[bId]) {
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
      name: entry.profile.fullName || 'Leader',
      role: entry.profile.role,
      city: entry.profile.city || 'Aleppo',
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

/**
 * Generates initial match results showcasing realistic gameplay between cohort leaders
 */
function generateSeedMatchResults(profiles: LeaderProfile[]): ChessMatchResult[] {
  if (!profiles || profiles.length === 0) {
    return [];
  }

  const p1 = profiles[0];
  const now = Date.now();

  return [
    {
      id: 'match-seed-1',
      whitePlayer: {
        id: p1.id,
        name: p1.fullName || 'HCCT (Aleppo)',
        role: p1.role,
        city: p1.city,
        photo: p1.photo,
        gender: p1.gender,
      },
      blackPlayer: {
        id: 'ai-master',
        name: 'LEAP Master Bot 👑',
        role: 'AI Grandmaster',
        city: 'Virtual',
        isAI: true,
        aiDifficulty: 'hard',
      },
      winner: 'w',
      winnerPlayerName: p1.fullName || 'HCCT (Aleppo)',
      resultScore: '1-0',
      endReason: 'checkmate',
      reasonText: 'Checkmate with tactical Queen & Rook infiltration',
      timeControl: '10m',
      movesCount: 32,
      history: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd4', 'exd4', 'O-O', 'Nxe4', 'Re1', 'd5', 'Bxd5', 'Qxd5', 'Nc3', 'Qa5', 'Nxe4', 'Be6', 'Neg5', 'O-O-O', 'Nxe6', 'fxe6', 'Rxe6', 'Bd6', 'Bg5', 'Rde8', 'Qe2', 'Kd7', 'Re1', 'Qxe1+', 'Qxe1', 'Rxe6', 'Qd2', 'Rhe8'],
      date: new Date(now - 3600000 * 2).toISOString(),
      mode: 'ai',
    },
  ];
}
