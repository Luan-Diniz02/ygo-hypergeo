import React from 'react';

interface BanlistBadgeProps {
  /** 0 = Forbidden, 1 = Limited, 2 = Semi-Limited */
  limit: number;
  title?: string;
  className?: string;
}

/**
 * Official Konami / Dueling Book / Yu-Gi-Oh! Meta circular banlist emblem:
 * - Forbidden (0): black fill, bold red ring, diagonal red slash
 * - Limited (1) & Semi-Limited (2): black fill, bold red ring, bright yellow numeral
 */
export const BanlistBadge: React.FC<BanlistBadgeProps> = ({
  limit,
  title,
  className = 'h-[18px] w-[18px]',
}) => {
  if (limit >= 3) return null;

  return (
    <span
      aria-hidden="true"
      title={title}
      className={`inline-flex items-center justify-center shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-full w-full" role="presentation">
        <circle cx="12" cy="12" r="10.2" fill="#09090B" stroke="#DC2626" strokeWidth="2.8" />
        {limit === 0 ? (
          <line
            x1="5.8"
            y1="5.8"
            x2="18.2"
            y2="18.2"
            stroke="#DC2626"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        ) : (
          <text
            x="12"
            y="16.4"
            textAnchor="middle"
            fill="#FACC15"
            fontSize="13.5"
            fontWeight="900"
            fontFamily="Inter, system-ui, -apple-system, sans-serif"
          >
            {limit}
          </text>
        )}
      </svg>
    </span>
  );
};
