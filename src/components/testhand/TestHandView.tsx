import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Layers,
  Plus,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { applySidePlanToDeck, deckToCardEntries } from '../../types/ygo';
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
  const {
    decks,
    activeDeckAId,
    activeSidePlanId,
    handSize,
    turnOrder,
    locale,
    cardCache,
    setTurnPreset,
    setActiveSidePlanId,
    setSelectedCardId,
  } = useDeckStore();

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
  }, [deckA?.id, handSize, turnOrder]);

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
      {/* Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl surface-panel p-3 sm:p-4">
        <div>
          <h2 className="text-base font-bold text-zinc-100">
            {locale === 'en' ? 'Test Hand' : 'Testar Mão'} — {deckA.name}
          </h2>
          <p className="text-xs text-zinc-400">
            {locale === 'en'
              ? `Draw real hands from your Main Deck (${mainTotal} cards) and check which categories and scenarios hit.`
              : `Compre mãos do Main Deck (${mainTotal} cartas) e veja quais categorias e cenários abriram.`}
          </p>
        </div>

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
          </div>

          <button
            onClick={handleNewHand}
            disabled={mainTotal === 0}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-40 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {locale === 'en' ? 'New Hand' : 'Nova Mão'}
          </button>

          <button
            onClick={handleDrawOne}
            disabled={simState.remainingDeck.length === 0}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-sky-400/40 hover:bg-sky-400/10 hover:text-sky-200 disabled:opacity-40 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            {locale === 'en' ? 'Draw +1' : 'Comprar +1'}
          </button>
        </div>
      </div>

      {/* Drawn Hand Cards — Tactical Playmat Stage */}
      <div className="rounded-xl surface-panel p-3 sm:p-5">
        <div className="mb-2.5 sm:mb-3.5 flex items-center justify-between text-xs text-zinc-400">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-300">
            Mão Atual ({simState.hand.length} cartas)
          </span>
          <span className="font-mono-num flex items-center gap-3 text-[11px]">
            <span>Restantes no Deck: <strong className="text-zinc-200">{simState.remainingDeck.length}</strong></span>
            <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-zinc-300">Mão #{handsDrawnCount}</span>
          </span>
        </div>

        {simState.hand.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl surface-recessed py-12 text-center text-xs text-zinc-500">
            <Layers className="h-8 w-8 mb-2 opacity-35" />
            Adicione cartas ao Main Deck para testar mãos iniciais.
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
                        <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 rounded bg-sky-400 px-1 sm:px-1.5 py-0.5 text-[8px] sm:text-[9px] font-black text-zinc-950 shadow">
                          +1
                        </span>
                      )}
                    </div>

                    <div className="hidden sm:block truncate text-[11px] font-semibold text-zinc-200 text-center">
                      {card?.name ?? `Carta #${item.cardId}`}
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
                        <span className="text-[9px] text-zinc-600">Sem categoria</span>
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
            Categorias na Mão
          </h3>
          <div className="space-y-2">
            {deckA.categories.map((cat) => {
              const count = diagnosis.categoryCounts[cat.id] ?? 0;
              const hitTarget = count >= cat.target;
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
                        count > 0 ? 'text-zinc-100' : 'text-zinc-600'
                      }`}
                    >
                      {count}x
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        hitTarget
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-white/[0.05] text-zinc-500 border border-white/[0.06]'
                      }`}
                    >
                      Alvo ≥{cat.target}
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
            Diagnóstico dos Cenários Combinados
          </h3>
          {diagnosis.scenarioResults.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Crie cenários na aba <strong>Análise</strong> para validá-los
              automaticamente em cada mão comprada.
            </p>
          ) : (
            <div className="space-y-2">
              {diagnosis.scenarioResults.map(({ scenario, passed }) => (
                <div
                  key={scenario.id}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs transition-colors ${
                    passed
                      ? 'border-emerald-500/35 border-l-2 border-l-emerald-400 bg-emerald-500/[0.08] text-emerald-200'
                      : 'border-white/[0.08] bg-[#0D0E12] text-zinc-400'
                  }`}
                >
                  <span className="font-semibold">{scenario.name}</span>
                  {passed ? (
                    <span className="flex items-center gap-1 font-bold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      Atingido
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 font-medium text-zinc-500">
                      <XCircle className="h-4 w-4" />
                      Não atingido
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
