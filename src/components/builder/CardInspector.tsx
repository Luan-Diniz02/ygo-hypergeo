import React from 'react';
import { Minus, Pin, Plus, Tag, X } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { CardArtwork } from '../shared/CardArtwork';
import { BanlistBadge } from '../shared/BanlistBadge';
import { getCardBanLimit, getCardCategoryScope } from '../../types/ygo';
import { useT } from '../../i18n/translations';
import { isCardHopt } from '../../engine/hoptAnalysis';

export const CardInspector: React.FC = () => {
  const decks = useDeckStore((s) => s.decks);
  const activeDeckAId = useDeckStore((s) => s.activeDeckAId);
  const selectedCardId = useDeckStore((s) => s.selectedCardId);
  const pinnedCardId = useDeckStore((s) => s.pinnedCardId);
  const cardCache = useDeckStore((s) => s.cardCache);
  const locale = useDeckStore((s) => s.locale);
  const setPinnedCardId = useDeckStore((s) => s.setPinnedCardId);
  const toggleCardCategory = useDeckStore((s) => s.toggleCardCategory);
  const cycleCardCategoryScope = useDeckStore((s) => s.cycleCardCategoryScope);
  const setCardHoptOverride = useDeckStore((s) => s.setCardHoptOverride);
  const addCardToDeck = useDeckStore((s) => s.addCardToDeck);
  const removeCardAtIndex = useDeckStore((s) => s.removeCardAtIndex);

  const isPinned = pinnedCardId !== null && pinnedCardId === selectedCardId;

  const t = useT();
  const deckA = decks.find((d) => d.id === activeDeckAId);
  const card = selectedCardId ? cardCache[selectedCardId] : undefined;
  const mainCount =
    deckA && selectedCardId
      ? deckA.main.filter((id) => id === selectedCardId).length
      : 0;
  const extraCount =
    deckA && selectedCardId
      ? deckA.extra.filter((id) => id === selectedCardId).length
      : 0;
  const sideCount =
    deckA && selectedCardId
      ? deckA.side.filter((id) => id === selectedCardId).length
      : 0;
  const totalInDeck = mainCount + extraCount + sideCount;
  const canTag = mainCount + sideCount > 0;
  const assignedCatIds =
    deckA && selectedCardId ? deckA.cardCategories[selectedCardId] ?? [] : [];

  if (!card || !deckA) {
    return (
      <aside className="flex h-full flex-col items-center justify-center rounded-xl surface-panel p-6 text-center text-zinc-500">
        <p className="text-xs font-medium">{t.inspectorEmpty}</p>
      </aside>
    );
  }

  const banLimit = getCardBanLimit(card, deckA.banlist);
  const hoptState = isCardHopt(card.id, deckA, cardCache);
  const isMonster =
    !card.type.toLowerCase().includes('spell') && !card.type.toLowerCase().includes('trap');

  const handleRemoveOne = () => {
    if (!deckA || !selectedCardId) return;
    const mainIdx = deckA.main.lastIndexOf(selectedCardId);
    if (mainIdx !== -1) {
      removeCardAtIndex('main', mainIdx);
      return;
    }
    const extraIdx = deckA.extra.lastIndexOf(selectedCardId);
    if (extraIdx !== -1) {
      removeCardAtIndex('extra', extraIdx);
      return;
    }
    const sideIdx = deckA.side.lastIndexOf(selectedCardId);
    if (sideIdx !== -1) {
      removeCardAtIndex('side', sideIdx);
    }
  };

  return (
    <aside className="flex h-full flex-col gap-2.5 overflow-y-auto rounded-xl surface-panel p-2.5">
      {isPinned && (
        <div className="hidden lg:flex items-center justify-between gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/12 px-2 py-1 text-[10px] font-semibold text-amber-200 shrink-0">
          <span className="flex items-center gap-1 truncate">
            <Pin className="h-3 w-3 text-amber-400 shrink-0" />
            {locale === 'en' ? 'Pinned · Esc to unpin' : 'Fixada · Esc para soltar'}
          </span>
          <button
            type="button"
            onClick={() => setPinnedCardId(null)}
            aria-label={locale === 'en' ? 'Unpin card' : 'Soltar carta'}
            title={locale === 'en' ? 'Unpin card (Esc)' : 'Soltar carta (Esc)'}
            className="rounded p-0.5 text-amber-300/80 hover:bg-amber-500/20 hover:text-amber-100 transition-colors"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Card Art + Quick Add / Remove */}
      <div className="mx-auto w-full max-w-[175px] xl:max-w-[210px] drop-shadow-[0_10px_22px_rgba(0,0,0,0.55)]">
        <CardArtwork
          card={card}
          cardId={card.id}
          banlist={deckA.banlist}
          categories={deckA.categories}
          assignedCategoryIds={assignedCatIds}
          showTooltipName={false}
        />
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={(e) => addCardToDeck(card, e.shiftKey ? 'side' : undefined)}
          title={
            locale === 'en'
              ? 'Add to Main/Extra (hold Shift for Side)'
              : 'Adicionar ao Main/Extra (segure Shift para Side)'
          }
          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500/12 border border-amber-500/35 px-2 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 hover:border-amber-500/50 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          {t.addDeck}
        </button>
        <button
          onClick={() => addCardToDeck(card, 'side')}
          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-sky-400/10 border border-sky-400/30 px-2 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-400/20 hover:border-sky-400/45 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          {t.addSide}
        </button>
        {totalInDeck > 0 && (
          <button
            type="button"
            onClick={handleRemoveOne}
            title={locale === 'en' ? 'Remove 1 copy from deck' : 'Remover 1 cópia do deck'}
            className="flex items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition-colors"
            aria-label={locale === 'en' ? 'Remove 1 copy' : 'Remover 1 cópia'}
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Multi-tag Category Chips (only if card is in Main/Side Deck) */}
      <div className="rounded-lg surface-recessed p-2.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-400 whitespace-nowrap">
            <Tag className="h-3 w-3 text-amber-400 shrink-0" />
            {t.multiTagTitle}
          </span>
          {canTag && (
            <span className="font-mono-num text-[10px] font-semibold text-zinc-400 whitespace-nowrap shrink-0">
              {mainCount > 0 && sideCount > 0
                ? `${mainCount} Main · ${sideCount} Side`
                : mainCount > 0
                  ? `${mainCount} Main`
                  : `${sideCount} Side`}
            </span>
          )}
        </div>

        {canTag ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap gap-1.5">
              {deckA.categories.map((cat) => {
                const active = assignedCatIds.includes(cat.id);
                const scope = active ? getCardCategoryScope(deckA, card.id, cat.id) : 'both';

                return (
                  <div
                    key={cat.id}
                    className={`inline-flex items-center rounded-md border text-[11px] font-semibold transition-all overflow-hidden ${
                      active
                        ? 'text-white shadow-sm'
                        : 'border-white/[0.08] bg-[#14151B] text-zinc-400 hover:border-white/[0.16] hover:text-zinc-200'
                    }`}
                    style={
                      active
                        ? {
                            borderColor: cat.color,
                            backgroundColor: `${cat.color}26`,
                          }
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      onClick={() => toggleCardCategory(card.id, cat.id)}
                      className="flex items-center gap-1.5 px-2 py-1"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span>{cat.name}</span>
                    </button>

                    {active && (
                      <button
                        type="button"
                        onClick={() => cycleCardCategoryScope(card.id, cat.id)}
                        title="Alternar turno em que esta tag conta: 1º/2º → Só 1º → Só 2º"
                        className={`border-l border-white/15 px-1.5 py-1 text-[9px] font-extrabold transition-colors ${
                          scope === 'first'
                            ? 'bg-amber-500/30 text-amber-200'
                            : scope === 'second'
                              ? 'bg-sky-400/25 text-sky-200'
                              : 'bg-black/30 text-zinc-300 hover:text-white'
                        }`}
                      >
                        {scope === 'first' ? t.scopeFirst : scope === 'second' ? t.scopeSecond : t.scopeBoth}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-[10px] text-zinc-500">{t.turnScopeHint}</p>
            {mainCount >= 2 && (
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
                <span className="text-[10px] font-semibold text-zinc-400 whitespace-nowrap">
                  {locale === 'en' ? 'HOPT Duplicate' : 'Duplicata HOPT'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hoptState.isHopt}
                  onClick={() => setCardHoptOverride(card.id, !hoptState.isHopt)}
                  className={`relative inline-flex h-4 w-8 shrink-0 items-center rounded-full border transition-colors ${
                    hoptState.isHopt
                      ? 'border-amber-500/50 bg-amber-500/30'
                      : 'border-white/[0.12] bg-white/[0.06]'
                  }`}
                >
                  <span
                    className={`inline-block h-2.5 w-2.5 rounded-full transition-transform ${
                      hoptState.isHopt
                        ? 'translate-x-4 bg-amber-300'
                        : 'translate-x-0.5 bg-zinc-400'
                    }`}
                  />
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="text-[11px] text-zinc-500">{t.addMainToTag}</p>
        )}
      </div>

      {/* Card Info Box */}
      <div className="rounded-lg surface-recessed p-3 text-xs leading-relaxed">
        <h3 className="text-sm font-bold text-zinc-100 mb-1">{card.name}</h3>
        <div className="font-mono-num space-y-0.5 text-[11px] text-amber-300/90 mb-2">
          <div>
            [{card.type}] {card.attribute ? `${card.attribute} ` : ''}
            {card.race}
          </div>
          {isMonster && (
            <div className="text-sky-300">
              {card.linkval != null
                ? `[LINK-${card.linkval}]`
                : card.level != null
                  ? `[★${card.level}]`
                  : ''}{' '}
              {card.scale != null ? `[Scale ${card.scale}] ` : ''}
              ATK/{card.atk ?? '?'}
              {card.def != null ? ` DEF/${card.def}` : ''}
            </div>
          )}
          {card.archetype && (
            <div className="text-emerald-300/90">{t.archetype}: {card.archetype}</div>
          )}
          <div className="flex items-center gap-1.5 text-zinc-400">
            <span>
              [{card.id}] · {deckA.banlist.toUpperCase()}:
            </span>
            {banLimit < 3 && <BanlistBadge limit={banLimit} className="h-3.5 w-3.5" />}
            <span
              className={
                banLimit === 0
                  ? 'text-rose-400 font-bold'
                  : banLimit === 1
                    ? 'text-amber-400 font-bold'
                    : banLimit === 2
                      ? 'text-yellow-300 font-bold'
                      : 'text-zinc-300'
              }
            >
              {banLimit === 0
                ? t.banned
                : banLimit === 1
                  ? t.limited
                  : banLimit === 2
                    ? t.semiLimited
                    : t.unlimited}
            </span>
          </div>
        </div>
        <p className="whitespace-pre-line text-[11px] text-zinc-300/90 border-t border-white/[0.08] pt-2 leading-[1.55]">
          {card.desc}
        </p>
      </div>
    </aside>
  );
};
