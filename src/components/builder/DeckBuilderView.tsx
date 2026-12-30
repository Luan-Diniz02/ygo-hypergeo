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
  const selectedCardId = useDeckStore((s) => s.selectedCardId);
  const locale = useDeckStore((s) => s.locale);
  const selectedCardName = useDeckStore((s) =>
    s.selectedCardId ? s.cardCache[s.selectedCardId]?.name : undefined
  );
  const t = useT();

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
          className={`flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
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
          className={`flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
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
          onInspectCard={() => {
            if (window.innerWidth < 1024) {
              setCardModalOpen(true);
            }
          }}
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

      {/* Mobile/Tablet Card Detail & Quick-Tag Modal (< 1024px) */}
      {cardModalOpen && selectedCardId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="card-inspector-modal-title"
          className="fixed inset-0 z-50 flex items-end lg:hidden justify-center bg-black/75 backdrop-blur-xs"
          onClick={() => setCardModalOpen(false)}
        >
          <div
            className="flex max-h-[86vh] w-full flex-col rounded-t-2xl border-t border-white/[0.14] bg-[#121318] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5 shrink-0">
              <span
                id="card-inspector-modal-title"
                className="truncate text-xs font-bold text-zinc-100"
              >
                {selectedCardName ?? t.mobileInspector}
              </span>
              <button
                type="button"
                onClick={() => setCardModalOpen(false)}
                aria-label={locale === 'en' ? 'Close' : 'Fechar'}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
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
