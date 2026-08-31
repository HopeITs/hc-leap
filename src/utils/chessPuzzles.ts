import { ChessPuzzleChallenge } from '../types/chess';

export const CHESS_PUZZLES_DATA: ChessPuzzleChallenge[] = [
  {
    "id": "puzzle-1",
    "titleAr": "مات الصف الأخير (Back Rank Mate)",
    "titleEn": "Classic Back Rank Mate",
    "descriptionAr": "استغل حجز الملك خلف بيادقه لتنفيذ كش مات فوري بضربة قلعة قاضية.",
    "descriptionEn": "Punish the boxed-in king trapped behind its pawns with a crushing rook checkmate.",
    "fen": "6k1/5ppp/8/8/8/8/4R3/4K3 w - - 0 1",
    "playerColor": "w",
    "solutionMoves": [
      {
        "from": "e2",
        "to": "e8"
      }
    ],
    "ratingPoints": 25,
    "difficulty": "beginner",
    "category": "mate_in_1",
    "hintAr": "ابحث عن خانة الصف الثامن المفتوحة للقلعة.",
    "hintEn": "Look for the open 8th-rank square for your rook."
  },
  {
    "id": "puzzle-2-v2",
    "titleAr": "شوكة الحصان الملكية (Royal Knight Fork)",
    "titleEn": "Royal Knight Fork",
    "descriptionAr": "قم بتوجيه كش للملك ومهاجمة الوزير في نفس اللحظة بالحصان لكسب تفوق حاسم.",
    "descriptionEn": "Fork the Black King and Queen simultaneously with your aggressive knight.",
    "fen": "q3k3/8/4N3/8/8/8/8/4K3 w - - 0 1",
    "playerColor": "w",
    "solutionMoves": [
      {
        "from": "e6",
        "to": "c7"
      }
    ],
    "ratingPoints": 35,
    "difficulty": "beginner",
    "category": "fork",
    "hintAr": "انقل الحصان إلى c7 لكش الملك وتهديد الوزير في a8.",
    "hintEn": "Move the knight to c7 to check the king and attack the queen on a8."
  },
  {
    "id": "puzzle-3-v2",
    "titleAr": "مات بالحصان والقلعة في نقلتين",
    "titleEn": "Knight and Rook Mate in Two",
    "descriptionAr": "أجبر الملك على الذهاب للزاوية ثم نفّذ المات بالقلعتين.",
    "descriptionEn": "Force the king into the corner, then use the doubled rooks to deliver mate.",
    "fen": "5rk1/5ppp/8/3N4/8/7R/8/4K2R w - - 0 1",
    "playerColor": "w",
    "solutionMoves": [
      {
        "from": "d5",
        "to": "e7",
        "expectedReply": {
          "from": "g8",
          "to": "h8"
        }
      },
      {
        "from": "h3",
        "to": "h7"
      }
    ],
    "ratingPoints": 50,
    "difficulty": "intermediate",
    "category": "mate_in_2",
    "hintAr": "ابدأ بكش بالحصان للسيطرة على مربعات هروب الملك.",
    "hintEn": "Start with a knight check to control escape squares g8 and g6."
  },
  {
    "id": "puzzle-4-v2",
    "titleAr": "المات المخنوق الشهير (Smothered Mate)",
    "titleEn": "Smothered Mate (Philidor's Legacy)",
    "descriptionAr": "استغل اختناق الملك الأسود بقطعه لتنفيذ كش مات بالحصان.",
    "descriptionEn": "Deliver a breathtaking smothered mate using your knight against a boxed-in king.",
    "fen": "6rk/6pp/7N/8/8/8/8/4K3 w - - 0 1",
    "playerColor": "w",
    "solutionMoves": [
      {
        "from": "h6",
        "to": "f7"
      }
    ],
    "ratingPoints": 40,
    "difficulty": "beginner",
    "category": "mate_in_1",
    "hintAr": "نفّذ المات بالحصان من f7.",
    "hintEn": "The knight delivers mate from f7."
  },
  {
    "id": "puzzle-5-v2",
    "titleAr": "تثبيت الوزير الحاسم (Absolute Pin)",
    "titleEn": "Decisive Absolute Pin",
    "descriptionAr": "ضع الفيل في c4 لتثبيت الوزير في d5 أمام الملك في e6.",
    "descriptionEn": "Place the bishop on c4 to pin the queen on d5 to its king on e6.",
    "fen": "8/8/4k3/3q4/8/8/8/K4B2 w - - 0 1",
    "playerColor": "w",
    "solutionMoves": [
      {
        "from": "f1",
        "to": "c4"
      }
    ],
    "ratingPoints": 30,
    "difficulty": "beginner",
    "category": "pin",
    "hintAr": "استخدم القطر c4–d5–e6.",
    "hintEn": "Use the c4–d5–e6 diagonal."
  },
  {
    "id": "puzzle-6-v2",
    "titleAr": "أخذ القلعة ومات الصف الأخير",
    "titleEn": "Back Rank Capture",
    "descriptionAr": "خذ القلعة غير المحمية ونفّذ مات الصف الأخير.",
    "descriptionEn": "Capture the undefended rook and deliver back-rank mate.",
    "fen": "r5k1/5ppp/8/8/8/8/1Q4PP/R5K1 w - - 0 1",
    "playerColor": "w",
    "solutionMoves": [
      {
        "from": "a1",
        "to": "a8"
      }
    ],
    "ratingPoints": 45,
    "difficulty": "intermediate",
    "category": "mate_in_1",
    "hintAr": "خذ القلعة في a8.",
    "hintEn": "Capture on a8."
  },
  {
    "id": "puzzle-7-v2",
    "titleAr": "الترقية مع كش",
    "titleEn": "Promote with Check",
    "descriptionAr": "رقّ البيدق السالك إلى وزير مع كش.",
    "descriptionEn": "Promote the passed pawn to a queen with check.",
    "fen": "7k/4P3/4K3/8/8/8/8/8 w - - 0 1",
    "playerColor": "w",
    "solutionMoves": [
      {
        "from": "e7",
        "to": "e8",
        "promotion": "q"
      }
    ],
    "ratingPoints": 50,
    "difficulty": "intermediate",
    "category": "endgame",
    "hintAr": "انقل البيدق من e7 إلى e8 واختر الوزير.",
    "hintEn": "Advance e7 to e8 and choose a queen."
  },
  {
    "id": "puzzle-8-v2",
    "titleAr": "تضحية الوزير والمات المخنوق",
    "titleEn": "Queen Sacrifice and Smothered Mate",
    "descriptionAr": "ضحّ بالوزير لإجبار القلعة على g8 ثم نفّذ المات بالحصان.",
    "descriptionEn": "Sacrifice the queen to force the rook onto g8, then deliver knight mate.",
    "fen": "5r1k/6pp/7N/3Q4/8/8/8/4K3 w - - 0 1",
    "playerColor": "w",
    "solutionMoves": [
      {
        "from": "d5",
        "to": "g8",
        "expectedReply": {
          "from": "f8",
          "to": "g8"
        }
      },
      {
        "from": "h6",
        "to": "f7"
      }
    ],
    "ratingPoints": 60,
    "difficulty": "advanced",
    "category": "mate_in_2",
    "hintAr": "Qg8+ تجبر Rxg8؛ أكمل بـ Nf7#.",
    "hintEn": "Qg8+ forces Rxg8; finish with Nf7#."
  }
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
