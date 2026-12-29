import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, GitCompare, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { getCategoryPolarity } from '../../types/ygo';
import { calculateSingleCategory } from '../../engine/hypergeometric';
import {
  analyzeDeckComparisonImpact,
  evaluateDeltaImpact,
} from '../../engine/impactAnalysis';
import { CategorySidebar, getCategoryEffectiveCount } from './CategorySidebar';
import { CategoryDetailChart } from './CategoryDetailChart';
import { CombinedScenariosPanel } from './CombinedScenariosPanel';
import { ImpactVerdictPanel } from './ImpactVerdictPanel';
import { MarginalReturnChart } from './MarginalReturnChart';

type MetricTab = 'atLeastTarget' | 'atLeastOne' | 'exactOne' | 'atLeastTwo' | 'zero';

interface AnalyticsViewProps {
  onOpenCategoryManager: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ onOpenCategoryManager }) => {
  const {
    decks,
    activeDeckAId,
    activeDeckBId,
    compareMode,
    handSize,
    turnOrder,
    locale,
    cardCache,
    selectedCategoryId,
    setSelectedCategoryId,
    setCompareMode,
    setActiveDeckB,
    setHandSize,
    setTurnPreset,
    cloneAToB,
    swapDecksAB,
  } = useDeckStore();

  const [metricTab, setMetricTab] = useState<MetricTab>('atLeastTarget');

  const deckA = decks.find((d) => d.id === activeDeckAId);
  const deckB = decks.find((d) => d.id === activeDeckBId);

  // Compute Main Deck card diff between Deck A and Deck B (added/removed in B relative to A)
  const deckDiff = useMemo(() => {
    if (!compareMode || !deckA || !deckB || deckA.id === deckB.id) {
      return { added: [], removed: [] };
    }
    const mapA = new Map<number, number>();
    for (const id of deckA.main) mapA.set(id, (mapA.get(id) ?? 0) + 1);
    const mapB = new Map<number, number>();
    for (const id of deckB.main) mapB.set(id, (mapB.get(id) ?? 0) + 1);
    const allIds = new Set([...mapA.keys(), ...mapB.keys()]);

    const added: Array<{ cardId: number; name: string; delta: number }> = [];
    const removed: Array<{ cardId: number; name: string; delta: number }> = [];

    for (const id of allIds) {
      const diff = (mapB.get(id) ?? 0) - (mapA.get(id) ?? 0);
      if (diff > 0) {
        added.push({ cardId: id, name: cardCache[id]?.name ?? `#${id}`, delta: diff });
      } else if (diff < 0) {
        removed.push({ cardId: id, name: cardCache[id]?.name ?? `#${id}`, delta: diff });
      }
    }
    return { added, removed };
  }, [compareMode, deckA, deckB, cardCache]);

  const comparisonVerdict = useMemo(() => {
    if (!compareMode || !deckA || !deckB || deckA.id === deckB.id) return null;
    return analyzeDeckComparisonImpact(deckA, deckB, handSize, turnOrder);
  }, [compareMode, deckA, deckB, handSize, turnOrder]);

  if (!deckA) return null;

  const sizeA = deckA.main.length;
  const sizeB = deckB ? deckB.main.length : 0;

  const activeCategory =
    deckA.categories.find((c) => c.id === selectedCategoryId) ?? deckA.categories[0] ?? null;

  const findMatchingCatB = (catA: { id: string; name: string }) => {
    if (!deckB) return null;
    return (
      deckB.categories.find((c) => c.id === catA.id) ??
      deckB.categories.find((c) => c.name.toLowerCase() === catA.name.toLowerCase()) ??
      null
    );
  };

  const getMetricValue = (stats: ReturnType<typeof calculateSingleCategory>, tab: MetricTab) => {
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
  };

  const metricTabs: Array<{ id: MetricTab; label: string }> = [
    { id: 'atLeastTarget', label: locale === 'en' ? '≥ Target' : '≥ Alvo' },
    { id: 'atLeastOne', label: '≥ 1' },
    { id: 'exactOne', label: '= 1' },
    { id: 'atLeastTwo', label: '≥ 2' },
    { id: 'zero', label: '0 (Brick)' },
  ];

  const activeStatsA = activeCategory
    ? calculateSingleCategory(
        sizeA,
        getCategoryEffectiveCount(deckA, activeCategory, turnOrder),
        handSize,
        activeCategory.target
      )
    : null;

  const activeCatB = activeCategory ? findMatchingCatB(activeCategory) : null;
  const activeStatsB =
    compareMode && deckB && activeCatB && activeCategory
      ? calculateSingleCategory(
          sizeB,
          getCategoryEffectiveCount(deckB, activeCatB, turnOrder),
          handSize,
          activeCategory.target
        )
      : null;

  return (
    <div className="mx-auto w-full max-w-[1520px] p-4 space-y-4">
      {/* Contextual Analysis & Comparison Control Bar */}
      <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Mode Switcher: Individual vs Compare */}
          <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B0E17] p-0.5">
            <button
              type="button"
              onClick={() => setCompareMode(false)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                !compareMode
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {locale === 'en' ? 'Single Deck Analysis' : 'Análise Individual'}
            </button>
            <button
              type="button"
              onClick={() => setCompareMode(true)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                compareMode
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitCompare className="h-3.5 w-3.5" />
              {locale === 'en' ? 'Compare Decks (A vs B)' : 'Comparar Decks (A vs B)'}
            </button>
          </div>

          {/* Hand Size Selector (contextual to probability analysis) */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400">Mão Inicial (n):</span>
            <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B0E17] p-0.5">
              <button
                onClick={() => setTurnPreset('first')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  turnOrder === 'first'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                1º (5c)
              </button>
              <button
                onClick={() => setTurnPreset('second')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  turnOrder === 'second'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                2º (6c)
              </button>
              <input
                type="number"
                min={1}
                max={20}
                aria-label="Tamanho customizado da mão"
                value={handSize}
                onChange={(e) => setHandSize(Number(e.target.value) || 5)}
                className="font-mono-num w-11 bg-transparent px-1.5 py-1 text-center text-xs font-bold text-slate-100 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Dedicated A vs B Comparison Workbench + Diff Summary */}
        {compareMode && (
          <div className="rounded-lg border border-sky-500/25 bg-[#0B0E17] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span className="font-bold text-amber-200">{deckA.name}</span>
                  <span className="font-mono-num text-[11px] text-amber-300/80">({sizeA}c)</span>
                </div>

                <button
                  type="button"
                  onClick={swapDecksAB}
                  title="Inverter Deck A ↔ Deck B"
                  className="rounded-lg border border-slate-700 bg-[#111625] p-1.5 text-slate-300 hover:border-sky-400 hover:text-sky-300 transition-colors"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                </button>

                <div className="flex items-center gap-2 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-xs">
                  <span className="h-2 w-2 rounded-full bg-sky-400" />
                  <select
                    aria-label="Selecionar Deck B para comparação"
                    value={activeDeckBId}
                    onChange={(e) => setActiveDeckB(e.target.value)}
                    className="bg-transparent font-bold text-sky-200 focus:outline-none cursor-pointer"
                  >
                    {decks.map((d) => (
                      <option key={d.id} value={d.id} className="bg-[#111625] text-slate-100">
                        {d.name} ({d.main.length}c)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={cloneAToB}
                className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 transition-colors"
              >
                <Copy className="h-3.5 w-3.5" />
                Criar Variação de A
              </button>
            </div>

            {/* Live Card Diff Strip (A -> B) */}
            {deckB && deckA.id !== deckB.id && (
              <div className="border-t border-slate-800/80 pt-2">
                {deckDiff.added.length === 0 && deckDiff.removed.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    Os Main Decks de A e B possuem exatamente as mesmas cartas.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-slate-400 mr-1">
                      Diferenças (A → B):
                    </span>
                    {deckDiff.added.map((item) => (
                      <span
                        key={`add-${item.cardId}`}
                        className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-emerald-300"
                      >
                        <Plus className="h-2.5 w-2.5" />
                        <strong className="font-mono-num">{item.delta}</strong> {item.name}
                      </span>
                    ))}
                    {deckDiff.removed.map((item) => (
                      <span
                        key={`rem-${item.cardId}`}
                        className="inline-flex items-center gap-0.5 rounded bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-rose-300"
                      >
                        <Minus className="h-2.5 w-2.5" />
                        <strong className="font-mono-num">{Math.abs(item.delta)}</strong>{' '}
                        {item.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Risk vs Reward Comparison Verdict Panel */}
      {comparisonVerdict && deckB && (
        <ImpactVerdictPanel
          verdict={comparisonVerdict}
          deckAName={deckA.name}
          deckBName={deckB.name}
        />
      )}

      {/* Main 2-Column Analytics Workspace */}
      <div className="grid grid-cols-1 md:grid-cols-[340px_1fr] gap-4">
        <CategorySidebar onOpenCategoryManager={onOpenCategoryManager} />

        <div className="space-y-4">
          {/* Opening Probability Panel */}
          <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Probabilidade de Abertura
              </h2>

              <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B0E17] p-0.5">
                {metricTabs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setMetricTab(t.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      metricTab === t.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {deckA.categories.map((cat) => {
                const kA = getCategoryEffectiveCount(deckA, cat, turnOrder);
                const statsA = calculateSingleCategory(sizeA, kA, handSize, cat.target);
                const valA = getMetricValue(statsA, metricTab) * 100;

                const catB = findMatchingCatB(cat);
                const valB =
                  compareMode && deckB && catB
                    ? getMetricValue(
                        calculateSingleCategory(
                          sizeB,
                          getCategoryEffectiveCount(deckB, catB, turnOrder),
                          handSize,
                          cat.target
                        ),
                        metricTab
                      ) * 100
                    : null;

                const delta = valB !== null ? valB - valA : null;
                const polarity = getCategoryPolarity(cat);
                const deltaImpact =
                  delta !== null
                    ? evaluateDeltaImpact(delta, polarity, metricTab === 'zero')
                    : null;
                const isSelected = activeCategory?.id === cat.id;

                return (
                  <div
                    key={cat.id}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`rounded-xl border p-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-amber-500/50 bg-[#161D30]'
                        : 'border-slate-800/70 bg-[#0B0E17] hover:border-slate-700'
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="font-bold text-slate-100">{cat.name}</span>
                        {polarity === 'negative' && (
                          <span className="rounded bg-purple-500/20 border border-purple-500/35 px-1.5 py-0.2 text-[9px] font-bold text-purple-200">
                            Brick ↓
                          </span>
                        )}
                      </div>

                      <div className="font-mono-num flex items-center gap-2 text-xs font-bold">
                        <span className="text-amber-300">
                          {compareMode ? 'A: ' : ''}
                          {valA.toFixed(1)}%
                        </span>
                        {valB !== null && delta !== null && deltaImpact && (
                          <>
                            <span className="text-sky-300">B: {valB.toFixed(1)}%</span>
                            <span
                              title={
                                deltaImpact.sentiment === 'positive'
                                  ? 'Impacto positivo'
                                  : deltaImpact.sentiment === 'negative'
                                    ? 'Impacto negativo (risco)'
                                    : 'Variação neutra / marginal (<1%)'
                              }
                              className={
                                deltaImpact.sentiment === 'positive'
                                  ? 'text-emerald-400'
                                  : deltaImpact.sentiment === 'negative'
                                    ? 'text-rose-400'
                                    : 'text-slate-300'
                              }
                            >
                              ({delta >= 0 ? '+' : ''}
                              {delta.toFixed(1)}%)
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, valA)}%`,
                            backgroundColor: compareMode ? '#F59E0B' : cat.color,
                          }}
                        />
                      </div>
                      {valB !== null && (
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                          <div
                            className="h-full rounded-full bg-sky-400 transition-all duration-300"
                            style={{ width: `${Math.min(100, valB)}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {activeCategory && activeStatsA && (
            <>
              <CategoryDetailChart
                category={activeCategory}
                statsA={activeStatsA}
                statsB={activeStatsB}
                deckAName={deckA.name}
                deckBName={deckB?.name}
                compareMode={compareMode}
              />

              <MarginalReturnChart
                deck={deckA}
                category={activeCategory}
                handSize={handSize}
                turnOrder={turnOrder}
              />
            </>
          )}

          <CombinedScenariosPanel />
        </div>
      </div>
    </div>
  );
};
