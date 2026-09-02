import React, { useState, useMemo, useEffect } from 'react';
import { LeaderProfile } from '../../types';
import { ChessMatchResult, ChessPlayerRank, ChessRankTier } from '../../types/chess';
import { computePlayerRanks } from '../../utils/chessLeaderboard';
import { fetchChessResults } from '../../utils/chessApi';
import { LeaderAvatar } from '../GhostAvatar';
import { useLanguage } from '../../context/LanguageContext';

interface ChessRanksLeaderboardProps {
  profiles: LeaderProfile[];
  currentUserId?: string;
  onChallengePlayer?: (profile: LeaderProfile) => void;
}

export const ChessRanksLeaderboard: React.FC<ChessRanksLeaderboardProps> = ({
  profiles,
  currentUserId = 'lead-owner-hcct',
  onChallengePlayer,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTier, setSelectedTier] = useState<string>('all');

  // Ranks are computed from the server's record of finished games, not from this
  // browser's. A leaderboard built from localStorage showed every participant a
  // different table and lost a rank when site data was cleared; it was private to a
  // device, which is the one thing a leaderboard must never be.
  const [results, setResults] = useState<ChessMatchResult[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void fetchChessResults()
        .then(next => { if (!cancelled) { setResults(next); setLoadError(null); } })
        .catch(error => { if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Standings could not be loaded.'); });
    };
    load();
    // A finished game anywhere in the app should move the table.
    window.addEventListener('leap-chess-event', load);
    return () => { cancelled = true; window.removeEventListener('leap-chess-event', load); };
  }, []);

  const rankedPlayers = useMemo(() => {
    return computePlayerRanks(profiles, results ?? []);
  }, [profiles, results]);

  // Top 3 for Podium
  const top3 = useMemo(() => {
    return rankedPlayers.slice(0, 3);
  }, [rankedPlayers]);

  // Filtered List
  const filteredPlayers = useMemo(() => {
    return rankedPlayers.filter((p) => {
      if (selectedTier !== 'all' && p.tier !== selectedTier) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const name = p.name.toLowerCase();
        const city = p.city?.toLowerCase() || '';
        const role = p.role?.toLowerCase() || '';
        if (!name.includes(q) && !city.includes(q) && !role.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [rankedPlayers, selectedTier, searchQuery]);

  const getTierBadge = (tier: ChessRankTier) => {
    switch (tier) {
      case 'LEAP Grandmaster':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Master Candidate':
        return 'bg-purple-100 text-purple-900 border-purple-300';
      case 'Senior Strategist':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'Tactical Leader':
        return 'bg-teal-100 text-teal-900 border-teal-300';
      case 'Challenger':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  return (
    <div className="space-y-6">
      <p role="note" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{isAr ? 'نتائج تدريب محلية غير موثقة. يبدأ الجميع من 1200 نقطة دون مباريات سابقة. هذا ليس تصنيف إيلو رسميًا.' : 'Local, unverified practice results. Everyone starts at 1200 points with no prior games. This is not an official Elo rating.'}</p>
      {/* Top 3 Podium Cards */}
      {top3.length >= 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          {/* 2nd Place (Silver) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm text-center relative flex flex-col justify-between order-2 md:order-1 transform md:translate-y-4">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-slate-200 text-slate-700 font-black text-xs px-3 py-0.5 rounded-full border border-slate-300 flex items-center gap-1 shadow-xs">
              <span>🥈 #2</span>
              <span>{isAr ? 'الوصيف' : 'Silver'}</span>
            </div>

            <div className="pt-2 flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-slate-300 shadow-xs mb-3 bg-white">
                <LeaderAvatar
                  photo={top3[1].photo}
                  gender={top3[1].gender}
                  name={top3[1].name}
                  className="w-full h-full object-cover"
                />
              </div>

              <h4 className="font-bold text-[#073D55] text-base">{top3[1].name}</h4>
              <p className="text-xs text-slate-500">{top3[1].city}</p>

              <div className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-slate-50 border border-slate-200 text-[#073D55] font-black text-sm">
                <span>⚡ {top3[1].rating}</span>
                <span className="text-[10px] text-slate-400">{isAr ? 'نقاط' : 'Points'}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-1 text-[11px]">
              <div>
                <span className="text-slate-400 block">{isAr ? 'فوز' : 'W'}</span>
                <span className="font-black text-emerald-700">{top3[1].wins}</span>
              </div>
              <div>
                <span className="text-slate-400 block">{isAr ? 'خسارة' : 'L'}</span>
                <span className="font-black text-rose-700">{top3[1].losses}</span>
              </div>
              <div>
                <span className="text-slate-400 block">{isAr ? 'معدل' : 'Win %'}</span>
                <span className="font-black text-teal-700">{top3[1].winRate}%</span>
              </div>
            </div>
          </div>

          {/* 1st Place (Gold Champion) */}
          <div className="bg-gradient-to-b from-amber-500/10 via-white to-white rounded-3xl border-2 border-amber-400 p-6 shadow-md text-center relative flex flex-col justify-between order-1 md:order-2">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-amber-400 text-[#073D55] font-black text-xs px-4 py-1 rounded-full border border-amber-300 flex items-center gap-1.5 shadow-md animate-pulse">
              <span>👑 #1</span>
              <span>{isAr ? 'بطل الرقعة' : 'Champion'}</span>
            </div>

            <div className="pt-3 flex flex-col items-center">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-amber-400 shadow-md mb-3 bg-white relative">
                <LeaderAvatar
                  photo={top3[0].photo}
                  gender={top3[0].gender}
                  name={top3[0].name}
                  className="w-full h-full object-cover"
                />
              </div>

              <h4 className="font-black text-[#073D55] text-lg">{top3[0].name}</h4>
              <p className="text-xs text-slate-500">{top3[0].city} • {top3[0].role}</p>

              <div className="mt-2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/50 text-[#073D55] font-black text-base">
                <span>🏆 {top3[0].rating}</span>
                <span className="text-xs text-amber-800">{isAr ? 'نقاط' : 'Points'}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-amber-100 grid grid-cols-3 gap-1 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">{isAr ? 'فوز' : 'W'}</span>
                <span className="font-black text-emerald-700">{top3[0].wins}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">{isAr ? 'خسارة' : 'L'}</span>
                <span className="font-black text-rose-700">{top3[0].losses}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">{isAr ? 'معدل الفوز' : 'Win Rate'}</span>
                <span className="font-black text-teal-700">{top3[0].winRate}%</span>
              </div>
            </div>
          </div>

          {/* 3rd Place (Bronze) */}
          <div className="bg-white rounded-3xl border border-amber-200/80 p-5 shadow-sm text-center relative flex flex-col justify-between order-3 md:order-3 transform md:translate-y-4">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-700/20 text-amber-900 font-black text-xs px-3 py-0.5 rounded-full border border-amber-600/30 flex items-center gap-1 shadow-xs">
              <span>🥉 #3</span>
              <span>{isAr ? 'المركز الثالث' : 'Bronze'}</span>
            </div>

            <div className="pt-2 flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-amber-600/40 shadow-xs mb-3 bg-white">
                <LeaderAvatar
                  photo={top3[2].photo}
                  gender={top3[2].gender}
                  name={top3[2].name}
                  className="w-full h-full object-cover"
                />
              </div>

              <h4 className="font-bold text-[#073D55] text-base">{top3[2].name}</h4>
              <p className="text-xs text-slate-500">{top3[2].city}</p>

              <div className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-[#073D55] font-black text-sm">
                <span>⚡ {top3[2].rating}</span>
                <span className="text-[10px] text-slate-400">{isAr ? 'نقاط' : 'Points'}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-1 text-[11px]">
              <div>
                <span className="text-slate-400 block">{isAr ? 'فوز' : 'W'}</span>
                <span className="font-black text-emerald-700">{top3[2].wins}</span>
              </div>
              <div>
                <span className="text-slate-400 block">{isAr ? 'خسارة' : 'L'}</span>
                <span className="font-black text-rose-700">{top3[2].losses}</span>
              </div>
              <div>
                <span className="text-slate-400 block">{isAr ? 'معدل' : 'Win %'}</span>
                <span className="font-black text-teal-700">{top3[2].winRate}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Table Header */}
      <div className="bg-white p-4 rounded-2xl border border-[#073D55]/15 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <span aria-hidden="true" className="material-symbols-outlined absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 text-lg">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'ابحث عن قائد، مدينة أو رتبة...' : 'Search leader by name, city or role...'}
              className="w-full pl-9 pr-4 rtl:pr-9 rtl:pl-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#073D55]"
            />
          </div>

          <div className="text-xs text-slate-500 font-semibold">
            {filteredPlayers.length} {isAr ? 'قادة مصنفين' : 'ranked leaders'}
          </div>
        </div>

        {/* Tier filter buttons */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 text-xs">
          {[
            { id: 'all', labelAr: 'جميع الرتب', labelEn: 'All Ranks' },
            { id: 'LEAP Grandmaster', labelAr: 'أستاذ كبير 👑', labelEn: 'Grandmaster 👑' },
            { id: 'Master Candidate', labelAr: 'مرشح أستاذ 🎖️', labelEn: 'Candidate 🎖️' },
            { id: 'Senior Strategist', labelAr: 'استراتيجي ⚡', labelEn: 'Strategist ⚡' },
            { id: 'Tactical Leader', labelAr: 'قائد تكتيكي ♟️', labelEn: 'Tactical ♟️' },
            { id: 'Challenger', labelAr: 'متحدي ⭐', labelEn: 'Challenger ⭐' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedTier(t.id)}
              className={`py-1 px-3 rounded-lg border font-bold transition-colors ${
                selectedTier === t.id
                  ? 'bg-[#073D55] text-white border-[#073D55]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {isAr ? t.labelAr : t.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Ranks Table */}
      <div className="bg-white rounded-2xl border border-[#073D55]/15 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left rtl:text-right border-collapse">
            <thead>
              <tr className="bg-[#F4FAFC] text-[#073D55] font-black border-b border-[#073D55]/15 text-[11px] uppercase tracking-wider">
                <th scope="col" className="py-3 px-4 text-center w-12">{isAr ? 'الترتيب' : 'Rank'}</th>
                <th scope="col" className="py-3 px-4">{isAr ? 'القائد' : 'Leader'}</th>
                <th scope="col" className="py-3 px-4 text-center">{isAr ? 'نقاط التدريب' : 'Practice points'}</th>
                <th scope="col" className="py-3 px-4 text-center">{isAr ? 'الرتبة' : 'Tier'}</th>
                <th scope="col" className="py-3 px-4 text-center">{isAr ? 'السجل (ف/خ/ت)' : 'Record (W/L/D)'}</th>
                <th scope="col" className="py-3 px-4 text-center">{isAr ? 'معدل الفوز' : 'Win %'}</th>
                <th scope="col" className="py-3 px-4 text-center">{isAr ? 'التحدي' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPlayers.map((player) => {
                // The standings cover the whole programme; the directory in memory is one
                // page of it. Every row carries the name, city, role and photo it needs
                // already, so a row is rendered — and challengeable — whether or not that
                // participant happens to be loaded.
                const loaded = profiles.find((p) => p.id === player.profileId);
                const profile = loaded ?? ({
                  id: player.profileId, fullName: player.name, city: player.city,
                  role: player.role, photo: player.photo, gender: player.gender,
                } as LeaderProfile);
                const isTop1 = player.rank === 1;
                const isTop2 = player.rank === 2;
                const isTop3 = player.rank === 3;

                return (
                  <tr
                    key={player.profileId}
                    className={`hover:bg-[#F4FAFC]/80 transition-colors ${
                      player.profileId === currentUserId ? 'bg-amber-50/30 font-semibold' : ''
                    }`}
                  >
                    {/* Rank Number */}
                    <td className="py-3.5 px-4 text-center">
                      {isTop1 ? (
                        <span className="w-7 h-7 rounded-xl bg-amber-400 text-[#073D55] font-black inline-flex items-center justify-center shadow-xs">
                          1
                        </span>
                      ) : isTop2 ? (
                        <span className="w-7 h-7 rounded-xl bg-slate-200 text-slate-800 font-black inline-flex items-center justify-center shadow-xs">
                          2
                        </span>
                      ) : isTop3 ? (
                        <span className="w-7 h-7 rounded-xl bg-amber-100 text-amber-900 font-black inline-flex items-center justify-center shadow-xs">
                          3
                        </span>
                      ) : (
                        <span className="font-bold text-slate-500">#{player.rank}</span>
                      )}
                    </td>

                    {/* Profile details */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                          <LeaderAvatar
                            photo={player.photo}
                            gender={player.gender}
                            name={player.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-bold text-[#073D55] flex items-center gap-1.5">
                            <span>{player.name}</span>
                            {player.profileId === currentUserId && (
                              <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-black">
                                {isAr ? 'أنت' : 'You'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                            <span>{player.city}</span>
                            <span>•</span>
                            <span className="line-clamp-1">{player.role}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Rating ELO */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-center gap-1 font-black text-sm text-[#073D55]">
                        <span className="text-amber-500">⚡</span>
                        <span>{player.rating}</span>
                      </div>
                    </td>

                    {/* Tier badge */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${getTierBadge(
                          player.tier
                        )}`}
                      >
                        {player.tier}
                      </span>
                    </td>

                    {/* Match record */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="font-mono text-[11px] text-slate-600">
                        <span className="text-emerald-700 font-bold">{player.wins}</span>
                        <span className="text-slate-300"> / </span>
                        <span className="text-rose-700 font-bold">{player.losses}</span>
                        <span className="text-slate-300"> / </span>
                        <span className="text-slate-500">{player.draws}</span>
                      </div>
                    </td>

                    {/* Win rate */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex flex-col items-center">
                        <span className="font-bold text-teal-700">{player.winRate}%</span>
                        <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                          <div
                            className="bg-teal-500 h-full rounded-full"
                            style={{ width: `${player.winRate}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Action Challenge button */}
                    <td className="py-3.5 px-4 text-center">
                      {profile.id !== currentUserId ? (
                        <button
                          onClick={() => onChallengePlayer && onChallengePlayer(profile)}
                          className="py-1.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] inline-flex items-center gap-1 shadow-xs transition-colors"
                        >
                          <span aria-hidden="true" className="material-symbols-outlined text-sm">sports_kabaddi</span>
                          <span>{isAr ? 'تحدي' : 'Challenge'}</span>
                        </button>
                      ) : (
                        <span className="text-slate-300 text-xs">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
