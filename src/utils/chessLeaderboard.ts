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
  const p2 = profiles[1] || profiles[0];
  const p3 = profiles[2] || profiles[0];
  const p4 = profiles[3] || profiles[1] || profiles[0];

  const now = Date.now();

  return [
    {
      id: 'match-seed-1',
      whitePlayer: {
        id: p1.id,
        name: p1.fullName || 'Leader 1',
        role: p1.role,
        city: p1.city,
        photo: p1.photo,
        gender: p1.gender,
      },
      blackPlayer: {
        id: p2.id,
        name: p2.fullName || 'Leader 2',
        role: p2.role,
        city: p2.city,
        photo: p2.photo,
        gender: p2.gender,
      },
      winner: 'w',
      winnerPlayerName: p1.fullName || 'Leader 1',
      resultScore: '1-0',
      endReason: 'checkmate',
      reasonText: 'Checkmate on f7 with Queen & Bishop battery',
      timeControl: '10m',
      movesCount: 34,
      history: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd4', 'exd4', 'O-O', 'Nxe4', 'Re1', 'd5', 'Bxd5', 'Qxd5', 'Nc3', 'Qa5', 'Nxe4', 'Be6', 'Neg5', 'O-O-O', 'Nxe6', 'fxe6', 'Rxe6', 'Bd6', 'Bg5', 'Rde8', 'Qe2', 'Kd7', 'Re1', 'Qxe1+', 'Qxe1', 'Rxe6', 'Qd2', 'Rhe8'],
      date: new Date(now - 3600000 * 2).toISOString(),
      mode: 'pass-and-play',
    },
    {
      id: 'match-seed-2',
      whitePlayer: {
        id: p3.id,
        name: p3.fullName || 'Leader 3',
        role: p3.role,
        city: p3.city,
        photo: p3.photo,
        gender: p3.gender,
      },
      blackPlayer: {
        id: p4.id,
        name: p4.fullName || 'Leader 4',
        role: p4.role,
        city: p4.city,
        photo: p4.photo,
        gender: p4.gender,
      },
      winner: 'b',
      winnerPlayerName: p4.fullName || 'Leader 4',
      resultScore: '0-1',
      endReason: 'resignation',
      reasonText: 'White resigned after Knight fork',
      timeControl: '5m',
      movesCount: 26,
      history: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'e6', 'e3', 'Nbd7', 'Bd3', 'dxc4', 'Bxc4', 'b5', 'Bd3', 'a6', 'e4', 'c5', 'd5', 'c4', 'Bc2', 'Qc7', 'O-O', 'Bb7', 'dxe6', 'fxe6'],
      date: new Date(now - 86400000 * 1).toISOString(),
      mode: 'invite-online',
    },
    {
      id: 'match-seed-3',
      whitePlayer: {
        id: p2.id,
        name: p2.fullName || 'Leader 2',
        role: p2.role,
        city: p2.city,
        photo: p2.photo,
        gender: p2.gender,
      },
      blackPlayer: {
        id: 'ai-master',
        name: 'LEAP Master Bot 👑',
        role: 'AI Grandmaster',
        city: 'Virtual',
        isAI: true,
        aiDifficulty: 'hard',
      },
      winner: 'draw',
      winnerPlayerName: undefined,
      resultScore: '1/2-1/2',
      endReason: 'stalemate',
      reasonText: 'Draw by Stalemate in King & Pawn endgame',
      timeControl: '5m',
      movesCount: 48,
      history: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3', 'Be7', 'Qd2', 'O-O', 'O-O-O', 'Nbd7', 'g4', 'b5', 'g5', 'b4', 'Ne2', 'Ne8', 'f4', 'a5', 'f5', 'a4', 'Nbd4', 'exd4', 'Nxd4', 'b3', 'Kb1', 'bxc2+', 'Nxc2', 'Bb3', 'axb3', 'axb3', 'Na3', 'Ne5', 'h4', 'd5', 'exd5', 'Bxa3', 'bxa3', 'Rxa3', 'Bc5', 'Ra2', 'Qc3', 'Qa8'],
      date: new Date(now - 86400000 * 2).toISOString(),
      mode: 'ai',
    },
    {
      id: 'match-seed-4',
      whitePlayer: {
        id: p1.id,
        name: p1.fullName || 'Leader 1',
        role: p1.role,
        city: p1.city,
        photo: p1.photo,
        gender: p1.gender,
      },
      blackPlayer: {
        id: p3.id,
        name: p3.fullName || 'Leader 3',
        role: p3.role,
        city: p3.city,
        photo: p3.photo,
        gender: p3.gender,
      },
      winner: 'w',
      winnerPlayerName: p1.fullName || 'Leader 1',
      resultScore: '1-0',
      endReason: 'timeout',
      reasonText: 'Black flagged in blitz time scramble',
      timeControl: '3m',
      movesCount: 42,
      history: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5', 'a3', 'Bxc3+', 'bxc3', 'Ne7', 'Qg4', 'cxd4', 'Qxg7', 'Rg8', 'Qxh7', 'Qc7', 'Ne2', 'Nbc6', 'f4', 'Bd7', 'Qd3', 'dxc3', 'Nxc3', 'a6', 'Rb1', 'Rc8', 'Bd2', 'Na5', 'Qh7', 'Nc4', 'Bxc4', 'Qxc4', 'g3', 'b5', 'Rb4', 'Qc5', 'Qd3', 'Nf5', 'Ke2', 'Ke7'],
      date: new Date(now - 86400000 * 3).toISOString(),
      mode: 'invite-online',
    },
  ];
}
