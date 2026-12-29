import React, { useState } from 'react';
import { Info, Layers, Search } from 'lucide-react';
import { CardInspector } from './CardInspector';
import { DeckGrid } from './DeckGrid';
import { CardSearchPanel } from './CardSearchPanel';
import { useDeckStore } from '../../store/useDeckStore';
import { useT } from '../../i18n/translations';

interface DeckBuilderViewProps {
  onOpenCategoryManager: () => void;
  onOpenSidePlans: () => void;
}

type MobilePane = 'deck' | 'search' | 'inspector';

export const DeckBuilderView: React.FC<DeckBuilderViewProps> = ({
  onOpenCategoryManager,
  onOpenSidePlans,
}) => {
  const [mobilePane, setMobilePane] = useState<MobilePane>('deck');
  const { selectedCardId, cardCache } = useDeckStore();
  const t = useT();
  const selectedCardName = selectedCardId ? cardCache[selectedCardId]?.name : undefined;

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-[clamp(215px,17.5vw,265px)_minmax(0,1fr)_clamp(260px,20vw,305px)] gap-2 min-h-[calc(100vh-48px)] lg:h-[calc(100vh-48px)] p-2 lg:overflow-hidden">
      {/* Mobile / Tablet Pane Switcher (< 1024px) */}
      <div className="flex lg:hidden items-center gap-1 rounded-xl border border-slate-800/80 bg-[#111625] p-1 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('deck')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            mobilePane === 'deck'
              ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          {t.mobileDeck}
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('search')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            mobilePane === 'search'
              ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Search className="h-3.5 w-3.5" />
          {t.mobileSearch}
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('inspector')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors truncate ${
            mobilePane === 'inspector'
              ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          title={selectedCardName ?? t.mobileInspector}
        >
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{selectedCardName ? t.mobileCard : t.mobileInspector}</span>
        </button>
      </div>

      {/* Left Column: Card Inspector */}
      <div
        className={`${
          mobilePane === 'inspector' ? 'block' : 'hidden'
        } lg:block lg:h-full lg:overflow-hidden`}
      >
        <CardInspector />
      </div>

      {/* Center Column: Adaptive Dueling-Book-style Deck Grid */}
      <div
        className={`${
          mobilePane === 'deck' ? 'flex flex-col flex-1' : 'hidden'
        } lg:block lg:h-full lg:overflow-hidden min-w-0`}
      >
        <DeckGrid
          onOpenCategoryManager={onOpenCategoryManager}
          onOpenSidePlans={onOpenSidePlans}
        />
      </div>

      {/* Right Column: Card Search Panel */}
      <div
        className={`${
          mobilePane === 'search' ? 'flex flex-col flex-1 h-[calc(100vh-116px)]' : 'hidden'
        } lg:block lg:h-full lg:overflow-hidden`}
      >
        <CardSearchPanel />
      </div>
    </div>
  );
};
