import React from 'react';
import { BarChart3, Layers, Share2, Shuffle } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { ActiveTab } from '../../types/ygo';
import { DeckManagerPopover } from './DeckManagerPopover';
import { BrandLogo } from '../shared/BrandLogo';
import { useT } from '../../i18n/translations';

interface TopBarProps {
  onOpenYdkeModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenYdkeModal }) => {
  const { activeTab, setActiveTab, locale, setLocale } = useDeckStore();
  const t = useT();

  const tabs: Array<{ id: ActiveTab; label: string; shortLabel: string; icon: React.ReactNode }> = [
    { id: 'builder', label: t.tabBuilder, shortLabel: t.tabBuilderShort, icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'analytics', label: t.tabAnalytics, shortLabel: t.tabAnalytics, icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: 'testhand', label: t.tabTestHand, shortLabel: t.tabTestHandShort, icon: <Shuffle className="h-3.5 w-3.5" /> },
  ];

  return (
    <header className="sticky top-0 z-30 h-12 border-b border-slate-800/80 bg-[#0D111D]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-4">
        {/* Left: Brand + Primary Navigation */}
        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <BrandLogo className="h-7 w-7 shrink-0" />
            <div className="hidden sm:flex items-baseline gap-1 leading-none">
              <span className="text-xs font-black tracking-tight text-amber-400">YGO</span>
              <span className="text-sm font-bold tracking-tight text-white">HyperGeo</span>
            </div>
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
                  className={`flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-amber-500/15 text-amber-300 shadow-inner ring-1 ring-amber-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.icon}
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Locale Toggle + Deck Manager + Share/YDKE */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label="Idioma / Language"
            className="flex items-center rounded-md border border-slate-800 bg-[#090C14] p-0.5 text-[10px] font-bold"
          >
            <button
              type="button"
              onClick={() => setLocale('pt')}
              className={`rounded px-1.5 py-0.5 transition-colors ${
                locale === 'pt'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              PT
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={`rounded px-1.5 py-0.5 transition-colors ${
                locale === 'en'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              EN
            </button>
          </div>

          <DeckManagerPopover />

          <button
            onClick={onOpenYdkeModal}
            title={t.shareExportBtn}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 sm:px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.shareExportBtn}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
