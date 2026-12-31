import React, { useState } from 'react';
import { Plus, RotateCcw, Settings2, Sparkles } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { TurnContext, getCategoryPolarity } from '../../types/ygo';
import { calculateSingleCategory } from '../../engine/hypergeometric';
import {
  getCategoryEffectiveCount,
  getCategoryRealCount,
  getEffectiveDeckSize,
} from '../../engine/deckMetrics';
import { CATEGORY_PRESET_COLORS } from '../../services/sampleDecks';

export { getCategoryEffectiveCount, getCategoryRealCount, getEffectiveDeckSize };

export type SidebarMetricTab = 'atLeastTarget' | 'atLeastOne' | 'exactOne' | 'atLeastTwo' | 'zero';

function getSidebarMetricValue(
  stats: ReturnType<typeof calculateSingleCategory>,
  tab: SidebarMetricTab
): number {
  switch (tab) {
    case 'atLeastTarget':
      return stats.atLeastTarget;
    case 'atLeastOne':
      return stats.atLeastOne;
    case 'exactOne':
      return stats.distribution[1]?.probability ?? 0;
    case 'atLeastTwo':
      return stats.atLeastTwo;
    case 'zero':
      return stats.zero;
  }
}

interface CategorySidebarProps {
  onOpenCategoryManager: () => void;
  metricTab?: SidebarMetricTab;
  onMetricTabChange?: (tab: SidebarMetricTab) => void;
  showProgressBars?: boolean;
}

export const CategorySidebar: React.FC<CategorySidebarProps> = ({
  onOpenCategoryManager,
  metricTab = 'atLeastTarget',
  onMetricTabChange,
  showProgressBars = true,
}) => {
  const {
    decks,
    activeDeckAId,
    handSize,
    turnOrder,
    locale,
    selectedCategoryId,
    setSelectedCategoryId,
    addCategory,
    updateCategory,
  } = useDeckStore();

  const deckA = decks.find((d) => d.id === activeDeckAId);
  const [newCatName, setNewCatName] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  if (!deckA) return null;

  const isEn = locale === 'en';
  const baseDeckSize = deckA.main.length;
  const deckSize = getEffectiveDeckSize(deckA, turnOrder);
  const totalWhatIfDelta = deckSize - baseDeckSize;
  const categorizedUniqueCopies = deckA.main.filter(
    (id) => (deckA.cardCategories[id] ?? []).length > 0
  ).length;

  const hasAnyWhatIf = deckA.categories.some(
    (c) => c.whatIfCount !== undefined && c.whatIfCount !== null
  );

  const metricTabs: { id: SidebarMetricTab; label: string }[] = [
    { id: 'atLeastTarget', label: isEn ? '≥ Target' : '≥ Alvo' },
    { id: 'atLeastOne', label: '≥ 1' },
    { id: 'exactOne', label: '= 1' },
    { id: 'atLeastTwo', label: '≥ 2' },
    { id: 'zero', label: '0' },
  ];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory(newCatName.trim());
    setNewCatName('');
    setShowAddForm(false);
  };

  return (
    <aside className="flex flex-col gap-3 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto lg:pr-0.5">
      {/* Unified Categories & Coverage Panel */}
      <div className="rounded-xl surface-panel p-3.5">
        {/* Compact Deck Coverage + Dynamic What-If Size Strip */}
        <div className="mb-3 pb-2.5 border-b border-white/[0.07]">
          <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
            <span className="text-zinc-400">
              <strong className="font-mono-num text-zinc-200">{categorizedUniqueCopies}</strong> /{' '}
              <span className="font-mono-num">{baseDeckSize}</span>{' '}
              {isEn ? 'tagged' : 'categorizadas'}
            </span>
            <div className="font-mono-num flex items-baseline gap-1 text-xs font-extrabold">
              <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-500">
                Deck
              </span>
              {deckSize !== baseDeckSize && (
                <span className="text-[10px] font-semibold text-zinc-500 line-through">
                  {baseDeckSize}
                </span>
              )}
              <span className={deckSize !== baseDeckSize ? 'text-sky-300' : 'text-amber-400'}>
                {deckSize}
              </span>
            </div>
          </div>

          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            {deckSize > 0 &&
              deckA.categories.map((cat) => {
                const k = getCategoryEffectiveCount(deckA, cat, turnOrder);
                const pct = Math.min(100, (k / Math.max(deckSize, 1)) * 100);
                if (pct <= 0) return null;
                return (
                  <div
                    key={cat.id}
                    title={`${cat.name}: ${k} cartas`}
                    style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full opacity-90"
                  />
                );
              })}
          </div>
        </div>

        {/* Header: Categories + Manage + Quick Add */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-300">
              {isEn ? 'Categories' : 'Categorias'}
            </h3>
            <span className="font-mono-num rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-bold text-zinc-300">
              {deckA.categories.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCategoryManager}
              title={isEn ? 'Manage categories (edit, polarity, delete)' : 'Gerenciar categorias (editar, polaridade, excluir)'}
              className="flex items-center gap-1 rounded-lg border border-white/[0.10] bg-[#0A0B0E] px-2 py-1 text-[11px] font-semibold text-zinc-300 hover:border-amber-500/45 hover:text-amber-300 transition-colors"
            >
              <Settings2 className="h-3 w-3" />
              <span>{isEn ? 'Manage' : 'Gerenciar'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(!showAddForm)}
              title={isEn ? 'New category' : 'Nova categoria'}
              aria-label={isEn ? 'New category' : 'Nova categoria'}
              className="flex items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 p-1 text-amber-300 hover:bg-amber-500/25 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Compact Metric Selector (Individual Mode — preserves >=Target / >=1 / =1 / >=2 / 0) */}
        {showProgressBars && onMetricTabChange && (
          <div className="mb-2.5 grid grid-cols-5 gap-0.5 rounded-lg border border-white/[0.08] bg-[#0A0B0E] p-0.5">
            {metricTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onMetricTabChange(tab.id)}
                className={`rounded-md py-1 text-[10px] font-semibold transition-colors whitespace-nowrap ${
                  metricTab === tab.id
                    ? 'bg-[#1D1F27] text-amber-300 ring-1 ring-amber-500/35'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {hasAnyWhatIf && (
          <button
            type="button"
            onClick={() =>
              deckA.categories.forEach((c) => updateCategory(c.id, { whatIfCount: null }))
            }
            title="Restaurar contagens reais do deck (desativar simulações What-If)"
            className="mb-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 hover:bg-sky-400/20 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isEn ? 'Reset What-If' : 'Resetar What-If'}
          </button>
        )}

        {showAddForm && (
          <form onSubmit={handleCreate} className="mb-2.5 flex gap-1.5">
            <input
              type="text"
              maxLength={40}
              autoFocus
              placeholder="Ex: Boardbreakers, Techs..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="flex-1 rounded-lg border border-white/[0.10] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
            >
              {isEn ? 'Add' : 'Criar'}
            </button>
          </form>
        )}

        <div className="space-y-2">
          {deckA.categories.map((cat) => {
            const realK = getCategoryRealCount(deckA, cat.id, turnOrder);
            const otherTurn: TurnContext = turnOrder === 'first' ? 'second' : 'first';
            const otherTurnK = getCategoryRealCount(deckA, cat.id, otherTurn);
            const effectiveK = getCategoryEffectiveCount(deckA, cat, turnOrder);
            const isWhatIf = cat.whatIfCount !== undefined && cat.whatIfCount !== null;
            const stats = calculateSingleCategory(deckSize, effectiveK, handSize, cat.target);
            const displayPct =
              getSidebarMetricValue(stats, showProgressBars ? metricTab : 'atLeastTarget') * 100;
            const isSelected = selectedCategoryId === cat.id;
            const polarity = getCategoryPolarity(cat);

            return (
              <div
                key={cat.id}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`rounded-xl border p-2.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-amber-500/45 bg-[#181A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                    : 'border-white/[0.07] bg-[#0D0E12] hover:border-white/[0.14]'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      title={isEn ? 'Change color' : 'Trocar cor'}
                      onClick={(e) => {
                        e.stopPropagation();
                        const idx = CATEGORY_PRESET_COLORS.indexOf(cat.color);
                        const nextColor =
                          CATEGORY_PRESET_COLORS[(idx + 1) % CATEGORY_PRESET_COLORS.length];
                        updateCategory(cat.id, { color: nextColor });
                      }}
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/10 hover:scale-110 transition-transform"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate text-xs font-bold text-zinc-100">{cat.name}</span>
                    {polarity === 'negative' && (
                      <span className="rounded bg-purple-500/15 border border-purple-400/30 px-1 py-0.2 text-[9px] font-bold text-purple-200 shrink-0">
                        ↓
                      </span>
                    )}
                    {isWhatIf && (
                      <span
                        title={`Simulação What-If ativa (real no deck: ${realK})`}
                        className="flex items-center gap-0.5 rounded bg-sky-400/15 px-1 py-0.5 text-[9px] font-bold text-sky-300 shrink-0"
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        What-If
                      </span>
                    )}
                    {!isWhatIf && otherTurnK !== realK && (
                      <span
                        title={
                          isEn
                            ? `This category has ${otherTurnK} copies going ${otherTurn === 'first' ? '1st' : '2nd'}`
                            : `Esta categoria tem ${otherTurnK} cópias indo ${otherTurn === 'first' ? '1º' : '2º'}`
                        }
                        className="font-mono-num rounded bg-white/[0.06] px-1 py-0.5 text-[9px] font-semibold text-zinc-300 shrink-0"
                      >
                        {otherTurn === 'first'
                          ? isEn
                            ? '1st:'
                            : '1º:'
                          : isEn
                            ? '2nd:'
                            : '2º:'}{' '}
                        {otherTurnK}
                      </span>
                    )}
                  </div>

                  <span className="font-mono-num text-xs font-extrabold text-zinc-100 shrink-0">
                    {displayPct.toFixed(1)}%
                  </span>
                </div>

                {/* Embedded slim progress bar (Individual mode) */}
                {showProgressBars && (
                  <div className="relative mb-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <span className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-white/[0.08]" />
                    <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/[0.08]" />
                    <span className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-white/[0.08]" />
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, displayPct)}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                )}

                {/* Slider (What-If simulation capped so total deck <= 60) + K & Target inputs */}
                {(() => {
                  const thisDelta = isWhatIf ? effectiveK - realK : 0;
                  const otherDelta = totalWhatIfDelta - thisDelta;
                  const remainingBudget = Math.max(0, 60 - (baseDeckSize + otherDelta));
                  const maxAllowedK = Math.min(60, Math.max(effectiveK, realK + remainingBudget));

                  return (
                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="range"
                        min={0}
                        max={maxAllowedK}
                        value={effectiveK}
                        onChange={(e) => {
                          const val = Math.min(maxAllowedK, Math.max(0, Number(e.target.value)));
                          updateCategory(cat.id, {
                            whatIfCount: val === realK ? null : val,
                          });
                        }}
                        className="flex-1 h-2 cursor-pointer"
                      />

                      <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                        <span>K:</span>
                        <input
                          type="number"
                          min={0}
                          max={maxAllowedK}
                          aria-label={`Cópias em ${cat.name}`}
                          value={effectiveK}
                          onChange={(e) => {
                            const val = Math.min(
                              maxAllowedK,
                              Math.max(0, Number(e.target.value) || 0)
                            );
                            updateCategory(cat.id, {
                              whatIfCount: val === realK ? null : val,
                            });
                          }}
                          className="font-mono-num w-11 rounded border border-white/[0.10] bg-[#0A0B0E] px-1 py-0.5 text-center text-xs font-bold text-white focus:border-amber-500/60 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                        <span>k≥</span>
                        <input
                          type="number"
                          min={1}
                          max={handSize}
                          aria-label={`Alvo mínimo de ${cat.name}`}
                          value={cat.target}
                          onChange={(e) =>
                            updateCategory(cat.id, {
                              target: Math.max(1, Math.min(handSize, Number(e.target.value) || 1)),
                            })
                          }
                          className="font-mono-num w-10 rounded border border-white/[0.10] bg-[#0A0B0E] px-1 py-0.5 text-center text-xs font-bold text-amber-300 focus:border-amber-500/60 focus:outline-none"
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
