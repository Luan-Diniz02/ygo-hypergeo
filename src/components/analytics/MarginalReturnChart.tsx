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
import { Category, DeckList, getCategoryPolarity } from '../../types/ygo';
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
}

const ZONE_COLOR: Record<MarginalReturnPoint['zone'], string> = {
  high_gain: '#10B981', // Emerald (High Gain)
  sweet_spot: '#F59E0B', // Amber (Sweet Spot)
  redundant: '#F43F5E', // Rose (Redundant / Saturated)
};

const ZONE_LABEL: Record<MarginalReturnPoint['zone'], string> = {
  high_gain: 'Alto Ganho',
  sweet_spot: 'Ponto Ótimo (Sweet Spot)',
  redundant: 'Redundância / Saturação',
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: MarginalReturnPoint }>;
  target: number;
  mode: MarginalMode;
}

const MarginalTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  target,
  mode,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;

  return (
    <div className="rounded-lg border border-slate-600 bg-[#0F172A]/95 px-3 py-2.5 shadow-2xl backdrop-blur-md text-xs space-y-1.5 min-w-[215px]">
      <div className="flex items-center justify-between border-b border-slate-700/80 pb-1">
        <span className="font-bold text-white">
          K = {pt.kValue} cópias {pt.isCurrent ? '(Atual)' : ''}
        </span>
        <span className="font-mono-num text-[11px] text-slate-300">Deck {pt.deckSize}c</span>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-slate-300">Chance de abrir ≥{target}</span>
        <span className="font-mono-num font-bold text-white">
          {pt.probTargetPct.toFixed(1)}%
        </span>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-slate-300">Ganho desta cópia (+1)</span>
        <span
          className="font-mono-num font-bold"
          style={{ color: ZONE_COLOR[pt.zone] }}
        >
          +{pt.marginalGainPct.toFixed(2)}%
        </span>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-slate-300">Risco de excesso (≥{target + 1})</span>
        <span className="font-mono-num font-bold text-sky-300">
          {pt.excessRiskPct.toFixed(1)}%
        </span>
      </div>

      {mode === 'growN' && pt.avgDilutionPct !== 0 && (
        <div className="flex items-center justify-between">
          <span className="text-slate-300">Diluição média (outras)</span>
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
          style={{ backgroundColor: ZONE_COLOR[pt.zone] }}
        />
        <span className="font-semibold text-slate-100">{ZONE_LABEL[pt.zone]}</span>
      </div>
    </div>
  );
};

export const MarginalReturnChart: React.FC<MarginalReturnChartProps> = ({
  deck,
  category,
  handSize,
}) => {
  const [mode, setMode] = useState<MarginalMode>('fixedN');

  const deckSize = deck.main.length;
  const currentK = getCategoryEffectiveCount(deck, category);

  const otherDesirableCounts = useMemo(
    () =>
      deck.categories
        .filter((c) => c.id !== category.id && getCategoryPolarity(c) === 'positive')
        .map((c) => getCategoryEffectiveCount(deck, c))
        .filter((k) => k > 0),
    [deck, category.id]
  );

  const analysis = useMemo(
    () =>
      analyzeMarginalReturns(
        deckSize,
        currentK,
        handSize,
        category.target,
        mode,
        otherDesirableCounts
      ),
    [deckSize, currentK, handSize, category.target, mode, otherDesirableCounts]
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
            Retorno Marginal & Ponto de Redundância — {category.name}
          </h3>
          <span
            title="Mostra o ganho de cada cópia extra adicionada vs o risco de abrir cópias excedentes na mão. Verde: Alto ganho (≥2.5%/carta) · Âmbar: Sweet Spot (1%–2.5%) · Vermelho: Redundância (<1%/carta ou ≥42% de chance de excesso)."
            className="cursor-help text-slate-400 hover:text-amber-300"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </span>
        </div>

        {/* Mode Toggle: Fixed N vs Grow Deck (+N) */}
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
            Manter N fixo (Troca)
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

      {/* 3 Actionable Decision Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-2.5">
          <div className="text-[11px] text-slate-300">Posição Atual (K = {analysis.currentK})</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span
              className="font-mono-num text-sm font-extrabold"
              style={{ color: ZONE_COLOR[analysis.currentPoint.zone] }}
            >
              {ZONE_LABEL[analysis.currentPoint.zone]}
            </span>
            <span className="font-mono-num text-xs text-slate-200">
              +{analysis.currentPoint.marginalGainPct.toFixed(1)}%/c
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-2.5">
          <div className="text-[11px] text-slate-300">Sweet Spot Sugerido</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-num text-sm font-extrabold text-amber-300">
              até {analysis.sweetSpotK} cópias
            </span>
            <span className="text-[11px] text-slate-400">melhor custo-benefício</span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-2.5">
          <div className="text-[11px] text-slate-300">
            Risco de Excesso (≥{analysis.target + 1} na mão)
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono-num text-sm font-extrabold text-sky-300">
              {analysis.currentPoint.excessRiskPct.toFixed(1)}%
            </span>
            <span className="text-[11px] text-slate-400">
              {analysis.redundancyStartK !== null
                ? `Satura em K=${analysis.redundancyStartK}`
                : 'Sem saturação'}
            </span>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
          Alto Ganho (≥2.5%/c)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
          Sweet Spot (1%–2.5%/c)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
          Redundância (&lt;1%/c ou excesso ≥42%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-sky-400 inline-block" />
          Linha: Risco de Excesso (≥{analysis.target + 1})
        </span>
      </div>

      {/* Composed Chart */}
      <div className="h-52 w-full">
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
              content={<MarginalTooltip target={analysis.target} mode={mode} />}
            />
            <Bar dataKey="probTargetPct" radius={[4, 4, 0, 0]} maxBarSize={32}>
              {chartData.map((pt) => (
                <Cell
                  key={`m-${pt.kValue}`}
                  fill={ZONE_COLOR[pt.zone]}
                  fillOpacity={pt.isCurrent ? 1 : 0.72}
                  stroke={pt.isCurrent ? '#FFFFFF' : 'none'}
                  strokeWidth={pt.isCurrent ? 2 : 0}
                />
              ))}
            </Bar>
            <Line
              type="monotone"
              dataKey="excessRiskPct"
              stroke="#38BDF8"
              strokeWidth={2}
              dot={{ r: 3, fill: '#38BDF8', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#7DD3FC' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
