import React from 'react';

interface BrandLogoProps {
  className?: string;
}

/**
 * Minimalist 5-card Opening Hand emblem inspired by the real Yu-Gi-Oh! card back,
 * using the app's palette (#0B0E17 navy, #F59E0B amber, #10B981 emerald).
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'h-7 w-7' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Dark Navy App Tile */}
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#0B0E17" stroke="#1E293B" strokeWidth="1.5" />

    {/* Card 1 (Far Left) */}
    <g transform="rotate(-24 32 60.5)">
      <rect x="23" y="18.5" width="18" height="26" rx="2.4" fill="#121726" stroke="#B45309" strokeWidth="1.6" />
      <ellipse cx="32" cy="31.5" rx="3.4" ry="5.5" fill="#0B0E17" stroke="#B45309" strokeOpacity="0.45" strokeWidth="1" />
    </g>

    {/* Card 5 (Far Right) */}
    <g transform="rotate(24 32 60.5)">
      <rect x="23" y="18.5" width="18" height="26" rx="2.4" fill="#121726" stroke="#B45309" strokeWidth="1.6" />
      <ellipse cx="32" cy="31.5" rx="3.4" ry="5.5" fill="#0B0E17" stroke="#B45309" strokeOpacity="0.45" strokeWidth="1" />
    </g>

    {/* Card 2 (Mid Left) */}
    <g transform="rotate(-12 32 60.5)">
      <rect x="23" y="18.5" width="18" height="26" rx="2.4" fill="#151C2E" stroke="#D97706" strokeWidth="1.7" />
      <ellipse cx="32" cy="31.5" rx="3.5" ry="5.8" fill="#0B0E17" stroke="#D97706" strokeOpacity="0.55" strokeWidth="1.1" />
    </g>

    {/* Card 4 (Mid Right) */}
    <g transform="rotate(12 32 60.5)">
      <rect x="23" y="18.5" width="18" height="26" rx="2.4" fill="#151C2E" stroke="#D97706" strokeWidth="1.7" />
      <ellipse cx="32" cy="31.5" rx="3.5" ry="5.8" fill="#0B0E17" stroke="#D97706" strokeOpacity="0.55" strokeWidth="1.1" />
    </g>

    {/* Card 3 (Center Hero Card — Opening Hand Hit) */}
    <g>
      <rect x="22" y="14" width="20" height="29" rx="2.6" fill="#182034" stroke="#F59E0B" strokeWidth="2" />
      <path d="M25.5 23.5C27.5 19.5 34.5 18.5 38.2 22.2" stroke="#F59E0B" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M38.5 33.5C36.5 37.5 29.5 38.5 25.8 34.8" stroke="#F59E0B" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
      <ellipse cx="32" cy="28.5" rx="4.2" ry="6.6" fill="#0B0E17" stroke="#10B981" strokeWidth="1.8" />
    </g>
  </svg>
);
