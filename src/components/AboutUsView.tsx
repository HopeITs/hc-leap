import React, { useState } from 'react';
import { SiteSettings } from '../types';
import { DEFAULT_SITE_SETTINGS, formatYouTubeEmbedUrl } from '../data/defaultSettings';
import { LeapLogoSvg } from './LeapLogoSvg';
import { useLanguage } from '../context/LanguageContext';

interface AboutUsViewProps {
  siteSettings?: SiteSettings;
  onNavigateLobby?: () => void;
  onNavigateRegister?: () => void;
}

export const AboutUsView: React.FC<AboutUsViewProps> = ({
  siteSettings,
  onNavigateLobby,
  onNavigateRegister,
}) => {
  const { language, t } = useLanguage();
  const isAr = language === 'ar';

  const defaultAbout = DEFAULT_SITE_SETTINGS.aboutUs;
  const siteAbout = siteSettings?.aboutUs || defaultAbout;

  const about = {
    heroTitle: isAr ? 'منصة LEAP - برنامج تمكين وإنجاز القيادات' : (siteAbout.heroTitle || defaultAbout.heroTitle),
    heroSubtitle: isAr
      ? 'تمكين وصقل القيادات السورية وتوفير بيئة تفاعلية للتواصل، والإنجاز، والأثر المجتمعي المستدام.'
      : (siteAbout.heroSubtitle || defaultAbout.heroSubtitle),
    programBriefTitle: isAr ? 'نبذة عن برنامج LEAP' : (siteAbout.programBriefTitle || defaultAbout.programBriefTitle),
    programBriefText: isAr
      ? 'يُعتبر برنامج تمكين وإنجاز القيادات (LEAP) مبادرة استراتيجية أطلقها مركز رجاء المسيحي لإعداد وتدريب القادة في مختلف المحافظات السورية. يهدف البرنامج إلى تزويد المشاركين بالمهارات القيادية، والرؤية الاستراتيجية، والتنفيذ العملي الميداني القائم على قيم الخدمة والمحبة.'
      : (siteAbout.programBriefText || defaultAbout.programBriefText),
    growthTitle: isAr ? 'التنمية والنمو القيادي' : (siteAbout.growthTitle || defaultAbout.growthTitle),
    growthText: isAr
      ? 'يركز برنامج LEAP على التنمية الشاملة للقائد: الفكرية، والروحية، والعملية. من خلال ورش عمل مكثفة ومتابعة فردية، يُساعد القادة على تحديد أهدافهم وتفعيل أثرهم في مجتمعاتهم المحلية.'
      : (siteAbout.growthText || defaultAbout.growthText),
    philosophyQuote: isAr
      ? 'القيادة الحقيقية ليست سلطة أو مجداً شخصياً، بل هي خدمة وتواضع وبناء للآخرين لتمكينهم من تحقيق أفضل ما لديهم من طاقات.'
      : (siteAbout.philosophyQuote || defaultAbout.philosophyQuote),
    platformTitle: isAr ? 'عن المنصة التفاعلية' : (siteAbout.platformTitle || defaultAbout.platformTitle),
    platformText: isAr
      ? 'تتيح هذه المنصة للقادة إبراز مسيرتهم، والتعريف بمهاراتهم، ومتابعة الفعاليات والمبادرات والشبكة التفاعلية بين القادة في مختلف المحافظات.'
      : (siteAbout.platformText || defaultAbout.platformText),
    objectiveTitle: isAr ? 'أهدافنا الاستراتيجية' : (siteAbout.objectiveTitle || defaultAbout.objectiveTitle),
    objectiveText: isAr
      ? 'بناء شبكة قيادية متماسكة، وتعزيز المبادرات المجتمعية ذات الأثر المستدام، والارتقاء بالمجتمعات المحلية من خلال القيادة الخادمة المرتكزة على الإيمان.'
      : (siteAbout.objectiveText || defaultAbout.objectiveText),
    pillars: isAr
      ? [
          {
            id: 'p1',
            title: 'الخدمة والتواضع',
            description: 'الاقتداء بأسلوب القيادة الخادمة في دعم وإسناد المجتمع بكافة أطيافه.',
            icon: 'volunteer_activism',
          },
          {
            id: 'p2',
            title: 'التميز والرؤية',
            description: 'التخطيط الاستراتيجي المستدام وصناعة التغيير الإيجابي المبني على أسس علمية وروحية.',
            icon: 'auto_awesome',
          },
          {
            id: 'p3',
            title: 'الشراكة والتكامل',
            description: 'العمل الجماعي وبناء جسور التعاون والتواصل الفعال بين مختلف القادة والمحافظات.',
            icon: 'handshake',
          },
          {
            id: 'p4',
            title: 'الأثر المستدام',
            description: 'تحويل الأفكار والمهارات القيادية إلى مبادرات عملية تخدم المجتمع والإنسان.',
            icon: 'rocket_launch',
          },
        ]
      : (siteAbout.pillars || defaultAbout.pillars),
  };

  const rawVideoUrl = siteSettings?.videoUrl || DEFAULT_SITE_SETTINGS.videoUrl;
  const videoSrc = formatYouTubeEmbedUrl(rawVideoUrl);
  const [loadedVideo, setLoadedVideo] = useState<string | null>(null);

  return (
    <div className="w-full max-w-[1280px] 2xl:max-w-[1600px] mx-auto px-4 md:px-8 py-8 space-y-8 font-['Be_Vietnam_Pro'] animate-fade-in">
      {/* Header / Hero Banner */}
      <div className="relative bg-[#073D55] text-white p-5 sm:p-6 rounded-2xl border-b-4 border-[#3AA5AF] shadow-md overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        {/* Background Decorative Graphic */}
        <div className="absolute right-4 top-0 bottom-0 w-1/4 opacity-15 pointer-events-none hidden md:flex items-center justify-end pr-4">
          <LeapLogoSvg className="w-28 h-28 text-[#3AA5AF]" fill="#3AA5AF" />
        </div>

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-white/10 rounded-full text-[11px] font-bold text-[#3AA5AF] uppercase tracking-wider mb-2">
            <span aria-hidden="true" className="material-symbols-outlined text-xs">info</span>
            <span>{isAr ? 'عن البرنامج والمنصة' : 'About LEAP & Platform'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white leading-tight font-['Cinzel'] tracking-tight">
            {about.heroTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium mt-1">
            {about.heroSubtitle}
          </p>
        </div>

        {/* Quick Action Buttons in Header */}
        <div className="relative z-10 flex items-center gap-2.5 shrink-0 self-stretch md:self-auto">
          {onNavigateLobby && (
            <button
              onClick={onNavigateLobby}
              className="flex-1 md:flex-initial px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base text-[#3AA5AF]">grid_view</span>
              <span>{isAr ? 'دليل القادة' : 'Meet Leaders'}</span>
            </button>
          )}
          {onNavigateRegister && (
            <button
              onClick={onNavigateRegister}
              className="flex-1 md:flex-initial px-4 py-2 bg-[#3AA5AF] hover:bg-[#4cbcc7] text-[#073D55] rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-base">person_add</span>
              <span>{isAr ? 'تسجيل ملف' : 'Register'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Compact 2-Column Section (Video + Narrative) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Embedded Video Player (Strict 16:9 Aspect Ratio) */}
        <div className="lg:col-span-6 flex flex-col">
          <div className="w-full aspect-video rounded-2xl overflow-hidden border border-[#073D55]/15 shadow-sm bg-black">
            {loadedVideo === videoSrc ? <iframe
              src={videoSrc}
              title="LEAP Leadership Presentation Video"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              className="w-full h-full border-0 block"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            /> : <button type="button" onClick={() => setLoadedVideo(videoSrc)}
              className="w-full h-full p-6 text-white flex flex-col items-center justify-center gap-3 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#3AA5AF]">
              <span className="text-lg font-bold">{isAr ? 'تحميل فيديو التعريف ببرنامج LEAP' : 'Load LEAP introduction video'}</span>
              <span className="text-sm">{isAr ? 'سيتم الاتصال بخدمة YouTube الخارجية.' : 'Connects to the external YouTube service.'}</span>
            </button>}
          </div>
          <a href={videoSrc} target="_blank" rel="noopener noreferrer" className="text-sm underline p-2 text-[#073D55]">
            {isAr ? 'إذا تعذر تشغيل الفيديو، افتحه في نافذة جديدة' : 'Video unavailable? Open it in a new tab'}
          </a>
        </div>

        {/* Right: Program Brief & Space for Growth - Exact Same Total Height as 16:9 Video */}
        <div className="lg:col-span-6 flex flex-col gap-3 h-full">
          {/* Program Brief */}
          <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#073D55]/10 shadow-xs flex-1 flex flex-col justify-center space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E6F4F6] border border-[#3AA5AF]/30 flex items-center justify-center text-[#3AA5AF] shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-base">rocket_launch</span>
              </div>
              <h2 className="text-sm sm:text-base font-bold font-['Cinzel'] text-[#073D55]">
                {about.programBriefTitle}
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs text-[#5B7173] leading-relaxed line-clamp-4 lg:line-clamp-none">
              {about.programBriefText}
            </p>
          </div>

          {/* Growth Space */}
          <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#073D55]/10 shadow-xs flex-1 flex flex-col justify-center space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E6F4F6] border border-[#3AA5AF]/30 flex items-center justify-center text-[#3AA5AF] shrink-0">
                <span aria-hidden="true" className="material-symbols-outlined text-base">auto_awesome</span>
              </div>
              <h2 className="text-sm sm:text-base font-bold font-['Cinzel'] text-[#073D55]">
                {about.growthTitle}
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs text-[#5B7173] leading-relaxed line-clamp-4 lg:line-clamp-none">
              {about.growthText}
            </p>
          </div>
        </div>
      </div>

      {/* Core Philosophy Quote Banner - Sleek & Compact */}
      <div className="bg-gradient-to-r from-[#073D55] via-[#094863] to-[#073D55] text-white rounded-2xl p-4 sm:p-5 border-l-4 sm:border-l-6 border-[#3AA5AF] shadow-sm relative overflow-hidden">
        <span aria-hidden="true" className="material-symbols-outlined absolute right-4 bottom-1 text-5xl text-[#3AA5AF]/10 pointer-events-none select-none">
          format_quote
        </span>
        <div className="relative z-10 space-y-1.5">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-sm">psychology</span>
            <span className="text-[10px] uppercase tracking-widest text-[#3AA5AF] font-bold">
              {isAr ? 'فلسفتنا ورؤيتنا الجوهرية' : 'Our Core Philosophy'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-100 italic leading-relaxed">
            {about.philosophyQuote}
          </p>
        </div>
      </div>

      {/* 2-Column Grid: Platform & Strategic Objective */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* The Platform */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#073D55]/10 shadow-xs space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#E6F4F6] border border-[#3AA5AF]/30 flex items-center justify-center text-[#3AA5AF] shrink-0">
              <span aria-hidden="true" className="material-symbols-outlined text-lg">badge</span>
            </div>
            <h2 className="text-base font-bold font-['Cinzel'] text-[#073D55]">
              {about.platformTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5B7173] leading-relaxed">
            {about.platformText}
          </p>
        </div>

        {/* Our Objective */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#073D55]/10 shadow-xs space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#E6F4F6] border border-[#3AA5AF]/30 flex items-center justify-center text-[#3AA5AF] shrink-0">
              <span aria-hidden="true" className="material-symbols-outlined text-lg">center_focus_strong</span>
            </div>
            <h2 className="text-base font-bold font-['Cinzel'] text-[#073D55]">
              {about.objectiveTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5B7173] leading-relaxed">
            {about.objectiveText}
          </p>
        </div>
      </div>

      {/* Key Pillars Section - Compact 4-Column Grid */}
      <div className="bg-[#F4FAFC] rounded-2xl p-4 sm:p-6 border border-[#3AA5AF]/20 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-[#073D55]/10 pb-3">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="material-symbols-outlined text-[#3AA5AF] text-lg">verified</span>
            <h3 className="text-sm sm:text-base font-bold font-['Cinzel'] text-[#073D55]">
              {isAr ? 'الركائز الأساسية لبرنامج LEAP' : 'Key Pillars of LEAP'}
            </h3>
          </div>
          <span className="text-[11px] font-bold text-[#778C8E] bg-white px-2.5 py-0.5 rounded-full border border-[#073D55]/10">
            {about.pillars.length} {isAr ? 'ركائز' : 'Pillars'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {about.pillars.map((pillar) => (
            <div
              key={pillar.id}
              className="bg-white p-3.5 rounded-xl border border-[#073D55]/8 hover:border-[#3AA5AF]/50 transition-colors shadow-2xs flex flex-col justify-start space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#073D55] text-[#3AA5AF] flex items-center justify-center shrink-0">
                  <span aria-hidden="true" className="material-symbols-outlined text-base">{pillar.icon || 'verified'}</span>
                </div>
                <h4 className="text-xs font-bold text-[#073D55] uppercase tracking-wide truncate">
                  {pillar.title}
                </h4>
              </div>
              <p className="text-[11px] sm:text-xs text-[#778C8E] leading-relaxed">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
