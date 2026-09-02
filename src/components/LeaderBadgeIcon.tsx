import React from 'react';

interface LeaderBadgeIconProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Memoised because it renders once per row.
 *
 * Nearly all application state lives in one component at the top of the tree, so any
 * change there re-renders everything below it. This is a pure function of its props, and
 * a directory or leaderboard renders hundreds of them, so skipping the ones whose props
 * did not change is the difference between a table that scrolls and one that stutters.
 */
export const LeaderBadgeIcon: React.FC<LeaderBadgeIconProps> = React.memo(function LeaderBadgeIcon({
  className = "w-8 h-16 drop-shadow-md",
  style
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      viewBox="0 0 37.03 100.59"
      className={className}
      style={style}
    >
      <defs>
        <filter id="badge-drop-shadow" x="-4.09" y="-4.22" width="55.2" height="119.04" filterUnits="userSpaceOnUse">
          <feOffset dx="3" dy="3" />
          <feGaussianBlur result="blur" stdDeviation="2.5" />
          <feFlood floodColor="#073D55" floodOpacity="0.3" />
          <feComposite in2="blur" operator="in" />
          <feComposite in="SourceGraphic" />
        </filter>

        <linearGradient id="badge-lg-1" x1="6.23" y1="2.79" x2="30.8" y2="2.79" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e8ae45" />
          <stop offset="1" stopColor="#bc8552" />
        </linearGradient>

        <linearGradient id="badge-lg-2" x1="9.77" y1="58.88" x2="27.26" y2="58.88" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e8ae45" />
          <stop offset="1" stopColor="#bc8552" />
        </linearGradient>

        <linearGradient id="badge-lg-3" x1="9.77" y1="30.62" x2="27.26" y2="30.62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e8ae45" />
          <stop offset="1" stopColor="#bc8552" />
        </linearGradient>

        <linearGradient id="badge-lg-4" x1="15.85" y1="61.55" x2="21.18" y2="61.55" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e8ae45" />
          <stop offset="1" stopColor="#bc8552" />
        </linearGradient>

        <linearGradient id="badge-lg-5" x1="0" y1="82.07" x2="37.03" y2="82.07" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e8ae45" />
          <stop offset="1" stopColor="#bc8552" />
        </linearGradient>

        <linearGradient id="badge-lg-6" x1="2.14" y1="82.07" x2="34.9" y2="82.07" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#bc8552" />
          <stop offset="1" stopColor="#e8ae45" />
        </linearGradient>

        <linearGradient id="badge-lg-7" x1="3.06" y1="82.07" x2="33.97" y2="82.07" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e8ae45" />
          <stop offset="1" stopColor="#bc8552" />
        </linearGradient>
      </defs>
      <g>
        <g filter="url(#badge-drop-shadow)">
          <path fill="url(#badge-lg-1)" d="M28.9,0H6.23v5.59h24.57V0h-1.9ZM8.13,4.71V1.9h20.77v2.81H8.13Z" />
          <polygon fill="url(#badge-lg-2)" points="25.91 56.89 25.91 59.51 11.12 59.51 11.12 56.89 9.77 56.89 9.77 59.51 9.77 60.87 11.12 60.87 25.91 60.87 27.26 60.87 27.26 59.51 27.26 56.89 25.91 56.89" />
          <g>
            <rect fill="url(#badge-lg-3)" x="9.77" y="3.4" width="17.49" height="54.44" />
            <rect fill="#073d55" x="18.52" y="3.4" width="8.75" height="54.44" />
            <rect fill="#3ba5af" x="9.77" y="3.4" width="8.75" height="54.44" />
          </g>
          <path fill="url(#badge-lg-4)" d="M15.85,61.55c0-1.47,1.19-2.67,2.67-2.67s2.67,1.19,2.67,2.67-1.19,2.67-2.67,2.67-2.67-1.2-2.67-2.67Z" />
          <path fill="url(#badge-lg-5)" d="M0,82.07c0-10.23,8.29-18.52,18.52-18.52s18.52,8.29,18.52,18.52-8.29,18.52-18.52,18.52S0,92.3,0,82.07Z" />
          <path fill="url(#badge-lg-6)" d="M2.14,82.07c0-9.05,7.33-16.38,16.38-16.38s16.38,7.33,16.38,16.38-7.33,16.38-16.38,16.38-16.38-7.33-16.38-16.38Z" />
          <path fill="url(#badge-lg-7)" d="M3.06,82.07c0-8.53,6.92-15.45,15.45-15.45s15.45,6.92,15.45,15.45-6.92,15.45-15.45,15.45-15.45-6.92-15.45-15.45Z" />
          <path fill="#ffffff" d="M14.26,76.75l-.07-.62c1.96-.29,3.93-.62,5.89-.97l.13.12c-.12,1.71-.18,3.47-.18,5.29v3.57c0,1.29,0,2.33.03,3.12,0,.28.15.46.41.53l2.33.6.04.59c-1.81-.03-3.19-.04-4.15-.04s-2.33.01-4.13.04l-.06-.59,2.39-.6c.25-.07.39-.22.4-.47.02-.79.03-1.67.03-2.64v-2.43c0-1.96-.02-3.7-.06-5.21l-3-.29Z" />
        </g>
      </g>
    </svg>
  );
});
