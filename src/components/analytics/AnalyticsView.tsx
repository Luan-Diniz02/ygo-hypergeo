import React, { useState } from 'react';
import { useDeckStore } from '../../store/useDeckStore';
import { calculateSingleCategory } from '../../engine/hypergeometric';
import { CategorySidebar, getCategoryEffectiveCount } from './CategorySidebar';
import { CategoryDetailChart } from './CategoryDetailChart';
import { CombinedScenariosPanel } from './CombinedScenariosPanel';

type MetricTab = 'atLeastTarget' | 'atLeastOne' | 'exactOne' | 'atLeastTwo' | 'zero';

export const AnalyticsView: React.FC = () => {
  const {
    decks,
    activeDeckAId,
    activeDeckBId,
    compareMode,
    handSize,
    selectedCategoryId,
    setSelectedCategoryId,
  } = useDeckStore();

  const [metricTab, setMetricTab] = useState<MetricTab>('atLeastTarget');

  const deckA = decks.find((d) => d.id === activeDeckAId);
  const deckB = decks.find((d) => d.id === activeDeckBId);

  if (!deckA) return null;

  const sizeA = deckA.main.reduce((s, e) => s + e.count, 0);
  const sizeB = deckB ? deckB.main.reduce((s, e) => s + e.count, 0) : 0;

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
    { id: 'atLeastTarget', label: '≥ Alvo' },
    { id: 'atLeastOne', label: '≥ 1' },
    { id: 'exactOne', label: '= 1' },
    { id: 'atLeastTwo', label: '≥ 2' },
    { id: 'zero', label: '0 (Brick)' },
  ];

  const activeStatsA = activeCategory
    ? calculateSingleCategory(
        sizeA,
        getCategoryEffectiveCount(deckA, activeCategory),
        handSize,
        activeCategory.target
      )
    : null;

  const activeCatB = activeCategory ? findMatchingCatB(activeCategory) : null;
  const activeStatsB =
    compareMode && deckB && activeCatB && activeCategory
      ? calculateSingleCategory(
          sizeB,
          getCategoryEffectiveCount(deckB, activeCatB),
          handSize,
          activeCategory.target
        )
      : null;

  return (
    <div className="mx-auto w-full max-w-[1520px] grid grid-cols-1 md:grid-cols-[340px_1fr] gap-4 p-4">
      <CategorySidebar />

      <div className="space-y-4">
        {/* Opening Probability Comparison Panel (mirrors user mockup) */}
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

          {/* Legend */}
          <div className="mb-3 flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
              <span className="font-medium text-slate-200">
                {deckA.name} ({sizeA}c)
              </span>
            </div>
            {compareMode && deckB && (
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
                <span className="font-medium text-sky-200">
                  {deckB.name} ({sizeB}c)
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {deckA.categories.map((cat) => {
              const kA = getCategoryEffectiveCount(deckA, cat);
              const statsA = calculateSingleCategory(sizeA, kA, handSize, cat.target);
              const valA = getMetricValue(statsA, metricTab) * 100;

              const catB = findMatchingCatB(cat);
              const valB =
                compareMode && deckB && catB
                  ? getMetricValue(
                      calculateSingleCategory(
                        sizeB,
                        getCategoryEffectiveCount(deckB, catB),
                        handSize,
                        cat.target
                      ),
                      metricTab
                    ) * 100
                  : null;

              const delta = valB !== null ? valB - valA : null;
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
                    </div>

                    <div className="font-mono-num flex items-center gap-2 text-xs font-bold">
                      <span className="text-amber-400">A: {valA.toFixed(1)}%</span>
                      {valB !== null && delta !== null && (
                        <>
                          <span className="text-sky-400">B: {valB.toFixed(1)}%</span>
                          <span
                            className={
                              delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }
                          >
                            ({delta >= 0 ? '+' : ''}
                            {delta.toFixed(1)}%)
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Horizontal comparison bars */}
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

        {/* Selected Category Detail + Distribution Chart */}
        {activeCategory && activeStatsA && (
          <CategoryDetailChart
            category={activeCategory}
            statsA={activeStatsA}
            statsB={activeStatsB}
            deckAName={deckA.name}
            deckBName={deckB?.name}
            compareMode={compareMode}
          />
        )}

        {/* Combined Hand Scenarios (AND / OR exact multi-tag DP) */}
        <CombinedScenariosPanel />
      </div>
    </div>
  );
};
