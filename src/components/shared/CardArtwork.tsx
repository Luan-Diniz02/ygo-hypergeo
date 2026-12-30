import React from 'react';
import { BanlistFormat, Category, YgoCard, getCardBanLimit } from '../../types/ygo';
import { getCardImageUrl } from '../../services/ygoprodeck';
import { useDeckStore } from '../../store/useDeckStore';

interface CardArtworkProps {
  card?: YgoCard;
  cardId: number;
  banlist?: BanlistFormat;
  categories?: Category[];
  assignedCategoryIds?: string[];
  selected?: boolean;
  banViolation?: boolean;
  brushActive?: boolean;
  draggableCard?: boolean;
  isDropTarget?: boolean;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onMouseEnter?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  showTooltipName?: boolean;
}

const CardArtworkInner: React.FC<CardArtworkProps> = ({
  card,
  cardId,
  banlist = 'tcg',
  categories = [],
  assignedCategoryIds = [],
  selected = false,
  banViolation = false,
  brushActive = false,
  draggableCard = false,
  isDropTarget = false,
  className = '',
  onClick,
  onContextMenu,
  onMouseEnter,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  showTooltipName = true,
}) => {
  const locale = useDeckStore((s) => s.locale);
  const imgUrl = card ? getCardImageUrl(card) : '';

  const banLimit = getCardBanLimit(card, banlist);
  const assignedCats = categories.filter((c) => assignedCategoryIds.includes(c.id));
  const banTitle =
    locale === 'en'
      ? banLimit === 0
        ? 'Forbidden'
        : banLimit === 1
          ? 'Limited (1)'
          : 'Semi-Limited (2)'
      : banLimit === 0
        ? 'Banida'
        : banLimit === 1
          ? 'Limitada (1)'
          : 'Semi-Limitada (2)';

  const cardLabel = card?.name ?? (locale === 'en' ? `Card #${cardId}` : `Carta #${cardId}`);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={banLimit < 3 ? `${cardLabel} — ${banTitle}` : cardLabel}
      draggable={draggableCard}
      title={showTooltipName ? cardLabel : undefined}
      onClick={onClick}
      onContextMenu={onContextMenu}
      onMouseEnter={onMouseEnter}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.(e as unknown as React.MouseEvent);
        }
      }}
      className={`group relative aspect-[421/614] w-full overflow-hidden rounded-[3px] bg-[#16171E] select-none transition-all duration-150 ${
        isDropTarget
          ? 'ring-2 ring-amber-400 scale-[1.04] z-20 shadow-[0_0_12px_rgba(245,158,11,0.55)]'
          : banViolation
            ? 'ring-2 ring-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.45)] z-10'
            : selected
              ? 'ring-2 ring-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.35)] z-10'
              : brushActive
                ? 'hover:ring-2 hover:ring-emerald-400 cursor-crosshair'
                : draggableCard
                  ? 'hover:ring-2 hover:ring-white/45 cursor-grab active:cursor-grabbing'
                  : 'hover:ring-2 hover:ring-white/45 cursor-pointer'
      } ${className}`}
    >
      {imgUrl ? (
        <img
          src={imgUrl}
          alt={card?.name ?? `Card ${cardId}`}
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center p-1 text-center">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-700 border-t-amber-400 mb-1" />
          <span className="text-[9px] leading-tight text-zinc-400 line-clamp-2">
            {card?.name ?? `#${cardId}`}
          </span>
        </div>
      )}

      {/* Banlist Badge (EDOPro style top-left) */}
      {banLimit < 3 && (
        <div
          aria-hidden="true"
          className={`absolute top-0.5 left-0.5 flex h-4 w-4 items-center justify-center rounded-full border text-[10px] font-extrabold shadow-md ${
            banLimit === 0
              ? 'border-red-400 bg-red-600 text-white'
              : banLimit === 1
                ? 'border-amber-300 bg-red-600 text-amber-200'
                : 'border-amber-300 bg-amber-600 text-white'
          }`}
          title={banTitle}
        >
          {banLimit === 0 ? '✕' : banLimit}
        </div>
      )}

      {/* Multi-tag Category Dots Bar (bottom) */}
      {assignedCats.length > 0 && (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-1 pt-2 pb-1">
          {assignedCats.slice(0, 4).map((cat) => (
            <span
              key={cat.id}
              title={cat.name}
              className="h-2 w-2 rounded-full border border-black/60 shadow-sm"
              style={{ backgroundColor: cat.color }}
            />
          ))}
          {assignedCats.length > 4 && (
            <span className="text-[8px] font-bold text-white">+{assignedCats.length - 4}</span>
          )}
        </div>
      )}
    </div>
  );
};

export const CardArtwork = React.memo(CardArtworkInner);
