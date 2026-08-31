import { Chess, Square, Move } from 'chess.js';
import { ChessAIDifficulty, ChessGameInvitation, ChessRoomState } from '../types/chess';

// Piece value mapping for simple positional AI
const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece Square Tables for positional awareness
const PAWN_TABLE = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
   5,  5, 10, 25, 25, 10,  5,  5,
   0,  0,  0, 20, 20,  0,  0,  0,
   5, -5,-10,  0,  0,-10, -5,  5,
   5, 10, 10,-20,-20, 10, 10,  5,
   0,  0,  0,  0,  0,  0,  0,  0
];

const KNIGHT_TABLE = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 10, 15, 15, 10,  0,-30,
  -30,  5, 15, 20, 20, 15,  5,-30,
  -30,  0, 15, 20, 20, 15,  0,-30,
  -30,  5, 10, 15, 15, 10,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50,
];

function evaluateBoard(game: Chess): number {
  let totalEvaluation = 0;
  const board = game.board();

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        let value = PIECE_VALUES[piece.type] || 0;
        let posVal = 0;
        const index = r * 8 + c;

        if (piece.type === 'p') {
          posVal = piece.color === 'w' ? PAWN_TABLE[index] : PAWN_TABLE[63 - index];
        } else if (piece.type === 'n') {
          posVal = KNIGHT_TABLE[index];
        }

        const score = value + posVal;
        totalEvaluation += piece.color === 'w' ? score : -score;
      }
    }
  }
  return totalEvaluation;
}

// Minimax with alpha-beta pruning
function minimax(game: Chess, depth: number, alpha: number, beta: number, isMaximizing: boolean): number {
  if (depth === 0 || game.isGameOver()) {
    return evaluateBoard(game);
  }

  const moves = game.moves({ verbose: true });

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      game.move(move);
      const ev = minimax(game, depth - 1, alpha, beta, false);
      game.undo();
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      game.move(move);
      const ev = minimax(game, depth - 1, alpha, beta, true);
      game.undo();
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

/**
 * Calculates best AI Move based on difficulty
 */
export function getAIMove(game: Chess, difficulty: ChessAIDifficulty): Move | null {
  const possibleMoves = game.moves({ verbose: true });
  if (possibleMoves.length === 0) return null;

  if (difficulty === 'easy') {
    // 70% random, 30% capture if available
    const captures = possibleMoves.filter((m) => m.captured);
    if (captures.length > 0 && Math.random() < 0.35) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    return possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
  }

  if (difficulty === 'medium') {
    // Depth 2 minimax
    let bestMove: Move = possibleMoves[0];
    const isBlack = game.turn() === 'b';
    let bestValue = isBlack ? Infinity : -Infinity;

    for (const move of possibleMoves) {
      game.move(move);
      const boardVal = minimax(game, 1, -Infinity, Infinity, isBlack); // next turn is white
      game.undo();

      if (isBlack) {
        if (boardVal < bestValue) {
          bestValue = boardVal;
          bestMove = move;
        }
      } else {
        if (boardVal > bestValue) {
          bestValue = boardVal;
          bestMove = move;
        }
      }
    }
    return bestMove;
  }

  // Hard / Master: Depth 3 minimax with ordering
  let bestMove: Move = possibleMoves[0];
  const isBlack = game.turn() === 'b';
  let bestValue = isBlack ? Infinity : -Infinity;

  // Move ordering: evaluate captures first
  possibleMoves.sort((a, b) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0));

  for (const move of possibleMoves) {
    game.move(move);
    const boardVal = minimax(game, 2, -Infinity, Infinity, isBlack);
    game.undo();

    if (isBlack) {
      if (boardVal < bestValue) {
        bestValue = boardVal;
        bestMove = move;
      }
    } else {
      if (boardVal > bestValue) {
        bestValue = boardVal;
        bestMove = move;
      }
    }
  }

  return bestMove;
}

// -------------------------------------------------------------
// Real-time synchronization & Local Storage keys
// -------------------------------------------------------------
export const CHESS_INVITATIONS_KEY = 'leap_chess_invitations_v1';
export const CHESS_ACTIVE_ROOM_KEY = 'leap_chess_active_room_v1';
export const CHESS_HISTORY_KEY = 'leap_chess_game_history_v1';

export function getStoredInvitations(): ChessGameInvitation[] {
  try {
    const raw = localStorage.getItem(CHESS_INVITATIONS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export function saveStoredInvitations(invites: ChessGameInvitation[]) {
  try {
    localStorage.setItem(CHESS_INVITATIONS_KEY, JSON.stringify(invites));
    notifyChessUpdate('invitations');
  } catch {}
}

export function getStoredActiveRoom(): ChessRoomState | null {
  try {
    const raw = localStorage.getItem(CHESS_ACTIVE_ROOM_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

export function saveStoredActiveRoom(room: ChessRoomState | null) {
  try {
    if (room) {
      localStorage.setItem(CHESS_ACTIVE_ROOM_KEY, JSON.stringify(room));
    } else {
      localStorage.removeItem(CHESS_ACTIVE_ROOM_KEY);
    }
    notifyChessUpdate('room');
  } catch {}
}

// Multi-tab / Real-time synchronizer using BroadcastChannel
let channel: BroadcastChannel | null = null;
try {
  if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('leap_chess_sync_channel');
  }
} catch {}

export function notifyChessUpdate(type: 'room' | 'invitations' | 'move' | 'chat') {
  try {
    window.dispatchEvent(new CustomEvent('leap-chess-event', { detail: { type } }));
    if (channel) {
      channel.postMessage({ type, timestamp: Date.now() });
    }
  } catch {}
}

export function subscribeToChessSync(callback: (type: string) => void): () => void {
  const windowHandler = (e: any) => {
    if (e.detail?.type) callback(e.detail.type);
  };
  const channelHandler = (e: MessageEvent) => {
    if (e.data?.type) callback(e.data.type);
  };

  window.addEventListener('leap-chess-event', windowHandler);
  if (channel) {
    channel.addEventListener('message', channelHandler);
  }

  return () => {
    window.removeEventListener('leap-chess-event', windowHandler);
    if (channel) {
      channel.removeEventListener('message', channelHandler);
    }
  };
}
