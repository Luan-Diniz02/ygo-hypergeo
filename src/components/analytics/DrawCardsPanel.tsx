import React, { useMemo, useState } from 'react';
import { HelpCircle, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { DeckList, DrawCardKind } from '../../types/ygo';
import { getDeckDrawCards, simulateDrawCards } from '../../engine/drawSimulator';

interface DrawCardsPanelProps {
  deck: DeckList;
  focusCategoryId: string | null;
}

export const DrawCardsPanel: React.FC<DrawCardsPanelProps> = ({ deck, focusCategoryId }) => {
  const { cardCache, handSize, turnOrder, locale, setCustomDrawCard } = useDeckStore();
  const isEn = locale === 'en';

  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [presetType, setPresetType] = useState<'draw1' | 'draw2' | 'excavate3' | 'excavate6'>('draw2');

  const resolvedDrawCards = useMemo(
    () => getDeckDrawCards(deck, cardCache),
    [deck, cardCache]
  );

  const uniqueMainCards = useMemo(() => {
    const ids = Array.from(new Set(deck.main));
    return ids
      .map((id) => ({ id, name: cardCache[id]?.name ?? `#${id}` }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [deck.main, cardCache]);

  const simulation = useMemo(() => {
    const hasActive = resolvedDrawCards.some((r) => !r.config.disabled);
    if (!hasActive) return null;
    return simulateDrawCards(deck, cardCache, handSize, turnOrder, focusCategoryId, 20000);
  }, [deck, cardCache, handSize, turnOrder, focusCategoryId, resolvedDrawCards]);

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const id = Number(selectedCardId);
    if (!id) return;

    const map: Record<typeof presetType, { kind: DrawCardKind; count: number; hopt: boolean }> = {
      draw1: { kind: 'draw', count: 1, hopt: false },
      draw2: { kind: 'draw', count: 2, hopt: true },
      excavate3: { kind: 'excavate', count: 3, hopt: true },
      excavate6: { kind: 'excavate', count: 6, hopt: true },
    };

    setCustomDrawCard(id, map[presetType]);
    setSelectedCardId('');
  };

  return (
    <div className="rounded-xl surface-panel p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-sky-400" />
          <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-200">
            {isEn ? 'Draw & Excavate Simulator (Pots)' : 'Simulador de Compras & Escavação (Pots)'}
          </h3>
          <span
            title={
              isEn
                ? 'Auto-detects Upstart, Desires, Prosperity, Extravagance, Allure, etc., and lets you add any custom draw/excavate card (20k deterministic hands).'
                : 'Detecta automaticamente Upstart, Desires, Prosperity, Extravagance, Allure etc., e permite configurar qualquer carta de compra/escavação (20 mil mãos determinísticas).'
            }
            className="cursor-help text-zinc-500 hover:text-amber-300 transition-colors"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </span>
        </div>

        {simulation && (
          <span className="font-mono-num rounded bg-sky-400/12 border border-sky-400/25 px-2 py-0.5 text-[10px] font-bold text-sky-300">
            {simulation.activeDrawCardCopies} {isEn ? 'draw cards' : 'cartas de compra'} · 20k
          </span>
        )}
      </div>

      {/* Add Custom Draw / Excavate Card */}
      <form onSubmit={handleAddCustom} className="flex flex-wrap items-center gap-1.5">
        <select
          value={selectedCardId}
          onChange={(e) => setSelectedCardId(e.target.value)}
          className="flex-1 min-w-[160px] rounded-lg border border-white/[0.10] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-sky-400/60 focus:outline-none"
        >
          <option value="">
            {isEn ? '+ Add custom draw/excavate card...' : '+ Adicionar carta de compra/escavação...'}
          </option>
          {uniqueMainCards.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={presetType}
          onChange={(e) => setPresetType(e.target.value as typeof presetType)}
          className="rounded-lg border border-white/[0.10] bg-[#0A0B0E] px-2 py-1.5 text-xs font-semibold text-sky-300 focus:border-sky-400/60 focus:outline-none"
        >
          <option value="draw1">{isEn ? 'Draw 1' : 'Comprar 1'}</option>
          <option value="draw2">{isEn ? 'Draw 2 (HOPT)' : 'Comprar 2 (HOPT)'}</option>
          <option value="excavate3">{isEn ? 'Excavate 3' : 'Escavar 3'}</option>
          <option value="excavate6">{isEn ? 'Excavate 6' : 'Escavar 6'}</option>
        </select>

        <button
          type="submit"
          disabled={!selectedCardId}
          className="flex items-center gap-1 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-sky-400 disabled:opacity-40 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          {isEn ? 'Add' : 'Adicionar'}
        </button>
      </form>

      {/* Active / Detected Draw Cards Chips */}
      {resolvedDrawCards.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {resolvedDrawCards.map((item) => {
            const disabled = Boolean(item.config.disabled);
            return (
              <div
                key={item.cardId}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] ${
                  disabled
                    ? 'border-white/[0.06] bg-[#0A0B0E] text-zinc-500 line-through'
                    : 'border-sky-400/30 bg-sky-400/10 text-sky-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setCustomDrawCard(item.cardId, { ...item.config, disabled: !disabled })
                  }
                  className="font-semibold"
                >
                  {item.copies}x {item.name}
                </button>
                <span className="font-mono-num text-[10px] text-zinc-400">
                  {item.config.kind === 'excavate'
                    ? `${isEn ? 'Exc' : 'Esc'} ${item.config.count}`
                    : `+${item.config.count}`}
                </span>
                {item.source === 'custom' && (
                  <button
                    type="button"
                    onClick={() => setCustomDrawCard(item.cardId, null)}
                    className="text-zinc-400 hover:text-rose-400"
                    title={isEn ? 'Remove' : 'Remover'}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Base vs Post-Draw Table */}
      {!simulation ? (
        <div className="rounded-lg border border-dashed border-white/[0.10] py-5 text-center text-xs text-zinc-500">
          {isEn
            ? 'No draw/excavate cards active in the Main Deck. Add Upstart/Pots or select any card above.'
            : 'Nenhuma carta de compra/escavação ativa no Main Deck. Adicione Pots/Upstart ou selecione uma carta acima.'}
        </div>
      ) : (
        <div className="space-y-1.5">
          {simulation.categories.map((cat) => {
            const positiveGain = cat.isNegative ? cat.deltaPct < -0.5 : cat.deltaPct > 0.5;
            const negativeLoss = cat.isNegative ? cat.deltaPct > 0.5 : cat.deltaPct < -0.5;
            return (
              <div
                key={cat.categoryId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0A0B0E] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="font-semibold text-zinc-100">{cat.categoryName}</span>
                  <span className="font-mono-num text-[10px] text-zinc-500">≥{cat.target}</span>
                </div>

                <div className="font-mono-num flex items-center gap-2.5 text-xs">
                  <span className="text-zinc-400">{(cat.baseProb * 100).toFixed(1)}%</span>
                  <span className="text-zinc-600">→</span>
                  <span className="font-bold text-white">
                    {(cat.postDrawProb * 100).toFixed(1)}%
                  </span>
                  <span
                    className={`w-14 text-right font-bold ${
                      positiveGain
                        ? 'text-emerald-400'
                        : negativeLoss
                          ? 'text-rose-400'
                          : 'text-zinc-400'
                    }`}
                  >
                    {cat.deltaPct >= 0 ? '+' : ''}
                    {cat.deltaPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
