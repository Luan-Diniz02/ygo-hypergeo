import React from 'react';
import { LinkMarkerDirection } from '../../types/ygo';

interface LinkMarkerPickerProps {
  selected: LinkMarkerDirection[];
  onChange: (next: LinkMarkerDirection[]) => void;
}

const GRID_CELLS: Array<{ dir: LinkMarkerDirection | null; arrow: string; label: string }> = [
  { dir: 'Top-Left', arrow: '↖', label: 'Superior Esquerda' },
  { dir: 'Top', arrow: '↑', label: 'Superior' },
  { dir: 'Top-Right', arrow: '↗', label: 'Superior Direita' },
  { dir: 'Left', arrow: '←', label: 'Esquerda' },
  { dir: null, arrow: 'LINK', label: 'Centro' },
  { dir: 'Right', arrow: '→', label: 'Direita' },
  { dir: 'Bottom-Left', arrow: '↙', label: 'Inferior Esquerda' },
  { dir: 'Bottom', arrow: '↓', label: 'Inferior' },
  { dir: 'Bottom-Right', arrow: '↘', label: 'Inferior Direita' },
];

export const LinkMarkerPicker: React.FC<LinkMarkerPickerProps> = ({ selected, onChange }) => {
  const toggle = (dir: LinkMarkerDirection) => {
    if (selected.includes(dir)) {
      onChange(selected.filter((d) => d !== dir));
    } else {
      onChange([...selected, dir]);
    }
  };

  return (
    <div className="rounded-xl border border-white/[0.10] bg-[#121318] p-2.5 shadow-xl">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-sky-300">
          Link Markers
        </span>
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[10px] font-semibold text-zinc-400 hover:text-amber-300 transition-colors"
          >
            Limpar ({selected.length})
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-1 w-32 mx-auto">
        {GRID_CELLS.map((cell, idx) => {
          if (!cell.dir) {
            return (
              <div
                key={idx}
                className="flex h-9 w-9 items-center justify-center rounded bg-[#0A0B0E] text-[9px] font-black tracking-tighter text-zinc-500 border border-white/[0.08]"
              >
                LINK
              </div>
            );
          }
          const active = selected.includes(cell.dir);
          return (
            <button
              key={cell.dir}
              type="button"
              title={cell.label}
              onClick={() => toggle(cell.dir!)}
              className={`flex h-9 w-9 items-center justify-center rounded border text-sm font-bold transition-all ${
                active
                  ? 'border-sky-400/70 bg-sky-400/20 text-sky-200 shadow-[0_0_8px_rgba(56,189,248,0.35)]'
                  : 'border-white/[0.10] bg-[#181A21] text-zinc-400 hover:border-white/[0.20] hover:text-white'
              }`}
            >
              {cell.arrow}
            </button>
          );
        })}
      </div>
    </div>
  );
};
