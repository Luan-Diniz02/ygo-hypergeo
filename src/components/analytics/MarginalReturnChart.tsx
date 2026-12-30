import React, { useMemo } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Category, DeckList, TurnContext, getCategoryPolarity } from '../../types/ygo';
import {
  MarginalReturnPoint,
  analyzeMarginalReturns,
} from '../../engine/impactAnalysis';
import { getCategoryEffectiveCount, getEffectiveDeckSize } from './CategorySidebar';
import { useDeckStore } from '../../store/useDeckStore';
import { HelpTooltipButton } from '../shared/HelpTooltipButton';

interface MarginalReturnChartProps {
  deck: DeckList;
  category: Category;
  handSize: number;
  turnOrder: TurnContext;
}

/**
 * Semantic color mapping where Emerald Green ALWAYS marks the target zone:
 * - Desirable categories: Indigo (Abaixo do Ideal) -> Emerald (Ideal) -> Rose (Redundância)
 * - Brick categories:     Emerald (Seguro) -> Amber (Atenção) -> Rose (Alto Risco)
 */
function getZoneColor(zone: MarginalReturnPoint['zone'], isNegative: boolean): string {
  if (isNegative) {
    if (zone === 'high_gain') return '#10B981'; // Emerald (Seguro)
    if (zone === 'sweet_spot') return '#F59E0B'; // Amber (Atenção)
    return '#F43F5E'; // Rose (Alto Risco)
  }
  if (zone === 'high_gain') return '#6366F1'; // Indigo (Abaixo do Ideal)
  if (zone === 'sweet_spot') return '#10B981'; // Emerald (Ideal)
  return '#F43F5E'; // Rose (Redundância)
}

function getZoneTextColor(zone: MarginalReturnPoint['zone'], isNegative: boolean): string {
  if (isNegative) {
    if (zone === 'high_gain') return '#34D399';
    if (zone === 'sweet_spot') return '#FBBF24';
    return '#FB7185';
  }
  if (zone === 'high_gain') return '#818CF8';
  if (zone === 'sweet_spot') return '#34D399';
  return '#FB7185';
}

function getZoneLabel(zone: MarginalReturnPoint['zone'], isNegative: boolean, isEn: boolean): string {
  if (isNegative) {
    if (zone === 'high_gain') return isEn ? 'Safe' : 'Seguro';
    if (zone === 'sweet_spot') return isEn ? 'Caution' : 'Atenção';
    return isEn ? 'High Risk' : 'Alto Risco';
  }
  if (zone === 'high_gain') return isEn ? 'Below Ideal' : 'Abaixo do Ideal';
  if (zone === 'sweet_spot') return 'Ideal';
  return isEn ? 'Redundancy' : 'Redundância';
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: MarginalReturnPoint }>;
  target: number;
  isNegative: boolean;
  isEn: boolean;
}

const MarginalTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  target,
  isNegative,
  isEn,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const dotColor = getZoneColor(pt.zone, isNegative);
  const textColor = getZoneTextColor(pt.zone, isNegative);

  return (
    <div className="rounded-lg border border-white/15 bg-[#0B0C10]/95 px-3 py-2.5 shadow-2xl backdrop-blur-md text-xs space-y-1.5 min-w-[205px]">
      <div className="flex items-center justify-between border-b border-white/[0.10] pb-1">
        <span className="font-bold text-white">
          {pt.kValue} {isEn ? 'copies' : 'cópias'} {pt.isCurrent ? (isEn ? '(Current)' : '(Atual)') : ''}
        </span>
        <span className="font-mono-num text-[11px] text-zinc-400">Deck {pt.deckSize}</span>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-slate-300">
          {isNegative
            ? isEn
              ? `Open ≥${target} Brick`
              : `Abrir ≥${target} Brick`
            : isEn
              ? `Open ≥${target}`
              : `Abrir ≥${target}`}
        </span>
        <span className="font-mono-num font-bold text-white">
          {pt.probTargetPct.toFixed(1)}%
        </span>
      </div>

      {isNegative ? (
        <div className="flex items-center justify-between">
          <span className="text-slate-300">
            {isEn ? 'Clean hands (0 Bricks)' : 'Mãos limpas (0 Bricks)'}
          </span>
          <span className="font-mono-num font-bold text-emerald-300">
            {(100 - pt.probTargetPct).toFixed(1)}%
          </span>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <span className="text-slate-300">
              {isEn ? 'Gain from this copy' : 'Ganho desta cópia'}
            </span>
            <span className="font-mono-num font-bold" style={{ color: textColor }}>
              +{pt.marginalGainPct.toFixed(2)}%
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-300">
              {isEn ? `Excess (≥${target + 1})` : `Excesso (≥${target + 1})`}
            </span>
            <span className="font-mono-num font-bold text-slate-200">
              {pt.excessRiskPct.toFixed(1)}%
            </span>
          </div>
        </>
      )}

      <div className="border-t border-white/[0.10] pt-1 flex items-center gap-1.5">
        <span
          className="h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
        />
        <span className="font-semibold text-zinc-100">
          {getZoneLabel(pt.zone, isNegative, isEn)}
        </span>
      </div>
    </div>
  );
};

export const MarginalReturnChart: React.FC<MarginalReturnChartProps> = ({
  deck,
  category,
  handSize,
  turnOrder,
}) => {
  const isEn = useDeckStore((s) => s.locale === 'en');
  const deckSize = getEffectiveDeckSize(deck, turnOrder);
  const currentK = getCategoryEffectiveCount(deck, category, turnOrder);
  const polarity = getCategoryPolarity(category);
  const isNegative = polarity === 'negative';

  const otherDesirableCounts = useMemo(
    () =>
      deck.categories
        .filter((c) => c.id !== category.id && getCategoryPolarity(c) === 'positive')
        .map((c) => getCategoryEffectiveCount(deck, c, turnOrder))
        .filter((k) => k > 0),
    [deck, category.id, turnOrder]
  );

  const analysis = useMemo(
    () =>
      analyzeMarginalReturns(
        deckSize,
        currentK,
        handSize,
        category.target,
        'fixedN',
        otherDesirableCounts,
        polarity
      ),
    [deckSize, currentK, handSize, category.target, otherDesirableCounts, polarity]
  );

  const chartData = analysis.points.map((pt) => ({
    ...pt,
    xLabel: pt.isCurrent ? `${pt.kValue}*` : `${pt.kValue}`,
  }));

  if (deckSize === 0) {
    return (
      <div className="rounded-xl surface-panel p-4 space-y-2">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-200">
          {isNegative
            ? isEn
              ? `Brick Risk — ${category.name}`
              : `Risco de Bricks — ${category.name}`
            : isEn
              ? `Consistency Curve — ${category.name}`
              : `Curva de Consistência — ${category.name}`}
        </h3>
        <div className="rounded-lg border border-dashed border-white/[0.10] py-6 text-center text-xs text-zinc-500">
          {isEn
            ? 'Add cards to the Main Deck to plot the consistency curve.'
            : 'Adicione cartas ao Main Deck para visualizar a curva de consistência.'}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl surface-panel p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-200">
            {isNegative
              ? isEn
                ? `Brick Risk — ${category.name}`
                : `Risco de Bricks — ${category.name}`
              : isEn
                ? `Consistency Curve — ${category.name}`
                : `Curva de Consistência — ${category.name}`}
          </h3>
          <HelpTooltipButton
            title={
              isNegative
                ? isEn
                  ? 'Brick Risk'
                  : 'Risco de Bricks'
                : isEn
                  ? 'How to read the curve'
                  : 'Como ler a curva'
            }
            description={
              isNegative
                ? isEn
                  ? 'Shows the chance of opening unwanted copies in your starting hand:'
                  : 'Mostra a chance de abrir cópias indesejadas na mão inicial:'
                : isEn
                  ? 'Shows how much each extra copy improves your chance of opening this category:'
                  : 'Mostra quanto cada cópia extra aumenta sua chance de abrir esta categoria:'
            }
            bullets={
              isNegative
                ? [
                    {
                      label: isEn ? 'Safe' : 'Seguro',
                      text: isEn
                        ? 'Low risk (≤25%) of drawing a Brick.'
                        : 'Baixo risco (≤25%) de comprar um Brick.',
                      accent: 'emerald',
                    },
                    {
                      label: isEn ? 'Caution' : 'Atenção',
                      text: isEn
                        ? 'Moderate risk (25%–40%); worth monitoring.'
                        : 'Risco moderado (25%–40%); vale ficar atento.',
                      accent: 'amber',
                    },
                    {
                      label: isEn ? 'High Risk' : 'Alto Risco',
                      text: isEn
                        ? 'Above 40% chance of bricking on turn 1.'
                        : 'Acima de 40% de chance de abrir Brick.',
                      accent: 'rose',
                    },
                  ]
                : [
                    {
                      label: isEn ? 'Below Ideal' : 'Abaixo do Ideal',
                      text: isEn
                        ? 'Each new copy brings a large consistency boost.'
                        : 'Cada cópia nova traz alto ganho de consistência.',
                      accent: 'indigo',
                    },
                    {
                      label: 'Ideal',
                      text: isEn
                        ? 'Best balance between opening the card and avoiding dead extras.'
                        : 'Melhor equilíbrio entre abrir a carta e evitar cópias sobrando.',
                      accent: 'emerald',
                    },
                    {
                      label: isEn ? 'Redundancy' : 'Redundância',
                      text: isEn
                        ? 'Extra copies add little value and raise excess risk (≥ k+1).'
                        : 'Novas cópias trazem pouco ganho e aumentam o risco de excesso (≥ k+1).',
                      accent: 'rose',
                    },
                  ]
            }
          />
        </div>
      </div>

      {/* 3 Slim Decision Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-lg surface-recessed p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
            {isNegative
              ? isEn
                ? `Current Risk (${analysis.currentK})`
                : `Risco Atual (${analysis.currentK})`
              : isEn
                ? `Current (${analysis.currentK})`
                : `Atual (${analysis.currentK})`}
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span
              className="font-mono-num text-sm font-extrabold"
              style={{ color: getZoneTextColor(analysis.currentPoint.zone, isNegative) }}
            >
              {getZoneLabel(analysis.currentPoint.zone, isNegative, isEn)}
            </span>
            <span className="font-mono-num text-xs text-zinc-200">
              {isNegative
                ? `${analysis.currentPoint.probTargetPct.toFixed(1)}%`
                : `+${analysis.currentPoint.marginalGainPct.toFixed(1)}%/${isEn ? 'card' : 'carta'}`}
            </span>
          </div>
        </div>

        <div className="rounded-lg surface-recessed p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
            {isNegative
              ? isEn
                ? 'Safe Limit'
                : 'Limite Seguro'
              : isEn
                ? 'Ideal Range'
                : 'Faixa Ideal'}
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-num text-sm font-extrabold text-emerald-400">
              {isNegative
                ? isEn
                  ? `up to ${analysis.sweetSpotK} copies`
                  : `até ${analysis.sweetSpotK} cópias`
                : analysis.idealRange
                  ? isEn
                    ? `${analysis.idealRange[0]} to ${analysis.idealRange[1]} copies`
                    : `${analysis.idealRange[0]} a ${analysis.idealRange[1]} cópias`
                  : isEn
                    ? `up to ${analysis.sweetSpotK} copies`
                    : `até ${analysis.sweetSpotK} cópias`}
            </span>
          </div>
        </div>

        <div className="rounded-lg surface-recessed p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-400">
            {isNegative
              ? isEn
                ? 'Clean Hands (0 Bricks)'
                : 'Mãos Limpas (0 Bricks)'
              : isEn
                ? `Excess (≥${analysis.target + 1})`
                : `Excesso (≥${analysis.target + 1})`}
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span
              className={`font-mono-num text-sm font-extrabold ${
                isNegative ? 'text-emerald-400' : 'text-zinc-100'
              }`}
            >
              {isNegative
                ? `${(100 - analysis.currentPoint.probTargetPct).toFixed(1)}%`
                : `${analysis.currentPoint.excessRiskPct.toFixed(1)}%`}
            </span>
            {analysis.redundancyStartK !== null && (
              <span className="text-[11px] text-zinc-400">
                {isNegative
                  ? isEn
                    ? `High risk at ${analysis.redundancyStartK}+`
                    : `Alto risco em ${analysis.redundancyStartK}+`
                  : isEn
                    ? `Redundant at ${analysis.redundancyStartK}+`
                    : `Redundante em ${analysis.redundancyStartK}+`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Slim Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-400">
        {isNegative ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {isEn ? 'Safe' : 'Seguro'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {isEn ? 'Caution' : 'Atenção'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              {isEn ? 'High Risk' : 'Alto Risco'}
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              {isEn ? 'Below Ideal' : 'Abaixo do Ideal'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Ideal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              {isEn ? 'Redundancy' : 'Redundância'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0 w-4 border-t-2 border-dashed border-slate-300 inline-block" />
              {isEn ? `Excess (≥${analysis.target + 1})` : `Excesso (≥${analysis.target + 1})`}
            </span>
          </>
        )}
      </div>

      {/* Chart */}
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="xLabel"
              tick={{ fill: '#D4D4D8', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              unit="%"
              tick={{ fill: '#A1A1AA', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
              content={
                <MarginalTooltip
                  target={analysis.target}
                  isNegative={isNegative}
                  isEn={isEn}
                />
              }
            />
            <Bar dataKey="probTargetPct" radius={[4, 4, 0, 0]} maxBarSize={32}>
              {chartData.map((pt) => (
                <Cell
                  key={`m-${pt.kValue}`}
                  fill={getZoneColor(pt.zone, isNegative)}
                  fillOpacity={pt.isCurrent ? 1 : 0.55}
                  stroke={pt.isCurrent ? '#F8FAFC' : 'none'}
                  strokeWidth={pt.isCurrent ? 1.5 : 0}
                />
              ))}
            </Bar>
            {!isNegative && (
              <Line
                type="monotone"
                dataKey="excessRiskPct"
                stroke="#CBD5E1"
                strokeWidth={1.75}
                strokeDasharray="4 3"
                dot={{ r: 2.5, fill: '#E2E8F0', strokeWidth: 0 }}
                activeDot={{ r: 4.5, fill: '#FFFFFF' }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
