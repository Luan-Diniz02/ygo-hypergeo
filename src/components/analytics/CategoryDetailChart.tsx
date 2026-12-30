import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Category, SingleCategoryProbability } from '../../types/ygo';
import { useDeckStore } from '../../store/useDeckStore';

interface CategoryDetailChartProps {
  category: Category;
  statsA: SingleCategoryProbability;
  statsB?: SingleCategoryProbability | null;
  deckAName: string;
  deckBName?: string;
  compareMode: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    dataKey: string;
    value: number;
  }>;
  deckAName: string;
  deckBName?: string;
  compareMode: boolean;
  categoryColor: string;
  isEn: boolean;
}

const DistributionTooltip: React.FC<CustomTooltipProps> = ({
  active,
  label,
  payload,
  deckAName,
  deckBName,
  compareMode,
  categoryColor,
  isEn,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  const entryA = payload.find((p) => p.dataKey === 'deckA');
  const entryB = payload.find((p) => p.dataKey === 'deckB');
  const valA = entryA?.value ?? 0;
  const valB = entryB?.value;
  const delta = valB !== undefined ? valB - valA : null;

  return (
    <div className="rounded-lg border border-white/15 bg-[#0B0C10]/95 px-3 py-2 shadow-2xl backdrop-blur-md">
      <div className="mb-1.5 border-b border-white/[0.10] pb-1 text-xs font-bold text-white">
        {isEn
          ? label === '1'
            ? '1 copy in hand'
            : `${label} copies in hand`
          : label === '1'
            ? '1 cópia na mão'
            : `${label} cópias na mão`}
      </div>
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-zinc-200 font-medium">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: compareMode ? '#F59E0B' : categoryColor }}
            />
            {deckAName}
          </span>
          <span className="font-mono-num font-bold text-white">{valA.toFixed(1)}%</span>
        </div>

        {compareMode && valB !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-sky-200 font-medium">
              <span className="h-2 w-2 rounded-full bg-sky-400 shrink-0" />
              {deckBName ?? 'Deck B'}
            </span>
            <span className="font-mono-num font-bold text-sky-300">{valB.toFixed(1)}%</span>
          </div>
        )}

        {delta !== null && (
          <div className="mt-1 border-t border-white/[0.10] pt-1 flex items-center justify-between text-[11px]">
            <span className="text-zinc-300">{isEn ? 'Difference (A → B)' : 'Diferença (A → B)'}</span>
            <span
              className={`font-mono-num font-bold ${
                Math.abs(delta) < 0.5
                  ? 'text-zinc-300'
                  : delta > 0
                    ? 'text-amber-300'
                    : 'text-sky-300'
              }`}
            >
              {delta >= 0 ? '+' : ''}
              {delta.toFixed(1)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const CategoryDetailChart: React.FC<CategoryDetailChartProps> = ({
  category,
  statsA,
  statsB,
  deckAName,
  deckBName,
  compareMode,
}) => {
  const isEn = useDeckStore((s) => s.locale === 'en');
  const chartData = statsA.distribution.map((pt, idx) => ({
    label: `${pt.copies}`,
    copies: pt.copies,
    deckA: Number((pt.probability * 100).toFixed(2)),
    deckB:
      compareMode && statsB?.distribution[idx]
        ? Number((statsB.distribution[idx].probability * 100).toFixed(2))
        : undefined,
  }));

  return (
    <div className="rounded-xl surface-panel p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: category.color }}
          />
          <h3 className="text-sm font-bold text-zinc-100">{category.name}</h3>
        </div>
        <div className="font-mono-num text-[11px] text-zinc-400">
          {isEn
            ? `Deck: ${statsA.N} · Hand: ${statsA.n} · In category: ${statsA.K} · Target: ≥${statsA.target}`
            : `Deck: ${statsA.N} · Mão: ${statsA.n} · Na categoria: ${statsA.K} · Alvo: ≥${statsA.target}`}
        </div>
      </div>

      {/* Compact Single-Row KPI Strip */}
      <div className="mb-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="flex items-center justify-between gap-2 rounded-lg surface-recessed px-2.5 py-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-400 whitespace-nowrap">
            {isEn ? `≥${statsA.target} copies` : `≥${statsA.target} cópias`}
          </span>
          <span className="font-mono-num text-sm font-extrabold text-emerald-400">
            {(statsA.atLeastTarget * 100).toFixed(1)}%
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg surface-recessed px-2.5 py-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-400 whitespace-nowrap">
            {isEn ? `=${statsA.target} exact` : `=${statsA.target} exato`}
          </span>
          <span className="font-mono-num text-sm font-extrabold text-amber-400">
            {(statsA.exactTarget * 100).toFixed(1)}%
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg surface-recessed px-2.5 py-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-400 whitespace-nowrap">
            {isEn ? `≤${statsA.target} max` : `≤${statsA.target} máx.`}
          </span>
          <span className="font-mono-num text-sm font-extrabold text-sky-400">
            {(statsA.atMostTarget * 100).toFixed(1)}%
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg surface-recessed px-2.5 py-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-400 whitespace-nowrap">
            {isEn ? '0 copies' : '0 cópias'}
          </span>
          <span className="font-mono-num text-sm font-extrabold text-rose-400">
            {(statsA.zero * 100).toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Distribution Bar Chart */}
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="text-zinc-400 font-medium">
          {isEn ? `Distribution (0 to ${statsA.n} copies)` : `Distribuição (0 a ${statsA.n} cópias)`}
        </span>
        <span className="font-mono-num text-zinc-300">
          {isEn ? 'Avg:' : 'Média:'}{' '}
          <strong className="text-zinc-100">{statsA.expectedValue.toFixed(2)}</strong>
          {compareMode && statsB && (
            <span className="ml-2 text-sky-300">
              vs B: {statsB.expectedValue.toFixed(2)}
            </span>
          )}
        </span>
      </div>

      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#D4D4D8', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
              tickLine={false}
            />
            <YAxis
              unit="%"
              tick={{ fill: '#A1A1AA', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
              content={
                <DistributionTooltip
                  deckAName={deckAName}
                  deckBName={deckBName}
                  compareMode={compareMode}
                  categoryColor={category.color}
                  isEn={isEn}
                />
              }
            />
            <Bar
              dataKey="deckA"
              fill={compareMode ? '#F59E0B' : category.color}
              radius={[4, 4, 0, 0]}
              maxBarSize={38}
            >
              {chartData.map((entry) => (
                <Cell
                  key={`cell-${entry.copies}`}
                  fill={
                    compareMode
                      ? '#F59E0B'
                      : entry.copies >= category.target
                        ? category.color
                        : '#3F3F46'
                  }
                />
              ))}
            </Bar>
            {compareMode && statsB && (
              <Bar dataKey="deckB" fill="#38BDF8" radius={[4, 4, 0, 0]} maxBarSize={38} />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
