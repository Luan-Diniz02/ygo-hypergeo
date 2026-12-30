import React, { useMemo } from 'react';
import { CopyCheck, HelpCircle } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { DeckList } from '../../types/ygo';
import { analyzeHoptDuplicates } from '../../engine/hoptAnalysis';

interface HoptDuplicatesPanelProps {
  deck: DeckList;
}

export const HoptDuplicatesPanel: React.FC<HoptDuplicatesPanelProps> = ({ deck }) => {
  const { cardCache, handSize, locale, setCardHoptOverride } = useDeckStore();
  const isEn = locale === 'en';

  const result = useMemo(
    () => analyzeHoptDuplicates(deck, cardCache, handSize),
    [deck, cardCache, handSize]
  );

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
          <span
            title={
              isEn
                ? 'Exact probability of opening 2+ copies of the SAME Hard Once Per Turn card (auto-detected from official card text, customizable per card).'
                : 'Probabilidade exata de abrir 2+ cópias da MESMA carta Hard Once Per Turn (detectada automaticamente do texto oficial e ajustável por carta).'
            }
            className="cursor-help text-zinc-500 hover:text-amber-300 transition-colors"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </span>
        </div>

        <span className="font-mono-num text-[11px] text-zinc-400">
          {result.cards.length} {isEn ? 'HOPT playsets' : 'cartas HOPT (2–3x)'}
        </span>
      </div>

      {result.cards.length === 0 ? (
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

          {/* Ranked HOPT Offenders */}
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
            {result.cards.slice(0, 8).map((item) => (
              <div
                key={item.cardId}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0A0B0E] px-2.5 py-1.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-num rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-bold text-zinc-300 shrink-0">
                    {item.copies}x
                  </span>
                  <span className="truncate font-medium text-zinc-200">{item.name}</span>
                  <span className="rounded bg-white/[0.04] px-1 py-0.5 text-[9px] font-semibold uppercase text-zinc-500 shrink-0">
                    {item.source === 'manual' ? 'Manual' : 'Auto'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono-num font-bold text-amber-300">
                    {(item.duplicateProb * 100).toFixed(1)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setCardHoptOverride(item.cardId, false)}
                    title={isEn ? 'Ignore this card in HOPT risk' : 'Ignorar esta carta no risco HOPT'}
                    className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[10px] text-zinc-400 hover:border-rose-500/40 hover:text-rose-300 transition-colors"
                  >
                    {isEn ? 'Ignore' : 'Ignorar'}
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
