import React from 'react';

interface BrandLogoProps {
  className?: string;
}

/**
 * Official YGO HyperGeo Studio emblem:
 * Minimalist Yu-Gi-Oh! card back (vortex + dark oval in amber) paired with
 * an emerald isometric die representing Going 1st/2nd and opening-hand probability.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'h-7 w-7' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#0B0E17" stroke="#1E293B" strokeWidth="1.5" />

    {/* Minimalist YGO Card Back behind the die */}
    <g transform="rotate(-10 27 28)">
      <rect x="14" y="9" width="26" height="38" rx="3.5" fill="#131929" stroke="#F59E0B" strokeWidth="2.2" />
      <rect x="16.8" y="11.8" width="20.4" height="32.4" rx="1.8" stroke="#F59E0B" strokeOpacity="0.28" strokeWidth="1" />
      <path d="M18.5 21.5C21.5 15.5 31 14.5 35.5 19.5" stroke="#F59E0B" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M19.5 17C23.5 13 31 12.8 35.2 16" stroke="#D97706" strokeOpacity="0.4" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M21 39.5C18.5 36.5 17.8 31.5 19 26.5" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
      <ellipse cx="27" cy="28" rx="5.8" ry="9.4" fill="#0B0E17" stroke="#F59E0B" strokeOpacity="0.7" strokeWidth="1.3" />
    </g>

    {/* Isometric Die in foreground */}
    <path d="M36 22L49 29.5L36 37L23 29.5L36 22Z" fill="#182238" stroke="#10B981" strokeWidth="2" strokeLinejoin="round" />
    <path d="M23 29.5L36 37V52L23 44.5V29.5Z" fill="#111827" stroke="#10B981" strokeWidth="2" strokeLinejoin="round" />
    <path d="M49 29.5L36 37V52L49 44.5V29.5Z" fill="#0D1424" stroke="#10B981" strokeWidth="2" strokeLinejoin="round" />

    {/* Die pips */}
    <circle cx="36" cy="29.5" r="2.1" fill="#F59E0B" />
    <circle cx="27.2" cy="36.2" r="1.7" fill="#10B981" />
    <circle cx="31.8" cy="44.2" r="1.7" fill="#10B981" />
    <circle cx="40.2" cy="44.5" r="1.5" fill="#10B981" />
    <circle cx="42.5" cy="40.5" r="1.5" fill="#10B981" />
    <circle cx="44.8" cy="36.5" r="1.5" fill="#10B981" />
  </svg>
);
