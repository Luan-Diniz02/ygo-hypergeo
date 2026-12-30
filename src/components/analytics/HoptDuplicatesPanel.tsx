import React, { useMemo } from 'react';
import { CopyCheck } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { DeckList } from '../../types/ygo';
import { analyzeHoptDuplicates, detectHoptFromCard, isCardHopt } from '../../engine/hoptAnalysis';
import { HelpTooltipButton } from '../shared/HelpTooltipButton';
import { bigIntRatio, combBigInt } from '../../engine/combinatorics';

interface HoptDuplicatesPanelProps {
  deck: DeckList;
}

function singleDuplicateProb(N: number, K: number, n: number): number {
  if (N === 0 || K < 2 || n < 2) return 0;
  const total = combBigInt(N, n);
  if (total === 0n) return 0;
  const p0 = bigIntRatio(combBigInt(N - K, n), total);
  const p1 = bigIntRatio(BigInt(K) * combBigInt(N - K, n - 1), total);
  return Math.max(0, 1 - p0 - p1);
}

export const HoptDuplicatesPanel: React.FC<HoptDuplicatesPanelProps> = ({ deck }) => {
  const cardCache = useDeckStore((s) => s.cardCache);
  const handSize = useDeckStore((s) => s.handSize);
  const locale = useDeckStore((s) => s.locale);
  const setCardHoptOverride = useDeckStore((s) => s.setCardHoptOverride);
  const isEn = locale === 'en';

  const result = useMemo(
    () => analyzeHoptDuplicates(deck, cardCache, handSize),
    [deck, cardCache, handSize]
  );

  // Include both active HOPT cards and manually disabled HOPT candidates so users can toggle them back ON in 1 click
  const allCandidates = useMemo(() => {
    const N = deck.main.length;
    const n = Math.min(handSize, N);
    const counts = new Map<number, number>();
    for (const id of deck.main) counts.set(id, (counts.get(id) ?? 0) + 1);

    const rows: Array<{
      cardId: number;
      name: string;
      copies: number;
      active: boolean;
      source: 'auto' | 'manual';
      duplicateProb: number;
    }> = [];

    for (const [cardId, copies] of counts.entries()) {
      if (copies < 2) continue;
      const autoDetected = detectHoptFromCard(cardCache[cardId]);
      const override = deck.cardHoptOverrides?.[cardId];
      if (!autoDetected && override === undefined) continue;

      const state = isCardHopt(cardId, deck, cardCache);
      rows.push({
        cardId,
        name: cardCache[cardId]?.name ?? `#${cardId}`,
        copies,
        active: state.isHopt,
        source: state.source,
        duplicateProb: singleDuplicateProb(N, copies, n),
      });
    }

    return rows.sort(
      (a, b) =>
        Number(b.active) - Number(a.active) ||
        b.duplicateProb - a.duplicateProb ||
        a.name.localeCompare(b.name)
    );
  }, [deck, cardCache, handSize]);

  const riskPct = result.anyDuplicateProb * 100;
  const riskColor =
    riskPct > 35 ? 'text-rose-400' : riskPct > 20 ? 'text-amber-300' : 'text-emerald-400';

  return (
    <div className="rounded-xl surface-panel p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CopyCheck className="h-4 w-4 text-amber-400" />
          <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-200">
            {isEn ? 'HOPT / Dead Duplicates' : 'HOPT / Duplicatas Mortas'}
          </h3>
          <HelpTooltipButton
            title={
              isEn ? 'Risk of opening duplicate cards' : 'Risco de abrir cartas repetidas'
            }
            description={
              isEn
                ? 'Calculates the exact chance of opening 2 or more copies of the same Hard Once Per Turn card (once per turn by name).'
                : 'Calcula a chance exata de abrir 2 ou mais cópias da mesma carta com efeito Hard Once Per Turn (uma vez por turno pelo nome).'
            }
            footer={
              isEn
                ? 'HOPT cards are auto-detected from official card text, and you can toggle each card on or off using the switch.'
                : 'Cartas HOPT são detectadas automaticamente pelo texto oficial, e você pode ativar ou desativar cada uma no switch ao lado.'
            }
          />
        </div>

        <span className="font-mono-num text-[11px] text-zinc-400">
          {result.cards.length} {isEn ? 'active HOPT playsets' : 'cartas HOPT ativas'}
        </span>
      </div>

      {allCandidates.length === 0 ? (
        <div className="rounded-lg border border-dashed border-white/[0.10] py-5 text-center text-xs text-zinc-500">
          {isEn
            ? 'No HOPT cards with 2+ copies detected in the Main Deck.'
            : 'Nenhuma carta HOPT com 2+ cópias detectada no Main Deck.'}
        </div>
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-lg surface-recessed p-3">
              <div className="text-[11px] text-zinc-400">
                {isEn ? 'Risk of ≥1 Dead Duplicate' : 'Risco de ≥1 Duplicata Morta'}
              </div>
              <div className={`font-mono-num mt-1 text-xl font-extrabold ${riskColor}`}>
                {riskPct.toFixed(1)}%
              </div>
            </div>

            <div className="rounded-lg surface-recessed p-3">
              <div className="text-[11px] text-zinc-400">
                {isEn ? 'Expected Dead Copies / Hand' : 'Média de Cópias Mortas / Mão'}
              </div>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-zinc-100">
                {result.expectedTotalDeadCopies.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Ranked HOPT Candidates with 1-Click Toggle */}
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
            {allCandidates.map((item) => (
              <div
                key={item.cardId}
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-opacity ${
                  item.active
                    ? 'border-white/[0.06] bg-[#0A0B0E]'
                    : 'border-white/[0.04] bg-[#0A0B0E]/50 opacity-55'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-num rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 shrink-0">
                    {item.copies}x
                  </span>
                  <span className={`truncate font-medium ${item.active ? 'text-zinc-200' : 'text-zinc-400 line-through'}`}>
                    {item.name}
                  </span>
                  <span className="rounded bg-white/[0.04] px-1 py-0.5 text-[9px] font-semibold uppercase text-zinc-500 shrink-0">
                    {item.source === 'manual' ? 'Manual' : 'Auto'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className={`font-mono-num font-bold ${item.active ? 'text-amber-300' : 'text-zinc-500'}`}>
                    {(item.duplicateProb * 100).toFixed(1)}%
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.active}
                    onClick={() => setCardHoptOverride(item.cardId, !item.active)}
                    title={
                      item.active
                        ? isEn
                          ? 'Disable HOPT tracking for this card'
                          : 'Desativar contagem HOPT desta carta'
                        : isEn
                          ? 'Re-enable HOPT tracking for this card'
                          : 'Reativar contagem HOPT desta carta'
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                      item.active
                        ? 'border-amber-500/50 bg-amber-500/30'
                        : 'border-white/[0.12] bg-white/[0.06]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                        item.active
                          ? 'translate-x-4 bg-amber-400'
                          : 'translate-x-0.5 bg-zinc-500'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
