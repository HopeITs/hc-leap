import React, { useState, useEffect } from 'react';
import { GenderOption, AvatarStyle } from '../types';

export type AvatarStyleOption = 'minimal-silhouette' | 'slate-minimal';

export function getActiveAvatarStyle(): AvatarStyle {
  return 'minimal-silhouette';
}

export function setActiveAvatarStyle(style: AvatarStyle) {
  window.dispatchEvent(new CustomEvent('leap-avatar-style-changed', { detail: style }));
}

export interface AvatarStyleOptionInfo {
  id: AvatarStyle;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  colors: string[];
}

export const AVATAR_STYLE_OPTIONS: AvatarStyleOptionInfo[] = [
  {
    id: 'minimal-silhouette',
    nameEn: 'Dual-Tone Navy (Simple)',
    nameAr: 'ثنائي اللون - كحلي كلاسيكي',
    descEn: '2 colors only: Soft light background and solid LEAP navy silhouette.',
    descAr: 'لونان فقط: خلفية هادئة وشكل ظلي كحلي بسيط وأنيق.',
    colors: ['#EBF2F5', '#073D55'],
  },
  {
    id: 'slate-minimal',
    nameEn: 'Slate Minimal (Universal)',
    nameAr: 'ثنائي اللون - رمادي هادئ',
    descEn: '2 colors only: Neutral light slate canvas with smooth cool-slate silhouette.',
    descAr: 'لونان فقط: خلفية رمادية ناصعة وظل رمادي ناعم بسيط.',
    colors: ['#F1F5F9', '#64748B'],
  },
];

interface GhostAvatarProps {
  gender?: GenderOption | string | null;
  className?: string;
  styleVariant?: AvatarStyle;
}

// -------------------------------------------------------------
// OPTION 1: Dual-Tone Navy (2 Colors: #EBF2F5 background + #073D55 navy)
// -------------------------------------------------------------
const MaleDualTone: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
    <rect width="100" height="100" fill="#EBF2F5" />
    {/* Head Circle */}
    <circle cx="50" cy="38" r="16" fill="#073D55" />
    {/* Body Arch */}
    <path d="M18 96 C18 72 32 62 50 62 C68 62 82 72 82 96 Z" fill="#073D55" />
  </svg>
);

const FemaleDualTone: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
    <rect width="100" height="100" fill="#EBF2F5" />
    {/* Hair Frame */}
    <path d="M31 42 C31 24 39 19 50 19 C61 19 69 24 69 42 C69 58 65 69 61 71 C58 59 59 48 59 42 C59 31 41 31 41 42 C41 48 42 59 39 71 C35 69 31 58 31 42 Z" fill="#073D55" />
    {/* Head Circle */}
    <circle cx="50" cy="39" r="14" fill="#073D55" />
    {/* Body Arch */}
    <path d="M20 96 C20 74 34 64 50 64 C66 64 80 74 80 96 Z" fill="#073D55" />
  </svg>
);

// -------------------------------------------------------------
// OPTION 2: Slate Minimal (2 Colors: #F1F5F9 bg + #64748B slate)
// -------------------------------------------------------------
const MaleSlateMono: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
    <rect width="100" height="100" fill="#F1F5F9" />
    {/* Head */}
    <circle cx="50" cy="38" r="16" fill="#64748B" />
    {/* Body */}
    <path d="M18 96 C18 72 32 62 50 62 C68 62 82 72 82 96 Z" fill="#64748B" />
  </svg>
);

const FemaleSlateMono: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet">
    <rect width="100" height="100" fill="#F1F5F9" />
    {/* Hair Frame */}
    <path d="M31 42 C31 24 39 19 50 19 C61 19 69 24 69 42 C69 58 65 69 61 71 C58 59 59 48 59 42 C59 31 41 31 41 42 C41 48 42 59 39 71 C35 69 31 58 31 42 Z" fill="#64748B" />
    {/* Head */}
    <circle cx="50" cy="39" r="14" fill="#64748B" />
    {/* Body */}
    <path d="M20 96 C20 74 34 64 50 64 C66 64 80 74 80 96 Z" fill="#64748B" />
  </svg>
);

/**
 * Universal Ghost Avatar selector based on gender and active style variant
 */
export const GhostAvatar: React.FC<GhostAvatarProps> = ({
  gender = 'Male',
  className = 'w-full h-full',
  styleVariant,
}) => {
  const [activeStyle, setActiveStyle] = useState<AvatarStyle>(() => styleVariant || getActiveAvatarStyle());

  useEffect(() => {
    if (styleVariant) {
      setActiveStyle(styleVariant);
      return;
    }
    const handler = (e: any) => {
      if (e.detail) setActiveStyle(e.detail);
    };
    window.addEventListener('leap-avatar-style-changed', handler);
    return () => window.removeEventListener('leap-avatar-style-changed', handler);
  }, [styleVariant]);

  const isFemale =
    gender === 'Female' ||
    gender === 'female' ||
    gender === 'أنثى' ||
    gender === 'Woman' ||
    gender === 'woman';

  switch (activeStyle) {
    case 'slate-minimal':
    case 'classic-outline':
    case 'abstract-geometric':
      return isFemale ? <FemaleSlateMono className={className} /> : <MaleSlateMono className={className} />;
    case 'minimal-silhouette':
    default:
      return isFemale ? <FemaleDualTone className={className} /> : <MaleDualTone className={className} />;
  }
};

// Aliases for direct export
export const MaleGhostAvatar: React.FC<{ className?: string; styleVariant?: AvatarStyle }> = ({
  className = 'w-full h-full',
  styleVariant,
}) => <GhostAvatar gender="Male" className={className} styleVariant={styleVariant} />;

export const FemaleGhostAvatar: React.FC<{ className?: string; styleVariant?: AvatarStyle }> = ({
  className = 'w-full h-full',
  styleVariant,
}) => <GhostAvatar gender="Female" className={className} styleVariant={styleVariant} />;

interface LeaderAvatarProps {
  photo?: string | null;
  photoUrl?: string | null;
  gender?: GenderOption | string | null;
  alt?: string;
  name?: string;
  className?: string;
  imgClassName?: string;
  fallbackGender?: GenderOption;
  styleVariant?: AvatarStyle;
}

/**
 * LeaderAvatar Component:
 * - If photo is provided and valid, renders image
 * - If photo is missing, empty string, deleted, or fails to load, gracefully falls back to Male/Female Ghost Avatar
 */
/**
 * Memoised because it renders once per row.
 *
 * Nearly all application state lives in one component at the top of the tree, so any
 * change there re-renders everything below it. This is a pure function of its props, and
 * a directory or leaderboard renders hundreds of them, so skipping the ones whose props
 * did not change is the difference between a table that scrolls and one that stutters.
 */
export const LeaderAvatar: React.FC<LeaderAvatarProps> = React.memo(function LeaderAvatar({
  photo,
  photoUrl,
  gender,
  alt = 'Leader Profile',
  name,
  className = 'w-full h-full',
  imgClassName = 'w-full h-full object-cover',
  fallbackGender = 'Male',
  styleVariant,
}) {
  const [imgError, setImgError] = useState(false);

  const effectivePhoto = photo || photoUrl;
  const effectiveAlt = name || alt;
  const effectiveGender = gender || fallbackGender;
  const hasPhoto = Boolean(effectivePhoto && effectivePhoto.trim() !== '' && !imgError);

  if (!hasPhoto) {
    return (
      <div className={`overflow-hidden aspect-square shrink-0 flex items-center justify-center select-none ${className}`}>
        <GhostAvatar gender={effectiveGender} className="w-full h-full" styleVariant={styleVariant} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden aspect-square shrink-0 relative flex items-center justify-center ${className}`}>
      <img
        src={effectivePhoto || ''}
        alt={effectiveAlt}
        className={`w-full h-full aspect-square object-cover ${imgClassName}`}
        onError={() => setImgError(true)}
      />
    </div>
  );
});
