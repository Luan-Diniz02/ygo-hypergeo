import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Scale, TrendingDown, TrendingUp } from 'lucide-react';
import { DeckComparisonVerdict } from '../../engine/impactAnalysis';
import { useDeckStore } from '../../store/useDeckStore';

interface ImpactVerdictPanelProps {
  verdict: DeckComparisonVerdict;
  deckAName: string;
  deckBName: string;
}

export const ImpactVerdictPanel: React.FC<ImpactVerdictPanelProps> = ({
  verdict,
  deckAName,
  deckBName,
}) => {
  const isEn = useDeckStore((s) => s.locale === 'en');
  const styles =
    verdict.verdict === 'positive'
      ? {
          border: 'border-emerald-500/35 border-l-2 border-l-emerald-400',
          bg: 'bg-[#0F1614]',
          badge: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/35',
          icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
        }
      : verdict.verdict === 'negative'
        ? {
            border: 'border-rose-500/35 border-l-2 border-l-rose-400',
            bg: 'bg-[#171013]',
            badge: 'bg-rose-500/15 text-rose-200 border-rose-500/35',
            icon: <AlertTriangle className="h-4 w-4 text-rose-400" />,
          }
        : verdict.verdict === 'tradeoff'
          ? {
              border: 'border-amber-500/35 border-l-2 border-l-amber-400',
              bg: 'bg-[#16130E]',
              badge: 'bg-amber-500/15 text-amber-200 border-amber-500/35',
              icon: <Scale className="h-4 w-4 text-amber-400" />,
            }
          : {
              border: 'border-white/[0.10] border-l-2 border-l-zinc-400',
              bg: 'bg-[#121318]',
              badge: 'bg-white/[0.06] text-zinc-200 border-white/[0.12]',
              icon: <Info className="h-4 w-4 text-zinc-300" />,
            };

  return (
    <div className={`rounded-xl border p-4 space-y-3 ${styles.border} ${styles.bg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {styles.icon}
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-200">
              {isEn ? 'Impact' : 'Impacto'} ({deckAName} → {deckBName})
            </span>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">{verdict.summary}</p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold shrink-0 ${styles.badge}`}
        >
          {verdict.headline}
        </span>
      </div>

      {/* Rewards vs Risks Grid */}
      {(verdict.rewards.length > 0 || verdict.risks.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Rewards */}
          <div className="rounded-lg border border-emerald-500/20 bg-[#0A0B0E]/90 p-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-300">
              <TrendingUp className="h-3.5 w-3.5" />
              {isEn ? 'Rewards' : 'Recompensas'} ({verdict.rewards.length})
            </div>
            {verdict.rewards.length === 0 ? (
              <p className="text-[11px] text-zinc-500">
                {isEn ? 'No gain above 1%.' : 'Nenhum ganho acima de 1%.'}
              </p>
            ) : (
              <div className="space-y-1">
                {verdict.rewards.map((item) => (
                  <div
                    key={item.categoryId}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-1.5 text-zinc-200 truncate">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.categoryName}
                      {item.polarity === 'negative' && (
                        <span className="text-[10px] text-emerald-300/90">
                          {isEn ? '(fewer bricks)' : '(menos bricks)'}
                        </span>
                      )}
                    </span>
                    <span className="font-mono-num font-bold text-emerald-300 shrink-0 ml-2">
                      {item.rawDelta >= 0 ? '+' : ''}
                      {item.rawDelta.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Risks */}
          <div className="rounded-lg border border-rose-500/20 bg-[#0A0B0E]/90 p-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-rose-300">
              <TrendingDown className="h-3.5 w-3.5" />
              {isEn ? 'Risks' : 'Riscos'} ({verdict.risks.length})
            </div>
            {verdict.risks.length === 0 ? (
              <p className="text-[11px] text-zinc-500">
                {isEn ? 'No notable loss above 1%.' : 'Nenhuma perda relevante acima de 1%.'}
              </p>
            ) : (
              <div className="space-y-1">
                {verdict.risks.map((item) => (
                  <div
                    key={item.categoryId}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-1.5 text-zinc-200 truncate">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.categoryName}
                      {item.polarity === 'negative' && (
                        <span className="text-[10px] text-rose-300/90">
                          {isEn ? '(more bricks)' : '(mais bricks)'}
                        </span>
                      )}
                    </span>
                    <span className="font-mono-num font-bold text-rose-300 shrink-0 ml-2">
                      {item.rawDelta >= 0 ? '+' : ''}
                      {item.rawDelta.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dilution Alert when deck size increased */}
      {verdict.dilutionNotes.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.08] px-3 py-2 text-xs text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
          <div>
            <strong>
              {isEn
                ? `Dilution Alert (+${verdict.deckSizeDelta} cards in Main Deck):`
                : `Alerta de Diluição (+${verdict.deckSizeDelta} cartas no Main Deck):`}
            </strong>{' '}
            {verdict.dilutionNotes
              .map((n) =>
                isEn
                  ? `${n.categoryName} (${n.countUnchanged} unchanged) dropped ${n.deltaPct.toFixed(1)}%`
                  : `${n.categoryName} (${n.countUnchanged} inalteradas) caiu ${n.deltaPct.toFixed(1)}%`
              )
              .join(' · ')}
            .
          </div>
        </div>
      )}
    </div>
  );
};
