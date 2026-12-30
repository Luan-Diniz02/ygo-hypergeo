import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Layers,
  Plus,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import {
  CombinedScenario,
  applySidePlanToDeck,
  deckToCardEntries,
  getCategoryPolarity,
} from '../../types/ygo';
import { useT } from '../../i18n/translations';
import {
  TestHandState,
  diagnoseHand,
  drawNewTestHand,
  drawOneMoreCard,
} from '../../engine/simulator';
import { CardArtwork } from '../shared/CardArtwork';

interface TestHandViewProps {
  onOpenSidePlans?: () => void;
}

export const TestHandView: React.FC<TestHandViewProps> = ({ onOpenSidePlans }) => {
  const decks = useDeckStore((s) => s.decks);
  const activeDeckAId = useDeckStore((s) => s.activeDeckAId);
  const activeSidePlanId = useDeckStore((s) => s.activeSidePlanId);
  const handSize = useDeckStore((s) => s.handSize);
  const turnOrder = useDeckStore((s) => s.turnOrder);
  const locale = useDeckStore((s) => s.locale);
  const cardCache = useDeckStore((s) => s.cardCache);
  const setTurnPreset = useDeckStore((s) => s.setTurnPreset);
  const setActiveSidePlanId = useDeckStore((s) => s.setActiveSidePlanId);
  const setSelectedCardId = useDeckStore((s) => s.setSelectedCardId);
  const isEn = locale === 'en';

  const t = useT();
  const baseDeckA = decks.find((d) => d.id === activeDeckAId);
  const sidePlans = baseDeckA?.sidePlans ?? [];
  const activeSidePlan = activeSidePlanId
    ? sidePlans.find((p) => p.id === activeSidePlanId) ?? null
    : null;
  const deckA = useMemo(() => {
    if (!baseDeckA) return undefined;
    return activeSidePlan ? applySidePlanToDeck(baseDeckA, activeSidePlan) : baseDeckA;
  }, [baseDeckA, activeSidePlan]);

  const [simState, setSimState] = useState<TestHandState>({ hand: [], remainingDeck: [] });
  const [handsDrawnCount, setHandsDrawnCount] = useState(0);

  // Draw a fresh hand whenever active deck, side plan, turn order, or initial hand size changes
  useEffect(() => {
    if (!deckA) return;
    setSimState(drawNewTestHand(deckToCardEntries(deckA, turnOrder), handSize));
    setHandsDrawnCount(1);
  }, [deckA, handSize, turnOrder]);

  const diagnosis = useMemo(() => {
    if (!deckA) return { categoryCounts: {}, scenarioResults: [] };
    return diagnoseHand(simState.hand, deckA.scenarios);
  }, [simState.hand, deckA]);

  if (!deckA) return null;

  const mainTotal = deckA.main.length;

  const handleNewHand = () => {
    setSimState(drawNewTestHand(deckToCardEntries(deckA, turnOrder), handSize));
    setHandsDrawnCount((c) => c + 1);
  };

  const handleDrawOne = () => {
    setSimState((prev) => drawOneMoreCard(prev));
  };

  return (
    <div className="mx-auto max-w-6xl p-2.5 sm:p-4 space-y-3 sm:space-y-4">
      {/* Compact Single-Row Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl surface-panel px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {sidePlans.length > 0 && (
            <select
              aria-label={t.sidePlansBtn}
              value={activeSidePlanId ?? ''}
              onChange={(e) => setActiveSidePlanId(e.target.value || null)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer transition-colors ${
                activeSidePlan
                  ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-200'
                  : 'border-white/[0.10] bg-[#0A0B0E] text-zinc-300 hover:border-white/[0.18]'
              }`}
            >
              <option value="" className="bg-[#121318] text-zinc-200">
                {t.sidePlanNone}
              </option>
              {sidePlans.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#121318] text-zinc-100">
                  Side: {p.name}
                </option>
              ))}
            </select>
          )}

          {onOpenSidePlans && sidePlans.length === 0 && (
            <button
              type="button"
              onClick={onOpenSidePlans}
              className="flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-400/10 px-2.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-400/20 transition-colors"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {t.sidePlansBtn}
            </button>
          )}

          <div className="flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0A0B0E] p-0.5">
            <button
              onClick={() => setTurnPreset('first')}
              className={`min-h-[34px] sm:min-h-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                turnOrder === 'first'
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {isEn ? 'Going 1st' : 'Indo 1º'}
            </button>
            <button
              onClick={() => setTurnPreset('second')}
              className={`min-h-[34px] sm:min-h-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                turnOrder === 'second'
                  ? 'bg-sky-400/18 text-sky-200 ring-1 ring-sky-400/40'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {isEn ? 'Going 2nd' : 'Indo 2º'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleNewHand}
            disabled={mainTotal === 0}
            className="flex min-h-[36px] sm:min-h-0 items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-40 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {isEn ? 'New Hand' : 'Nova Mão'}
          </button>

          <button
            onClick={handleDrawOne}
            disabled={simState.remainingDeck.length === 0}
            className="flex min-h-[36px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-sky-400/40 hover:bg-sky-400/10 hover:text-sky-200 disabled:opacity-40 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            {isEn ? 'Draw +1' : 'Comprar +1'}
          </button>
        </div>
      </div>

      {/* Drawn Hand Cards — Tactical Playmat Stage */}
      <div className="rounded-xl surface-panel p-3 sm:p-5">
        <div className="mb-2.5 sm:mb-3.5 flex items-center justify-between gap-2 text-xs text-zinc-400">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-300 whitespace-nowrap">
            <span className="sm:hidden">
              {isEn ? `Hand (${simState.hand.length})` : `Mão (${simState.hand.length})`}
            </span>
            <span className="hidden sm:inline">
              {isEn
                ? `Current Hand (${simState.hand.length} cards)`
                : `Mão Atual (${simState.hand.length} cartas)`}
            </span>
          </span>
          <span className="font-mono-num flex items-center gap-2 sm:gap-3 text-[11px] whitespace-nowrap shrink-0">
            <span>
              <span className="sm:hidden">Deck: </span>
              <span className="hidden sm:inline">
                {isEn ? 'Remaining in Deck: ' : 'Restantes no Deck: '}
              </span>
              <strong className="text-zinc-200">{simState.remainingDeck.length}</strong>
            </span>
            <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-zinc-300">
              <span className="sm:hidden">#{handsDrawnCount}</span>
              <span className="hidden sm:inline">
                {isEn ? `Hand #${handsDrawnCount}` : `Mão #${handsDrawnCount}`}
              </span>
            </span>
          </span>
        </div>

        {simState.hand.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl surface-recessed py-12 text-center text-xs text-zinc-500">
            <Layers className="h-8 w-8 mb-2 opacity-35" />
            {isEn
              ? 'Add cards to the Main Deck to test opening hands.'
              : 'Adicione cartas ao Main Deck para testar mãos iniciais.'}
          </div>
        ) : (
          <div className="rounded-xl surface-recessed p-1.5 sm:p-3.5">
            <div
              className={`grid gap-1 sm:gap-3 ${
                simState.hand.length >= 6 ? 'grid-cols-6' : 'grid-cols-5'
              }`}
            >
              {simState.hand.map((item, idx) => {
                const card = cardCache[item.cardId];
                const assignedCats = deckA.categories.filter((c) =>
                  item.categoryIds.includes(c.id)
                );

                return (
                  <div
                    key={item.instanceId}
                    className="group flex flex-col gap-1 sm:gap-2 rounded-md sm:rounded-xl sm:border sm:border-white/[0.08] sm:bg-[#14151B] sm:p-2 sm:shadow-[0_8px_20px_-8px_rgba(0,0,0,0.65)] hover:-translate-y-0.5 sm:hover:border-white/[0.16] transition-all duration-150"
                  >
                    <div className="relative">
                      <CardArtwork
                        card={card}
                        cardId={item.cardId}
                        banlist={deckA.banlist}
                        categories={deckA.categories}
                        assignedCategoryIds={item.categoryIds}
                        onClick={() => setSelectedCardId(item.cardId)}
                      />
                      {idx >= handSize && (
                        <span className="absolute bottom-0.5 right-0.5 sm:top-1 sm:bottom-auto sm:right-1 rounded bg-sky-400 px-1 sm:px-1.5 py-0.2 sm:py-0.5 text-[7px] sm:text-[9px] font-black text-zinc-950 shadow">
                          +1
                        </span>
                      )}
                    </div>

                    <div className="hidden sm:block truncate text-[11px] font-semibold text-zinc-200 text-center">
                      {card?.name ?? (isEn ? `Card #${item.cardId}` : `Carta #${item.cardId}`)}
                    </div>

                    <div className="hidden sm:flex flex-wrap justify-center gap-1 min-h-[18px]">
                      {assignedCats.length > 0 ? (
                        assignedCats.map((cat) => (
                          <span
                            key={cat.id}
                            className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                            style={{
                              backgroundColor: `${cat.color}28`,
                              border: `1px solid ${cat.color}70`,
                            }}
                          >
                            {cat.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-[9px] text-zinc-600">
                          {isEn ? 'Untagged' : 'Sem categoria'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Live Hand Diagnosis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Category Counts in Hand */}
        <div className="rounded-xl surface-panel p-4">
          <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-300">
            {isEn ? 'Categories in Hand' : 'Categorias na Mão'}
          </h3>
          <div className="space-y-2">
            {deckA.categories.map((cat) => {
              const count = diagnosis.categoryCounts[cat.id] ?? 0;
              const polarity = getCategoryPolarity(cat);
              const isBrick = polarity === 'negative';
              const hitTarget = isBrick ? count === 0 : count >= cat.target;
              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#0D0E12] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="font-semibold text-zinc-200">{cat.name}</span>
                  </div>
                  <div className="font-mono-num flex items-center gap-2">
                    <span
                      className={`font-bold ${
                        count > 0
                          ? isBrick
                            ? 'text-rose-300'
                            : 'text-zinc-100'
                          : 'text-zinc-600'
                      }`}
                    >
                      {count}x
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isBrick
                          ? hitTarget
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          : hitTarget
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-white/[0.05] text-zinc-500 border border-white/[0.06]'
                      }`}
                    >
                      {isBrick
                        ? isEn
                          ? 'Target 0'
                          : 'Alvo 0'
                        : isEn
                          ? `Target ≥${cat.target}`
                          : `Alvo ≥${cat.target}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Combined Scenarios Evaluation */}
        <div className="rounded-xl surface-panel p-4">
          <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-300">
            {isEn ? 'Combined Scenarios Diagnosis' : 'Diagnóstico dos Cenários Combinados'}
          </h3>
          {diagnosis.scenarioResults.length === 0 ? (
            <p className="text-xs text-zinc-500">
              {isEn ? (
                <>
                  Create scenarios in the <strong>Analytics</strong> tab to validate them
                  automatically on every drawn hand.
                </>
              ) : (
                <>
                  Crie cenários na aba <strong>Análise</strong> para validá-los
                  automaticamente em cada mão comprada.
                </>
              )}
            </p>
          ) : (
            <div className="space-y-2">
              {diagnosis.scenarioResults.map(({ scenario, passed }) => {
                const isNegativeScenario = isBrickOrDeadScenario(scenario, deckA.categories);
                return (
                  <div
                    key={scenario.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs transition-colors ${
                      passed
                        ? isNegativeScenario
                          ? 'border-rose-500/40 border-l-2 border-l-rose-400 bg-rose-500/[0.10] text-rose-200'
                          : 'border-emerald-500/35 border-l-2 border-l-emerald-400 bg-emerald-500/[0.08] text-emerald-200'
                        : 'border-white/[0.08] bg-[#0D0E12] text-zinc-400'
                    }`}
                  >
                    <span className="font-semibold">{scenario.name}</span>
                    {passed ? (
                      isNegativeScenario ? (
                        <span className="flex shrink-0 items-center gap-1 font-bold text-rose-300">
                          <AlertTriangle className="h-4 w-4" />
                          {isEn ? 'Triggered' : 'Ocorreu'}
                        </span>
                      ) : (
                        <span className="flex shrink-0 items-center gap-1 font-bold text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" />
                          {isEn ? 'Hit' : 'Atingido'}
                        </span>
                      )
                    ) : (
                      <span className="flex shrink-0 items-center gap-1 font-medium text-zinc-500">
                        <XCircle className="h-4 w-4" />
                        {isEn ? (isNegativeScenario ? 'Avoided' : 'Missed') : isNegativeScenario ? 'Evitado' : 'Não atingido'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function isBrickOrDeadScenario(
  scenario: CombinedScenario,
  categories: Array<{ id: string; name: string; polarity?: 'positive' | 'negative' | 'neutral' }>
): boolean {
  const lower = scenario.name.toLowerCase();
  if (lower.includes('travad') || lower.includes('dead') || lower.includes('bricked')) {
    return true;
  }
  const catMap = new Map(categories.map((c) => [c.id, c]));
  return (
    scenario.clauses.length > 0 &&
    scenario.clauses.every(
      (cl) =>
        cl.conditions.length > 0 &&
        cl.conditions.every((cond) => {
          const cat = catMap.get(cond.categoryId);
          if (!cat) return false;
          const pol = getCategoryPolarity(cat);
          return (
            (pol === 'negative' && cond.operator === '>=' && cond.count >= 1) ||
            (pol === 'positive' && cond.operator === '=' && cond.count === 0)
          );
        })
    )
  );
}
