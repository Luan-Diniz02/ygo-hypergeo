import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, GitCompare, ImageDown, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { applySidePlanToDeck, getCategoryPolarity } from '../../types/ygo';
import { useT } from '../../i18n/translations';
import { exportDeckSummaryPng } from '../../engine/summaryCardExport';
import { calculateSingleCategory } from '../../engine/hypergeometric';
import {
  analyzeDeckComparisonImpact,
  evaluateDeltaImpact,
} from '../../engine/impactAnalysis';
import { CategorySidebar, getCategoryEffectiveCount, getEffectiveDeckSize } from './CategorySidebar';
import { CategoryDetailChart } from './CategoryDetailChart';
import { CombinedScenariosPanel } from './CombinedScenariosPanel';
import { ImpactVerdictPanel } from './ImpactVerdictPanel';
import { MarginalReturnChart } from './MarginalReturnChart';
import { HoptDuplicatesPanel } from './HoptDuplicatesPanel';
import { MatchupMatrixPanel } from './MatchupMatrixPanel';
import { NumericInput } from '../shared/NumericInput';

type MetricTab = 'atLeastTarget' | 'atLeastOne' | 'exactOne' | 'atLeastTwo' | 'zero';

interface AnalyticsViewProps {
  onOpenCategoryManager: () => void;
  onOpenSidePlans: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  onOpenCategoryManager,
  onOpenSidePlans,
}) => {
  const {
    decks,
    activeDeckAId,
    activeDeckBId,
    activeSidePlanId,
    compareMode,
    handSize,
    turnOrder,
    locale,
    cardCache,
    selectedCategoryId,
    setSelectedCategoryId,
    setCompareMode,
    setActiveDeckB,
    setActiveSidePlanId,
    setHandSize,
    setTurnPreset,
    cloneAToB,
    swapDecksAB,
  } = useDeckStore();

  const t = useT();
  const [metricTab, setMetricTab] = useState<MetricTab>('atLeastTarget');

  const deckA = decks.find((d) => d.id === activeDeckAId);
  const comparableDecksB = useMemo(
    () => (deckA ? decks.filter((d) => d.id !== deckA.id) : []),
    [decks, deckA]
  );
  const rawDeckB =
    comparableDecksB.find((d) => d.id === activeDeckBId) ?? comparableDecksB[0] ?? undefined;
  const sidePlans = deckA?.sidePlans ?? [];
  const activeSidePlan = activeSidePlanId
    ? sidePlans.find((p) => p.id === activeSidePlanId) ?? null
    : null;

  const isSidePlanActive = Boolean(deckA && activeSidePlan);
  const effectiveCompareMode = compareMode || isSidePlanActive;
  const deckB = useMemo(() => {
    if (deckA && activeSidePlan) {
      return applySidePlanToDeck(deckA, activeSidePlan);
    }
    return rawDeckB;
  }, [deckA, activeSidePlan, rawDeckB]);

  // Compute Main Deck card diff between Deck A and Deck B (added/removed in B relative to A)
  const deckDiff = useMemo(() => {
    if (!effectiveCompareMode || !deckA || !deckB || deckA.id === deckB.id) {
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
  }, [effectiveCompareMode, deckA, deckB, cardCache]);

  const comparisonVerdict = useMemo(() => {
    if (!effectiveCompareMode || !deckA || !deckB || deckA.id === deckB.id) return null;
    return analyzeDeckComparisonImpact(deckA, deckB, handSize, turnOrder, locale);
  }, [effectiveCompareMode, deckA, deckB, handSize, turnOrder, locale]);

  if (!deckA) return null;

  const sizeA = getEffectiveDeckSize(deckA, turnOrder);
  const sizeB = deckB ? getEffectiveDeckSize(deckB, turnOrder) : 0;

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
    effectiveCompareMode && deckB && activeCatB && activeCategory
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
      <div className="rounded-xl surface-panel p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Mode Switcher: Individual vs Compare + Side Plan */}
          <div className="flex w-full sm:w-auto flex-wrap items-center justify-between gap-2">
            <div className="flex w-full sm:w-auto items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0A0B0E] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setCompareMode(false);
                  setActiveSidePlanId(null);
                }}
                className={`flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                  !effectiveCompareMode
                    ? 'bg-[#1D1F27] text-amber-300 ring-1 ring-amber-500/35'
                    : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {locale === 'en' ? 'Single' : 'Individual'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSidePlanId(null);
                  setCompareMode(true);
                }}
                className={`flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                  compareMode && !isSidePlanActive
                    ? 'bg-sky-400/15 text-sky-200 ring-1 ring-sky-400/40'
                    : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                }`}
              >
                <GitCompare className="h-3.5 w-3.5" />
                {locale === 'en' ? 'Compare (A vs B)' : 'Comparar (A vs B)'}
              </button>
            </div>

            {/* Side Plan Quick Selector */}
            <div className="flex w-full sm:w-auto items-center justify-between sm:justify-start gap-1.5">
              {sidePlans.length > 0 && (
                <select
                  aria-label={t.sidePlansBtn}
                  value={activeSidePlanId ?? ''}
                  onChange={(e) => setActiveSidePlanId(e.target.value || null)}
                  className={`flex-1 sm:flex-none min-w-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer transition-colors ${
                    isSidePlanActive
                      ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-200'
                      : 'border-white/[0.10] bg-[#0A0B0E] text-zinc-300 hover:border-white/[0.18]'
                  }`}
                >
                  <option value="" className="bg-[#121318] text-zinc-200">
                    {t.sidePlanNone}
                  </option>
                  {sidePlans.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#121318] text-zinc-100">
                      Side: {p.name} (-{p.outIds.length}/+{p.inIds.length})
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={onOpenSidePlans}
                title={t.sidePlansBtn}
                aria-label={t.sidePlansBtn}
                className={`flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-400/10 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-400/20 hover:border-sky-400/45 transition-colors ${
                  sidePlans.length > 0 ? 'px-2' : 'flex-1 sm:flex-none px-2.5'
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                {sidePlans.length === 0 && <span>{t.sidePlansBtn}</span>}
              </button>
              <button
                type="button"
                onClick={() => exportDeckSummaryPng(deckA, activeSidePlan, locale)}
                title={
                  locale === 'en'
                    ? 'Export summary PNG card for Discord / X'
                    : 'Exportar resumo visual (PNG) para Discord / X'
                }
                className="flex items-center gap-1.5 rounded-lg border border-white/[0.10] bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-amber-500/40 hover:text-amber-300 transition-colors"
              >
                <ImageDown className="h-3.5 w-3.5" />
                <span>PNG</span>
              </button>
            </div>
          </div>

          {/* Hand Size Selector (contextual to probability analysis) */}
          <div className="flex w-full sm:w-auto items-center justify-between sm:justify-start gap-2">
            <span className="text-[11px] font-semibold text-zinc-400">
              {locale === 'en' ? 'Opening Hand:' : 'Mão Inicial:'}
            </span>
            <div className="flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0A0B0E] p-0.5">
              <button
                onClick={() => setTurnPreset('first')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  turnOrder === 'first'
                    ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {locale === 'en' ? 'Going 1st' : 'Indo 1º'}
              </button>
              <button
                onClick={() => setTurnPreset('second')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  turnOrder === 'second'
                    ? 'bg-sky-400/18 text-sky-200 ring-1 ring-sky-400/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {locale === 'en' ? 'Going 2nd' : 'Indo 2º'}
              </button>
              <NumericInput
                min={1}
                max={20}
                fallback={5}
                ariaLabel="Tamanho customizado da mão"
                value={handSize}
                onChange={setHandSize}
                className="font-mono-num w-11 border-l border-white/[0.08] bg-transparent px-1.5 py-1 text-center text-xs font-bold text-zinc-100 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Dedicated A vs B (or Pre-Side vs Post-Side) Comparison Workbench + Diff Summary */}
        {effectiveCompareMode && (
          <div className="rounded-lg border border-white/[0.09] bg-[#0A0B0E] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.08] px-3 py-1.5 text-xs">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span className="font-bold text-amber-200">
                    {isSidePlanActive ? `${deckA.name} (Pré-Side)` : deckA.name}
                  </span>
                  <span className="font-mono-num text-[11px] text-amber-300/80">({sizeA})</span>
                </div>

                {!isSidePlanActive && comparableDecksB.length > 0 && (
                  <button
                    type="button"
                    onClick={swapDecksAB}
                    title={locale === 'en' ? 'Swap Deck A ↔ Deck B' : 'Inverter Deck A ↔ Deck B'}
                    className="rounded-lg border border-white/[0.10] bg-[#15171E] p-1.5 text-zinc-300 hover:border-sky-400/50 hover:text-sky-300 transition-colors"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                  </button>
                )}

                {isSidePlanActive && activeSidePlan ? (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/[0.08] px-3 py-1.5 text-xs">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span className="font-bold text-emerald-200">
                      Pós-Side: {activeSidePlan.name}
                    </span>
                    <span className="font-mono-num text-[11px] text-emerald-300/80">({sizeB})</span>
                  </div>
                ) : comparableDecksB.length > 0 ? (
                  <div className="flex items-center gap-2 rounded-lg border border-sky-400/30 bg-sky-400/[0.08] px-2.5 py-1 text-xs">
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                    <select
                      aria-label={
                        locale === 'en'
                          ? 'Select Deck B for comparison'
                          : 'Selecionar Deck B para comparação'
                      }
                      value={rawDeckB?.id ?? ''}
                      onChange={(e) => setActiveDeckB(e.target.value)}
                      className="bg-transparent font-bold text-sky-200 focus:outline-none cursor-pointer"
                    >
                      {comparableDecksB.map((d) => (
                        <option key={d.id} value={d.id} className="bg-[#121318] text-zinc-100">
                          {d.name} ({d.main.length})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="rounded-lg border border-dashed border-white/[0.12] px-2.5 py-1 text-[11px] text-zinc-400">
                    {locale === 'en'
                      ? 'Clone Deck A or create another deck to compare'
                      : 'Clone o Deck A ou crie outro deck para comparar'}
                  </span>
                )}
              </div>

              {isSidePlanActive ? (
                <button
                  type="button"
                  onClick={onOpenSidePlans}
                  className="flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 transition-colors"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  {locale === 'en' ? 'Edit swaps' : 'Editar trocas'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={cloneAToB}
                  className="flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-sky-400/40 hover:bg-sky-400/10 hover:text-sky-200 transition-colors"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {locale === 'en' ? 'Clone A as B' : 'Criar Variação de A'}
                </button>
              )}
            </div>

            {/* Live Card Diff Strip (A -> B) */}
            {deckB && deckA.id !== deckB.id && (
              <div className="border-t border-white/[0.08] pt-2">
                {deckDiff.added.length === 0 && deckDiff.removed.length === 0 ? (
                  <p className="text-[11px] text-zinc-500">
                    {locale === 'en'
                      ? 'Main Decks A and B contain the exact same cards.'
                      : 'Os Main Decks de A e B possuem exatamente as mesmas cartas.'}
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-zinc-400 mr-1">
                      {locale === 'en' ? 'Differences (A → B):' : 'Diferenças (A → B):'}
                    </span>
                    {deckDiff.added.map((item) => (
                      <span
                        key={`add-${item.cardId}`}
                        className="inline-flex items-center gap-0.5 rounded bg-emerald-500/12 border border-emerald-500/25 px-1.5 py-0.5 text-emerald-300"
                      >
                        <Plus className="h-2.5 w-2.5" />
                        <strong className="font-mono-num">{item.delta}</strong> {item.name}
                      </span>
                    ))}
                    {deckDiff.removed.map((item) => (
                      <span
                        key={`rem-${item.cardId}`}
                        className="inline-flex items-center gap-0.5 rounded bg-rose-500/12 border border-rose-500/25 px-1.5 py-0.5 text-rose-300"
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

      {/* Main 2-Column Analytics Workspace (full-width on tablets, sticky sidebar on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] items-start gap-4">
        <CategorySidebar
          onOpenCategoryManager={onOpenCategoryManager}
          metricTab={metricTab}
          onMetricTabChange={setMetricTab}
          showProgressBars={!effectiveCompareMode}
        />

        <div className="space-y-4">
          {/* Opening Probability Comparison Panel (shown only when Comparing A vs B or Post-Side) */}
          {effectiveCompareMode && (
          <div className="rounded-xl surface-panel p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-300">
                {locale === 'en' ? 'Opening Probability' : 'Probabilidade de Abertura'}
              </h2>

              <div className="flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0A0B0E] p-0.5">
                {metricTabs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setMetricTab(t.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      metricTab === t.id
                        ? 'bg-[#1D1F27] text-amber-300 ring-1 ring-amber-500/35'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {deckA.categories.map((cat) => {
                const kA = getCategoryEffectiveCount(deckA, cat, turnOrder);
                const statsA = calculateSingleCategory(sizeA, kA, handSize, cat.target);
                const valA = getMetricValue(statsA, metricTab) * 100;

                const catB = findMatchingCatB(cat);
                const valB =
                  effectiveCompareMode && deckB
                    ? catB
                      ? getMetricValue(
                          calculateSingleCategory(
                            sizeB,
                            getCategoryEffectiveCount(deckB, catB, turnOrder),
                            handSize,
                            cat.target
                          ),
                          metricTab
                        ) * 100
                      : metricTab === 'zero'
                        ? 100
                        : 0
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
                        ? 'border-amber-500/40 bg-[#181A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                        : 'border-white/[0.07] bg-[#0D0E12] hover:border-white/[0.14]'
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="font-bold text-zinc-100">{cat.name}</span>
                        {polarity === 'negative' && (
                          <span className="rounded bg-purple-500/15 border border-purple-400/30 px-1.5 py-0.2 text-[9px] font-bold text-purple-200">
                            Brick ↓
                          </span>
                        )}
                      </div>

                      <div className="font-mono-num flex items-baseline gap-2.5 font-bold">
                        <span className={effectiveCompareMode ? 'text-xs text-amber-300' : 'text-sm text-zinc-100'}>
                          {effectiveCompareMode ? (isSidePlanActive ? 'Pré: ' : 'A: ') : ''}
                          {valA.toFixed(1)}%
                        </span>
                        {valB !== null && delta !== null && deltaImpact && (
                          <>
                            <span className="text-xs text-sky-300">
                              {isSidePlanActive ? 'Pós: ' : 'B: '}
                              {valB.toFixed(1)}%
                            </span>
                            <span
                              title={
                                deltaImpact.sentiment === 'positive'
                                  ? 'Impacto positivo'
                                  : deltaImpact.sentiment === 'negative'
                                    ? 'Impacto negativo (risco)'
                                    : 'Variação neutra / marginal (<1%)'
                              }
                              className={`text-xs ${
                                deltaImpact.sentiment === 'positive'
                                  ? 'text-emerald-400'
                                  : deltaImpact.sentiment === 'negative'
                                    ? 'text-rose-400'
                                    : 'text-zinc-400'
                              }`}
                            >
                              ({delta >= 0 ? '+' : ''}
                              {delta.toFixed(1)}%)
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <span className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-white/[0.08]" />
                        <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/[0.08]" />
                        <span className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-white/[0.08]" />
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, valA)}%`,
                            backgroundColor: effectiveCompareMode ? '#F59E0B' : cat.color,
                          }}
                        />
                      </div>
                      {valB !== null && (
                        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                          <span className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-white/[0.08]" />
                          <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/[0.08]" />
                          <span className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-white/[0.08]" />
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
          )}

          {activeCategory && activeStatsA && (
            <>
              <CategoryDetailChart
                category={activeCategory}
                statsA={activeStatsA}
                statsB={activeStatsB}
                deckAName={isSidePlanActive ? `${deckA.name} (Pré-Side)` : deckA.name}
                deckBName={deckB?.name}
                compareMode={effectiveCompareMode}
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

          <HoptDuplicatesPanel deck={isSidePlanActive && deckB ? deckB : deckA} />

          <MatchupMatrixPanel deck={deckA} onOpenSidePlans={onOpenSidePlans} />
        </div>
      </div>
    </div>
  );
};
