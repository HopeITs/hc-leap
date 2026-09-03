import React, { useState } from 'react';
import { CityOption, LeaderProfile, SiteSettings } from '../types';
import { DEFAULT_SITE_SETTINGS } from '../data/defaultSettings';
import { LeaderBadgeIcon } from './LeaderBadgeIcon';
import { LeaderAvatar } from './GhostAvatar';
import { QuotesSlider } from './QuotesSlider';
import { LeapLogoSvg } from './LeapLogoSvg';
import { CalendarHighlightsCard } from './CalendarHighlightsCard';
import { useLanguage } from '../context/LanguageContext';
import { ResilientImage } from './ResilientImage';

interface LandingHomePageProps {
  profiles: LeaderProfile[];
  approvedProfilesTotal?: number;
  siteSettings?: SiteSettings;
  onSelectProfile: (id: string) => void;
  onNavigateLobby: () => void;
  onNavigateRegister: () => void;
  onNavigateAbout: () => void;
  onNavigateCalendar?: () => void;
}

interface CityLeaderItem {
  city: string;
  profile: LeaderProfile;
  monthYear: string;
  citation?: string;
}

export const LandingHomePage: React.FC<LandingHomePageProps> = ({
  profiles,
  approvedProfilesTotal,
  siteSettings,
  onSelectProfile,
  onNavigateLobby,
  onNavigateRegister,
  onNavigateAbout,
  onNavigateCalendar,
}) => {
  const { language, t } = useLanguage();
  const isAr = language === 'ar';

  const settings = siteSettings || DEFAULT_SITE_SETTINGS;
  const welcomeTitle = isAr
    ? (settings.homeWelcomeTitleAr || DEFAULT_SITE_SETTINGS.homeWelcomeTitleAr)
    : (settings.homeWelcomeTitle || DEFAULT_SITE_SETTINGS.homeWelcomeTitle);
  const welcomeSubtitle = isAr
    ? (settings.homeWelcomeSubtitleAr || DEFAULT_SITE_SETTINGS.homeWelcomeSubtitleAr)
    : (settings.homeWelcomeSubtitle || DEFAULT_SITE_SETTINGS.homeWelcomeSubtitle);
  const welcomeMessage = isAr
    ? (settings.homeWelcomeMessageAr || DEFAULT_SITE_SETTINGS.homeWelcomeMessageAr)
    : (settings.homeWelcomeMessage || DEFAULT_SITE_SETTINGS.homeWelcomeMessage);
  const photos = settings.homePhotos ?? DEFAULT_SITE_SETTINGS.homePhotos ?? [];

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const safePhotoIndex = Math.max(0, Math.min(activePhotoIdx, photos.length - 1));
  const [lightboxPhotoUrl, setLightboxPhotoUrl] = useState<string | null>(null);

  const getCityLabel = (city: string) => {
    const cityMapAr: Record<string, string> = {
      Aleppo: 'حلب',
      Damascus: 'دمشق',
      Homs: 'حمص',
      Latakia: 'اللاذقية',
      Tartus: 'طرطوس',
      Hama: 'حماة',
      Kameshli: 'القامشلي',
      Qamishli: 'القامشلي',
      'As-Suwayda': 'السويداء',
      Suwayda: 'السويداء',
      Daraa: 'درعا',
      'Deir ez-Zor': 'دير الزور',
    };
    return isAr ? (cityMapAr[city] || city) : city;
  };

  const getGovernorateLabel = (gov: string) => {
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
    return isAr ? (govMapAr[gov] || gov) : gov;
  };

  const KNOWN_GOVERNORATES: Record<string, string> = {
    aleppo: 'Aleppo',
    homs: 'Homs',
    damascus: 'Damascus',
    latakia: 'Latakia',
    tartus: 'Tartus',
    hama: 'Hama',
    kameshli: 'Kameshli',
    qamishli: 'Kameshli',
    'as-suwayda': 'As-Suwayda',
    suwayda: 'As-Suwayda',
    daraa: 'Daraa',
    'deir ez-zor': 'Deir ez-Zor',
    idlib: 'Idlib',
    raqqa: 'Raqqa',
  };

  // Resolves a raw input to a valid Syrian Governorate, never returning 'Syria' or an invalid entity
  const resolveGovernorate = (raw?: string, fallback?: string): string | null => {
    if (raw) {
      const clean = raw.trim().toLowerCase();
      if (KNOWN_GOVERNORATES[clean]) return KNOWN_GOVERNORATES[clean];
    }
    if (fallback) {
      const cleanFallback = fallback.trim().toLowerCase();
      if (KNOWN_GOVERNORATES[cleanFallback]) return KNOWN_GOVERNORATES[cleanFallback];
    }
    return null;
  };

  // Find the single current leader of this month in each active governorate (Aleppo and Homs)
  const cityLeadersList: CityLeaderItem[] = [];
  const seenLeaderIds = new Set<string>();
  const seenGovernorates = new Set<string>();

  const tryAddLeader = (
    rawGov: string,
    p: LeaderProfile | undefined,
    monthYear?: string,
    citation?: string
  ) => {
    if (!p) return;
    if (p.status !== 'Approved') return;
    if (seenLeaderIds.has(p.id)) return; // Strictly no duplicate leaders

    const canonicalGov = resolveGovernorate(rawGov, p.city);
    // Syria is a country, not a governorate - reject any non-governorate entry
    if (!canonicalGov || canonicalGov === 'Syria') return;
    if (seenGovernorates.has(canonicalGov)) return; // Strictly only 1 current leader per governorate

    cityLeadersList.push({
      city: canonicalGov,
      profile: p,
      monthYear: monthYear || (isAr ? 'آب 2026' : 'August 2026'),
      citation:
        citation ||
        p.leadershipQuote ||
        (isAr
          ? 'تم اختياره لتميزه في القيادة الخادمة والأثر المجتمعي الملموس.'
          : 'Recognized for distinguished servant leadership and community impact.'),
    });

    seenLeaderIds.add(p.id);
    seenGovernorates.add(canonicalGov);
  };

  // 1. Primary configured governorates (Aleppo and Homs)
  const priorityGovernorates = ['Aleppo', 'Homs'];
  priorityGovernorates.forEach((gov) => {
    const profileId = settings.currentLeadersOfTheMonth?.[gov];
    if (profileId) {
      const p = profiles.find(
        (prof) => prof.id === profileId && (prof.status === 'Approved')
      );
      if (p) {
        const historyItem = settings.leaderOfTheMonthHistory?.find(
          (h) => h.profileId === p.id && h.isCurrent
        );
        const badge = p.leaderOfTheMonthBadges?.find((b) => b.isCurrent);
        tryAddLeader(
          gov,
          p,
          historyItem?.monthYear || badge?.monthYear,
          historyItem?.citation || badge?.citation
        );
      }
    }
  });

  // 2. Check other entries in settings.currentLeadersOfTheMonth if valid recognized Syrian governorate
  if (settings.currentLeadersOfTheMonth) {
    Object.entries(settings.currentLeadersOfTheMonth).forEach(([govKey, profileId]) => {
      const canonical = resolveGovernorate(govKey);
      if (profileId && canonical && canonical !== 'Syria') {
        const p = profiles.find(
          (prof) => prof.id === profileId && (prof.status === 'Approved')
        );
        if (p) {
          const historyItem = settings.leaderOfTheMonthHistory?.find(
            (h) => h.profileId === p.id && h.isCurrent
          );
          const badge = p.leaderOfTheMonthBadges?.find((b) => b.isCurrent);
          tryAddLeader(
            canonical,
            p,
            historyItem?.monthYear || badge?.monthYear,
            historyItem?.citation || badge?.citation
          );
        }
      }
    });
  }

  // 3. Check settings.leaderOfTheMonthHistory where isCurrent is true and matches valid Syrian governorate
  if (settings.leaderOfTheMonthHistory) {
    settings.leaderOfTheMonthHistory
      .filter((h) => h.isCurrent)
      .forEach((h) => {
        const p = profiles.find(
          (prof) => prof.id === h.profileId && (prof.status === 'Approved')
        );
        if (p) {
          const validGov = resolveGovernorate(h.city, p.city);
          if (validGov) {
            tryAddLeader(validGov, p, h.monthYear, h.citation);
          }
        }
      });
  }

  // 4. Ensure active hub governorates (Aleppo) have their designated leaders:
  if (!seenGovernorates.has('Aleppo')) {
    const aleppoLeader =
      profiles.find(
        (p) =>
          (p.status === 'Approved') &&
          p.city === 'Aleppo' &&
          (p.isCurrentLeaderOfTheMonth || p.leaderOfTheMonthBadges?.some((b) => b.isCurrent) || p.id === 'lead-owner-hcct')
      ) ||
      profiles.find((p) => (p.status === 'Approved') && p.city === 'Aleppo');
    if (aleppoLeader) {
      tryAddLeader('Aleppo', aleppoLeader);
    }
  }

  if (!seenGovernorates.has('Homs')) {
    const homsLeader =
      profiles.find(
        (p) =>
          (p.status === 'Approved') &&
          p.city === 'Homs' &&
          (p.isCurrentLeaderOfTheMonth || p.leaderOfTheMonthBadges?.some((b) => b.isCurrent))
      ) ||
      profiles.find((p) => (p.status === 'Approved') && p.city === 'Homs');
    if (homsLeader) {
      tryAddLeader('Homs', homsLeader);
    }
  }

  // Past/Older Leaders of the month history
  const historyList = settings.leaderOfTheMonthHistory || DEFAULT_SITE_SETTINGS.leaderOfTheMonthHistory || [];

  const handlePrevPhoto = () => {
    setActivePhotoIdx((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const handleNextPhoto = () => {
    setActivePhotoIdx((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="w-full bg-[#F4FAFC] text-[#073D55] min-h-screen pb-16 font-['Be_Vietnam_Pro'] animate-fade-in">
      <div className="max-w-[1280px] 2xl:max-w-[1600px] mx-auto px-4 md:px-8 py-8 space-y-10">

        {/* 1. HERO & WELCOMING PHRASE BANNER (MAIN COVER) */}
        <section className="relative bg-[#073D55] text-white p-5 sm:p-6 md:p-8 rounded-2xl border-b-4 border-[#3AA5AF] overflow-hidden shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 min-h-[160px]">
          {/* Background Decorative Graphic */}
          <div className="absolute right-4 top-0 bottom-0 w-1/3 opacity-20 pointer-events-none hidden md:flex items-center justify-end pr-6">
            <LeapLogoSvg className="w-36 h-36 md:w-44 md:h-44 text-[#3AA5AF]" fill="#3AA5AF" />
          </div>

          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-[10px] md:text-xs font-black uppercase tracking-[0.2em] text-[#3AA5AF] mb-1.5">
              <span className="w-2 h-2 rounded-full bg-[#3AA5AF] animate-pulse"></span>
              <span>{welcomeSubtitle || 'LEAP PLATFORM'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white leading-[1.25] font-['Cinzel'] tracking-tight drop-shadow-sm">
              {welcomeTitle}
            </h1>
            <div className="w-16 h-1 bg-gradient-to-r from-[#3AA5AF] to-amber-400 rounded-full my-3"></div>
            <p className="text-xs sm:text-sm md:text-base text-slate-200 leading-relaxed sm:leading-loose text-justify font-normal opacity-95">
              {welcomeMessage}
            </p>
          </div>
        </section>

        {/* 2. LEAP COMMUNITY IN ACTION (FIRST SECTION AFTER MAIN COVER) */}
        <section className="bg-white p-6 md:p-8 rounded-3xl border border-[#073D55]/10 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#073D55]/10 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#3AA5AF] mb-1">
                <span aria-hidden="true" className="material-symbols-outlined text-base">photo_library</span>
                <span>{isAr ? 'معرض الصور والمحطات البارزة' : 'Photo Gallery & Highlights'}</span>
              </div>
              <h2 className="text-2xl font-extrabold text-[#073D55] font-['Cinzel']">
                {isAr ? 'مجتمع LEAP في الميدان' : 'LEAP Community in Action'}
              </h2>
              <p className="text-xs text-[#778C8E] mt-0.5">
                {isAr
                  ? 'توثيق بصري للأنشطة التدريبية، المبادرات المجتمعية، واللقاءات القيادية.'
                  : 'Visual documentation of leadership workshops, local initiatives, and community impact.'}
              </p>
            </div>

            {/* Pagination Controls */}
            {photos.length > 1 && (
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <span className="text-xs font-bold text-[#778C8E] mr-2">
                  {activePhotoIdx + 1} / {photos.length}
                </span>
                <button
                  onClick={handlePrevPhoto}
                  className="w-9 h-9 rounded-xl bg-[#F4FAFC] border border-[#073D55]/15 flex items-center justify-center text-[#073D55] hover:bg-[#3AA5AF] hover:text-white transition-colors cursor-pointer"
                  title="Previous Photo"
                  aria-label="Previous Photo"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-lg rtl:rotate-180">chevron_left</span>
                </button>
                <button
                  onClick={handleNextPhoto}
                  className="w-9 h-9 rounded-xl bg-[#F4FAFC] border border-[#073D55]/15 flex items-center justify-center text-[#073D55] hover:bg-[#3AA5AF] hover:text-white transition-colors cursor-pointer"
                  title="Next Photo"
                  aria-label="Next Photo"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-lg rtl:rotate-180">chevron_right</span>
                </button>
              </div>
            )}
          </div>

          {/* Active Featured Image Display */}
          {photos.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 relative group rounded-2xl overflow-hidden bg-[#073D55] border border-[#073D55]/10 aspect-video md:aspect-21/9 flex items-center justify-center shadow-md">
                <ResilientImage
                  src={photos[safePhotoIndex].url}
                  alt={photos[safePhotoIndex].title || 'LEAP Photo'}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
                  onClick={() => setLightboxPhotoUrl(photos[safePhotoIndex].url)}
                />

                <button
                  aria-label={isAr ? 'عرض الصورة بملء الشاشة' : 'Expand photo to fullscreen'}
                  onClick={() => setLightboxPhotoUrl(photos[safePhotoIndex].url)}
                  className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80 cursor-pointer"
                  title="Expand Fullscreen"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-lg">fullscreen</span>
                </button>

                {/* Overlay Caption */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-5 text-white space-y-1">
                  <h3 className="font-['Cinzel'] font-bold text-base md:text-lg text-white drop-shadow-sm">
                    {photos[safePhotoIndex].title || 'Community Highlight'}
                  </h3>
                  {photos[safePhotoIndex].caption && (
                    <p className="text-xs text-slate-200 line-clamp-2 leading-relaxed">
                      {photos[safePhotoIndex].caption}
                    </p>
                  )}
                </div>
              </div>

              {/* Thumbnails list */}
              <div className="lg:col-span-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#073D55] uppercase tracking-wider">
                    {isAr ? `معرض الصور (${photos.length})` : `Select Photo (${photos.length})`}
                  </h4>
                  <span className="text-[11px] text-[#778C8E]">
                    {isAr ? 'انقر للمعاينة' : 'Click to preview'}
                  </span>
                </div>
                <div className="grid grid-cols-3 lg:grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-1">
                  {photos.map((photo, idx) => (
                    <button
                      key={photo.id || idx}
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`p-2 rounded-xl border flex items-center gap-3 transition-all text-start cursor-pointer ${
                        idx === safePhotoIndex
                          ? 'border-[#3AA5AF] bg-[#E6F4F6] ring-2 ring-[#3AA5AF]/30 shadow-xs'
                          : 'border-[#073D55]/10 bg-[#F4FAFC] hover:border-[#3AA5AF]/50 hover:bg-white'
                      }`}
                    >
                      <ResilientImage
                        src={photo.url}
                        alt={photo.title || 'Thumbnail'}
                        className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#073D55]/10"
                      />
                      <div className="hidden lg:block truncate overflow-hidden">
                        <p className="text-xs font-bold text-[#073D55] truncate">
                          {photo.title || `Photo ${idx + 1}`}
                        </p>
                        <p className="text-[10px] text-[#778C8E] truncate">
                          {photo.caption || 'LEAP Highlight'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#778C8E]">No gallery photos added yet.</p>
          )}
        </section>

        {/* 3. LEADER OF THE MONTH SECTION (COMPACT & SHOWING CURRENT LEADER IN EACH GOVERNORATE) */}
        {(cityLeadersList.length > 0 || historyList.length > 0) && (
          <section className="space-y-6 bg-white p-6 md:p-8 rounded-3xl border border-[#073D55]/10 shadow-sm">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#073D55]/10 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#3AA5AF] mb-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-base">workspace_premium</span>
                  <span>{isAr ? 'قادة هذا الشهر في المحافظات' : 'Current Leaders of the Month'}</span>
                </div>
                <h2 className="text-2xl font-extrabold text-[#073D55] font-['Cinzel']">
                  {isAr ? 'قادة الشهر الحاليين حسب المحافظة' : 'Current Leaders of the Month by Governorate'}
                </h2>
                <p className="text-xs text-[#778C8E] mt-0.5">
                  {isAr
                    ? 'القائد الحالي المكرّم لهذا الشهر في كل محافظة سورية.'
                    : 'Recognizing the active leader of the month for each Syrian governorate.'}
                </p>
              </div>

              {/* Badges counter pill */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F4FAFC] border border-[#3AA5AF]/30 rounded-xl text-xs font-bold text-[#073D55] self-start sm:self-auto">
                <span className="w-2 h-2 rounded-full bg-[#3AA5AF]"></span>
                <span>
                  {isAr
                    ? `${cityLeadersList.length} محافظات نشطة`
                    : `${cityLeadersList.length} Active Governorates`}
                </span>
              </div>
            </div>

            {/* Compact Governorates Leaders Grid: Exactly 1 current leader per governorate */}
            {cityLeadersList.length > 0 && (
              <div className={`grid grid-cols-1 ${cityLeadersList.length <= 2 ? 'md:grid-cols-2 max-w-4xl' : 'md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'} gap-4`}>
                {cityLeadersList.map((item) => {
                  const p = item.profile;
                  const completionPct = p.completionPercentage ?? 100;

                  return (
                    <div
                      key={`${item.city}-${p.id}`}
                      onClick={() => onSelectProfile(p.id)}
                      className="group bg-gradient-to-b from-white to-[#F4FAFC] p-4 rounded-2xl border border-[#3AA5AF]/30 hover:border-[#3AA5AF] shadow-xs hover:shadow-md transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between space-y-3"
                    >
                      {/* Top Bar: Governorate Name & Current Month Badge */}
                      <div className="flex items-center justify-between gap-2 border-b border-[#073D55]/8 pb-2.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#E6F4F6] text-[#073D55] text-xs font-bold rounded-lg border border-[#3AA5AF]/30">
                          <span aria-hidden="true" className="material-symbols-outlined text-sm text-[#3AA5AF]">place</span>
                          <span>{getGovernorateLabel(item.city)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-md text-[10px] font-bold font-mono">
                          <span aria-hidden="true" className="material-symbols-outlined text-xs text-amber-600">workspace_premium</span>
                          <span>{item.monthYear}</span>
                        </span>
                      </div>

                      {/* Leader Profile Compact Row */}
                      <div className="flex items-center gap-3">
                        <div className="relative shrink-0">
                          <LeaderAvatar
                            photo={p.photo}
                            gender={p.gender}
                            alt={p.fullName}
                            className="w-13 h-13 rounded-xl"
                            imgClassName="w-13 h-13 rounded-xl object-cover border border-[#3AA5AF] shadow-xs group-hover:scale-105 transition-transform bg-gradient-to-br from-[#3AA5AF] to-white"
                          />
                          <div className="absolute -bottom-1.5 -right-1.5 shrink-0">
                            <LeaderBadgeIcon className="w-4 h-7 drop-shadow-xs" />
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="font-['Cinzel'] font-bold text-sm sm:text-base text-[#073D55] group-hover:text-[#3AA5AF] transition-colors leading-tight truncate">
                            {p.fullName}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span className="inline-block px-1.5 py-0.5 bg-white text-[#073D55] text-[10px] font-semibold rounded border border-[#073D55]/10">
                              {p.group ? (isAr ? `المجموعة ${p.group}` : `Group ${p.group}`) : (isAr ? 'قائد LEAP' : 'LEAP Leader')}
                            </span>
                            <span className="text-[10px] text-[#778C8E] font-medium font-mono">
                              {completionPct}% {isAr ? 'الملف' : 'Profile'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Compact Citation / Honored For */}
                      {item.citation && (
                        <div className="p-2.5 bg-white border-s-2 border-[#3AA5AF] rounded-e-lg text-xs text-[#073D55] shadow-2xs">
                          <p className="line-clamp-2 leading-relaxed text-justify text-[11px] text-[#073D55]">
                            "{item.citation}"
                          </p>
                        </div>
                      )}

                      {/* Action Footer */}
                      <div className="pt-2 border-t border-[#073D55]/8 flex items-center justify-between text-xs font-bold text-[#3AA5AF] group-hover:text-[#073D55] transition-colors">
                        <span>{t('viewFullProfile')}</span>
                        <span aria-hidden="true" className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform rtl:group-hover:-translate-x-1 rtl:rotate-180">
                          arrow_forward
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Stats & Quotes Slider Sub-grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-2">
              {/* Quick Stats in a 2x2 Grid */}
              <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4 h-full">
                <div className="bg-[#F4FAFC] p-3.5 sm:p-4 rounded-2xl border border-[#073D55]/10 shadow-2xs flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E6F4F6] text-[#3AA5AF] flex items-center justify-center shrink-0">
                    <span aria-hidden="true" className="material-symbols-outlined text-xl sm:text-2xl">groups</span>
                  </div>
                  <div>
                    <span className="text-xl sm:text-2xl font-black text-[#073D55] font-mono leading-none">
                      {approvedProfilesTotal ?? profiles.filter((p) => p.status === 'Approved').length}
                    </span>
                    <p className="text-[11px] sm:text-xs text-[#778C8E] font-medium leading-tight mt-0.5">
                      {isAr ? 'قادة معتمدون' : 'Published Leaders'}
                    </p>
                  </div>
                </div>

                <div className="bg-[#F4FAFC] p-3.5 sm:p-4 rounded-2xl border border-[#073D55]/10 shadow-2xs flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E6F4F6] text-[#3AA5AF] flex items-center justify-center shrink-0">
                    <span aria-hidden="true" className="material-symbols-outlined text-xl sm:text-2xl">location_city</span>
                  </div>
                  <div>
                    <span className="text-xl sm:text-2xl font-black text-[#073D55] font-mono leading-none">
                      {cityLeadersList.length}
                    </span>
                    <p className="text-[11px] sm:text-xs text-[#778C8E] font-medium leading-tight mt-0.5">
                      {isAr ? 'محافظات سورية' : 'Syrian Governorates'}
                    </p>
                  </div>
                </div>

                <div className="bg-[#F4FAFC] p-3.5 sm:p-4 rounded-2xl border border-[#073D55]/10 shadow-2xs flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E6F4F6] text-[#3AA5AF] flex items-center justify-center shrink-0">
                    <span aria-hidden="true" className="material-symbols-outlined text-xl sm:text-2xl">auto_awesome</span>
                  </div>
                  <div>
                    <span className="text-xl sm:text-2xl font-black text-[#073D55] font-mono leading-none">100%</span>
                    <p className="text-[11px] sm:text-xs text-[#778C8E] font-medium leading-tight mt-0.5">
                      {isAr ? 'تنشئة روحية وقيادية' : 'Spiritual Formation'}
                    </p>
                  </div>
                </div>

                <div className="bg-[#F4FAFC] p-3.5 sm:p-4 rounded-2xl border border-[#073D55]/10 shadow-2xs flex items-center gap-3">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E6F4F6] text-[#3AA5AF] flex items-center justify-center shrink-0">
                    <span aria-hidden="true" className="material-symbols-outlined text-xl sm:text-2xl">workspace_premium</span>
                  </div>
                  <div>
                    <span className="text-xl sm:text-2xl font-black text-[#073D55] font-mono leading-none">
                      {historyList.length}
                    </span>
                    <p className="text-[11px] sm:text-xs text-[#778C8E] font-medium leading-tight mt-0.5">
                      {isAr ? 'أوسمة وتكريمات' : 'Leader Badges'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Leadership Quotes Slider */}
              <div className="lg:col-span-6 h-full">
                <QuotesSlider quotes={settings.quotes} />
              </div>
            </div>
          </section>
        )}

        {/* 4. CALENDAR HIGHLIGHTS (EVENTS FOR TODAY & SOON) */}
        <CalendarHighlightsCard onNavigateCalendar={onNavigateCalendar} />

      </div>

      {/* Lightbox Fullscreen Modal */}
      {lightboxPhotoUrl && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="relative max-w-5xl w-full flex flex-col items-center">
            <button
              onClick={() => setLightboxPhotoUrl(null)}
              className="absolute -top-12 right-0 text-white hover:text-amber-400 text-sm font-bold flex items-center gap-1 cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-2xl">close</span>
              <span>{isAr ? 'إغلاق' : 'Close'}</span>
            </button>
            <ResilientImage
              src={lightboxPhotoUrl}
              alt="Enlarged gallery photo"
              className="max-h-[85vh] w-auto object-contain rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
