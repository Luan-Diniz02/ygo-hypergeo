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
    <div className="mx-auto max-w-6xl p-4 space-y-4">
      {/* Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#111625] p-4">
        <div>
          <h2 className="text-base font-bold text-white">
            {locale === 'en' ? 'Test Hand' : 'Testar Mão'} — {deckA.name}
          </h2>
          <p className="text-xs text-slate-400">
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
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer ${
                activeSidePlan
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-800 bg-[#0B0E17] text-slate-300'
              }`}
            >
              <option value="" className="bg-[#111625] text-slate-200">
                {t.sidePlanNone}
              </option>
              {sidePlans.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#111625] text-slate-100">
                  Side: {p.name}
                </option>
              ))}
            </select>
          )}

          {onOpenSidePlans && sidePlans.length === 0 && (
            <button
              type="button"
              onClick={onOpenSidePlans}
              className="flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {t.sidePlansBtn}
            </button>
          )}

          <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B0E17] p-0.5">
            <button
              onClick={() => setTurnPreset('first')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                turnOrder === 'first'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {locale === 'en' ? 'Going 1st (5c)' : 'Indo 1º (5c)'}
            </button>
            <button
              onClick={() => setTurnPreset('second')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                turnOrder === 'second'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {locale === 'en' ? 'Going 2nd (6c)' : 'Indo 2º (6c)'}
            </button>
          </div>

          <button
            onClick={handleNewHand}
            disabled={mainTotal === 0}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {locale === 'en' ? 'New Hand' : 'Nova Mão'}
          </button>

          <button
            onClick={handleDrawOne}
            disabled={simState.remainingDeck.length === 0}
            className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/25 disabled:opacity-40 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            {locale === 'en' ? 'Draw +1' : 'Comprar +1'}
          </button>
        </div>
      </div>

      {/* Drawn Hand Cards */}
      <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-5">
        <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold text-slate-200">
            Mão Atual ({simState.hand.length} cartas)
          </span>
          <span className="font-mono-num flex items-center gap-3">
            <span>Restantes no Deck: {simState.remainingDeck.length}</span>
            <span>Mão #{handsDrawnCount}</span>
          </span>
        </div>

        {simState.hand.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-slate-500">
            <Layers className="h-8 w-8 mb-2 opacity-40" />
            Adicione cartas ao Main Deck para testar mãos iniciais.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
            {simState.hand.map((item, idx) => {
              const card = cardCache[item.cardId];
              const assignedCats = deckA.categories.filter((c) =>
                item.categoryIds.includes(c.id)
              );

              return (
                <div
                  key={item.instanceId}
                  className="flex flex-col gap-1.5 rounded-xl border border-slate-800/80 bg-[#0B0E17] p-2"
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
                      <span className="absolute top-1 right-1 rounded bg-sky-500 px-1.5 py-0.5 text-[9px] font-black text-slate-950 shadow">
                        +1
                      </span>
                    )}
                  </div>

                  <div className="truncate text-[11px] font-semibold text-slate-200 text-center">
                    {card?.name ?? `Carta #${item.cardId}`}
                  </div>

                  <div className="flex flex-wrap justify-center gap-1 min-h-[18px]">
                    {assignedCats.length > 0 ? (
                      assignedCats.map((cat) => (
                        <span
                          key={cat.id}
                          className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                          style={{
                            backgroundColor: `${cat.color}33`,
                            border: `1px solid ${cat.color}88`,
                          }}
                        >
                          {cat.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-[9px] text-slate-600">Sem categoria</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Hand Diagnosis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Category Counts in Hand */}
        <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-4">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">
            Categorias na Mão
          </h3>
          <div className="space-y-2">
            {deckA.categories.map((cat) => {
              const count = diagnosis.categoryCounts[cat.id] ?? 0;
              const hitTarget = count >= cat.target;
              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0B0E17] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="font-semibold text-slate-200">{cat.name}</span>
                  </div>
                  <div className="font-mono-num flex items-center gap-2">
                    <span
                      className={`font-bold ${
                        count > 0 ? 'text-white' : 'text-slate-500'
                      }`}
                    >
                      {count}x
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        hitTarget
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-slate-800 text-slate-500'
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
        <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-4">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">
            Diagnóstico dos Cenários Combinados
          </h3>
          {diagnosis.scenarioResults.length === 0 ? (
            <p className="text-xs text-slate-500">
              Crie cenários na aba <strong>Análise & Comparação</strong> para validá-los
              automaticamente em cada mão comprada.
            </p>
          ) : (
            <div className="space-y-2">
              {diagnosis.scenarioResults.map(({ scenario, passed }) => (
                <div
                  key={scenario.id}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs ${
                    passed
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-slate-800 bg-[#0B0E17] text-slate-400'
                  }`}
                >
                  <span className="font-semibold">{scenario.name}</span>
                  {passed ? (
                    <span className="flex items-center gap-1 font-bold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      Atingido
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 font-medium text-slate-500">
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
