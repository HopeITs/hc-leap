import React, { useState, useEffect } from 'react';
import { LeaderProfile } from '../../types';
import {
  ChessGameInvitation,
  ChessPuzzleChallenge,
  ChessTimeControl,
  ChessAIDifficulty,
  ChessGameMode,
} from '../../types/chess';
import { CHESS_PUZZLES_DATA, getSolvedPuzzleIds } from '../../utils/chessPuzzles';
import {
  getStoredInvitations,
  saveStoredInvitations,
  notifyChessUpdate,
} from '../../utils/chessEngine';
import { ChessPuzzleSolver } from './ChessPuzzleSolver';
import { LeaderAvatar } from '../GhostAvatar';
import { useLanguage } from '../../context/LanguageContext';

interface ChessChallengesArenaProps {
  profiles: LeaderProfile[];
  currentUserId?: string;
  onStartGameWithOpponent?: (
    mode: ChessGameMode,
    opponentProfile?: LeaderProfile,
    timeControl?: ChessTimeControl,
    aiDiff?: ChessAIDifficulty
  ) => void;
  onSelectPuzzle?: (puzzle: ChessPuzzleChallenge) => void;
}

export const ChessChallengesArena: React.FC<ChessChallengesArenaProps> = ({
  profiles,
  currentUserId = '',
  onStartGameWithOpponent,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const [subTab, setSubTab] = useState<'tactical-puzzles' | 'direct-challenges' | 'ai-gauntlet'>(
    'tactical-puzzles'
  );

  // Puzzles state
  const [selectedPuzzle, setSelectedPuzzle] = useState<ChessPuzzleChallenge | null>(null);
  const [solvedIds, setSolvedIds] = useState<string[]>(() => getSolvedPuzzleIds());
  const [puzzleFilter, setPuzzleFilter] = useState<string>('all');

  // Direct challenge creator state
  const [invitations, setInvitations] = useState<ChessGameInvitation[]>(() => getStoredInvitations());
  const [targetLeaderId, setTargetLeaderId] = useState<string>(profiles[1]?.id || profiles[0]?.id || '');
  const [challengeTimeControl, setChallengeTimeControl] = useState<ChessTimeControl>('5m');
  const [challengeColor, setChallengeColor] = useState<'white' | 'black' | 'random'>('random');
  const [challengeSuccessMsg, setChallengeSuccessMsg] = useState<string | null>(null);

  const currentUserProfile = profiles.find((p) => p.id === currentUserId);

  useEffect(() => {
    const handleSync = () => {
      setInvitations(getStoredInvitations());
      setSolvedIds(getSolvedPuzzleIds());
    };
    window.addEventListener('leap-chess-event', handleSync);
    return () => window.removeEventListener('leap-chess-event', handleSync);
  }, []);

  // Send new challenge
  const handleSendChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if(!currentUserProfile || currentUserProfile.status !== 'Approved') {
      setChallengeSuccessMsg(isAr ? 'يلزم حساب موافق عليه لإرسال التحدي.' : 'An approved account is required to send a challenge.');
      return;
    }

    const targetLeader = profiles.find((p) => p.id === targetLeaderId);
    const newInvitation: ChessGameInvitation = {
      id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      senderId: currentUserProfile.id,
      senderName: currentUserProfile?.fullName || 'LEAP Leader',
      senderRole: currentUserProfile?.role,
      senderCity: currentUserProfile?.city,
      senderPhoto: currentUserProfile?.photo,
      senderGender: currentUserProfile?.gender,
      targetId: targetLeaderId,
      targetName: targetLeader ? targetLeader.fullName : isAr ? 'طاولة عامة' : 'Open Table',
      timeControl: challengeTimeControl,
      preferredColor: challengeColor,
      status: 'pending',
      createdAt: new Date().toISOString(),
      roomId: `room-${Date.now()}`,
    };

    const updated = [newInvitation, ...invitations];
    setInvitations(updated);
    saveStoredInvitations(updated);

    setChallengeSuccessMsg(
      isAr
        ? `تم إرسال التحدي بنجاح إلى ${newInvitation.targetName}!`
        : `Challenge sent successfully to ${newInvitation.targetName}!`
    );

    setTimeout(() => {
      setChallengeSuccessMsg(null);
    }, 4000);
  };

  const handleAcceptChallenge = (invite: ChessGameInvitation) => {
    const updated = invitations.map((inv) =>
      inv.id === invite.id ? { ...inv, status: 'accepted' as const } : inv
    );
    setInvitations(updated);
    saveStoredInvitations(updated);

    const opponent = profiles.find((p) => p.id === invite.senderId);
    if (onStartGameWithOpponent) {
      onStartGameWithOpponent('invite-online', opponent, invite.timeControl);
    }
  };

  const handleDeclineChallenge = (inviteId: string) => {
    const updated = invitations.map((inv) =>
      inv.id === inviteId ? { ...inv, status: 'declined' as const } : inv
    );
    setInvitations(updated);
    saveStoredInvitations(updated);
  };

  const filteredPuzzles = CHESS_PUZZLES_DATA.filter((p) => {
    if (puzzleFilter === 'all') return true;
    if (puzzleFilter === 'solved') return solvedIds.includes(p.id);
    if (puzzleFilter === 'unsolved') return !solvedIds.includes(p.id);
    return p.difficulty === puzzleFilter || p.category === puzzleFilter;
  });

  const nextPuzzle = () => {
    if (!selectedPuzzle) return;
    const currentIndex = CHESS_PUZZLES_DATA.findIndex((p) => p.id === selectedPuzzle.id);
    const nextIndex = (currentIndex + 1) % CHESS_PUZZLES_DATA.length;
    setSelectedPuzzle(CHESS_PUZZLES_DATA[nextIndex]);
  };

  return (
    <div className="space-y-6">
      {/* Sub navigation buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-[#073D55]/15 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setSubTab('tactical-puzzles');
              setSelectedPuzzle(null);
            }}
            className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              subTab === 'tactical-puzzles'
                ? 'bg-[#073D55] text-white shadow-xs'
                : 'text-slate-600 hover:bg-[#F4FAFC]'
            }`}
          >
            <span className="material-symbols-outlined text-lg text-amber-400">extension</span>
            <span>{isAr ? 'الألغاز والتحديات التكتيكية' : 'Tactical Puzzles'}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#073D55] text-[10px] font-black">
              {solvedIds.length}/{CHESS_PUZZLES_DATA.length}
            </span>
          </button>

          <button
            onClick={() => setSubTab('direct-challenges')}
            className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              subTab === 'direct-challenges'
                ? 'bg-[#073D55] text-white shadow-xs'
                : 'text-slate-600 hover:bg-[#F4FAFC]'
            }`}
          >
            <span className="material-symbols-outlined text-lg text-teal-400">sports_kabaddi</span>
            <span>{isAr ? 'تحديات القادة المباشرة' : 'Direct Leader Challenges'}</span>
            {invitations.filter((i) => i.status === 'pending').length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-teal-500 text-white text-[10px] font-black animate-pulse">
                {invitations.filter((i) => i.status === 'pending').length}
              </span>
            )}
          </button>

          <button
            onClick={() => setSubTab('ai-gauntlet')}
            className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              subTab === 'ai-gauntlet'
                ? 'bg-[#073D55] text-white shadow-xs'
                : 'text-slate-600 hover:bg-[#F4FAFC]'
            }`}
          >
            <span className="material-symbols-outlined text-lg text-amber-400">smart_toy</span>
            <span>{isAr ? 'تحدي أساتذة الذكاء الاصطناعي' : 'AI Grandmaster Gauntlet'}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: TACTICAL PUZZLES */}
      {subTab === 'tactical-puzzles' && (
        <div className="space-y-6">
          {selectedPuzzle ? (
            <ChessPuzzleSolver
              puzzle={selectedPuzzle}
              onSolved={(id) => {
                if (!solvedIds.includes(id)) {
                  setSolvedIds([...solvedIds, id]);
                }
              }}
              onNext={nextPuzzle}
              onClose={() => setSelectedPuzzle(null)}
            />
          ) : (
            <div className="space-y-4">
              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', labelAr: 'الكل', labelEn: 'All Puzzles' },
                  { id: 'unsolved', labelAr: 'غير محلولة', labelEn: 'Unsolved' },
                  { id: 'solved', labelAr: 'المحلولة', labelEn: 'Solved' },
                  { id: 'beginner', labelAr: 'مبتدئ', labelEn: 'Beginner' },
                  { id: 'intermediate', labelAr: 'متوسط', labelEn: 'Intermediate' },
                  { id: 'advanced', labelAr: 'متقدم', labelEn: 'Advanced' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setPuzzleFilter(f.id)}
                    className={`py-1.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                      puzzleFilter === f.id
                        ? 'bg-[#073D55] text-white border-[#073D55]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {isAr ? f.labelAr : f.labelEn}
                  </button>
                ))}
              </div>

              {/* Puzzle Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPuzzles.map((puzzle) => {
                  const isSolved = solvedIds.includes(puzzle.id);
                  return (
                    <div
                      key={puzzle.id}
                      className={`bg-white rounded-2xl border p-4 transition-all duration-200 hover:shadow-md flex flex-col justify-between ${
                        isSolved ? 'border-emerald-200 bg-emerald-50/20' : 'border-[#073D55]/15'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black ${
                                isSolved
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {isSolved ? '✓' : '♟'}
                            </span>
                            <h4 className="font-bold text-[#073D55] text-sm">
                              {isAr ? puzzle.titleAr : puzzle.titleEn}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 text-amber-800 text-[11px] font-black shrink-0">
                            <span>+{puzzle.ratingPoints}</span>
                            <span className="text-[9px]">{isAr ? 'نقطة' : 'pts'}</span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                          {isAr ? puzzle.descriptionAr : puzzle.descriptionEn}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold uppercase">
                            {puzzle.difficulty}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#F4FAFC] text-[#073D55] font-semibold">
                            {puzzle.category.replace('_', ' ')}
                          </span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-1 font-medium">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                puzzle.playerColor === 'w' ? 'bg-slate-300 border border-slate-500' : 'bg-slate-800'
                              }`}
                            />
                            {puzzle.playerColor === 'w' ? (isAr ? 'الأبيض' : 'White') : (isAr ? 'الأسود' : 'Black')}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => setSelectedPuzzle(puzzle)}
                        className={`w-full mt-4 py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors ${
                          isSolved
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300'
                            : 'bg-[#073D55] text-white hover:bg-[#063347] shadow-xs'
                        }`}
                      >
                        <span className="material-symbols-outlined text-base">
                          {isSolved ? 'restart_alt' : 'play_arrow'}
                        </span>
                        <span>
                          {isSolved
                            ? isAr
                              ? 'إعادة التحدي'
                              : 'Replay Challenge'
                            : isAr
                            ? 'حل اللغز التكتيكي'
                            : 'Solve Puzzle'}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DIRECT LEADER CHALLENGES */}
      {subTab === 'direct-challenges' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Challenge Form */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#073D55]/15 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
                <span className="material-symbols-outlined text-2xl">send</span>
              </div>
              <div>
                <h3 className="font-bold text-[#073D55] text-sm md:text-base">
                  {isAr ? 'إرسال تحدي جديد لقائد' : 'Challenge a LEAP Leader'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isAr ? 'حدد الخصم وإعدادات الوقت المفضلة' : 'Select opponent & time control'}
                </p>
              </div>
            </div>

            {challengeSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fade-in">
                <span className="material-symbols-outlined text-base">check_circle</span>
                <span>{challengeSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSendChallenge} className="space-y-4 text-xs">
              {/* Opponent Selector */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  {isAr ? 'اختر القائد المنافس:' : 'Select Opponent:'}
                </label>
                <select
                  value={targetLeaderId}
                  onChange={(e) => setTargetLeaderId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#073D55]"
                >
                  <option value="public">{isAr ? '🌐 طاولة مفتوحة للجميع في البهو' : '🌐 Open Lobby Table (Public)'}</option>
                  {profiles
                    .filter((p) => p.id !== currentUserId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} - {p.role} ({p.city})
                      </option>
                    ))}
                </select>
              </div>

              {/* Time Control */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  {isAr ? 'زمن المباراة:' : 'Time Control:'}
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: '1m', label: '1 min', tag: 'Bullet' },
                    { id: '3m', label: '3 min', tag: 'Blitz' },
                    { id: '5m', label: '5 min', tag: 'Blitz' },
                    { id: '10m', label: '10 min', tag: 'Rapid' },
                  ].map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => setChallengeTimeControl(t.id as ChessTimeControl)}
                      className={`p-2 rounded-xl border text-center font-bold transition-all ${
                        challengeTimeControl === t.id
                          ? 'bg-[#073D55] text-white border-[#073D55] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="text-xs">{t.label}</div>
                      <div className="text-[9px] opacity-80">{t.tag}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Preferred Color */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  {isAr ? 'اللون المفضل:' : 'Preferred Color:'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'white', labelAr: 'أبيض ⚪', labelEn: 'White ⚪' },
                    { id: 'black', labelAr: 'أسود ⚫', labelEn: 'Black ⚫' },
                    { id: 'random', labelAr: 'عشوائي 🎲', labelEn: 'Random 🎲' },
                  ].map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => setChallengeColor(c.id as any)}
                      className={`py-2 px-2 rounded-xl border text-center font-bold transition-all ${
                        challengeColor === c.id
                          ? 'bg-[#073D55] text-white border-[#073D55] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {isAr ? c.labelAr : c.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all"
              >
                <span className="material-symbols-outlined text-base">send</span>
                <span>{isAr ? 'إرسال التحدي المباشر' : 'Send Direct Challenge'}</span>
              </button>
            </form>
          </div>

          {/* Active Challenges List */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#073D55] text-sm md:text-base flex items-center gap-2">
                <span className="material-symbols-outlined text-teal-600">forum</span>
                <span>{isAr ? 'سجل التحديات النشطة والمعلقة' : 'Active & Pending Challenges'}</span>
              </h3>
              <span className="text-xs text-slate-500 font-medium">
                {invitations.length} {isAr ? 'تحديات' : 'challenges'}
              </span>
            </div>

            {invitations.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-slate-500 text-xs">
                <span className="material-symbols-outlined text-4xl text-slate-300 mb-2 block">
                  sports_kabaddi
                </span>
                {isAr
                  ? 'لا توجد تحديات حالياً. قم بإرسال التحدي الأول لأحد القادة!'
                  : 'No active challenges yet. Send a challenge from the left panel!'}
              </div>
            ) : (
              <div className="space-y-3">
                {invitations.map((inv) => {
                  const isIncoming = inv.targetId === currentUserId || inv.targetId === 'public';
                  const isSentByMe = inv.senderId === currentUserId;

                  return (
                    <div
                      key={inv.id}
                      className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 ${
                        inv.status === 'pending'
                          ? 'border-amber-200 bg-amber-50/10'
                          : inv.status === 'accepted'
                          ? 'border-emerald-200 bg-emerald-50/10'
                          : 'border-slate-200 opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-white">
                          <LeaderAvatar
                            photo={inv.senderPhoto}
                            gender={inv.senderGender}
                            name={inv.senderName}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#073D55] text-xs md:text-sm">
                              {inv.senderName}
                            </span>
                            <span className="text-[10px] text-slate-400">vs</span>
                            <span className="font-bold text-[#073D55] text-xs md:text-sm">
                              {inv.targetName || 'Open Lobby'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="font-semibold text-teal-700 bg-teal-50 px-2 py-0.2 rounded border border-teal-200">
                              ⏱️ {inv.timeControl}
                            </span>
                            <span>•</span>
                            <span className="capitalize">{inv.preferredColor}</span>
                            <span>•</span>
                            <span>{new Date(inv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2">
                        {inv.status === 'pending' && isIncoming && (
                          <>
                            <button
                              onClick={() => handleAcceptChallenge(inv)}
                              className="py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
                            >
                              <span className="material-symbols-outlined text-sm">check</span>
                              <span>{isAr ? 'قبول وبدء' : 'Accept'}</span>
                            </button>
                            <button
                              onClick={() => handleDeclineChallenge(inv.id)}
                              className="py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors"
                            >
                              <span className="material-symbols-outlined text-sm">close</span>
                              <span>{isAr ? 'رفض' : 'Decline'}</span>
                            </button>
                          </>
                        )}

                        {inv.status === 'pending' && isSentByMe && (
                          <span className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold flex items-center gap-1 animate-pulse">
                            <span className="material-symbols-outlined text-sm">hourglass_top</span>
                            <span>{isAr ? 'بانتظار قبول الخصم' : 'Pending response'}</span>
                          </span>
                        )}

                        {inv.status === 'accepted' && (
                          <button
                            onClick={() => {
                              const opp = profiles.find(
                                (p) => p.id === (isSentByMe ? inv.targetId : inv.senderId)
                              );
                              if (onStartGameWithOpponent) {
                                onStartGameWithOpponent('invite-online', opp, inv.timeControl);
                              }
                            }}
                            className="py-1.5 px-3 rounded-xl bg-[#073D55] hover:bg-[#063347] text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
                          >
                            <span className="material-symbols-outlined text-sm">play_arrow</span>
                            <span>{isAr ? 'دخول الرقعة' : 'Enter Match'}</span>
                          </button>
                        )}

                        {inv.status === 'declined' && (
                          <span className="text-xs text-rose-600 font-semibold">
                            {isAr ? 'تم الرفض' : 'Declined'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AI GAUNTLET */}
      {subTab === 'ai-gauntlet' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              id: 'easy',
              titleAr: 'المتدرب الذكي (Novice Bot)',
              titleEn: 'Novice Cadet Bot',
              descAr: 'مستوى تأسيسي للمبتدئين للتدريب على النقلات الأساسية وحماية القطع.',
              descEn: 'Foundational difficulty for training fundamental moves and tactical safety.',
              rating: 1200,
              icon: 'school',
              badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
              btnColor: 'bg-emerald-600 hover:bg-emerald-700',
            },
            {
              id: 'medium',
              titleAr: 'المرشد التكتيكي (Tactical Mentor)',
              titleEn: 'Tactical Mentor Bot',
              descAr: 'مستوى متوازن يطبق خوارزمية Minimax ويستغل أخطاء الخصم التكتيكية.',
              descEn: 'Balanced AI applying 2-depth Minimax calculation with positional awareness.',
              rating: 1650,
              icon: 'psychology',
              badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
              btnColor: 'bg-amber-600 hover:bg-amber-700',
            },
            {
              id: 'hard',
              titleAr: 'أستاذ LEAP الكبير (Grandmaster Bot)',
              titleEn: 'LEAP Grandmaster Bot',
              descAr: 'أعلى مستوى استراتيجي مع تقييم عميق للوضعيات وافتتاحيات شطرنج متقدمة.',
              descEn: 'Deep tactical search, aggressive piece evaluation, and endgame mastery.',
              rating: 2100,
              icon: 'military_tech',
              badgeColor: 'bg-purple-50 text-purple-800 border-purple-200',
              btnColor: 'bg-[#073D55] hover:bg-[#063347]',
            },
          ].map((bot) => (
            <div
              key={bot.id}
              className="bg-white rounded-2xl border border-[#073D55]/15 p-5 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-md transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-[#073D55] text-amber-400 flex items-center justify-center shadow-xs">
                    <span className="material-symbols-outlined text-2xl">{bot.icon}</span>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-black border ${bot.badgeColor}`}>
                    ELO ~{bot.rating}
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-[#073D55] text-base">
                    {isAr ? bot.titleAr : bot.titleEn}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {isAr ? bot.descAr : bot.descEn}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (onStartGameWithOpponent) {
                    onStartGameWithOpponent('ai', undefined, '5m', bot.id as ChessAIDifficulty);
                  }
                }}
                className={`w-full py-3 px-4 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all ${bot.btnColor}`}
              >
                <span className="material-symbols-outlined text-base">play_arrow</span>
                <span>{isAr ? 'بدء التحدي الفوري' : 'Challenge Bot Now'}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
