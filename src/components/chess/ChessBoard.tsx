import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Chess, Square, Move } from 'chess.js';
import { ChessPieceSvg } from './ChessPieceSvg';
import { chessAudio } from '../../utils/chessAudio';
import { ChessPieceColor } from '../../types/chess';

interface ChessBoardProps {
  game: Chess;
  orientation?: 'w' | 'b';
  onMove: (move: { from: Square; to: Square; promotion?: string }) => boolean;
  disabled?: boolean;
  lastMove?: { from: string; to: string } | null;
  isCheck?: boolean;
  isCheckmate?: boolean;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  game,
  orientation = 'w',
  onMove,
  disabled = false,
  lastMove,
  isCheck = false,
  isCheckmate = false,
}) => {
  const { t } = useLanguage();
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [draggedSquare, setDraggedSquare] = useState<Square | null>(null);

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

  const displayFiles = orientation === 'w' ? files : [...files].reverse();
  const displayRanks = orientation === 'w' ? ranks : [...ranks].reverse();

  // Find King square if in check
  const getKingSquare = (color: 'w' | 'b'): Square | null => {
    const board = game.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === 'k' && p.color === color) {
          return `${files[c]}${ranks[r]}` as Square;
        }
      }
    }
    return null;
  };

  const currentTurn = game.turn();
  const checkKingSquare = isCheck ? getKingSquare(currentTurn) : null;

  const handleSquareClick = (square: Square) => {
    if (disabled) return;

    // If clicking a square with a piece of active turn's color -> select it
    const piece = game.get(square);

    if (selectedSquare) {
      if (selectedSquare === square) {
        // Deselect
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      // Check if clicked another piece of the same color
      if (piece && piece.color === currentTurn) {
        setSelectedSquare(square);
        const moves = game.moves({ square, verbose: true });
        setLegalMoves(moves);
        return;
      }

      // Check if this is a legal move
      const targetMove = legalMoves.find((m) => m.to === square);
      if (targetMove) {
        // Check if promotion
        if (
          targetMove.piece === 'p' &&
          ((targetMove.color === 'w' && square.endsWith('8')) ||
            (targetMove.color === 'b' && square.endsWith('1')))
        ) {
          setPendingPromotion({ from: selectedSquare, to: square });
          return;
        }

        executeMove(selectedSquare, square);
        return;
      }

      // Not a valid move
      setSelectedSquare(null);
      setLegalMoves([]);
    } else {
      if (piece && piece.color === currentTurn) {
        setSelectedSquare(square);
        const moves = game.moves({ square, verbose: true });
        setLegalMoves(moves);
      }
    }
  };

  const executeMove = (from: Square, to: Square, promotion?: string) => {
    const success = onMove({ from, to, promotion });
    setSelectedSquare(null);
    setLegalMoves([]);
    setPendingPromotion(null);
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, square: Square) => {
    if (disabled) return;
    const piece = game.get(square);
    if (!piece || piece.color !== currentTurn) {
      e.preventDefault();
      return;
    }
    setDraggedSquare(square);
    setSelectedSquare(square);
    const moves = game.moves({ square, verbose: true });
    setLegalMoves(moves);
    e.dataTransfer.setData('text/plain', square);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetSquare: Square) => {
    e.preventDefault();
    if (disabled || !draggedSquare) return;

    const sourceSquare = draggedSquare;
    setDraggedSquare(null);

    const targetMove = legalMoves.find((m) => m.to === targetSquare);
    if (targetMove) {
      if (
        targetMove.piece === 'p' &&
        ((targetMove.color === 'w' && targetSquare.endsWith('8')) ||
          (targetMove.color === 'b' && targetSquare.endsWith('1')))
      ) {
        setPendingPromotion({ from: sourceSquare, to: targetSquare });
        return;
      }
      executeMove(sourceSquare, targetSquare);
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  };

  return (
    <div className="relative select-none w-full max-w-[540px] aspect-square mx-auto p-2 sm:p-3 bg-gradient-to-br from-[#063246] via-[#073D55] to-[#0A4F6E] rounded-2xl shadow-2xl border-2 border-[#3AA5AF]/30">
      
      {/* Board Outer Wooden/Marble Frame with File/Rank coordinates */}
      <div className="w-full h-full grid grid-rows-8 grid-cols-8 rounded-xl overflow-hidden shadow-inner border border-black/30 relative">
        {displayRanks.map((rank, rIdx) =>
          displayFiles.map((file, fIdx) => {
            const square = `${file}${rank}` as Square;
            const piece = game.get(square);
            const isLight = (fIdx + rIdx) % 2 === 0;

            const isSelected = selectedSquare === square;
            const isLastMoveSquare =
              lastMove && (lastMove.from === square || lastMove.to === square);
            const isCheckSquare = checkKingSquare === square;

            // Is this square a legal destination for the selected piece?
            const legalMove = legalMoves.find((m) => m.to === square);
            const isCapture = legalMove && (piece !== null || legalMove.flags.includes('e'));

            return (
              <div
                key={square}
                onClick={() => handleSquareClick(square)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, square)}
                className={`relative flex items-center justify-center cursor-pointer transition-colors duration-150 ${
                  isLight ? 'bg-[#EBF4F6]' : 'bg-[#18485E]'
                } ${
                  isSelected
                    ? '!bg-[#3AA5AF]/60 ring-2 ring-inset ring-[#F4FAFC]'
                    : isLastMoveSquare
                    ? '!bg-[#C29B38]/35'
                    : ''
                }`}
                title={square.toUpperCase()}
              >
                {/* King in Check Flash Glow */}
                {isCheckSquare && (
                  <div className="absolute inset-0 bg-red-600/50 animate-pulse ring-4 ring-red-500/80 rounded-sm pointer-events-none" />
                )}

                {/* File coordinate on bottom row */}
                {rIdx === 7 && (
                  <span
                    className={`absolute bottom-0.5 right-1 text-[9px] sm:text-[10px] font-bold pointer-events-none ${
                      isLight ? 'text-[#073D55]/60' : 'text-[#9AB2B5]'
                    }`}
                  >
                    {file.toUpperCase()}
                  </span>
                )}

                {/* Rank coordinate on leftmost column */}
                {fIdx === 0 && (
                  <span
                    className={`absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-bold pointer-events-none ${
                      isLight ? 'text-[#073D55]/60' : 'text-[#9AB2B5]'
                    }`}
                  >
                    {rank}
                  </span>
                )}

                {/* Piece Icon */}
                {piece && (
                  <div
                    draggable={!disabled && piece.color === currentTurn}
                    onDragStart={(e) => handleDragStart(e, square)}
                    className={`w-[85%] h-[85%] flex items-center justify-center transition-transform ${
                      piece.color === currentTurn && !disabled
                        ? 'hover:scale-105 active:scale-95 cursor-grab active:cursor-grabbing'
                        : ''
                    }`}
                  >
                    <ChessPieceSvg piece={piece.type} color={piece.color} />
                  </div>
                )}

                {/* Legal Move Indicators */}
                {legalMove && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    {isCapture ? (
                      // Red/Teal Capture Ring
                      <div className="w-[88%] h-[88%] rounded-full border-4 border-rose-500/80 animate-pulse" />
                    ) : (
                      // Soft Teal Dot for empty square
                      <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#3AA5AF]/80 shadow-md ring-2 ring-white/50" />
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Pawn Promotion Modal Dialog */}
      {pendingPromotion && (
        <div className="absolute inset-0 z-30 bg-[#073D55]/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 rounded-2xl animate-fade-in">
          <div className="bg-white rounded-2xl p-5 shadow-2xl border border-[#3AA5AF] max-w-xs w-full text-center space-y-4">
            <h4 className="text-sm font-bold text-[#073D55] font-['Cinzel'] tracking-wide">
              {t('chessBoard.promotePawnترقيةالبيدق')}
            </h4>
            <div className="grid grid-cols-4 gap-2">
              {[
                { type: 'q', label: 'Queen' },
                { type: 'r', label: 'Rook' },
                { type: 'b', label: 'Bishop' },
                { type: 'n', label: 'Knight' },
              ].map(({ type, label }) => (
                <button
                  key={type}
                  onClick={() => executeMove(pendingPromotion.from, pendingPromotion.to, type)}
                  className="flex flex-col items-center justify-center p-2 rounded-xl border border-slate-200 hover:border-[#3AA5AF] hover:bg-[#F4FAFC] transition-all cursor-pointer group"
                >
                  <div className="w-10 h-10 group-hover:scale-110 transition-transform">
                    <ChessPieceSvg piece={type} color={currentTurn} />
                  </div>
                  <span className="text-[10px] font-bold text-[#073D55] mt-1">{label}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setPendingPromotion(null);
                setSelectedSquare(null);
                setLegalMoves([]);
              }}
              className="text-xs text-slate-500 hover:text-slate-700 font-medium cursor-pointer"
            >
              Cancel / إلغاء
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
