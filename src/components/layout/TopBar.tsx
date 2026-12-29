import React from 'react';
import {
  BarChart3,
  Copy,
  GitCompare,
  Layers,
  Plus,
  Shuffle,
  Upload,
} from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { ActiveTab } from '../../types/ygo';
import { flattenEntries } from '../../engine/ydke';

interface TopBarProps {
  onOpenYdkeModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenYdkeModal }) => {
  const {
    decks,
    activeDeckAId,
    activeDeckBId,
    compareMode,
    handSize,
    activeTab,
    setActiveDeckA,
    setActiveDeckB,
    setCompareMode,
    setHandSize,
    setActiveTab,
    cloneAToB,
    createNewDeck,
  } = useDeckStore();

  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    { id: 'builder', label: 'Deck Builder', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'analytics', label: 'Análise & Comparação', icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: 'testhand', label: 'Mão Teste', icon: <Shuffle className="h-3.5 w-3.5" /> },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0D111D]/95 backdrop-blur-md">
      <div className="mx-auto flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 px-3 py-2">
        {/* Brand + Navigation Tabs */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded bg-amber-500 px-1.5 py-0.5 text-xs font-black tracking-tight text-slate-950">
              YGO
            </span>
            <span className="text-sm font-bold tracking-tight text-white">HyperGeo</span>
          </div>

          <nav
            aria-label="Navegação principal"
            className="flex items-center rounded-lg border border-slate-800 bg-[#090C14] p-0.5"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-amber-500/15 text-amber-300 shadow-inner ring-1 ring-amber-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Deck A / Deck B Switcher & Clone */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#131826] px-2 py-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" title="Deck A (Ativo)" />
            <select
              aria-label="Selecionar Deck A"
              value={activeDeckAId}
              onChange={(e) => setActiveDeckA(e.target.value)}
              className="max-w-[165px] bg-transparent text-xs font-semibold text-slate-100 focus:outline-none cursor-pointer"
            >
              {decks.map((d) => (
                <option key={d.id} value={d.id} className="bg-[#131826] text-slate-100">
                  {d.name} ({flattenEntries(d.main).length}c)
                </option>
              ))}
            </select>
            <button
              onClick={() => createNewDeck()}
              title="Criar novo deck vazio"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-amber-300 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {compareMode && (
            <div className="flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-[#101A2C] px-2 py-1">
              <span className="h-2 w-2 rounded-full bg-sky-400" title="Deck B (Comparação)" />
              <select
                aria-label="Selecionar Deck B"
                value={activeDeckBId}
                onChange={(e) => setActiveDeckB(e.target.value)}
                className="max-w-[165px] bg-transparent text-xs font-semibold text-sky-100 focus:outline-none cursor-pointer"
              >
                {decks.map((d) => (
                  <option key={d.id} value={d.id} className="bg-[#131826] text-slate-100">
                    {d.name} ({flattenEntries(d.main).length}c)
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={cloneAToB}
            title="Clonar Deck A como novo Deck B para testar alterações lado a lado"
            className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#131826] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white transition-colors"
          >
            <Copy className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Clonar A→B</span>
          </button>

          <button
            onClick={() => setCompareMode(!compareMode)}
            title="Ativar ou desativar comparação lado a lado entre Deck A e Deck B"
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              compareMode
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                : 'border-slate-700/80 bg-[#131826] text-slate-400 hover:text-slate-200'
            }`}
          >
            <GitCompare className="h-3.5 w-3.5" />
            <span>Comparar: {compareMode ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Hand Size Controls + YDKE Import/Export */}
        <div className="flex items-center gap-2">
          <div
            className="flex items-center rounded-lg border border-slate-800 bg-[#090C14] p-0.5"
            title="Tamanho da mão inicial (n)"
          >
            <button
              onClick={() => setHandSize(5)}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                handSize === 5
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1º (5c)
            </button>
            <button
              onClick={() => setHandSize(6)}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                handSize === 6
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              2º (6c)
            </button>
            <input
              type="number"
              min={1}
              max={20}
              aria-label="Tamanho customizado da mão"
              value={handSize}
              onChange={(e) => setHandSize(Number(e.target.value) || 5)}
              className="font-mono-num w-11 bg-transparent px-1.5 py-1 text-center text-xs font-bold text-slate-100 focus:outline-none"
            />
          </div>

          <button
            onClick={onOpenYdkeModal}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>YDKE / .ydk</span>
          </button>
        </div>
      </div>
    </header>
  );
};
