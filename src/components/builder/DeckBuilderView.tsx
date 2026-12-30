import React, { useEffect, useState } from 'react';
import { Layers, Search, X } from 'lucide-react';
import { CardInspector } from './CardInspector';
import { DeckGrid } from './DeckGrid';
import { CardSearchPanel } from './CardSearchPanel';
import { useDeckStore } from '../../store/useDeckStore';
import { useT } from '../../i18n/translations';

interface DeckBuilderViewProps {
  onOpenCategoryManager: () => void;
  onOpenSidePlans: () => void;
}

type MobilePane = 'deck' | 'search';

export const DeckBuilderView: React.FC<DeckBuilderViewProps> = ({
  onOpenCategoryManager,
  onOpenSidePlans,
}) => {
  const [mobilePane, setMobilePane] = useState<MobilePane>('deck');
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const { selectedCardId, cardCache } = useDeckStore();
  const t = useT();
  const selectedCardName = selectedCardId ? cardCache[selectedCardId]?.name : undefined;

  useEffect(() => {
    if (!cardModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCardModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cardModalOpen]);

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-[clamp(215px,17.5vw,265px)_minmax(0,1fr)_clamp(260px,20vw,305px)] gap-2 min-h-[calc(100vh-104px)] md:min-h-[calc(100vh-48px)] lg:h-[calc(100vh-48px)] p-2 lg:overflow-hidden">
      {/* Mobile / Tablet 2-Tab Pane Switcher (< 1024px) */}
      <div className="flex lg:hidden items-center gap-1 rounded-xl surface-panel p-1 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('deck')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
            mobilePane === 'deck'
              ? 'bg-[#1D1F27] text-amber-300 ring-1 ring-amber-500/35'
              : 'text-zinc-400 hover:text-zinc-200'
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
              ? 'bg-[#1D1F27] text-amber-300 ring-1 ring-amber-500/35'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Search className="h-3.5 w-3.5" />
          {t.mobileSearch}
        </button>
      </div>

      {/* Left Column: Desktop Hover Preview Inspector */}
      <div className="hidden lg:block lg:h-full lg:overflow-hidden">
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
          onInspectCard={() => setCardModalOpen(true)}
        />
      </div>

      {/* Right Column: Card Search Panel */}
      <div
        className={`${
          mobilePane === 'search'
            ? 'flex flex-col flex-1 h-[calc(100vh-170px)] md:h-[calc(100vh-116px)]'
            : 'hidden'
        } lg:block lg:h-full lg:overflow-hidden`}
      >
        <CardSearchPanel />
      </div>

      {/* Unified Card Detail & Quick-Tag Modal (Bottom Sheet on Mobile, Centered Modal on Desktop) */}
      {cardModalOpen && selectedCardId && (
        <div
          className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-black/75 backdrop-blur-xs lg:p-4"
          onClick={() => setCardModalOpen(false)}
        >
          <div
            className="flex max-h-[86vh] w-full lg:max-w-lg flex-col rounded-t-2xl lg:rounded-2xl border-t lg:border border-white/[0.14] bg-[#121318] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5 shrink-0">
              <span className="truncate text-xs font-bold text-zinc-100">
                {selectedCardName ?? t.mobileInspector}
              </span>
              <button
                type="button"
                onClick={() => setCardModalOpen(false)}
                aria-label="Fechar"
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2.5">
              <CardInspector />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
