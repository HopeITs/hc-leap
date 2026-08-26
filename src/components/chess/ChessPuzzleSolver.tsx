import React, { useState, useEffect } from 'react';
import { Chess, Square } from 'chess.js';
import confetti from 'canvas-confetti';
import { ChessPuzzleChallenge } from '../../types/chess';
import { ChessBoard } from './ChessBoard';
import { chessAudio } from '../../utils/chessAudio';
import { saveSolvedPuzzleId } from '../../utils/chessPuzzles';
import { useLanguage } from '../../context/LanguageContext';

interface ChessPuzzleSolverProps {
  puzzle: ChessPuzzleChallenge;
  onSolved?: (puzzleId: string, ratingPoints: number) => void;
  onNext?: () => void;
  onClose?: () => void;
}

export const ChessPuzzleSolver: React.FC<ChessPuzzleSolverProps> = ({
  puzzle,
  onSolved,
  onNext,
  onClose,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const [game, setGame] = useState<Chess>(() => new Chess(puzzle.fen));
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [status, setStatus] = useState<'solving' | 'correct_step' | 'solved' | 'wrong'>('solving');
  const [showHint, setShowHint] = useState<boolean>(false);
  const [feedbackText, setFeedbackText] = useState<string>('');

  // Reset when puzzle changes
  useEffect(() => {
    const newGame = new Chess(puzzle.fen);
    setGame(newGame);
    setCurrentStep(0);
    setLastMove(null);
    setStatus('solving');
    setShowHint(false);
    setFeedbackText(
      isAr
        ? `اللون المطلوب: ${puzzle.playerColor === 'w' ? 'الأبيض' : 'الأسود'} - ابحث عن النقلة التكتيكية الأفضل!`
        : `Playing as: ${puzzle.playerColor === 'w' ? 'White' : 'Black'} - Find the best tactical move!`
    );
  }, [puzzle, isAr]);

  const handleMove = ({
    from,
    to,
    promotion,
  }: {
    from: Square;
    to: Square;
    promotion?: string;
  }): boolean => {
    if (status === 'solved') return false;

    const expected = puzzle.solutionMoves[currentStep];
    if (!expected) return false;

    // Check if move matches expected solution step
    if (from === expected.from && to === expected.to) {
      try {
        const updatedGame = new Chess(game.fen());
        const validMove = updatedGame.move({
          from,
          to,
          promotion: promotion || expected.promotion || 'q',
        });

        if (!validMove) return false;

        if (validMove.captured) {
          chessAudio.playCapture();
        } else {
          chessAudio.playMove();
        }

        setGame(updatedGame);
        setLastMove({ from, to });

        // If there's an expected AI/opponent reply in the puzzle sequence
        if (expected.expectedReply) {
          setStatus('correct_step');
          setFeedbackText(isAr ? 'نقلة صحيحة! جاري رد الخصم...' : 'Correct move! Opponent replies...');

          setTimeout(() => {
            try {
              const replyGame = new Chess(updatedGame.fen());
              const replyMove = replyGame.move({
                from: expected.expectedReply!.from as Square,
                to: expected.expectedReply!.to as Square,
              });

              if (replyMove) {
                if (replyMove.captured) {
                  chessAudio.playCapture();
                } else {
                  chessAudio.playMove();
                }
                setGame(replyGame);
                setLastMove({ from: expected.expectedReply!.from, to: expected.expectedReply!.to });
              }

              // Check if next step exists
              const nextStepIndex = currentStep + 1;
              if (nextStepIndex < puzzle.solutionMoves.length) {
                setCurrentStep(nextStepIndex);
                setStatus('solving');
                setFeedbackText(isAr ? 'تابع النقلة التكتيكية التالية!' : 'Find the next tactical move!');
              } else {
                markPuzzleSolved();
              }
            } catch (e) {
              markPuzzleSolved();
            }
          }, 600);
        } else {
          // No reply required -> solved
          markPuzzleSolved();
        }

        return true;
      } catch (e) {
        return false;
      }
    } else {
      // Wrong move attempted
      chessAudio.playCheck();
      setStatus('wrong');
      setFeedbackText(
        isAr
          ? '❌ ليست النقلة المثالية! حاول مجدداً أو استخدم التلميح.'
          : '❌ Not the best move! Try again or check the hint.'
      );
      setTimeout(() => {
        setStatus('solving');
      }, 1500);
      return false;
    }
  };

  const markPuzzleSolved = () => {
    setStatus('solved');
    chessAudio.playVictory();
    saveSolvedPuzzleId(puzzle.id);
    confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    setFeedbackText(
      isAr
        ? `🎉 أحسنت! تم حل التحدي بنجاح (+${puzzle.ratingPoints} نقطة تصنيف)`
        : `🎉 Excellent! Puzzle Solved (+${puzzle.ratingPoints} rating pts)`
    );
    if (onSolved) {
      onSolved(puzzle.id, puzzle.ratingPoints);
    }
  };

  const handleReset = () => {
    const resetGame = new Chess(puzzle.fen);
    setGame(resetGame);
    setCurrentStep(0);
    setLastMove(null);
    setStatus('solving');
    setFeedbackText(isAr ? 'تمت إعادة تعيين الوضعية.' : 'Position reset.');
  };

  const getDifficultyBadge = (diff: string) => {
    switch (diff) {
      case 'beginner':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'intermediate':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'advanced':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'master':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#073D55]/15 shadow-md p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <span className="material-symbols-outlined text-2xl">extension</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-[#073D55] text-base md:text-lg">
                {isAr ? puzzle.titleAr : puzzle.titleEn}
              </h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getDifficultyBadge(puzzle.difficulty)}`}>
                {puzzle.difficulty}
              </span>
            </div>
            <p className="text-xs text-slate-500 line-clamp-1">
              {isAr ? puzzle.descriptionAr : puzzle.descriptionEn}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-400/10 border border-amber-400/30 rounded-xl text-amber-700 text-xs font-black">
            <span className="material-symbols-outlined text-sm text-amber-500">military_tech</span>
            <span>+{puzzle.ratingPoints} {isAr ? 'نقطة' : 'pts'}</span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Solver Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Interactive Board */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-[420px]">
            <ChessBoard
              game={game}
              orientation={puzzle.playerColor}
              lastMove={lastMove}
              onMove={handleMove}
              disabled={status === 'solved' || status === 'correct_step'}
            />
          </div>
        </div>

        {/* Right: Feedback & Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Status Message Box */}
          <div
            className={`p-4 rounded-xl border transition-all ${
              status === 'solved'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 shadow-xs'
                : status === 'wrong'
                ? 'bg-rose-50 border-rose-300 text-rose-900 animate-shake'
                : status === 'correct_step'
                ? 'bg-blue-50 border-blue-200 text-blue-900'
                : 'bg-[#F4FAFC] border-[#073D55]/15 text-[#073D55]'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm mb-1">
              <span className="material-symbols-outlined text-lg">
                {status === 'solved'
                  ? 'check_circle'
                  : status === 'wrong'
                  ? 'cancel'
                  : 'lightbulb'}
              </span>
              <span>{isAr ? 'حالة التحدي' : 'Challenge Status'}</span>
            </div>
            <p className="text-xs font-medium leading-relaxed">{feedbackText}</p>
          </div>

          {/* Turn / Move Instructions */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-600">
              <span className="font-semibold">{isAr ? 'دور اللعب:' : 'Turn:'}</span>
              <span className="font-bold text-[#073D55] flex items-center gap-1.5">
                <span
                  className={`w-3 h-3 rounded-full border ${
                    puzzle.playerColor === 'w' ? 'bg-white border-slate-400' : 'bg-slate-900 border-slate-900'
                  }`}
                />
                {puzzle.playerColor === 'w' ? (isAr ? 'الأبيض' : 'White') : (isAr ? 'الأسود' : 'Black')}
              </span>
            </div>

            <div className="flex justify-between items-center text-slate-600">
              <span className="font-semibold">{isAr ? 'المرحلة:' : 'Step:'}</span>
              <span className="font-bold text-[#073D55]">
                {currentStep + 1} / {puzzle.solutionMoves.length}
              </span>
            </div>

            <div className="flex justify-between items-center text-slate-600">
              <span className="font-semibold">{isAr ? 'التصنيف التكتيكي:' : 'Category:'}</span>
              <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700 uppercase text-[10px]">
                {puzzle.category.replace('_', ' ')}
              </span>
            </div>
          </div>

          {/* Hint Area */}
          {showHint && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2 animate-fade-in">
              <span className="material-symbols-outlined text-base text-amber-600 shrink-0">tips_and_updates</span>
              <div>
                <span className="font-bold block mb-0.5">{isAr ? 'تلميح تكتيكي:' : 'Tactical Hint:'}</span>
                <span>{isAr ? puzzle.hintAr : puzzle.hintEn}</span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              onClick={() => setShowHint(!showHint)}
              className="py-2.5 px-3 rounded-xl border border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-base">tips_and_updates</span>
              <span>{showHint ? (isAr ? 'إخفاء التلميح' : 'Hide Hint') : (isAr ? 'تلميح' : 'Hint')}</span>
            </button>

            <button
              onClick={handleReset}
              className="py-2.5 px-3 rounded-xl border border-slate-200 text-slate-700 bg-slate-50 hover:bg-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-base">restart_alt</span>
              <span>{isAr ? 'إعادة المحاولة' : 'Reset'}</span>
            </button>
          </div>

          {status === 'solved' && onNext && (
            <button
              onClick={onNext}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all animate-bounce"
            >
              <span>{isAr ? 'التحدي التالي' : 'Next Challenge'}</span>
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
