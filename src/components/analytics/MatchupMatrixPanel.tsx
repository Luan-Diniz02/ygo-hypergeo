import React, { useMemo } from 'react';
import { ArrowLeftRight, LayoutGrid } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { DeckList, applySidePlanToDeck, getCategoryPolarity } from '../../types/ygo';
import { calculateSingleCategory } from '../../engine/hypergeometric';
import { getCategoryEffectiveCount } from '../../engine/deckMetrics';

interface MatchupMatrixPanelProps {
  deck: DeckList;
  onOpenSidePlans: () => void;
}

export const MatchupMatrixPanel: React.FC<MatchupMatrixPanelProps> = ({
  deck,
  onOpenSidePlans,
}) => {
  const activeSidePlanId = useDeckStore((s) => s.activeSidePlanId);
  const setActiveSidePlanId = useDeckStore((s) => s.setActiveSidePlanId);
  const locale = useDeckStore((s) => s.locale);
  const isEn = locale === 'en';
  const plans = useMemo(() => deck.sidePlans ?? [], [deck.sidePlans]);
  const categories = deck.categories;

  const matrixRows = useMemo(() => {
    if (categories.length === 0) return [];

    const computeRow = (targetDeck: DeckList, turn: 'first' | 'second') => {
      const n = turn === 'first' ? 5 : 6;
      const N = targetDeck.main.length;
      return categories.map((cat) => {
        const k = getCategoryEffectiveCount(targetDeck, cat, turn);
        const prob = calculateSingleCategory(N, k, n, cat.target).atLeastTarget * 100;
        return { categoryId: cat.id, prob, isNegative: getCategoryPolarity(cat) === 'negative' };
      });
    };

    const baseFirst = computeRow(deck, 'first');
    const baseSecond = computeRow(deck, 'second');

    const rows: Array<{
      id: string | null;
      label: string;
      turn: 'first' | 'second';
      deckSize: number;
      swaps?: string;
      isBase?: boolean;
      cells: Array<{ categoryId: string; prob: number; delta: number | null; isNegative: boolean }>;
    }> = [
      {
        id: null,
        label: isEn ? 'Pre-Side (Base)' : 'Pré-Side (Base)',
        turn: 'first',
        deckSize: deck.main.length,
        isBase: true,
        cells: baseFirst.map((c) => ({ ...c, delta: null })),
      },
      {
        id: '__base_second__',
        label: isEn ? 'Pre-Side (Base)' : 'Pré-Side (Base)',
        turn: 'second',
        deckSize: deck.main.length,
        isBase: true,
        cells: baseSecond.map((c) => ({ ...c, delta: null })),
      },
    ];

    for (const plan of plans) {
      const postDeck = applySidePlanToDeck(deck, plan);
      const postCells = computeRow(postDeck, plan.turnOrder);
      const refBase = plan.turnOrder === 'first' ? baseFirst : baseSecond;

      rows.push({
        id: plan.id,
        label: plan.name,
        turn: plan.turnOrder,
        deckSize: postDeck.main.length,
        swaps: `-${plan.outIds.length}/+${plan.inIds.length}`,
        cells: postCells.map((c, idx) => ({
          ...c,
          delta: c.prob - (refBase[idx]?.prob ?? c.prob),
        })),
      });
    }

    return rows;
  }, [deck, plans, categories, isEn]);

  if (categories.length === 0) return null;

  return (
    <div className="rounded-xl surface-panel p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-emerald-400" />
          <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-200">
            {isEn ? 'Matchup Matrix (Side Plans)' : 'Matriz de Matchups (Planos de Side)'}
          </h3>
        </div>

        <button
          type="button"
          onClick={onOpenSidePlans}
          className="flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-400/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-400/20 transition-colors"
        >
          <ArrowLeftRight className="h-3 w-3" />
          {plans.length > 0
            ? isEn
              ? 'Manage Plans'
              : 'Gerenciar Planos'
            : isEn
              ? '+ New Side Plan'
              : '+ Novo Plano de Side'}
        </button>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-lg border border-dashed border-white/[0.10] py-5 text-center text-xs text-zinc-500">
          {isEn
            ? 'Create Side Plans per matchup to compare Pre-Side vs Post-Side probabilities side by side.'
            : 'Crie Planos de Side por matchup para comparar todas as probabilidades Pré-Side e Pós-Side em uma única matriz.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#0A0B0E]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#121318] text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                <th className="px-3 py-2">{isEn ? 'Matchup / Plan' : 'Matchup / Plano'}</th>
                <th className="px-2 py-2 text-center">{isEn ? 'Turn' : 'Turno'}</th>
                {categories.map((cat) => (
                  <th key={cat.id} className="px-2.5 py-2 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-zinc-200">{cat.name}</span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {matrixRows.map((row) => {
                const isSelected = !row.isBase && activeSidePlanId === row.id;
                return (
                  <tr
                    key={`${row.id ?? 'base'}-${row.turn}`}
                    onClick={() => {
                      if (!row.isBase && row.id) {
                        setActiveSidePlanId(isSelected ? null : row.id);
                      }
                    }}
                    className={`transition-colors ${
                      row.isBase
                        ? 'bg-white/[0.015] text-zinc-400'
                        : isSelected
                          ? 'bg-emerald-500/12 text-zinc-100 cursor-pointer'
                          : 'hover:bg-white/[0.04] text-zinc-200 cursor-pointer'
                    }`}
                  >
                    <td className="px-3 py-2 font-semibold whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span>{row.label}</span>
                        {row.swaps && (
                          <span className="font-mono-num rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-zinc-400">
                            {row.swaps}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2 text-center whitespace-nowrap">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          row.turn === 'first'
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-sky-400/15 text-sky-300'
                        }`}
                      >
                        {row.turn === 'first'
                          ? isEn
                            ? '1st'
                            : '1º'
                          : isEn
                            ? '2nd'
                            : '2º'}
                      </span>
                    </td>
                    {row.cells.map((cell) => {
                      const hasDelta = cell.delta !== null && Math.abs(cell.delta) >= 0.5;
                      const goodDelta =
                        hasDelta && (cell.isNegative ? cell.delta! < 0 : cell.delta! > 0);
                      const badDelta =
                        hasDelta && (cell.isNegative ? cell.delta! > 0 : cell.delta! < 0);

                      return (
                        <td
                          key={cell.categoryId}
                          className="font-mono-num px-2.5 py-2 text-right whitespace-nowrap"
                        >
                          <div className="font-bold text-zinc-100">{cell.prob.toFixed(1)}%</div>
                          {hasDelta && (
                            <div
                              className={`text-[10px] font-bold ${
                                goodDelta
                                  ? 'text-emerald-400'
                                  : badDelta
                                    ? 'text-rose-400'
                                    : 'text-zinc-500'
                              }`}
                            >
                              {cell.delta! >= 0 ? '+' : ''}
                              {cell.delta!.toFixed(1)}%
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
