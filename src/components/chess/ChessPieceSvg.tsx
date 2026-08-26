import React from 'react';

interface ChessPieceSvgProps {
  piece: string; // 'p', 'n', 'b', 'r', 'q', 'k'
  color: 'w' | 'b';
  className?: string;
}

export const ChessPieceSvg: React.FC<ChessPieceSvgProps> = ({ piece, color, className = 'w-full h-full' }) => {
  const isWhite = color === 'w';

  // LEAP Theme Palette for White & Black Pieces:
  // White Pieces: #F8FCFD ivory-white base, #073D55 deep navy outline/shading, with #C29B38 gold accents
  // Black Pieces: #073D55 deep navy base, #3AA5AF teal highlights, with #9AB2B5 subtle light trims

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
          <defs>
            <linearGradient id="bkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0B4B68" />
              <stop offset="100%" stopColor="#052737" />
            </linearGradient>
          </defs>
          <path d="M9 36C12 35 22.5 35 22.5 35C22.5 35 33 35 36 36C36.5 37.5 36 39 36 39C36 39 9 39 9 39C9 39 8.5 37.5 9 36Z" fill="url(#bkGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12.5 30C11.5 31.5 11 34 11 36H34C34 34 33.5 31.5 32.5 30C29 27.5 28 24 28 20C28 17 29.5 14.5 32 13C29 11.5 26.5 12 22.5 12C18.5 12 16 11.5 13 13C15.5 14.5 17 17 17 20C17 24 16 27.5 12.5 30Z" fill="url(#bkGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M17 20C20.5 21.5 24.5 21.5 28 20" stroke="#3AA5AF" strokeWidth="1.5" />
          <path d="M15 28C19.5 29.5 25.5 29.5 30 28" stroke="#3AA5AF" strokeWidth="1.5" />
          <path d="M22.5 6V12M19.5 8.5H25.5" stroke="#3AA5AF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="22.5" cy="8.5" r="1.2" fill="#F4FAFC" />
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
          <defs>
            <linearGradient id="bqGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0B4B68" />
              <stop offset="100%" stopColor="#052737" />
            </linearGradient>
          </defs>
          <path d="M9 36C12 35 22.5 35 22.5 35C22.5 35 33 35 36 36C36.5 37.5 36 39 36 39H9C9 39 8.5 37.5 9 36Z" fill="url(#bqGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12.5 30C11.5 31.5 11 34 11 36H34C34 34 33.5 31.5 32.5 30C29 27.5 28 24 28 20C28 17 29.5 14.5 32 13C29 11.5 26.5 12 22.5 12C18.5 12 16 11.5 13 13C15.5 14.5 17 17 17 20C17 24 16 27.5 12.5 30Z" fill="url(#bqGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 16L15 25L22.5 13L30 25L36 16L32.5 30H12.5L9 16Z" fill="url(#bqGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="9" cy="15" r="2" fill="#3AA5AF" stroke="#EDF6F8" strokeWidth="0.8" />
          <circle cx="22.5" cy="12" r="2.5" fill="#3AA5AF" stroke="#EDF6F8" strokeWidth="0.8" />
          <circle cx="36" cy="15" r="2" fill="#3AA5AF" stroke="#EDF6F8" strokeWidth="0.8" />
          <path d="M14 28C19 29.5 26 29.5 31 28" stroke="#3AA5AF" strokeWidth="1.5" />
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
          <defs>
            <linearGradient id="brGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0B4B68" />
              <stop offset="100%" stopColor="#052737" />
            </linearGradient>
          </defs>
          <path d="M9 39H36V36H9V39Z" fill="url(#brGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 36V30L14 28H31L33 30V36H12Z" fill="url(#brGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 28L15 17H30L31 28H14Z" fill="url(#brGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 17L11 11H16V14H20V11H25V14H29V11H34L33 17H12Z" fill="url(#brGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 28H31" stroke="#3AA5AF" strokeWidth="1.5" />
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
          <defs>
            <linearGradient id="bbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0B4B68" />
              <stop offset="100%" stopColor="#052737" />
            </linearGradient>
          </defs>
          <path d="M9 36C12 35 22.5 35 22.5 35C22.5 35 33 35 36 36C36.5 37.5 36 39 36 39H9C9 39 8.5 37.5 9 36Z" fill="url(#bbGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M15 32C17.5 34.5 27.5 34.5 30 32C30.5 30.5 30 28 28.5 26C27 24 27 20 30 16.5C26 13 19 13 15 16.5C18 20 18 24 16.5 26C15 28 14.5 30.5 15 32Z" fill="url(#bbGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="22.5" cy="10" r="2.5" fill="#3AA5AF" stroke="#EDF6F8" strokeWidth="0.8" />
          <path d="M17.5 18L26 26.5M20 22.5L25 17.5" stroke="#3AA5AF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'n': // KNIGHT
      return isWhite ? (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="wnGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EDF6F8" />
            </linearGradient>
          </defs>
          <path d="M9 39H36V36H9V39Z" fill="url(#wnGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 36C12 34 13.5 32 15 30.5C17.5 28 17.5 25 16.5 23C15 20.5 14 17.5 14.5 14.5C15 11.5 17.5 9 20.5 8.5C22.5 8 25 9 27 11C28.5 12.5 29.5 15 29.5 18C29.5 20.5 31.5 23 33.5 25C34.5 26 35 28 35 30C35 32.5 33 34.5 31.5 36H12Z" fill="url(#wnGrad)" stroke="#073D55" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Eye & Mane */}
          <circle cx="20.5" cy="14" r="1.5" fill="#C29B38" />
          <path d="M25 13C26 15 26.5 18 26 21" stroke="#073D55" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M17 21C20 22 22 22 24 21" stroke="#073D55" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 45 45" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="bnGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0B4B68" />
              <stop offset="100%" stopColor="#052737" />
            </linearGradient>
          </defs>
          <path d="M9 39H36V36H9V39Z" fill="url(#bnGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 36C12 34 13.5 32 15 30.5C17.5 28 17.5 25 16.5 23C15 20.5 14 17.5 14.5 14.5C15 11.5 17.5 9 20.5 8.5C22.5 8 25 9 27 11C28.5 12.5 29.5 15 29.5 18C29.5 20.5 31.5 23 33.5 25C34.5 26 35 28 35 30C35 32.5 33 34.5 31.5 36H12Z" fill="url(#bnGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="20.5" cy="14" r="1.5" fill="#3AA5AF" />
          <path d="M25 13C26 15 26.5 18 26 21" stroke="#3AA5AF" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M17 21C20 22 22 22 24 21" stroke="#3AA5AF" strokeWidth="1.5" strokeLinecap="round" />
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
          <defs>
            <linearGradient id="bpGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0B4B68" />
              <stop offset="100%" stopColor="#052737" />
            </linearGradient>
          </defs>
          <path d="M11 39H34V36H11V39Z" fill="url(#bpGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 36C14 32.5 17 30 19 28C17 26 16.5 24 16.5 21C16.5 19 17.5 17.5 18.5 16.5C16.5 15 16 12 18 9.5C20 7 25 7 27 9.5C29 12 28.5 15 26.5 16.5C27.5 17.5 28.5 19 28.5 21C28.5 24 28 26 26 28C28 30 31 32.5 31 36H14Z" fill="url(#bpGrad)" stroke="#3AA5AF" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="22.5" cy="12" r="5" fill="url(#bpGrad)" stroke="#3AA5AF" strokeWidth="1.5" />
          <circle cx="22.5" cy="12" r="2" fill="#3AA5AF" />
        </svg>
      );
  }
};
