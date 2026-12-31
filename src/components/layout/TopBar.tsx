import React from 'react';
import { BarChart3, HelpCircle, Layers, Share2, Shuffle } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { ActiveTab } from '../../types/ygo';
import { DeckManagerPopover } from './DeckManagerPopover';
import { BrandLogo } from '../shared/BrandLogo';
import { useT } from '../../i18n/translations';

interface TopBarProps {
  onOpenYdkeModal: () => void;
  onOpenQuickGuide: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenYdkeModal, onOpenQuickGuide }) => {
  const activeTab = useDeckStore((s) => s.activeTab);
  const setActiveTab = useDeckStore((s) => s.setActiveTab);
  const locale = useDeckStore((s) => s.locale);
  const setLocale = useDeckStore((s) => s.setLocale);
  const t = useT();

  const tabs: Array<{ id: ActiveTab; label: string; shortLabel: string; icon: React.ReactNode }> = [
    { id: 'builder', label: t.tabBuilder, shortLabel: t.tabBuilderShort, icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'analytics', label: t.tabAnalytics, shortLabel: t.tabAnalytics, icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: 'testhand', label: t.tabTestHand, shortLabel: t.tabTestHand, icon: <Shuffle className="h-3.5 w-3.5" /> },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 h-12 border-b border-white/[0.09] bg-[#0D0E12]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-4">
          {/* Left: Brand + Desktop Navigation */}
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <BrandLogo className="h-7 w-7 shrink-0" />
              <div className="hidden sm:flex items-baseline gap-1 leading-none">
                <span className="text-xs font-black tracking-tight text-amber-400">YGO</span>
                <span className="text-sm font-bold tracking-tight text-zinc-100">HyperGeo</span>
              </div>
            </div>

            <nav
              aria-label="Navegação principal"
              className="hidden md:flex items-center gap-0.5 rounded-lg border border-white/[0.08] bg-[#0A0B0E] p-0.5"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#1B1D24] text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ring-1 ring-amber-500/35'
                        : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Quick Guide + Locale Toggle + Deck Manager + Share */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenQuickGuide}
              title={locale === 'en' ? 'Quick Guide' : 'Guia Rápido'}
              aria-label={locale === 'en' ? 'Quick Guide' : 'Guia Rápido'}
              className="flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-md border border-white/[0.08] bg-[#0A0B0E] text-zinc-400 hover:border-amber-500/40 hover:text-amber-300 transition-colors"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>

            <div
              role="group"
              aria-label="Idioma / Language"
              className="flex items-center rounded-md border border-white/[0.08] bg-[#0A0B0E] p-0.5 text-[10px] font-bold"
            >
              <button
                type="button"
                onClick={() => setLocale('pt')}
                className={`min-h-[30px] sm:min-h-0 rounded px-2 sm:px-1.5 py-0.5 transition-colors ${
                  locale === 'pt'
                    ? 'bg-[#22252E] text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                PT
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`min-h-[30px] sm:min-h-0 rounded px-2 sm:px-1.5 py-0.5 transition-colors ${
                  locale === 'en'
                    ? 'bg-[#22252E] text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                EN
              </button>
            </div>

            <DeckManagerPopover />

            <button
              onClick={onOpenYdkeModal}
              title={t.shareExportBtn}
              aria-label={t.shareExportBtn}
              className="flex min-h-[34px] min-w-[34px] sm:min-h-0 sm:min-w-0 items-center justify-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2 sm:px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 hover:border-amber-500/50 transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.shareExportBtn}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (< md) */}
      <nav
        aria-label="Navegação mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-white/[0.1] bg-[#0D0E12]/95 backdrop-blur-md px-2 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid h-full grid-cols-3 gap-1 py-1.5">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={`mob-${tab.id}`}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-semibold transition-all ${
                  active
                    ? 'bg-[#1B1D24] text-amber-300 ring-1 ring-amber-500/35'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.icon}
                <span className="truncate leading-none">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
