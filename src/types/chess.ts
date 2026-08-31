export type ChessGameMode = 'ai' | 'pass-and-play' | 'invite-online';
export type ChessAIDifficulty = 'easy' | 'medium' | 'hard';
export type ChessPieceColor = 'w' | 'b';
export type ChessTimeControl = 'none' | '1m' | '3m' | '5m' | '10m';

export interface ChessPlayerInfo {
  id: string;
  name: string;
  role?: string;
  city?: string;
  photo?: string;
  gender?: 'Male' | 'Female' | string;
  isAI?: boolean;
  aiDifficulty?: ChessAIDifficulty;
}

export interface ChessGameInvitation {
  id: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string;
  senderRole?: string;
  senderCity?: string;
  senderGender?: string;
  
  targetId: string; // Specific profile ID or 'public' for open lobby table
  targetName?: string;
  
  timeControl: ChessTimeControl;
  preferredColor: 'white' | 'black' | 'random';
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: string; // ISO
  roomId: string;
}

export interface ChessChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  isReaction?: boolean;
}

export interface ChessMoveRecord {
  moveNumber: number;
  white?: string; // Algebraic e.g. "e4"
  black?: string; // Algebraic e.g. "e5"
  san?: string;
  from?: string;
  to?: string;
  piece?: string;
  captured?: string;
}

export interface ChessRoomState {
  roomId: string;
  mode: ChessGameMode;
  fen: string;
  turn: ChessPieceColor;
  isGameOver: boolean;
  gameResult: string | null; // e.g., '1-0 Checkmate', '0-1 Resignation', '1/2-1/2 Stalemate'
  winner: 'w' | 'b' | 'draw' | null;
  whitePlayer: ChessPlayerInfo;
  blackPlayer: ChessPlayerInfo;
  timeControl: ChessTimeControl;
  whiteTimeRemaining: number; // seconds
  blackTimeRemaining: number; // seconds
  lastMoveTimestamp?: number;
  history: string[]; // SAN moves
  chatMessages: ChessChatMessage[];
  lastMove?: { from: string; to: string } | null;
  drawOfferedBy?: ChessPieceColor | null;
  createdAt: string;
}

export interface ChessLeaderboardEntry {
  profileId: string;
  name: string;
  city: string;
  photo?: string;
  gender?: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  totalGames: number;
}

export interface ChessMatchResult {
  id: string;
  whitePlayer: ChessPlayerInfo;
  blackPlayer: ChessPlayerInfo;
  winner: 'w' | 'b' | 'draw';
  winnerPlayerName?: string;
  resultScore: '1-0' | '0-1' | '1/2-1/2';
  endReason: 'checkmate' | 'resignation' | 'timeout' | 'stalemate' | 'draw_agreement' | 'insufficient_material' | 'threefold_repetition' | 'fifty_move_rule';
  reasonText: string;
  timeControl: ChessTimeControl;
  movesCount: number;
  history: string[]; // SAN list
  date: string; // ISO string
  mode: ChessGameMode | 'puzzle_challenge';
}

export type ChessRankTier = 
  | 'LEAP Grandmaster' 
  | 'Master Candidate' 
  | 'Senior Strategist' 
  | 'Tactical Leader' 
  | 'Challenger' 
  | 'Apprentice';

export interface ChessPlayerRank {
  rank: number;
  profileId: string;
  name: string;
  role?: string;
  city: string;
  photo?: string;
  gender?: string;
  rating: number; // Elo rating e.g. 1200 - 2450
  tier: ChessRankTier;
  wins: number;
  losses: number;
  draws: number;
  totalGames: number;
  winRate: number; // percentage e.g. 75%
  streak: number; // +3 for win streak, -2 for loss streak
  lastPlayedDate: string;
  puzzlesSolved?: number;
}

export interface ChessPuzzleChallenge {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  fen: string;
  playerColor: 'w' | 'b';
  solutionMoves: { from: string; to: string; promotion?: string; expectedReply?: { from: string; to: string } }[];
  ratingPoints: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'master';
  category: 'mate_in_1' | 'mate_in_2' | 'fork' | 'pin' | 'deflection' | 'endgame';
  hintAr: string;
  hintEn: string;
}
