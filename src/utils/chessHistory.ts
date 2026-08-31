import {Chess} from 'chess.js';

/** FEN alone loses repetition counts, undo history and final-game move records. */
export function cloneChess(game: Chess): Chess {
  const clone = new Chess();
  clone.loadPgn(game.pgn());
  return clone;
}
