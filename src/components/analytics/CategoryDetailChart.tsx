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

interface CategoryDetailChartProps {
  category: Category;
  statsA: SingleCategoryProbability;
  statsB?: SingleCategoryProbability | null;
  deckAName: string;
  deckBName?: string;
  compareMode: boolean;
}

export const CategoryDetailChart: React.FC<CategoryDetailChartProps> = ({
  category,
  statsA,
  statsB,
  deckAName,
  deckBName,
  compareMode,
}) => {
  const chartData = statsA.distribution.map((pt, idx) => ({
    label: `${pt.copies}c`,
    copies: pt.copies,
    deckA: Number((pt.probability * 100).toFixed(2)),
    deckB:
      compareMode && statsB?.distribution[idx]
        ? Number((statsB.distribution[idx].probability * 100).toFixed(2))
        : undefined,
  }));

  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: category.color }}
          />
          <h3 className="text-sm font-bold text-white">{category.name}</h3>
        </div>
        <div className="font-mono-num text-[11px] text-slate-400">
          N={statsA.N} · n={statsA.n} · K={statsA.K} · k={statsA.target}
        </div>
      </div>

      {/* 4 KPI Cards (matching AetherHub & Prototype) */}
      <div className="mb-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-3">
          <div className="text-[11px] text-slate-400 mb-1">
            Pelo menos {statsA.target}+
          </div>
          <div className="font-mono-num text-xl font-extrabold text-emerald-400">
            {(statsA.atLeastTarget * 100).toFixed(1)}%
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-3">
          <div className="text-[11px] text-slate-400 mb-1">
            Exatamente {statsA.target}
          </div>
          <div className="font-mono-num text-xl font-extrabold text-amber-400">
            {(statsA.exactTarget * 100).toFixed(1)}%
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-3">
          <div className="text-[11px] text-slate-400 mb-1">
            No máximo ≤{statsA.target}
          </div>
          <div className="font-mono-num text-xl font-extrabold text-sky-400">
            {(statsA.atMostTarget * 100).toFixed(1)}%
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0B0E17] p-3">
          <div className="text-[11px] text-slate-400 mb-1">Zero (0 cópias)</div>
          <div className="font-mono-num text-xl font-extrabold text-rose-400">
            {(statsA.zero * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Distribution Bar Chart */}
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="text-slate-400">
          Distribuição (0 a {statsA.n} cópias)
        </span>
        <span className="font-mono-num text-slate-300">
          Média: <strong className="text-white">{statsA.expectedValue.toFixed(2)}c</strong>
          {compareMode && statsB && (
            <span className="ml-2 text-sky-300">
              vs B: {statsB.expectedValue.toFixed(2)}c
            </span>
          )}
        </span>
      </div>

      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#94A3B8', fontSize: 11 }}
              axisLine={{ stroke: '#1E293B' }}
              tickLine={false}
            />
            <YAxis
              unit="%"
              tick={{ fill: '#64748B', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
              contentStyle={{
                backgroundColor: '#0D1220',
                borderColor: '#334155',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value: number, name: string) => [
                `${value.toFixed(1)}%`,
                name === 'deckA' ? deckAName : deckBName ?? 'Deck B',
              ]}
            />
            <Bar dataKey="deckA" radius={[4, 4, 0, 0]} maxBarSize={38}>
              {chartData.map((entry) => (
                <Cell
                  key={`cell-${entry.copies}`}
                  fill={
                    compareMode
                      ? '#F59E0B'
                      : entry.copies >= category.target
                        ? category.color
                        : '#334155'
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
