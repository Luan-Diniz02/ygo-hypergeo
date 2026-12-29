import React, { useMemo, useState } from 'react';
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
import { HelpCircle } from 'lucide-react';
import { Category, DeckList, TurnContext, getCategoryPolarity } from '../../types/ygo';
import {
  MarginalMode,
  MarginalReturnPoint,
  analyzeMarginalReturns,
} from '../../engine/impactAnalysis';
import { getCategoryEffectiveCount } from './CategorySidebar';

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

function getZoneLabel(zone: MarginalReturnPoint['zone'], isNegative: boolean): string {
  if (isNegative) {
    if (zone === 'high_gain') return 'Seguro';
    if (zone === 'sweet_spot') return 'Atenção';
    return 'Alto Risco';
  }
  if (zone === 'high_gain') return 'Abaixo do Ideal';
  if (zone === 'sweet_spot') return 'Ideal';
  return 'Redundância';
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: MarginalReturnPoint }>;
  target: number;
  mode: MarginalMode;
  isNegative: boolean;
}

const MarginalTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  target,
  mode,
  isNegative,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const dotColor = getZoneColor(pt.zone, isNegative);
  const textColor = getZoneTextColor(pt.zone, isNegative);

  return (
    <div className="rounded-lg border border-slate-600 bg-[#0F172A]/95 px-3 py-2.5 shadow-2xl backdrop-blur-md text-xs space-y-1.5 min-w-[205px]">
      <div className="flex items-center justify-between border-b border-slate-700/80 pb-1">
        <span className="font-bold text-white">
          K = {pt.kValue} {pt.isCurrent ? '(Atual)' : ''}
        </span>
        <span className="font-mono-num text-[11px] text-slate-300">Deck {pt.deckSize}</span>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-slate-300">
          {isNegative ? `Abrir ≥${target} Brick` : `Abrir ≥${target}`}
        </span>
        <span className="font-mono-num font-bold text-white">
          {pt.probTargetPct.toFixed(1)}%
        </span>
      </div>

      {isNegative ? (
        <div className="flex items-center justify-between">
          <span className="text-slate-300">Mãos limpas (0 Bricks)</span>
          <span className="font-mono-num font-bold text-emerald-300">
            {(100 - pt.probTargetPct).toFixed(1)}%
          </span>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Ganho desta cópia</span>
            <span className="font-mono-num font-bold" style={{ color: textColor }}>
              +{pt.marginalGainPct.toFixed(2)}%
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Excesso (≥{target + 1})</span>
            <span className="font-mono-num font-bold text-slate-200">
              {pt.excessRiskPct.toFixed(1)}%
            </span>
          </div>
        </>
      )}

      {mode === 'growN' && pt.avgDilutionPct !== 0 && (
        <div className="flex items-center justify-between">
          <span className="text-slate-300">Diluição (outras)</span>
          <span
            className={`font-mono-num font-bold ${
              pt.avgDilutionPct < 0 ? 'text-rose-300' : 'text-emerald-300'
            }`}
          >
            {pt.avgDilutionPct >= 0 ? '+' : ''}
            {pt.avgDilutionPct.toFixed(2)}%
          </span>
        </div>
      )}

      <div className="border-t border-slate-700/80 pt-1 flex items-center gap-1.5">
        <span
          className="h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
        />
        <span className="font-semibold text-slate-100">
          {getZoneLabel(pt.zone, isNegative)}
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
  const [mode, setMode] = useState<MarginalMode>('fixedN');

  const deckSize = deck.main.length;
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
        mode,
        otherDesirableCounts,
        polarity
      ),
    [deckSize, currentK, handSize, category.target, mode, otherDesirableCounts, polarity]
  );

  const chartData = analysis.points.map((pt) => ({
    ...pt,
    xLabel: pt.isCurrent ? `${pt.kValue}*` : `${pt.kValue}`,
  }));

  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
            {isNegative
              ? `Risco de Bricks — ${category.name}`
              : `Curva de Consistência — ${category.name}`}
          </h3>
          <span
            title={
              isNegative
                ? 'Quanto menor o número de Bricks, melhor. Seguro: ≤25% · Atenção: 25%–40% · Alto Risco: >40%.'
                : 'Avalia o ganho de cada cópia extra. Abaixo do Ideal: ≥3.5%/carta · Ideal: 1.75%–3.5%/carta (12–15 cópias em 40 cartas) · Redundância: <1.75%/carta.'
            }
            className="cursor-help text-slate-400 hover:text-amber-300"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </span>
        </div>

        <div className="flex items-center rounded-lg border border-slate-800 bg-[#0B0E17] p-0.5">
          <button
            type="button"
            onClick={() => setMode('fixedN')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              mode === 'fixedN'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Manter N fixo
          </button>
          <button
            type="button"
            onClick={() => setMode('growN')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              mode === 'growN'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Aumentar o deck (+N)
          </button>
        </div>
      </div>

      {/* 3 Slim Decision Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-2.5">
          <div className="text-[11px] text-slate-300">
            {isNegative ? `Risco Atual (K=${analysis.currentK})` : `Atual (K=${analysis.currentK})`}
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span
              className="font-mono-num text-sm font-extrabold"
              style={{ color: getZoneTextColor(analysis.currentPoint.zone, isNegative) }}
            >
              {getZoneLabel(analysis.currentPoint.zone, isNegative)}
            </span>
            <span className="font-mono-num text-xs text-slate-200">
              {isNegative
                ? `${analysis.currentPoint.probTargetPct.toFixed(1)}%`
                : `+${analysis.currentPoint.marginalGainPct.toFixed(1)}%/carta`}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-2.5">
          <div className="text-[11px] text-slate-300">
            {isNegative ? 'Limite Seguro' : 'Faixa Ideal'}
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-num text-sm font-extrabold text-emerald-400">
              {isNegative
                ? `até ${analysis.sweetSpotK} cópias`
                : analysis.idealRange
                  ? `${analysis.idealRange[0]} a ${analysis.idealRange[1]} cópias`
                  : `até ${analysis.sweetSpotK} cópias`}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-2.5">
          <div className="text-[11px] text-slate-300">
            {isNegative ? 'Mãos Limpas (0 Bricks)' : `Excesso (≥${analysis.target + 1})`}
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span
              className={`font-mono-num text-sm font-extrabold ${
                isNegative ? 'text-emerald-400' : 'text-slate-100'
              }`}
            >
              {isNegative
                ? `${(100 - analysis.currentPoint.probTargetPct).toFixed(1)}%`
                : `${analysis.currentPoint.excessRiskPct.toFixed(1)}%`}
            </span>
            {analysis.redundancyStartK !== null && (
              <span className="text-[11px] text-slate-400">
                {isNegative
                  ? `Alto risco em ${analysis.redundancyStartK}+`
                  : `Redundante em ${analysis.redundancyStartK}+`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Slim Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
        {isNegative ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Seguro
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Atenção
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Alto Risco
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              Abaixo do Ideal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Ideal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Redundância
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0 w-4 border-t-2 border-dashed border-slate-300 inline-block" />
              Excesso (≥{analysis.target + 1})
            </span>
          </>
        )}
      </div>

      {/* Chart */}
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
            <XAxis
              dataKey="xLabel"
              tick={{ fill: '#CBD5E1', fontSize: 11 }}
              axisLine={{ stroke: '#334155' }}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              unit="%"
              tick={{ fill: '#94A3B8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
              content={
                <MarginalTooltip
                  target={analysis.target}
                  mode={mode}
                  isNegative={isNegative}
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
