import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { TurnContext } from '../../types/ygo';
import { CardArtwork } from '../shared/CardArtwork';
import { useT } from '../../i18n/translations';

function hydrateSlotsFromIds(slots: number[], ids: number[]): Set<number> {
  const remaining = new Map<number, number>();
  for (const id of ids) remaining.set(id, (remaining.get(id) ?? 0) + 1);
  const marked = new Set<number>();
  slots.forEach((id, idx) => {
    const r = remaining.get(id) ?? 0;
    if (r > 0) {
      marked.add(idx);
      remaining.set(id, r - 1);
    }
  });
  return marked;
}

interface SidePlanModalProps {
  open: boolean;
  onClose: () => void;
}

export const SidePlanModal: React.FC<SidePlanModalProps> = ({ open, onClose }) => {
  const {
    decks,
    activeDeckAId,
    activeSidePlanId,
    cardCache,
    locale,
    addSidePlan,
    updateSidePlan,
    deleteSidePlan,
    setActiveSidePlanId,
    setActiveTab,
  } = useDeckStore();

  const t = useT();
  const deckA = decks.find((d) => d.id === activeDeckAId);
  const plans = React.useMemo(() => deckA?.sidePlans ?? [], [deckA?.sidePlans]);

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newTurn, setNewTurn] = useState<TurnContext>('second');
  const [showMobileNewForm, setShowMobileNewForm] = useState(false);

  // Initialize selection only when opening the modal or switching decks
  useEffect(() => {
    if (!open || !deckA) return;
    const deckPlans = deckA.sidePlans ?? [];
    if (activeSidePlanId && deckPlans.some((p) => p.id === activeSidePlanId)) {
      setSelectedPlanId(activeSidePlanId);
    } else {
      setSelectedPlanId(deckPlans[0]?.id ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deckA?.id]);

  // Only fall back if the currently selected plan was deleted
  useEffect(() => {
    if (!open) return;
    setSelectedPlanId((prev) =>
      prev && plans.some((p) => p.id === prev) ? prev : plans[0]?.id ?? null
    );
  }, [open, plans]);

  const activePlan = plans.find((p) => p.id === selectedPlanId) ?? null;

  // Track exact clicked slot indices so clicking copy #3 toggles copy #3 (not copy #1)
  const [outSlotSet, setOutSlotSet] = useState<Set<number>>(new Set());
  const [inSlotSet, setInSlotSet] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!open || !deckA || !activePlan) {
      setOutSlotSet(new Set());
      setInSlotSet(new Set());
      return;
    }
    setOutSlotSet(hydrateSlotsFromIds(deckA.main, activePlan.outIds));
    setInSlotSet(hydrateSlotsFromIds(deckA.side, activePlan.inIds));
    // Re-hydrate only when switching plan/deck or opening the modal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deckA?.id, activePlan?.id]);

  if (!open || !deckA) return null;

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      newName.trim() ||
      (locale === 'en' ? `Plan ${plans.length + 1}` : `Plano ${plans.length + 1}`);
    const id = addSidePlan({
      name: label,
      turnOrder: newTurn,
      outIds: [],
      inIds: [],
    });
    setSelectedPlanId(id);
    setOutSlotSet(new Set());
    setInSlotSet(new Set());
    setNewName('');
    setShowMobileNewForm(false);
  };

  const toggleMainSlot = (_cardId: number, idx: number) => {
    if (!activePlan) return;
    const nextSlots = new Set(outSlotSet);
    if (nextSlots.has(idx)) {
      nextSlots.delete(idx);
    } else {
      nextSlots.add(idx);
    }
    setOutSlotSet(nextSlots);
    const nextOutIds = Array.from(nextSlots)
      .sort((a, b) => a - b)
      .map((i) => deckA.main[i])
      .filter((id): id is number => id != null);
    updateSidePlan(activePlan.id, { outIds: nextOutIds });
  };

  const toggleSideSlot = (_cardId: number, idx: number) => {
    if (!activePlan) return;
    const nextSlots = new Set(inSlotSet);
    if (nextSlots.has(idx)) {
      nextSlots.delete(idx);
    } else {
      nextSlots.add(idx);
    }
    setInSlotSet(nextSlots);
    const nextInIds = Array.from(nextSlots)
      .sort((a, b) => a - b)
      .map((i) => deckA.side[i])
      .filter((id): id is number => id != null);
    updateSidePlan(activePlan.id, { inIds: nextInIds });
  };

  const handleResetPlan = () => {
    if (!activePlan) return;
    setOutSlotSet(new Set());
    setInSlotSet(new Set());
    updateSidePlan(activePlan.id, { outIds: [], inIds: [] });
  };

  const handleAnalyzePlan = () => {
    if (!activePlan || !isBalanced) return;
    setActiveSidePlanId(activePlan.id);
    setActiveTab('analytics');
    onClose();
  };

  const outCount = outSlotSet.size;
  const inCount = inSlotSet.size;
  const isBalanced = outCount > 0 && outCount === inCount;
  const isUnbalanced = outCount !== inCount;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sideplan-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-5xl max-h-[90vh] flex-col rounded-2xl surface-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-400/10 text-sky-300">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
            <div>
              <h2 id="sideplan-modal-title" className="text-sm font-bold text-zinc-100">
                {t.sidePlanModalTitle} — {deckA.name}
              </h2>
              <p className="text-[11px] text-zinc-400">{t.sidePlanModalSub}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.07] hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Left Plan List (desktop) / Compact Pills (mobile) + Right Swap Board */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row overflow-hidden">
          {/* Mobile Compact Plan Switcher */}
          <div className="md:hidden shrink-0 border-b border-white/[0.08] bg-[#0D0E12] px-3 py-2 space-y-2">
            {plans.length > 0 && (
              <div className="flex items-center gap-1.5">
                <div className="no-scrollbar flex flex-1 min-w-0 items-center gap-1.5 overflow-x-auto">
                  {plans.map((plan) => {
                    const selected = plan.id === activePlan?.id;
                    const planUnbalanced = plan.outIds.length !== plan.inIds.length;
                    return (
                      <div
                        key={plan.id}
                        className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] transition-colors ${
                          selected
                            ? 'border-sky-400/45 bg-sky-400/12 text-zinc-100'
                            : 'border-white/[0.08] bg-[#121318] text-zinc-400'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedPlanId(plan.id)}
                          className="flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <span
                            className={`font-mono-num text-[10px] font-bold ${
                              plan.turnOrder === 'first' ? 'text-amber-300' : 'text-sky-300'
                            }`}
                          >
                            {plan.turnOrder === 'first'
                              ? locale === 'en'
                                ? '1st'
                                : '1º'
                              : locale === 'en'
                                ? '2nd'
                                : '2º'}
                          </span>
                          <span className="font-semibold max-w-[120px] truncate">{plan.name}</span>
                          {planUnbalanced && (
                            <AlertTriangle className="h-3 w-3 text-amber-400 shrink-0" />
                          )}
                        </button>
                        {selected && (
                          <button
                            type="button"
                            onClick={() => deleteSidePlan(plan.id)}
                            title={t.deleteDeck}
                            className="ml-0.5 rounded p-0.5 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowMobileNewForm((v) => !v)}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-400/10 px-2 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-400/20 whitespace-nowrap"
                >
                  <Plus className="h-3 w-3" />
                  {locale === 'en' ? 'New' : 'Novo'}
                </button>
              </div>
            )}

            {(showMobileNewForm || plans.length === 0) && (
              <form
                onSubmit={handleCreatePlan}
                className={`space-y-1.5 ${plans.length > 0 ? 'pt-1 border-t border-white/[0.06]' : ''}`}
              >
                <input
                  type="text"
                  maxLength={80}
                  placeholder={t.sidePlanNewPlaceholder}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.10] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
                />
                <div className="flex items-center gap-1.5">
                  <div className="flex flex-1 rounded-lg border border-white/[0.08] bg-[#0A0B0E] p-0.5 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setNewTurn('first')}
                      className={`flex-1 rounded py-1 transition-colors ${
                        newTurn === 'first'
                          ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {locale === 'en' ? 'Going 1st' : 'Indo 1º'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewTurn('second')}
                      className={`flex-1 rounded py-1 transition-colors ${
                        newTurn === 'second'
                          ? 'bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/40'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {locale === 'en' ? 'Going 2nd' : 'Indo 2º'}
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-400/15 px-2.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-400/25 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t.sidePlanCreate}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Desktop Left Sidebar: Saved Plans */}
          <div className="hidden md:flex w-60 shrink-0 flex-col border-r border-white/[0.08] bg-[#0D0E12] p-3 gap-2.5">
            <div className="flex-1 space-y-1.5 overflow-y-auto">
              {plans.length === 0 ? (
                <p className="py-4 text-center text-[11px] text-zinc-500">{t.sidePlanEmpty}</p>
              ) : (
                plans.map((plan) => {
                  const selected = plan.id === activePlan?.id;
                  const planUnbalanced = plan.outIds.length !== plan.inIds.length;
                  return (
                    <div
                      key={plan.id}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 transition-colors ${
                        selected
                          ? 'border-sky-400/45 bg-sky-400/10'
                          : 'border-white/[0.07] bg-[#121318] hover:border-white/[0.14]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-xs font-bold text-zinc-100">
                          {plan.name}
                        </div>
                        <div className="font-mono-num mt-0.5 flex items-center gap-1.5 text-[10px] text-zinc-400 whitespace-nowrap">
                          <span
                            className={
                              plan.turnOrder === 'first' ? 'text-amber-300' : 'text-sky-300'
                            }
                          >
                            {plan.turnOrder === 'first'
                              ? locale === 'en'
                                ? '1st'
                                : '1º'
                              : locale === 'en'
                                ? '2nd'
                                : '2º'}
                          </span>
                          <span>·</span>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              planUnbalanced ? 'text-amber-300 font-semibold' : ''
                            }`}
                          >
                            {plan.outIds.length} OUT · {plan.inIds.length} IN
                            {planUnbalanced && (
                              <AlertTriangle className="h-3 w-3 text-amber-400 shrink-0" />
                            )}
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSidePlan(plan.id)}
                        title={t.deleteDeck}
                        className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400 transition-colors shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Create New Plan Form (Desktop) */}
            <form onSubmit={handleCreatePlan} className="space-y-1.5 border-t border-white/[0.08] pt-2.5">
              <input
                type="text"
                maxLength={80}
                placeholder={t.sidePlanNewPlaceholder}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-lg border border-white/[0.10] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
              />
              <div className="flex items-center gap-1.5">
                <div className="flex flex-1 rounded-lg border border-white/[0.08] bg-[#0A0B0E] p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setNewTurn('first')}
                    className={`flex-1 rounded py-1 transition-colors ${
                      newTurn === 'first'
                        ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {locale === 'en' ? 'Going 1st' : 'Indo 1º'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewTurn('second')}
                    className={`flex-1 rounded py-1 transition-colors ${
                      newTurn === 'second'
                        ? 'bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/40'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {locale === 'en' ? 'Going 2nd' : 'Indo 2º'}
                  </button>
                </div>
                <button
                  type="submit"
                  className="flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-400/15 px-2.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-400/25 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.sidePlanCreate}
                </button>
              </div>
            </form>
          </div>

          {/* Right Area: Active Plan Editor */}
          <div className="flex flex-1 flex-col min-h-0 overflow-y-auto p-3 sm:p-4 gap-3 bg-[#121318]">
            {!activePlan ? (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center text-xs text-zinc-500">
                <ArrowLeftRight className="mb-2 h-8 w-8 opacity-30" />
                {t.sidePlanEmpty}
              </div>
            ) : (
              <>
                {/* Sticky Plan Controls & Balance Bar */}
                <div className="sticky top-0 z-10 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0F1016]/95 p-2.5 shadow-lg backdrop-blur-md">
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <input
                      type="text"
                      maxLength={80}
                      value={activePlan.name}
                      onChange={(e) => updateSidePlan(activePlan.id, { name: e.target.value })}
                      className="min-w-0 flex-1 sm:flex-none sm:w-40 rounded-md border border-white/[0.10] bg-[#15171E] px-2 py-1 text-xs font-bold text-white focus:border-sky-400/60 focus:outline-none"
                    />
                    <div className="flex rounded-md border border-white/[0.08] bg-[#15171E] p-0.5 text-[10px] font-bold shrink-0">
                      <button
                        type="button"
                        onClick={() => updateSidePlan(activePlan.id, { turnOrder: 'first' })}
                        className={`rounded px-2 py-0.5 transition-colors ${
                          activePlan.turnOrder === 'first'
                            ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {locale === 'en' ? 'Going 1st' : 'Indo 1º'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSidePlan(activePlan.id, { turnOrder: 'second' })}
                        className={`rounded px-2 py-0.5 transition-colors ${
                          activePlan.turnOrder === 'second'
                            ? 'bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/40'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {locale === 'en' ? 'Going 2nd' : 'Indo 2º'}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2">
                    <span
                      className={`font-mono-num inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 ${
                        isBalanced
                          ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300'
                          : isUnbalanced
                            ? 'border-amber-500/45 bg-amber-500/15 text-amber-300'
                            : 'border-white/[0.08] bg-[#15171E] text-zinc-400'
                      }`}
                    >
                      {isUnbalanced && <AlertTriangle className="h-3 w-3 text-amber-400 shrink-0" />}
                      {outCount} OUT · {inCount} IN
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {(outCount > 0 || inCount > 0) && (
                        <button
                          type="button"
                          onClick={handleResetPlan}
                          title={t.sidePlanReset}
                          aria-label={t.sidePlanReset}
                          className="flex items-center gap-1 rounded-lg border border-white/[0.12] bg-white/[0.04] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:bg-white/[0.08] hover:text-white transition-colors whitespace-nowrap"
                        >
                          <RotateCcw className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                          <span className="hidden sm:inline">{t.sidePlanReset}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!isBalanced}
                        onClick={handleAnalyzePlan}
                        title={
                          !isBalanced
                            ? locale === 'en'
                              ? 'Side Out and Side In must have the exact same card count'
                              : 'A quantidade de cartas saindo (OUT) e entrando (IN) deve ser igual'
                            : undefined
                        }
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                          isBalanced
                            ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                            : 'border border-white/[0.08] bg-white/[0.05] text-zinc-500 cursor-not-allowed'
                        }`}
                      >
                        <BarChart3 className="h-3.5 w-3.5" />
                        {t.sidePlanAnalyze}
                      </button>
                    </div>
                  </div>
                </div>

                {/* MAIN DECK (Click to mark Side Out) */}
                <div className="rounded-xl surface-recessed p-3">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase tracking-[0.06em] text-rose-300">
                      {t.sideOutTitle}
                    </span>
                    <span className="font-mono-num text-zinc-400">
                      {outCount} / {deckA.main.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 sm:grid-cols-10 gap-1">
                    {deckA.main.map((cardId, idx) => {
                      const isOut = outSlotSet.has(idx);
                      return (
                        <div key={`sp-m-${idx}-${cardId}`} className="relative">
                          <CardArtwork
                            card={cardCache[cardId]}
                            cardId={cardId}
                            banlist={deckA.banlist}
                            onClick={() => toggleMainSlot(cardId, idx)}
                            className={
                              isOut
                                ? 'opacity-45 ring-2 ring-rose-500 scale-[0.96]'
                                : 'hover:ring-rose-400'
                            }
                          />
                          {isOut && (
                            <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 bg-rose-600/95 py-0.5 text-center text-[9px] font-black tracking-wider text-white shadow">
                              OUT
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* SIDE DECK (Click to mark Side In) */}
                <div className="rounded-xl surface-recessed p-3">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase tracking-[0.06em] text-emerald-300">
                      {t.sideInTitle}
                    </span>
                    <span className="font-mono-num text-zinc-400">
                      {inCount} / {deckA.side.length}
                    </span>
                  </div>
                  {deckA.side.length === 0 ? (
                    <p className="py-4 text-center text-xs text-zinc-500">{t.emptySide}</p>
                  ) : (
                    <div className="grid grid-cols-5 sm:grid-cols-[repeat(15,minmax(0,1fr))] gap-1">
                      {deckA.side.map((cardId, idx) => {
                        const isIn = inSlotSet.has(idx);
                        return (
                          <div key={`sp-s-${idx}-${cardId}`} className="relative">
                            <CardArtwork
                              card={cardCache[cardId]}
                              cardId={cardId}
                              banlist={deckA.banlist}
                              onClick={() => toggleSideSlot(cardId, idx)}
                              className={
                                isIn
                                  ? 'ring-2 ring-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                                  : 'opacity-80 hover:opacity-100 hover:ring-emerald-400'
                              }
                            />
                            {isIn && (
                              <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 bg-emerald-500/95 py-0.5 text-center text-[9px] font-black tracking-wider text-zinc-950 shadow">
                                IN
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
