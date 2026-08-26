import { ChessPuzzleChallenge } from '../types/chess';

export const CHESS_PUZZLES_DATA: ChessPuzzleChallenge[] = [
  {
    id: 'puzzle-1',
    titleAr: 'مات الصف الأخير (Back Rank Mate)',
    titleEn: 'Classic Back Rank Mate',
    descriptionAr: 'استغل حجز الملك خلف بيادقه لتنفيذ كش مات فوري بضربة قلعة قاضية.',
    descriptionEn: 'Punish the boxed-in king trapped behind its pawns with a crushing rook checkmate.',
    fen: '6k1/5ppp/8/8/8/8/4R3/4K3 w - - 0 1',
    playerColor: 'w',
    solutionMoves: [
      { from: 'e2', to: 'e8' },
    ],
    ratingPoints: 25,
    difficulty: 'beginner',
    category: 'mate_in_1',
    hintAr: 'ابحث عن خانة الصف الثامن المفتوحة للقلعة.',
    hintEn: 'Look for the open 8th-rank square for your rook.',
  },
  {
    id: 'puzzle-2',
    titleAr: 'شوكة الحصان الملكية (Royal Knight Fork)',
    titleEn: 'Royal Knight Fork',
    descriptionAr: 'قم بتوجيه كش للملك ومهاجمة الوزير في نفس اللحظة بالحصان لكسب تفوق حاسم.',
    descriptionEn: 'Fork the Black King and Queen simultaneously with your aggressive knight.',
    fen: 'r1bqk2r/pppp1ppp/2n5/4N3/1b1Pn3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
    playerColor: 'w',
    solutionMoves: [
      { from: 'e5', to: 'c6' },
    ],
    ratingPoints: 35,
    difficulty: 'beginner',
    category: 'fork',
    hintAr: 'الحصان في e5 يمكنه أخذ القطعة في c6 مهاجماً الوزير والملك.',
    hintEn: 'The knight on e5 can capture on c6 attacking Queen and King.',
  },
  {
    id: 'puzzle-3',
    titleAr: 'مات أنستازيا التكتيكي (Anastasia\'s Mate)',
    titleEn: 'Anastasia\'s Tactical Checkmate',
    descriptionAr: 'تضحية الوزير لفتح عمود h ثم إعطاء كش مات قاضٍ بالقلعة بمساعدة الحصان.',
    descriptionEn: 'Sacrifice the queen on h7 to open the h-file, followed by a rook checkmate.',
    fen: '5rk1/1p3ppp/8/3N4/8/8/1q3PPP/4R1K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: [
      {
        from: 'd5',
        to: 'e7',
        expectedReply: { from: 'g8', to: 'h8' },
      },
    ],
    ratingPoints: 50,
    difficulty: 'intermediate',
    category: 'mate_in_2',
    hintAr: 'ابدأ بكش بالحصان للسيطرة على مربعات هروب الملك.',
    hintEn: 'Start with a knight check to control escape squares g8 and g6.',
  },
  {
    id: 'puzzle-4',
    titleAr: 'المات المخنوق الشهير (Smothered Mate)',
    titleEn: 'Smothered Mate (Philidor\'s Legacy)',
    descriptionAr: 'استغل اختناق الملك الأسود بقطعه لتنفيذ كش مات بالحصان.',
    descriptionEn: 'Deliver a breathtaking smothered mate using your knight against a boxed-in king.',
    fen: '6k1/5Npp/8/8/8/8/6PP/4Q1K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: [
      {
        from: 'e1',
        to: 'e8',
      },
    ],
    ratingPoints: 40,
    difficulty: 'beginner',
    category: 'mate_in_1',
    hintAr: 'الوزير يخترق الصف الثامن مباشرة.',
    hintEn: 'The Queen directly penetrates the 8th rank.',
  },
  {
    id: 'puzzle-5',
    titleAr: 'تثبيت الوزير الحاسم (Absolute Pin)',
    titleEn: 'Decisive Absolute Pin',
    descriptionAr: 'استخدم الفيل لتثبيت وزير الخصم أمام ملكه واقتناصه.',
    descriptionEn: 'Use your dark-squared bishop to pin the black queen against the king.',
    fen: '4k3/4q3/8/8/8/8/1B6/4K3 w - - 0 1',
    playerColor: 'w',
    solutionMoves: [
      { from: 'b2', to: 'a3' },
    ],
    ratingPoints: 30,
    difficulty: 'beginner',
    category: 'pin',
    hintAr: 'ضع الفيل على نفس الوتر مع الوزير والملك.',
    hintEn: 'Place the bishop on the diagonal aligning with Queen and King.',
  },
  {
    id: 'puzzle-6',
    titleAr: 'تشتيت الحارس (Deflection & Decoy)',
    titleEn: 'Deflection of the Defender',
    descriptionAr: 'شتت قطعة الدفاع لتفتح ثغرة نحو الملك وتنال كش مات.',
    descriptionEn: 'Deflect the defending piece away to open the royal path to checkmate.',
    fen: 'r4rk1/5ppp/8/8/8/8/1Q4PP/R5K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: [
      { from: 'a1', to: 'a8' },
    ],
    ratingPoints: 45,
    difficulty: 'intermediate',
    category: 'deflection',
    hintAr: 'ابدأ بمبادلة أو إجبار القلعة على مغادرة مربعها.',
    hintEn: 'Force the defending rook to leave its post.',
  },
  {
    id: 'puzzle-7',
    titleAr: 'نهاية البيادق: الاختراق السريع (Pawn Breakthrough)',
    titleEn: 'Pawn Breakthrough',
    descriptionAr: 'ادفع بيدك إلى مربع الترقية دون إمكانية إيقافه من الملك الخصم.',
    descriptionEn: 'Advance your passed pawn into the promotion square beyond reach of the opposing king.',
    fen: '8/4k3/8/4P3/8/8/8/4K3 w - - 0 1',
    playerColor: 'w',
    solutionMoves: [
      { from: 'e5', to: 'e6' },
    ],
    ratingPoints: 50,
    difficulty: 'intermediate',
    category: 'endgame',
    hintAr: 'ادفع البيدق خطوة للأمام بحزم.',
    hintEn: 'Push the passed pawn forward decisively.',
  },
  {
    id: 'puzzle-8',
    titleAr: 'تضحية الفيل على h7 (Greek Gift Battery)',
    titleEn: 'Greek Gift Battery Checkmate',
    descriptionAr: 'هجوم حاسم بتضحية الفيل يليه اندفاع الوزير والحصان لإنهاء المعركة.',
    descriptionEn: 'Coordinate the ultimate attack with your queen and knight after breaking the barrier.',
    fen: 'r1bq1rk1/pppp1ppp/2n5/4p3/2B1P1n1/3P1N2/PPP2PPP/RNBQK2R w KQ - 0 6',
    playerColor: 'w',
    solutionMoves: [
      { from: 'c4', to: 'f7' },
    ],
    ratingPoints: 60,
    difficulty: 'advanced',
    category: 'mate_in_2',
    hintAr: 'اضرب أضعف نقطة في معسكر الخصم (f7).',
    hintEn: 'Target the weakest square in the enemy camp (f7).',
  },
];

export const SOLVED_PUZZLES_STORAGE_KEY = 'leap_chess_solved_puzzles_v1';

export function getSolvedPuzzleIds(): string[] {
  try {
    const raw = localStorage.getItem(SOLVED_PUZZLES_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export function saveSolvedPuzzleId(puzzleId: string): string[] {
  try {
    const existing = getSolvedPuzzleIds();
    if (!existing.includes(puzzleId)) {
      const updated = [...existing, puzzleId];
      localStorage.setItem(SOLVED_PUZZLES_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    }
    return existing;
  } catch {
    return [];
  }
}
