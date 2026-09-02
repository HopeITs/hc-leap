import React from 'react';

interface ChessPieceSvgProps {
  piece: string; // 'p', 'n', 'b', 'r', 'q', 'k'
  color: 'w' | 'b';
  className?: string;
}

/**
 * Memoised because it renders once per row.
 *
 * Nearly all application state lives in one component at the top of the tree, so any
 * change there re-renders everything below it. This is a pure function of its props, and
 * a directory or leaderboard renders hundreds of them, so skipping the ones whose props
 * did not change is the difference between a table that scrolls and one that stutters.
 */
export const ChessPieceSvg: React.FC<ChessPieceSvgProps> = React.memo(function ChessPieceSvg({ piece, color, className = 'w-full h-full' }) {
  const isWhite = color === 'w';

  // LEAP Theme Palette:
  // White Pieces: #FFFFFF base, #073D55 deep navy outline, #C29B38 gold accents
  // Second Team (Black) Pieces: Solid #3AA5AF teal base, #073D55 deep navy outlines & internal lines, #F4FAFC crisp accents
  // Knight: Styled directly after the official LEAP Web Logo geometry

  const p = piece.toLowerCase();

  switch (p) {
    case 'k': // KING
      return isWhite ? (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="wkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EDF6F8" />
            </linearGradient>
          </defs>
          {/* Base */}
          <path d="M9 36C12 35 22.5 35 22.5 35C22.5 35 33 35 36 36C36.5 37.5 36 39 36 39C36 39 9 39 9 39C9 39 8.5 37.5 9 36Z" fill="url(#wkGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Body */}
          <path d="M12.5 30C11.5 31.5 11 34 11 36H34C34 34 33.5 31.5 32.5 30C29 27.5 28 24 28 20C28 17 29.5 14.5 32 13C29 11.5 26.5 12 22.5 12C18.5 12 16 11.5 13 13C15.5 14.5 17 17 17 20C17 24 16 27.5 12.5 30Z" fill="url(#wkGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Crown Ribs */}
          <path d="M17 20C20.5 21.5 24.5 21.5 28 20" stroke="#073D55" strokeWidth="1.5" />
          <path d="M15 28C19.5 29.5 25.5 29.5 30 28" stroke="#073D55" strokeWidth="1.5" />
          {/* Gold Cross */}
          <path d="M22.5 6V12M19.5 8.5H25.5" stroke="#C29B38" strokeWidth="2" strokeLinecap="round" />
          <circle cx="22.5" cy="8.5" r="1.2" fill="#C29B38" />
        </svg>
      ) : (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Base */}
          <path d="M9 36C12 35 22.5 35 22.5 35C22.5 35 33 35 36 36C36.5 37.5 36 39 36 39C36 39 9 39 9 39C9 39 8.5 37.5 9 36Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Body */}
          <path d="M12.5 30C11.5 31.5 11 34 11 36H34C34 34 33.5 31.5 32.5 30C29 27.5 28 24 28 20C28 17 29.5 14.5 32 13C29 11.5 26.5 12 22.5 12C18.5 12 16 11.5 13 13C15.5 14.5 17 17 17 20C17 24 16 27.5 12.5 30Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Crown Ribs */}
          <path d="M17 20C20.5 21.5 24.5 21.5 28 20" stroke="#073D55" strokeWidth="1.5" />
          <path d="M15 28C19.5 29.5 25.5 29.5 30 28" stroke="#073D55" strokeWidth="1.5" />
          {/* Cross */}
          <path d="M22.5 6V12M19.5 8.5H25.5" stroke="#073D55" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="22.5" cy="8.5" r="1.4" fill="#F4FAFC" stroke="#073D55" strokeWidth="0.8" />
        </svg>
      );

    case 'q': // QUEEN
      return isWhite ? (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="wqGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EDF6F8" />
            </linearGradient>
          </defs>
          <path d="M9 36C12 35 22.5 35 22.5 35C22.5 35 33 35 36 36C36.5 37.5 36 39 36 39H9C9 39 8.5 37.5 9 36Z" fill="url(#wqGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12.5 30C11.5 31.5 11 34 11 36H34C34 34 33.5 31.5 32.5 30C29 27.5 28 24 28 20C28 17 29.5 14.5 32 13C29 11.5 26.5 12 22.5 12C18.5 12 16 11.5 13 13C15.5 14.5 17 17 17 20C17 24 16 27.5 12.5 30Z" fill="url(#wqGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Queen Crown Points */}
          <path d="M9 16L15 25L22.5 13L30 25L36 16L32.5 30H12.5L9 16Z" fill="url(#wqGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="9" cy="15" r="2" fill="#C29B38" stroke="#073D55" strokeWidth="1" />
          <circle cx="22.5" cy="12" r="2.5" fill="#C29B38" stroke="#073D55" strokeWidth="1" />
          <circle cx="36" cy="15" r="2" fill="#C29B38" stroke="#073D55" strokeWidth="1" />
          <path d="M14 28C19 29.5 26 29.5 31 28" stroke="#073D55" strokeWidth="1.5" />
        </svg>
      ) : (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 36C12 35 22.5 35 22.5 35C22.5 35 33 35 36 36C36.5 37.5 36 39 36 39H9C9 39 8.5 37.5 9 36Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12.5 30C11.5 31.5 11 34 11 36H34C34 34 33.5 31.5 32.5 30C29 27.5 28 24 28 20C28 17 29.5 14.5 32 13C29 11.5 26.5 12 22.5 12C18.5 12 16 11.5 13 13C15.5 14.5 17 17 17 20C17 24 16 27.5 12.5 30Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 16L15 25L22.5 13L30 25L36 16L32.5 30H12.5L9 16Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="9" cy="15" r="2" fill="#F4FAFC" stroke="#073D55" strokeWidth="1" />
          <circle cx="22.5" cy="12" r="2.5" fill="#F4FAFC" stroke="#073D55" strokeWidth="1" />
          <circle cx="36" cy="15" r="2" fill="#F4FAFC" stroke="#073D55" strokeWidth="1" />
          <path d="M14 28C19 29.5 26 29.5 31 28" stroke="#073D55" strokeWidth="1.5" />
        </svg>
      );

    case 'r': // ROOK
      return isWhite ? (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="wrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EDF6F8" />
            </linearGradient>
          </defs>
          <path d="M9 39H36V36H9V39Z" fill="url(#wrGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 36V30L14 28H31L33 30V36H12Z" fill="url(#wrGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 28L15 17H30L31 28H14Z" fill="url(#wrGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 17L11 11H16V14H20V11H25V14H29V11H34L33 17H12Z" fill="url(#wrGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 28H31" stroke="#C29B38" strokeWidth="1.5" />
        </svg>
      ) : (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 39H36V36H9V39Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 36V30L14 28H31L33 30V36H12Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 28L15 17H30L31 28H14Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 17L11 11H16V14H20V11H25V14H29V11H34L33 17H12Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 28H31" stroke="#073D55" strokeWidth="1.5" />
          <path d="M15 22H30" stroke="#F4FAFC" strokeWidth="1" strokeDasharray="3 2" />
        </svg>
      );

    case 'b': // BISHOP
      return isWhite ? (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="wbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EDF6F8" />
            </linearGradient>
          </defs>
          <path d="M9 36C12 35 22.5 35 22.5 35C22.5 35 33 35 36 36C36.5 37.5 36 39 36 39H9C9 39 8.5 37.5 9 36Z" fill="url(#wbGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M15 32C17.5 34.5 27.5 34.5 30 32C30.5 30.5 30 28 28.5 26C27 24 27 20 30 16.5C26 13 19 13 15 16.5C18 20 18 24 16.5 26C15 28 14.5 30.5 15 32Z" fill="url(#wbGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="22.5" cy="10" r="2.5" fill="#C29B38" stroke="#073D55" strokeWidth="1" />
          {/* Slit */}
          <path d="M17.5 18L26 26.5M20 22.5L25 17.5" stroke="#073D55" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 36C12 35 22.5 35 22.5 35C22.5 35 33 35 36 36C36.5 37.5 36 39 36 39H9C9 39 8.5 37.5 9 36Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M15 32C17.5 34.5 27.5 34.5 30 32C30.5 30.5 30 28 28.5 26C27 24 27 20 30 16.5C26 13 19 13 15 16.5C18 20 18 24 16.5 26C15 28 14.5 30.5 15 32Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="22.5" cy="10" r="2.5" fill="#F4FAFC" stroke="#073D55" strokeWidth="1" />
          <path d="M17.5 18L26 26.5M20 22.5L25 17.5" stroke="#073D55" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'n': // KNIGHT - Styled directly after the official LEAP Web Logo!
      return isWhite ? (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Base pedestal */}
          <path d="M9 39H36V36H9V39Z" fill="#FFFFFF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          {/* LEAP Logo Knight Head Vector translated and scaled to fit the 45x45 board tile */}
          <g transform="translate(8.4, 3.8) scale(0.243)">
            <g fill="#FFFFFF" stroke="#073D55" strokeWidth="2.5" strokeLinejoin="round">
              <path d="M59.19,48.17l20.76-6.67c.28-.09.58-.04.81.13.24.17.37.44.37.73v6.67c0,.39-.25.74-.62.86l-21.33,7.23v31.32l29.19-20.48-3.16-1.77c-.29-.16-.47-.48-.46-.81l.17-8.2c0-.32.18-.62.47-.78l4.61-2.57v-7.33l-4.05,1.83c-.28.13-.61.1-.87-.07s-.42-.46-.42-.76v-7.24c0-.35.2-.67.52-.82l3.4-1.61c.04-.08.09-.2.06-.28-4.08-4.8-8.6-11.76-9.21-12.7l-.47-.42-19.77-9.57v33.31h0Z" />
              <polygon points="78.36 44.92 59.25 51.1 59.24 54.24 78.36 47.71 78.36 44.92" fill="#C29B38" stroke="#073D55" />
              <path d="M78.61,3.16c-6.97-1.02-11.68-1.84-14.91-2.41-1.94-.34-3.39-.59-4.51-.75v12.83l10.78,5.23c-.52-5.76,2.37-10.76,8.64-14.89" fill="#FFFFFF" />
              <path d="M7.55,152.42v-14.57c.25-2.2,2.25-3.64,5.08-3.67,1.63-.02,18.26,0,18.26,0,.19,0,.38.07.53.19l14.08,11.75,7.01,6.35h4.86v-32.32h0c-4.4-.31-7.92-3.84-8.19-8.26-12.3-.16-30.74-.01-32.55,0-1.68.02-2.81.87-2.94,2.21-.04.42-.4.74-.82.74h-.08c-.45-.04-.78-.45-.74-.9.21-2.18,2.04-3.67,4.56-3.7,1.82-.02,22.84-.01,32.62,0,.51-4.09,3.81-7.31,7.94-7.7l.08-33.19c-9.41,4.36-22.9,7.58-25.94,8.27-.09.05-.18.08-.28.1h-.03l-.02.03c-1.4,1.67-2.93,3.32-4.38,4.87h0l-.52.56c-1.42,1.53-2.89,3.1-4.29,4.72-4.88,5.65-7.91,11.99-9.01,18.84-.1.6-.09.91-.08,1.25v.38c0,.39-.28.73-.67.8-.58.11-1.07.22-1.42.31-1.78.5-2.43,2.52-2.46,4.11-.01.9-.02,1.97.01,3.06.06,1.81,1.29,3.08,3.13,3.22.18.01.38.02.59.03.44.01.85.03,1.12.1.21.05.39.18.51.37.49.81.84,1.87,1.03,3.16.11.72-.11,1.51-.31,2.28l-.06.23c-.31,1.17-.95,1.96-2,2.48-2.64,1.31-4.68,2.83-6.24,4.65l-.11.12c-.15.16-.29.33-.39.52-.56,1.13-1.32,1.7-2.53,1.9-1.4.23-2.35,1.24-2.9,3.1v13.57s.03.07.07.08h7.48v-.03" />
              <path d="M40.67,19.99c6.31,1.12,11.05,2.52,14.1,4.18.52.28,1.64.9,2.57,1.44l.02-9.23c-3.87-2.71-9.23-4.32-13.98-5.74-.7-.21-1.38-.41-2.05-.62,1.2,5.72,0,8.97-.79,9.94l.13.02h0Z" />
              <path d="M66.64,113.08c1.96-.1,8.03-.57,13.73-2.74.02,0,.05-.02.07-.02.19-.05,20.16-6.72,27.31-17.85.03-.05.33-.52.74-.46.28.04.56.38.5.73-.11.73-.85,1.62-.93,1.75-7.34,11.58-25.93,17.05-27.15,17.4-6.77,2.57-13.8,2.83-14.8,2.86-1.21,2.87-3.91,4.96-7.11,5.34v32.36h4.95l52-47.89c-3.94-16.01-11.59-24.29-17.35-28.43-5.46-3.92-10.29-4.95-11.5-5.16l-28.28,19.84-.03,11.72c2.23.21,4.22,1.25,5.66,2.81,19.76-16,22.86-30.81,22.88-30.96.04-.29.35-1,1.07-.75.48.17.53.74.5.83-1.1,3.89-6.11,18.15-23.46,32.19.23.36.79,1.46,1,2.35.44,1.89.25,3.72.17,4.09" />
              <path d="M7.19,71.56l.8.44c.81.39,1.67.66,2.57.8h0c.18.03.36.05.54.06.03-.03.56.06,1.08.03,0,0,.02.02.03.03h.03c.35,0,.8-.21,1.11-.5l.04-.04c1.77-1.84,3.53-3.72,5.22-5.54l.53-.57c.7-.75,1.52-1.04,2.75-.99.27.01.54.02.82.03,3.52.11,7.9-.11,12.02-2.12,1.29-.63,2.48-1.45,3.27-2.01h0c.21-.15.42-.31.62-.47.27-.22.65-.24.95-.05.29.18.44.53.37.87-.07.31-.14.62-.22.93-.03.12-.07.23-.1.35-.05.19-.11.39-.16.58-.04.13-.09.27-.13.4-.06.18-.11.35-.17.53-.05.14-.1.29-.16.43-.06.17-.12.34-.19.5-.06.15-.12.3-.18.45-.07.16-.13.33-.2.49-.06.15-.13.31-.2.46-.07.16-.14.32-.22.49-.07.15-.15.31-.22.47-.08.16-.16.32-.24.49-.08.16-.16.31-.25.47-.08.16-.17.32-.26.49-.09.16-.18.32-.27.48s-.18.33-.28.49c-.09.16-.19.32-.29.48-.1.16-.2.33-.3.49-.1.16-.2.32-.31.49s-.21.33-.32.5c-.11.16-.22.33-.33.49-.11.17-.23.34-.35.51-.11.16-.23.33-.35.49-.12.17-.25.35-.38.52-.12.16-.24.33-.36.49-.13.18-.27.36-.41.54-.12.16-.25.33-.38.49,0,.02-.02.03-.04.05,4.86-1.18,16.55-4.23,24.55-8.07l.09-40.03c-.08-.02-.16-.05-.23-.1-.92-.57-2.48-1.43-3.11-1.77-2.89-1.57-7.47-2.92-13.6-4l-1.29-.23c-.12-.02-.24-.07-.33-.14-3.39-2.44-6.41-4.36-9.48-6.04-.02-.01-.05-.01-.08,0-.02.01-.04.04-.04.06l-.03.6c-.15,2.95-.28,5.49.54,8.22.11.37-.05.76-.38.95s-.75.12-1.01-.16l-.13-.14c-1.24-1.36-3.08-6.1-3.29-6.77,0-.03-.02-.05-.02-.08,0-.04-.04-.06-.08-.06h0c-.22.08-.62.56-.96,2-.74,3.1-.39,7.51,2.8,10.59.17.17.26.4.25.64s-.13.46-.32.6c-.34.26-.74.56-1.11.84-.84.63-1.68,1.27-2.16,1.69-.05.05-.11.08-.17.12-.15.08-.35.13-.62.16-.19.02-.39,0-.58,0-.18,0-.36-.02-.54,0-1.99.14-3.02,1.02-3.42,2.95l-.03.16c-.11.53-.23,1.08-.26,1.64-.11,2.07-.86,3.88-2.51,6.05-3.03,3.99-5.96,8.16-8.8,12.18-.87,1.24-1.74,2.47-2.61,3.7-1.19,1.68-1.38,3.46-.57,5.43.89,2.17,2.28,3.88,4.04,4.98" />
              <circle cx="28" cy="40" r="3" fill="#C29B38" stroke="#073D55" strokeWidth="1" />
            </g>
          </g>
        </svg>
      ) : (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Base pedestal */}
          <path d="M9 39H36V36H9V39Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          {/* LEAP Logo Knight Head Vector in solid #3AA5AF teal with crisp navy accents */}
          <g transform="translate(8.4, 3.8) scale(0.243)">
            <g fill="#3AA5AF" stroke="#073D55" strokeWidth="2.5" strokeLinejoin="round">
              <path d="M59.19,48.17l20.76-6.67c.28-.09.58-.04.81.13.24.17.37.44.37.73v6.67c0,.39-.25.74-.62.86l-21.33,7.23v31.32l29.19-20.48-3.16-1.77c-.29-.16-.47-.48-.46-.81l.17-8.2c0-.32.18-.62.47-.78l4.61-2.57v-7.33l-4.05,1.83c-.28.13-.61.1-.87-.07s-.42-.46-.42-.76v-7.24c0-.35.2-.67.52-.82l3.4-1.61c.04-.08.09-.2.06-.28-4.08-4.8-8.6-11.76-9.21-12.7l-.47-.42-19.77-9.57v33.31h0Z" />
              <polygon points="78.36 44.92 59.25 51.1 59.24 54.24 78.36 47.71 78.36 44.92" fill="#F4FAFC" stroke="#073D55" />
              <path d="M78.61,3.16c-6.97-1.02-11.68-1.84-14.91-2.41-1.94-.34-3.39-.59-4.51-.75v12.83l10.78,5.23c-.52-5.76,2.37-10.76,8.64-14.89" fill="#3AA5AF" />
              <path d="M7.55,152.42v-14.57c.25-2.2,2.25-3.64,5.08-3.67,1.63-.02,18.26,0,18.26,0,.19,0,.38.07.53.19l14.08,11.75,7.01,6.35h4.86v-32.32h0c-4.4-.31-7.92-3.84-8.19-8.26-12.3-.16-30.74-.01-32.55,0-1.68.02-2.81.87-2.94,2.21-.04.42-.4.74-.82.74h-.08c-.45-.04-.78-.45-.74-.9.21-2.18,2.04-3.67,4.56-3.7,1.82-.02,22.84-.01,32.62,0,.51-4.09,3.81-7.31,7.94-7.7l.08-33.19c-9.41,4.36-22.9,7.58-25.94,8.27-.09.05-.18.08-.28.1h-.03l-.02.03c-1.4,1.67-2.93,3.32-4.38,4.87h0l-.52.56c-1.42,1.53-2.89,3.1-4.29,4.72-4.88,5.65-7.91,11.99-9.01,18.84-.1.6-.09.91-.08,1.25v.38c0,.39-.28.73-.67.8-.58.11-1.07.22-1.42.31-1.78.5-2.43,2.52-2.46,4.11-.01.9-.02,1.97.01,3.06.06,1.81,1.29,3.08,3.13,3.22.18.01.38.02.59.03.44.01.85.03,1.12.1.21.05.39.18.51.37.49.81.84,1.87,1.03,3.16.11.72-.11,1.51-.31,2.28l-.06.23c-.31,1.17-.95,1.96-2,2.48-2.64,1.31-4.68,2.83-6.24,4.65l-.11.12c-.15.16-.29.33-.39.52-.56,1.13-1.32,1.7-2.53,1.9-1.4.23-2.35,1.24-2.9,3.1v13.57s.03.07.07.08h7.48v-.03" />
              <path d="M40.67,19.99c6.31,1.12,11.05,2.52,14.1,4.18.52.28,1.64.9,2.57,1.44l.02-9.23c-3.87-2.71-9.23-4.32-13.98-5.74-.7-.21-1.38-.41-2.05-.62,1.2,5.72,0,8.97-.79,9.94l.13.02h0Z" />
              <path d="M66.64,113.08c1.96-.1,8.03-.57,13.73-2.74.02,0,.05-.02.07-.02.19-.05,20.16-6.72,27.31-17.85.03-.05.33-.52.74-.46.28.04.56.38.5.73-.11.73-.85,1.62-.93,1.75-7.34,11.58-25.93,17.05-27.15,17.4-6.77,2.57-13.8,2.83-14.8,2.86-1.21,2.87-3.91,4.96-7.11,5.34v32.36h4.95l52-47.89c-3.94-16.01-11.59-24.29-17.35-28.43-5.46-3.92-10.29-4.95-11.5-5.16l-28.28,19.84-.03,11.72c2.23.21,4.22,1.25,5.66,2.81,19.76-16,22.86-30.81,22.88-30.96.04-.29.35-1,1.07-.75.48.17.53.74.5.83-1.1,3.89-6.11,18.15-23.46,32.19.23.36.79,1.46,1,2.35.44,1.89.25,3.72.17,4.09" />
              <path d="M7.19,71.56l.8.44c.81.39,1.67.66,2.57.8h0c.18.03.36.05.54.06.03-.03.56.06,1.08.03,0,0,.02.02.03.03h.03c.35,0,.8-.21,1.11-.5l.04-.04c1.77-1.84,3.53-3.72,5.22-5.54l.53-.57c.7-.75,1.52-1.04,2.75-.99.27.01.54.02.82.03,3.52.11,7.9-.11,12.02-2.12,1.29-.63,2.48-1.45,3.27-2.01h0c.21-.15.42-.31.62-.47.27-.22.65-.24.95-.05.29.18.44.53.37.87-.07.31-.14.62-.22.93-.03.12-.07.23-.1.35-.05.19-.11.39-.16.58-.04.13-.09.27-.13.4-.06.18-.11.35-.17.53-.05.14-.1.29-.16.43-.06.17-.12.34-.19.5-.06.15-.12.3-.18.45-.07.16-.13.33-.2.49-.06.15-.13.31-.2.46-.07.16-.14.32-.22.49-.07.15-.15.31-.22.47-.08.16-.16.32-.24.49-.08.16-.16.31-.25.47-.08.16-.17.32-.26.49-.09.16-.18.32-.27.48s-.18.33-.28.49c-.09.16-.19.32-.29.48-.1.16-.2.33-.3.49-.1.16-.2.32-.31.49s-.21.33-.32.5c-.11.16-.22.33-.33.49-.11.17-.23.34-.35.51-.11.16-.23.33-.35.49-.12.17-.25.35-.38.52-.12.16-.24.33-.36.49-.13.18-.27.36-.41.54-.12.16-.25.33-.38.49,0,.02-.02.03-.04.05,4.86-1.18,16.55-4.23,24.55-8.07l.09-40.03c-.08-.02-.16-.05-.23-.1-.92-.57-2.48-1.43-3.11-1.77-2.89-1.57-7.47-2.92-13.6-4l-1.29-.23c-.12-.02-.24-.07-.33-.14-3.39-2.44-6.41-4.36-9.48-6.04-.02-.01-.05-.01-.08,0-.02.01-.04.04-.04.06l-.03.6c-.15,2.95-.28,5.49.54,8.22.11.37-.05.76-.38.95s-.75.12-1.01-.16l-.13-.14c-1.24-1.36-3.08-6.1-3.29-6.77,0-.03-.02-.05-.02-.08,0-.04-.04-.06-.08-.06h0c-.22.08-.62.56-.96,2-.74,3.1-.39,7.51,2.8,10.59.17.17.26.4.25.64s-.13.46-.32.6c-.34.26-.74.56-1.11.84-.84.63-1.68,1.27-2.16,1.69-.05.05-.11.08-.17.12-.15.08-.35.13-.62.16-.19.02-.39,0-.58,0-.18,0-.36-.02-.54,0-1.99.14-3.02,1.02-3.42,2.95l-.03.16c-.11.53-.23,1.08-.26,1.64-.11,2.07-.86,3.88-2.51,6.05-3.03,3.99-5.96,8.16-8.8,12.18-.87,1.24-1.74,2.47-2.61,3.7-1.19,1.68-1.38,3.46-.57,5.43.89,2.17,2.28,3.88,4.04,4.98" />
              <circle cx="28" cy="40" r="3" fill="#F4FAFC" stroke="#073D55" strokeWidth="1" />
            </g>
          </g>
        </svg>
      );

    case 'p': // PAWN
    default:
      return isWhite ? (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="wpGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EDF6F8" />
            </linearGradient>
          </defs>
          <path d="M11 39H34V36H11V39Z" fill="url(#wpGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 36C14 32.5 17 30 19 28C17 26 16.5 24 16.5 21C16.5 19 17.5 17.5 18.5 16.5C16.5 15 16 12 18 9.5C20 7 25 7 27 9.5C29 12 28.5 15 26.5 16.5C27.5 17.5 28.5 19 28.5 21C28.5 24 28 26 26 28C28 30 31 32.5 31 36H14Z" fill="url(#wpGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="22.5" cy="12" r="5" fill="url(#wpGrad)" stroke="#073D55" strokeWidth="1.5" />
          <circle cx="22.5" cy="12" r="2" fill="#C29B38" />
        </svg>
      ) : (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M11 39H34V36H11V39Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 36C14 32.5 17 30 19 28C17 26 16.5 24 16.5 21C16.5 19 17.5 17.5 18.5 16.5C16.5 15 16 12 18 9.5C20 7 25 7 27 9.5C29 12 28.5 15 26.5 16.5C27.5 17.5 28.5 19 28.5 21C28.5 24 28 26 26 28C28 30 31 32.5 31 36H14Z" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="22.5" cy="12" r="5" fill="#3AA5AF" stroke="#073D55" strokeWidth="1.5" />
          <circle cx="22.5" cy="12" r="2" fill="#F4FAFC" stroke="#073D55" strokeWidth="0.8" />
        </svg>
      );
  }
});
