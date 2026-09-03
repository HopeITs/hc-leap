import React from 'react';
import { LeapLogoSvg } from './LeapLogoSvg';
import { useLanguage } from '../context/LanguageContext';
import { SiteSettings } from '../types';

interface FooterProps {
  onOpenDebugLogs?: () => void;
  onOpenContactUs?: () => void;
  siteSettings?: SiteSettings;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenContactUs,
  siteSettings,
}) => {
  const { t } = useLanguage();

  const chcUrl = siteSettings?.contactUs?.chcWebsiteUrl || 'https://www.hcsyria.org';
  const leapUrl = siteSettings?.contactUs?.leapPublicUrl || 'https://www.hcsyria.org/projects/leap';

  return (
    <footer className="bg-[#073D55] text-[#C0C0C0] w-full mt-auto border-t border-[#3AA5AF]/20 font-['Be_Vietnam_Pro'] print:hidden">
      <div className="max-w-[1280px] 2xl:max-w-[1600px] mx-auto px-4 md:px-8 py-5 flex flex-col md:flex-row justify-between items-center gap-4 text-center md:text-start">
        {/* Brand & Subtitle */}
        <div className="flex flex-col items-center md:items-start">
          <div className="font-['Cinzel'] font-bold text-base tracking-wider text-white flex items-center gap-2">
            <LeapLogoSvg className="w-4 h-4 text-[#3AA5AF]" fill="#3AA5AF" />
            <span>{t('footer.leapPlatform')}</span>
          </div>
          <p className="text-[11px] text-[#C0C0C0]/80 mt-0.5">
            {t('footer.leadershipEmpowermentDevelopmentChristianHopeCenter')}
          </p>
        </div>

        {/* Navigation Links - Clean text without icons or fills */}
        <nav className="flex flex-wrap justify-center items-center gap-6 text-xs font-semibold tracking-wide text-[#C0C0C0]">
          <button
            id="footer-contact-us-btn"
            type="button"
            onClick={onOpenContactUs}
            className="hover:text-[#3AA5AF] transition-colors cursor-pointer bg-transparent border-none p-0 outline-none"
          >
            {t('footer.contactUs')}
          </button>

          <a
            href={leapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#3AA5AF] transition-colors cursor-pointer bg-transparent"
            title={t('footer.onlineLeapWeb')}
          >
            {t('footer.onlineLeapWeb2')}
          </a>

          <a
            href={chcUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#3AA5AF] transition-colors cursor-pointer bg-transparent"
            title={t('footer.christianHopeCenter')}
          >
            {t('footer.chc')}
          </a>
        </nav>

        {/* Copyright notice */}
        <div className="text-[11px] text-[#C0C0C0]/60 font-normal">
          © {new Date().getFullYear()} {t('footer.christianHopeCenterAllRightsReserved')}
        </div>
      </div>
    </footer>
  );
};



