import React from 'react';
import { BarChart3, Layers, Shuffle, Upload } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { ActiveTab } from '../../types/ygo';
import { DeckManagerPopover } from './DeckManagerPopover';

interface TopBarProps {
  onOpenYdkeModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenYdkeModal }) => {
  const { activeTab, setActiveTab } = useDeckStore();

  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    { id: 'builder', label: 'Deck Builder', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'analytics', label: 'Análise', icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: 'testhand', label: 'Mão Teste', icon: <Shuffle className="h-3.5 w-3.5" /> },
  ];

  return (
    <header className="sticky top-0 z-30 h-12 border-b border-slate-800/80 bg-[#0D111D]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full items-center justify-between gap-3 px-4">
        {/* Left: Brand + Primary Navigation */}
        <div className="flex items-center gap-4">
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
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-all ${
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

        {/* Right: Active Deck Manager Popover + YDKE Import/Export */}
        <div className="flex items-center gap-2">
          <DeckManagerPopover />

          <button
            onClick={onOpenYdkeModal}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>YDKE / .ydk</span>
          </button>
        </div>
      </div>
    </header>
  );
};
