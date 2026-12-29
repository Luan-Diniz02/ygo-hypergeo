import React from 'react';
import { Minus, Plus, Tag } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { CardArtwork } from '../shared/CardArtwork';
import { getCardBanLimit, getCardCategoryScope } from '../../types/ygo';
import { useT } from '../../i18n/translations';

export const CardInspector: React.FC = () => {
  const {
    decks,
    activeDeckAId,
    selectedCardId,
    cardCache,
    locale,
    toggleCardCategory,
    cycleCardCategoryScope,
    addCardToDeck,
    removeCardAtIndex,
  } = useDeckStore();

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
      <aside className="flex h-full flex-col items-center justify-center rounded-xl border border-slate-800/80 bg-[#111625] p-6 text-center text-slate-500">
        <p className="text-xs font-medium">{t.inspectorEmpty}</p>
      </aside>
    );
  }

  const banLimit = getCardBanLimit(card, deckA.banlist);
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
    <aside className="flex h-full flex-col gap-2.5 overflow-y-auto rounded-xl border border-slate-800/80 bg-[#111625] p-2.5">
      {/* Card Art + Quick Add / Remove */}
      <div className="mx-auto w-full max-w-[175px] xl:max-w-[210px]">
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
          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/40 px-2 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          {t.addDeck}
        </button>
        <button
          onClick={() => addCardToDeck(card, 'side')}
          className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-sky-500/15 border border-sky-500/40 px-2 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/25 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          {t.addSide}
        </button>
        {totalInDeck > 0 && (
          <button
            type="button"
            onClick={handleRemoveOne}
            title={locale === 'en' ? 'Remove 1 copy from deck' : 'Remover 1 cópia do deck'}
            className="flex items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition-colors"
            aria-label={locale === 'en' ? 'Remove 1 copy' : 'Remover 1 cópia'}
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Multi-tag Category Chips (only if card is in Main Deck) */}
      <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-2.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <Tag className="h-3 w-3 text-amber-400" />
            {t.multiTagTitle}
          </span>
          {canTag && (
            <span className="font-mono-num text-[10px] font-semibold text-slate-400">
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
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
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
                              ? 'bg-sky-500/30 text-sky-200'
                              : 'bg-black/25 text-slate-300 hover:text-white'
                        }`}
                      >
                        {scope === 'first' ? t.scopeFirst : scope === 'second' ? t.scopeSecond : t.scopeBoth}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-400">{t.turnScopeHint}</p>
          </div>
        ) : (
          <p className="text-[11px] text-slate-500">{t.addMainToTag}</p>
        )}
      </div>

      {/* EDOPro-style Card Info Box */}
      <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-3 text-xs leading-relaxed">
        <h3 className="text-sm font-bold text-white mb-1">{card.name}</h3>
        <div className="font-mono-num space-y-0.5 text-[11px] text-amber-300/90 mb-2">
          <div>
            [{card.type}] {card.attribute ? `${card.attribute} ` : ''}
            {card.race}
          </div>
          {isMonster && (
            <div className="text-sky-300">
              {card.linkval !== undefined
                ? `[LINK-${card.linkval}]`
                : card.level !== undefined
                  ? `[★${card.level}]`
                  : ''}{' '}
              {card.scale !== undefined ? `[Scale ${card.scale}] ` : ''}
              ATK/{card.atk ?? '?'}
              {card.def !== undefined ? ` DEF/${card.def}` : ''}
            </div>
          )}
          {card.archetype && (
            <div className="text-emerald-300/90">{t.archetype}: {card.archetype}</div>
          )}
          <div className="text-slate-400">
            [{card.id}] · {deckA.banlist.toUpperCase()}:{' '}
            <span
              className={
                banLimit === 0
                  ? 'text-rose-400 font-bold'
                  : banLimit === 1
                    ? 'text-amber-400 font-bold'
                    : banLimit === 2
                      ? 'text-yellow-300 font-bold'
                      : 'text-slate-300'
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
        <p className="whitespace-pre-line text-[11px] text-slate-300 border-t border-slate-800/80 pt-2">
          {card.desc}
        </p>
      </div>
    </aside>
  );
};
