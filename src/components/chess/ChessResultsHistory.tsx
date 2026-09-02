import React, { useState, useEffect, useMemo } from 'react';
import { LeaderProfile } from '../../types';
import { ChessMatchResult } from '../../types/chess';
import { clearPracticeMatches, getStoredMatchResults } from '../../utils/chessLeaderboard';
import { fetchChessResults } from '../../utils/chessApi';
import { LeaderAvatar } from '../GhostAvatar';
import { useLanguage } from '../../context/LanguageContext';

interface ChessResultsHistoryProps {
  profiles: LeaderProfile[];
  currentUserId?: string;
  onReplayMatch?: (match: ChessMatchResult) => void;
}

export const ChessResultsHistory: React.FC<ChessResultsHistoryProps> = ({
  profiles,
  currentUserId = 'lead-owner-hcct',
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  // Two sources, deliberately: finished online games come from the server and are the
  // same for everyone, while practice against the engine or on one device stays in this
  // browser. Merging them here keeps one list on screen without pretending the practice
  // games are part of the shared record.
  const [onlineMatches, setOnlineMatches] = useState<ChessMatchResult[]>([]);
  const [practiceMatches, setPracticeMatches] = useState<ChessMatchResult[]>(() =>
    getStoredMatchResults(profiles)
  );
  const matches = useMemo(
    () => [...onlineMatches, ...practiceMatches].sort((a, b) => b.date.localeCompare(a.date)),
    [onlineMatches, practiceMatches]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterOutcome, setFilterOutcome] = useState<'all' | '1-0' | '0-1' | '1/2-1/2'>('all');
  const [filterMode, setFilterMode] = useState<string>('all');
  const [selectedMatch, setSelectedMatch] = useState<ChessMatchResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    const handleUpdate = () => {
      setPracticeMatches(getStoredMatchResults(profiles));
      void fetchChessResults()
        .then(next => { if (!cancelled) setOnlineMatches(next); })
        // The practice list still renders if the programme record is unreachable.
        .catch(() => {});
    };
    handleUpdate();
    window.addEventListener('leap-chess-event', handleUpdate);
    return () => { cancelled = true; window.removeEventListener('leap-chess-event', handleUpdate); };
  }, [profiles]);

  // Statistics calculation
  const stats = useMemo(() => {
    const total = matches.length;
    const whiteWins = matches.filter((m) => m.resultScore === '1-0').length;
    const blackWins = matches.filter((m) => m.resultScore === '0-1').length;
    const draws = matches.filter((m) => m.resultScore === '1/2-1/2').length;
    const avgMoves =
      total > 0
        ? Math.round(matches.reduce((acc, m) => acc + (m.movesCount || 0), 0) / total)
        : 0;

    return { total, whiteWins, blackWins, draws, avgMoves };
  }, [matches]);

  // Filter matches
  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      // Outcome filter
      if (filterOutcome !== 'all' && m.resultScore !== filterOutcome) return false;

      // Mode filter
      if (filterMode !== 'all' && m.mode !== filterMode) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const wName = m.whitePlayer?.name?.toLowerCase() || '';
        const bName = m.blackPlayer?.name?.toLowerCase() || '';
        const wCity = m.whitePlayer?.city?.toLowerCase() || '';
        const bCity = m.blackPlayer?.city?.toLowerCase() || '';
        const reason = m.reasonText?.toLowerCase() || '';

        if (
          !wName.includes(q) &&
          !bName.includes(q) &&
          !wCity.includes(q) &&
          !bCity.includes(q) &&
          !reason.includes(q)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [matches, filterOutcome, filterMode, searchQuery]);

  // Only the practice log is this browser's to clear. Online games are the programme's
  // shared record and are not erasable from a results screen.
  const handleClearPractice = () => {
    const message = isAr
      ? 'سيتم مسح مباريات التدريب المحفوظة على هذا المتصفح فقط. تبقى المباريات المباشرة في سجل البرنامج.'
      : 'This clears only the practice games saved in this browser. Online games stay in the programme record.';
    if (window.confirm(message)) {
      setPracticeMatches(clearPracticeMatches());
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats KPI Header */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-[#073D55]/15 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#073D55]/10 text-[#073D55] flex items-center justify-center font-black">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">sports_score</span>
          </div>
          <div>
            <div className="text-xl font-black text-[#073D55]">{stats.total}</div>
            <div className="text-[11px] text-slate-500 font-semibold">
              {isAr ? 'إجمالي المباريات' : 'Total Matches'}
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#073D55]/15 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-black">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">trophy</span>
          </div>
          <div>
            <div className="text-xl font-black text-amber-700">
              {stats.whiteWins} <span className="text-xs font-normal text-slate-400">/ {stats.blackWins}</span>
            </div>
            <div className="text-[11px] text-slate-500 font-semibold">
              {isAr ? 'فوز الأبيض / الأسود' : 'White / Black Wins'}
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#073D55]/15 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-black">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">handshake</span>
          </div>
          <div>
            <div className="text-xl font-black text-teal-700">{stats.draws}</div>
            <div className="text-[11px] text-slate-500 font-semibold">
              {isAr ? 'مباريات التعادل' : 'Draws'}
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#073D55]/15 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-black">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">timeline</span>
          </div>
          <div>
            <div className="text-xl font-black text-purple-700">{stats.avgMoves}</div>
            <div className="text-[11px] text-slate-500 font-semibold">
              {isAr ? 'متوسط النقلات' : 'Avg Moves/Game'}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#073D55]/15 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1 min-w-[240px]">
            <span aria-hidden="true" className="material-symbols-outlined absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 text-lg">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'بحث عن لاعب، مدينة أو تفاصيل النتيجة...' : 'Search by player, city or result...'}
              className="w-full pl-9 pr-4 rtl:pr-9 rtl:pl-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#073D55]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClearPractice}
              title={isAr ? 'مسح مباريات التدريب على هذا المتصفح' : 'Clear practice games on this browser'}
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50 transition-colors text-xs flex items-center gap-1"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">restart_alt</span>
              <span className="hidden sm:inline">{isAr ? 'مسح التدريب' : 'Clear practice'}</span>
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-xs">
          <span className="text-slate-400 font-semibold text-[11px]">{isAr ? 'النتيجة:' : 'Result:'}</span>
          {[
            { id: 'all', labelAr: 'الكل', labelEn: 'All Results' },
            { id: '1-0', labelAr: 'فوز الأبيض (1-0)', labelEn: 'White Won (1-0)' },
            { id: '0-1', labelAr: 'فوز الأسود (0-1)', labelEn: 'Black Won (0-1)' },
            { id: '1/2-1/2', labelAr: 'تعادل (½-½)', labelEn: 'Draw (½-½)' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterOutcome(f.id as any)}
              className={`py-1 px-2.5 rounded-lg border font-bold transition-colors ${
                filterOutcome === f.id
                  ? 'bg-[#073D55] text-white border-[#073D55]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {isAr ? f.labelAr : f.labelEn}
            </button>
          ))}

          <span className="text-slate-300 mx-1">|</span>

          <span className="text-slate-400 font-semibold text-[11px]">{isAr ? 'النمط:' : 'Mode:'}</span>
          {[
            { id: 'all', labelAr: 'الكل', labelEn: 'All Modes' },
            { id: 'invite-online', labelAr: 'تحديات مباشرة', labelEn: 'PVP Matches' },
            { id: 'ai', labelAr: 'ضد الذكاء الاصطناعي', labelEn: 'vs AI Bot' },
            { id: 'pass-and-play', labelAr: 'لعب محلي', labelEn: 'Pass & Play' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setFilterMode(m.id)}
              className={`py-1 px-2.5 rounded-lg border font-bold transition-colors ${
                filterMode === m.id
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {isAr ? m.labelAr : m.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      {filteredMatches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-500">
          <span aria-hidden="true" className="material-symbols-outlined text-5xl text-slate-300 mb-2 block">
            receipt_long
          </span>
          <p className="text-xs font-semibold">
            {isAr ? 'لا توجد نتائج مطابقة لبحثك.' : 'No match results found.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMatches.map((match) => {
            const isWhiteWinner = match.winner === 'w';
            const isBlackWinner = match.winner === 'b';
            const isDraw = match.winner === 'draw';

            return (
              <div
                key={match.id}
                className="bg-white rounded-2xl border border-[#073D55]/15 p-4 shadow-xs hover:shadow-md transition-all flex flex-wrap items-center justify-between gap-4"
              >
                {/* Players Matchup */}
                <div className="flex items-center gap-4 flex-1 min-w-[280px]">
                  {/* White Player */}
                  <div className="flex items-center gap-2.5 min-w-[140px]">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                      <LeaderAvatar
                        photo={match.whitePlayer?.photo}
                        gender={match.whitePlayer?.gender}
                        name={match.whitePlayer?.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-400" />
                        <span className="font-bold text-[#073D55] text-xs md:text-sm line-clamp-1">
                          {match.whitePlayer?.name}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {match.whitePlayer?.city || 'Aleppo'}
                      </div>
                    </div>
                  </div>

                  {/* Score Badge */}
                  <div className="flex flex-col items-center justify-center shrink-0 px-3">
                    <span
                      className={`text-sm md:text-base font-black px-3 py-1 rounded-xl tracking-wider ${
                        isDraw
                          ? 'bg-slate-100 text-slate-700 border border-slate-300'
                          : isWhiteWinner
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                          : 'bg-indigo-50 text-indigo-800 border border-indigo-300'
                      }`}
                    >
                      {match.resultScore}
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase">
                      {match.endReason.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Black Player */}
                  <div className="flex items-center gap-2.5 min-w-[140px]">
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shrink-0">
                      {match.blackPlayer?.isAI ? (
                        <div className="w-full h-full flex items-center justify-center text-amber-400">
                          <span aria-hidden="true" className="material-symbols-outlined text-xl">smart_toy</span>
                        </div>
                      ) : (
                        <LeaderAvatar
                          photo={match.blackPlayer?.photo}
                          gender={match.blackPlayer?.gender}
                          name={match.blackPlayer?.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-700" />
                        <span className="font-bold text-[#073D55] text-xs md:text-sm line-clamp-1">
                          {match.blackPlayer?.name}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {match.blackPlayer?.city || 'Virtual'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Match Metadata & Inspect Button */}
                <div className="flex items-center gap-3 border-t sm:border-t-0 pt-2 sm:pt-0 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="text-right rtl:text-left text-[11px] text-slate-500">
                    <div className="font-semibold text-slate-700 flex items-center gap-1.5 justify-end">
                      <span>⏱️ {match.timeControl}</span>
                      <span>•</span>
                      <span>♟️ {match.movesCount} {isAr ? 'نقلة' : 'moves'}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {new Date(match.date).toLocaleDateString(isAr ? 'ar-SY' : 'en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedMatch(match)}
                    className="py-2 px-3.5 rounded-xl bg-[#073D55] hover:bg-[#063347] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">visibility</span>
                    <span>{isAr ? 'تفاصيل النقلات' : 'Inspect'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Match Details Modal */}
      {selectedMatch && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#073D55]/20 shadow-2xl max-w-xl w-full p-6 space-y-5 animate-fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                  <span aria-hidden="true" className="material-symbols-outlined text-xl">receipt_long</span>
                </div>
                <div>
                  <h3 className="font-bold text-[#073D55] text-base">
                    {isAr ? 'تقرير ومجريات المباراة' : 'Match Moves & Analysis'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {new Date(selectedMatch.date).toLocaleString()}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedMatch(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {/* Matchup Header in Modal */}
            <div className="bg-[#F4FAFC] p-4 rounded-2xl border border-[#073D55]/15 flex items-center justify-between gap-4">
              <div className="text-center">
                <div className="font-bold text-[#073D55] text-xs md:text-sm">
                  {selectedMatch.whitePlayer?.name}
                </div>
                <div className="text-[10px] text-slate-500 font-medium">
                  {isAr ? 'الأبيض ⚪' : 'White ⚪'}
                </div>
              </div>

              <div className="text-center">
                <span className="text-lg font-black text-[#073D55] px-3 py-1 bg-white rounded-xl border border-[#073D55]/20">
                  {selectedMatch.resultScore}
                </span>
                <div className="text-[10px] font-bold text-teal-700 mt-1 uppercase">
                  {selectedMatch.endReason.replace('_', ' ')}
                </div>
              </div>

              <div className="text-center">
                <div className="font-bold text-[#073D55] text-xs md:text-sm">
                  {selectedMatch.blackPlayer?.name}
                </div>
                <div className="text-[10px] text-slate-500 font-medium">
                  {isAr ? 'الأسود ⚫' : 'Black ⚫'}
                </div>
              </div>
            </div>

            {/* Move History / SAN Notation */}
            <div>
              <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>{isAr ? 'سجل النقلات (Notation):' : 'Move History (SAN):'}</span>
                <span className="text-[11px] font-normal text-slate-500">
                  {selectedMatch.movesCount} {isAr ? 'نقلة' : 'moves'}
                </span>
              </h4>

              <div className="bg-slate-900 text-slate-200 p-4 rounded-2xl font-mono text-xs max-h-48 overflow-y-auto space-y-1">
                {selectedMatch.history && selectedMatch.history.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {selectedMatch.history.map((move, idx) => {
                      const moveNumber = Math.floor(idx / 2) + 1;
                      const isWhite = idx % 2 === 0;
                      return (
                        <div key={idx} className="flex items-center gap-1 text-[11px]">
                          {isWhite && <span className="text-amber-400 font-bold">{moveNumber}.</span>}
                          <span className={isWhite ? 'text-white' : 'text-slate-300'}>{move}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-slate-400 italic text-center py-4">
                    {isAr ? 'لا توجد نقلات مسجلة' : 'No notation recorded'}
                  </div>
                )}
              </div>
            </div>

            {/* Game Reason Summary */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-lg text-amber-600">info</span>
              <span>{selectedMatch.reasonText}</span>
            </div>

            <button
              onClick={() => setSelectedMatch(null)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
