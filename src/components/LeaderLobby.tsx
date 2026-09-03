import React, { useEffect, useState } from 'react';
import { CityOption, LeaderProfile, ProfileVisitPass, SiteSettings, UserRole } from '../types';
import { calculateProfileCompleteness } from '../utils/completeness';
import { LeaderBadgeIcon } from './LeaderBadgeIcon';
import { LeaderAvatar } from './GhostAvatar';
import { LeapLogoSvg } from './LeapLogoSvg';
import { useLanguage } from '../context/LanguageContext';
import { isAnyAdmin } from '../utils/roles';
import { canUserVisitProfile, getVisitPassForUser } from '../utils/visitPermissions';
import { getExecutiveBiography } from '../utils/executiveBiography';
import { normalizeGroupName, sortGroupNames } from '../utils/groupUtils';
import type { DirectoryPage, DirectoryQuery } from '../utils/profileApi';

interface LeaderLobbyProps {
  profiles: LeaderProfile[];
  directoryPage: DirectoryPage;
  directoryLoading: boolean;
  directoryError: string | null;
  onDirectoryQuery: (query?: DirectoryQuery) => Promise<DirectoryPage>;
  activeProfile: LeaderProfile | null;
  siteSettings?: SiteSettings;
  onSelectProfile: (id: string) => void;
  onNavigateRegister: () => void;
  onNavigateWizard: () => void;
  onNavigateAdmin?: () => void;
  isAdmin?: boolean;
  userRole?: UserRole;
  currentUserId?: string;
  visitPasses?: ProfileVisitPass[];
  onOpenVisitHub?: () => void;
}

export const LeaderLobby: React.FC<LeaderLobbyProps> = ({
  profiles,
  directoryPage,
  directoryLoading,
  directoryError,
  onDirectoryQuery,
  activeProfile,
  siteSettings,
  onSelectProfile,
  onNavigateRegister,
  onNavigateWizard,
  onNavigateAdmin,
  isAdmin = false,
  userRole = 'leader',
  currentUserId,
  visitPasses = [],
  onOpenVisitHub,
}) => {
  const { language, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');

  const isAr = language === 'ar';
  const [selectedGovernorate, setSelectedGovernorate] = useState<string>('all');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');

  const hasAdminAccess = isAnyAdmin(userRole) || isAdmin;
  const pendingCount = directoryPage.summary.statusCounts.pending;

  // Pending incoming requests to the current logged-in leader
  const incomingVisitRequests = visitPasses.filter(
    (p) => p.targetProfileId === currentUserId && p.type === 'request' && p.status === 'pending'
  );

  // Collect available governorates & groups from profiles
  const availableGovernorates = directoryPage.summary.cities.filter(city => city !== 'Syria');
  const availableGroups = sortGroupNames(directoryPage.summary.groups);

  const govMapAr: Record<string, string> = {
    Aleppo: 'حلب',
    Homs: 'حمص',
    Damascus: 'دمشق',
    Latakia: 'اللاذقية',
    Tartus: 'طرطوس',
    Hama: 'حماة',
    Kameshli: 'القامشلي',
    Qamishli: 'القامشلي',
    'As-Suwayda': 'السويداء',
    Suwayda: 'السويداء',
    Daraa: 'درعا',
    'Deir ez-Zor': 'دير الزور',
    Idlib: 'إدلب',
    Raqqa: 'الرقة',
  };

  const filteredProfiles = profiles;
  const currentPage = Math.floor(directoryPage.offset / directoryPage.limit) + 1;
  const pageCount = Math.max(1, Math.ceil(directoryPage.total / directoryPage.limit));

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void onDirectoryQuery({
        offset: 0,
        q: searchQuery.trim() || undefined,
        city: selectedGovernorate === 'all' ? undefined : selectedGovernorate,
        group: selectedGroup === 'all' ? undefined : selectedGroup,
      }).catch(() => {});
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [searchQuery, selectedGovernorate, selectedGroup, onDirectoryQuery]);

  const loadOffset = (offset: number) => onDirectoryQuery({
    offset,
    q: searchQuery.trim() || undefined,
    city: selectedGovernorate === 'all' ? undefined : selectedGovernorate,
    group: selectedGroup === 'all' ? undefined : selectedGroup,
  });

  return (
    <div className="w-full bg-[#F4FAFC] text-[#073D55] min-h-screen pb-16 animate-fade-in font-['Be_Vietnam_Pro']">
      {/* Main Container */}
      <div className="max-w-[1280px] 2xl:max-w-[1600px] mx-auto px-4 md:px-8 py-8">
        
        {/* Banner Section */}
        <section className="relative bg-[#073D55] text-white p-6 md:p-8 rounded-2xl border-b-4 border-[#3AA5AF] overflow-hidden mb-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 min-h-[160px]">
          {/* Background Decorative Graphic */}
          <div className="absolute right-4 top-0 bottom-0 w-1/3 opacity-20 pointer-events-none hidden md:flex items-center justify-end pr-6">
            <LeapLogoSvg className="w-36 h-36 text-[#3AA5AF]" fill="#3AA5AF" />
          </div>

          <div className="relative z-10 max-w-2xl">
            <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-tight font-['Cinzel'] tracking-tight">
              {language === 'ar' ? 'دليل وقادة البرنامج' : 'Meet the Leaders'}
            </h1>

            <p className="text-xs md:text-sm text-slate-200 leading-relaxed font-medium mt-2">
              {language === 'ar'
                ? 'تمكين القادة المسيحيين من خلال التأمل الذاتي الأصيل، والرؤية الموحدة، وتحليلات الشخصية، والرؤى الشخصية، والتطوير الروحي والمؤسسي المستمر.'
                : 'Empowering Christian leaders across Syria through authentic self-reflection, unified vision, DISC personality insights, personal reflections, and continuous spiritual & organizational development.'}
            </p>
          </div>
        </section>

        {/* Pending Admin Approvals Alert Bar (Visible only for Administrator roles) */}
        {hasAdminAccess && pendingCount > 0 && (
          <div className="bg-amber-50 border-2 border-amber-400 p-4 rounded-xl mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm text-amber-950">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-400 text-[#073D55] flex items-center justify-center shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-xl font-bold">admin_panel_settings</span>
              </div>
              <div>
                {/* A banner under the page title, so h2: an h4 here jumped the heading
                    level from 1 to 4 and broke heading navigation. */}
                <h2 className="font-bold text-sm font-['Cinzel']">
                  {pendingCount} {language === 'ar' ? 'تسجيل بانتظار موافقة المسؤول' : 'Registration(s) Pending Admin Approval'}
                </h2>
                <p className="text-xs text-amber-800">
                  {language === 'ar' ? 'تتطلب التسجيلات الجديدة مراجعة المسؤول قبل النشر.' : 'First-time sign-up registrations require administrator review before publication.'}
                </p>
              </div>
            </div>

            {onNavigateAdmin && (
              <button
                onClick={onNavigateAdmin}
                className="w-full sm:w-auto px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-xs transition-colors shrink-0 flex items-center justify-center gap-1.5"
              >
                <span>{language === 'ar' ? 'مراجعة الطلبات' : 'Review Applications'}</span>
                <span aria-hidden="true" className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            )}
          </div>
        )}

        {/* Incoming Visit Requests Banner (Visible to the current leader when others request access) */}
        {incomingVisitRequests.length > 0 && onOpenVisitHub && (
          <div className="bg-amber-50 border-2 border-amber-400 p-4 rounded-xl mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm text-amber-950 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-400 text-[#073D55] flex items-center justify-center shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-xl font-bold">notifications_active</span>
              </div>
              <div>
                <h4 className="font-bold text-sm font-['Cinzel']">
                  {incomingVisitRequests.length} {isAr ? 'طلب زيارة لملفك بانتظار موافقتك' : 'Visit Request(s) Awaiting Your Approval'}
                </h4>
                <p className="text-xs text-amber-800">
                  {isAr
                    ? 'طلب قادة أو مشاركون تصريحاً لتصفح ملفك القيادي. حدد مدة الصلاحية واعتمد الزيارة.'
                    : 'Leaders or participants have requested access to view your profile. Review and set duration.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenVisitHub}
              className="w-full sm:w-auto px-4 py-2 bg-[#073D55] hover:bg-[#0A5676] text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-xs transition-colors shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">mark_email_unread</span>
              <span>{isAr ? 'إدارة واعتماد الطلبات' : 'Review & Approve'}</span>
            </button>
          </div>
        )}

        {/* Directory Grid */}
        <div className="space-y-4">
          
          {/* Search & Filter Controls Bar */}
          <div className="bg-white p-4 sm:p-5 border border-[#3AA5AF]/20 rounded-2xl shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#073D55]/10">
              <div>
                <h2 className="font-['Cinzel'] font-bold text-base md:text-lg text-[#073D55] flex items-center gap-2">
                  <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-lg">badge</span>
                  <span>{isAr ? 'سجل ودليل القادة' : 'Leaders Roster'}</span>
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  {isAr
                    ? `عرض ${filteredProfiles.length} من إجمالي ${directoryPage.total} قائد مطابق`
                    : `Showing ${filteredProfiles.length} of ${directoryPage.total} matching leaders`}
                </p>
              </div>

              {/* Action Badges / Summary */}
              <div className="flex items-center gap-2 text-xs">
                {(selectedGovernorate !== 'all' || selectedGroup !== 'all' || searchQuery.trim()) && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedGovernorate('all');
                      setSelectedGroup('all');
                    }}
                    className="px-2.5 py-1 text-xs text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 font-bold transition-colors flex items-center gap-1"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-sm">close</span>
                    <span>{isAr ? 'إعادة ضبط' : 'Reset Filters'}</span>
                  </button>
                )}
                <span className="px-3 py-1 bg-[#E6F4F6] text-[#073D55] font-bold text-xs rounded-lg border border-[#3AA5AF]/30">
                  {directoryPage.total} {isAr ? 'قائد' : 'Leaders'}
                </span>
              </div>
            </div>

            {/* Inline Filter Controls Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3">
              {/* Search by Text */}
              <div className="relative sm:col-span-1">
                <span aria-hidden="true" className="material-symbols-outlined absolute top-2.5 left-3 text-[#778C8E] text-base pointer-events-none">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={isAr ? 'ابحث في سجل القادة' : 'Search the leaders roster'}
                  placeholder={isAr ? 'ابحث بالاسم، البريد، أو التخصص...' : 'Search by name, email, or skill...'}
                  className="w-full pl-9 pr-3 py-2 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs focus:border-[#3AA5AF] focus:ring-1 focus:ring-[#3AA5AF] focus:outline-none text-[#073D55] font-medium"
                />
              </div>

              {/* Filter by Governorate */}
              <div className="relative">
                <select
                  aria-label={isAr ? 'تصفية حسب المحافظة' : 'Filter by governorate'}
                  value={selectedGovernorate}
                  onChange={(e) => setSelectedGovernorate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs focus:border-[#3AA5AF] focus:ring-1 focus:ring-[#3AA5AF] focus:outline-none text-[#073D55] font-semibold cursor-pointer"
                >
                  <option value="all">{isAr ? 'جميع المحافظات السورية' : 'All Governorates'}</option>
                  {availableGovernorates.map((gov) => (
                    <option key={gov} value={gov}>
                      {isAr ? govMapAr[gov] || gov : gov}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter by Group */}
              <div className="relative">
                <select
                  aria-label={isAr ? 'تصفية حسب المجموعة القيادية' : 'Filter by leadership group'}
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F4FAFC] border border-[#073D55]/20 rounded-xl text-xs focus:border-[#3AA5AF] focus:ring-1 focus:ring-[#3AA5AF] focus:outline-none text-[#073D55] font-semibold cursor-pointer"
                >
                  <option value="all">{isAr ? 'جميع المجموعات القيادية' : 'All Leadership Groups'}</option>
                  {availableGroups.map((grp) => (
                    <option key={grp} value={grp}>
                      {grp}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {directoryError && (
            <p role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
              {directoryError}
            </p>
          )}

          {directoryLoading && (
            <p role="status" className="rounded-xl border border-[#3AA5AF]/30 bg-white px-4 py-3 text-center text-xs font-bold text-[#073D55]">
              {isAr ? 'جارٍ تحميل صفحة الدليل…' : 'Loading directory page…'}
            </p>
          )}

          {/* Leader Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
            {filteredProfiles.length > 0 ? (
              filteredProfiles.map((p) => {
                const isSelected = activeProfile?.id === p.id;
                const displayName = p.fullName || `${p.name} ${p.surname}`.trim();
                const completionPct = calculateProfileCompleteness(p);
                const hasVisitAccess = canUserVisitProfile(userRole, currentUserId, p.id, visitPasses);
                const passForUser = getVisitPassForUser(currentUserId, p.id, visitPasses);
                const isDirectVisitor = isAnyAdmin(userRole) || userRole === 'trainer' || userRole === 'volunteer';
                const isApprovedForVisitor = !isDirectVisitor && currentUserId !== p.id && passForUser?.status === 'approved';
                const isPendingForVisitor = !isDirectVisitor && currentUserId !== p.id && passForUser?.status === 'pending';
                const isLockedForVisitor = !hasVisitAccess;
                const leaderGov = p.city && p.city !== 'Syria' ? p.city : 'Aleppo';
                const execBiography = getExecutiveBiography(p, isAr ? 'ar' : 'en');

                return (
                  <article
                    key={p.id}
                    onClick={() => onSelectProfile(p.id)}
                    className={`relative bg-white p-5 rounded-2xl cursor-pointer transition-all border shadow-sm group hover:shadow-md ${
                      isSelected
                        ? 'border-[#3AA5AF] ring-2 ring-[#3AA5AF]/30 bg-[#F4FAFC]'
                        : 'border-[#073D55]/15 hover:border-[#3AA5AF]/50'
                    }`}
                  >
                    {/* Card Border Progress Stroke */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none z-10 rounded-2xl">
                      <rect
                        x="1"
                        y="1"
                        width="calc(100% - 2px)"
                        height="calc(100% - 2px)"
                        rx="15"
                        ry="15"
                        fill="none"
                        stroke="#073D55"
                        strokeOpacity="0.08"
                        strokeWidth="2.5"
                      />
                      <rect
                        x="1"
                        y="1"
                        width="calc(100% - 2px)"
                        height="calc(100% - 2px)"
                        rx="15"
                        ry="15"
                        fill="none"
                        stroke={completionPct === 100 ? '#3AA5AF' : completionPct >= 70 ? '#3AA5AF' : '#F59E0B'}
                        strokeWidth="2.5"
                        pathLength="100"
                        strokeDasharray="100"
                        strokeDashoffset={100 - completionPct}
                        strokeLinecap="round"
                        className="transition-all duration-700 ease-out"
                      />
                    </svg>

                    <div className="relative z-20 flex gap-4 items-start">
                      {/* Photo */}
                      <div className="w-20 h-20 sm:w-24 sm:h-24 aspect-square rounded-2xl p-0.5 bg-gradient-to-br from-[#3AA5AF] to-white border border-[#3AA5AF]/30 shadow-xs shrink-0 overflow-hidden relative">
                        <LeaderAvatar
                          photo={p.photo}
                          gender={p.gender}
                          alt={displayName}
                          className="w-full h-full rounded-[14px]"
                          imgClassName="w-full h-full rounded-[14px] object-cover object-top contrast-[1.04] saturate-[1.05] brightness-[1.02] group-hover:scale-105 transition-transform duration-300 bg-gradient-to-br from-[#3AA5AF] to-white"
                        />
                        {(p.isCurrentLeaderOfTheMonth || (p.leaderOfTheMonthBadges && p.leaderOfTheMonthBadges.length > 0)) && (
                          <div className="absolute bottom-1 right-1 shrink-0 drop-shadow-md">
                            <LeaderBadgeIcon className="w-4 h-7" />
                          </div>
                        )}
                      </div>

                      {/* Content Details */}
                      <div className="flex-1 min-w-0">
                        {/* Name & Surname */}
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <h3 className="font-['Cinzel'] font-bold text-base sm:text-lg text-[#073D55] group-hover:text-[#3AA5AF] transition-colors leading-tight truncate">
                            {displayName}
                          </h3>

                          {/* Leader of the Month Badge Chip */}
                          {(p.isCurrentLeaderOfTheMonth || (p.leaderOfTheMonthBadges && p.leaderOfTheMonthBadges.length > 0)) && (
                            <span
                              className="px-2 py-0.5 bg-gradient-to-r from-[#073D55] to-[#3AA5AF] text-white text-[9px] font-black uppercase tracking-wider rounded-full shadow-xs flex items-center gap-1 shrink-0"
                              title="Leader of the Month Awardee"
                            >
                              <LeaderBadgeIcon className="w-2.5 h-5 shrink-0" />
                              <span>{isAr ? 'قائد الشهر' : 'Leader of Month'}</span>
                            </span>
                          )}
                        </div>

                        {/* Group, City & Status Tags */}
                        <div className="flex flex-wrap items-center gap-2 mb-2.5">
                          {/* Group */}
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 border border-[#3AA5AF]/40 text-[#073D55] text-[10px] sm:text-[11px] font-bold uppercase rounded-md bg-[#E6F4F6] font-mono shadow-2xs">
                            <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">groups</span>
                            <span>
                              {p.group
                                ? isAr
                                  ? `المجموعة ${normalizeGroupName(p.group)}`
                                  : normalizeGroupName(p.group)
                                : isAr
                                ? 'بدون مجموعة'
                                : 'NO GROUP'}
                            </span>
                          </span>

                          {/* City */}
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#F4FAFC] text-[#073D55] text-[10px] sm:text-[11px] font-bold rounded-md border border-[#073D55]/15 shadow-2xs">
                            <span aria-hidden="true" className="material-symbols-outlined text-xs text-[#3AA5AF]">place</span>
                            <span>{isAr ? govMapAr[leaderGov] || leaderGov : leaderGov}</span>
                          </span>

                          {/* Status Indicators */}
                          {p.status === 'Pending Approval' && (
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold uppercase tracking-wider rounded-md flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                              <span>Pending Approval</span>
                            </span>
                          )}
                          {p.status === 'Rejected' && (
                            <span className="px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-bold uppercase tracking-wider rounded-md">
                              Rejected
                            </span>
                          )}
                          {isApprovedForVisitor && (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold uppercase tracking-wider rounded-md flex items-center gap-1">
                              <span aria-hidden="true" className="material-symbols-outlined text-xs text-emerald-600">verified_user</span>
                              <span>{isAr ? 'تصريح ساري' : 'Pass Active'}</span>
                            </span>
                          )}
                          {isPendingForVisitor && (
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold uppercase tracking-wider rounded-md flex items-center gap-1">
                              <span aria-hidden="true" className="material-symbols-outlined text-xs text-amber-600">hourglass_top</span>
                              <span>{isAr ? 'قيد الموافقة' : 'Pending Approval'}</span>
                            </span>
                          )}
                          {isLockedForVisitor && (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold rounded-md flex items-center gap-1" title={isAr ? 'يتطلب موافقة القائد لزيارة الملف' : 'Requires leader approval to visit'}>
                              <span aria-hidden="true" className="material-symbols-outlined text-xs text-slate-500">lock</span>
                              <span>{isAr ? 'يتطلب موافقة' : 'Approval Req.'}</span>
                            </span>
                          )}

                          {/* Completion percentage */}
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#3AA5AF]/30 text-[#073D55] text-[10px] font-bold rounded-md bg-[#F4FAFC] font-mono ml-auto rtl:ml-0 rtl:mr-auto"
                            title={`Profile Completion: ${completionPct}%`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#3AA5AF]"></span>
                            <span>{completionPct}%</span>
                          </span>
                        </div>

                        {/* Executive Biography */}
                        <div className="p-3 bg-[#F8FCFD] border-s-2 border-[#3AA5AF] rounded-e-xl shadow-2xs group-hover:bg-[#F0F8FA] transition-colors">
                          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#3AA5AF] mb-1">
                            <span aria-hidden="true" className="material-symbols-outlined text-xs">history_edu</span>
                            <span>{isAr ? 'السيرة التنفيذية' : 'Executive Biography'}</span>
                          </div>
                          <p className="text-xs text-[#073D55] leading-relaxed line-clamp-3 font-normal text-justify">
                            {execBiography}
                          </p>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="col-span-2 bg-white p-8 text-center border border-[#073D55]/15 rounded-2xl">
                <p className="text-sm font-bold text-[#073D55] uppercase">No leaders found matching filter.</p>
                <p className="text-xs text-[#778C8E] mt-1">Try adjusting search parameters or add a new leader.</p>
              </div>
            )}
          </div>

          {directoryPage.total > directoryPage.limit && (
            <nav aria-label={isAr ? 'صفحات دليل القادة' : 'Leader directory pages'} className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#073D55]/15 bg-white p-3">
              <button
                type="button"
                disabled={directoryPage.offset === 0 || directoryLoading}
                onClick={() => void loadOffset(Math.max(0, directoryPage.offset - directoryPage.limit))}
                className="min-h-11 rounded-xl border border-[#073D55]/20 px-4 text-xs font-bold text-[#073D55] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isAr ? 'السابق' : 'Previous'}
              </button>
              <span className="text-xs font-bold text-[#778C8E]">
                {isAr ? `الصفحة ${currentPage} من ${pageCount}` : `Page ${currentPage} of ${pageCount}`}
              </span>
              <button
                type="button"
                disabled={directoryPage.nextOffset === null || directoryLoading}
                onClick={() => void loadOffset(directoryPage.nextOffset ?? directoryPage.offset)}
                className="min-h-11 rounded-xl bg-[#073D55] px-4 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isAr ? 'التالي' : 'Next'}
              </button>
            </nav>
          )}

        </div>

      </div>
    </div>
  );
};
