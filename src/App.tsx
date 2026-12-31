import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useDeckStore } from './store/useDeckStore';
import { TopBar } from './components/layout/TopBar';
import { DeckBuilderView } from './components/builder/DeckBuilderView';
import { YdkeModal } from './components/modals/YdkeModal';
import { CategoryManagerModal } from './components/modals/CategoryManagerModal';
import { SidePlanModal } from './components/modals/SidePlanModal';
import { QuickGuideModal } from './components/modals/QuickGuideModal';
import { ToastContainer } from './components/shared/ToastContainer';
import { decodeSharePayload, extractShareTokenFromHash } from './engine/shareLink';
import { useT } from './i18n/translations';

const AnalyticsView = lazy(() =>
  import('./components/analytics/AnalyticsView').then((m) => ({ default: m.AnalyticsView }))
);

const TestHandView = lazy(() =>
  import('./components/testhand/TestHandView').then((m) => ({ default: m.TestHandView }))
);

const TabFallback: React.FC = () => {
  const t = useT();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2.5 text-zinc-400">
      <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
      <span className="text-xs font-medium">{t.loadingModule}</span>
    </div>
  );
};

export const App: React.FC = () => {
  const initialized = useDeckStore((s) => s.initialized);
  const activeTab = useDeckStore((s) => s.activeTab);
  const locale = useDeckStore((s) => s.locale);
  const initStore = useDeckStore((s) => s.initStore);
  const importSharedDeck = useDeckStore((s) => s.importSharedDeck);
  const pushToast = useDeckStore((s) => s.pushToast);
  const undo = useDeckStore((s) => s.undo);
  const redo = useDeckStore((s) => s.redo);
  const setActiveBrushCategoryId = useDeckStore((s) => s.setActiveBrushCategoryId);
  const setPinnedCardId = useDeckStore((s) => s.setPinnedCardId);

  const t = useT();
  const [ydkeModalOpen, setYdkeModalOpen] = useState(false);
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [sidePlanModalOpen, setSidePlanModalOpen] = useState(false);
  const [quickGuideOpen, setQuickGuideOpen] = useState(false);

  useEffect(() => {
    initStore();
  }, [initStore]);

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'pt-BR';
    document.title =
      locale === 'en'
        ? 'YGO HyperGeo Studio — Deck Builder & Hypergeometric Calculator'
        : 'YGO HyperGeo Studio — Deck Builder & Calculadora Hipergeométrica';
  }, [locale]);

  // Auto-import shared deck link (#share=...) once store is initialized
  useEffect(() => {
    if (!initialized) return;
    const token = extractShareTokenFromHash(window.location.hash);
    if (!token) return;

    // Clear hash immediately so refreshing won't re-import a duplicate
    window.history.replaceState(null, '', window.location.pathname + window.location.search);

    decodeSharePayload(token)
      .then((deck) => importSharedDeck(deck))
      .catch((err) => {
        const isEn = useDeckStore.getState().locale === 'en';
        pushToast(
          'error',
          isEn
            ? `Invalid shared deck link: ${(err as Error).message}`
            : `Link compartilhado inválido: ${(err as Error).message}`
        );
      });
  }, [initialized, importSharedDeck, pushToast]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

      if (e.key === 'Escape') {
        setYdkeModalOpen(false);
        setCatManagerOpen(false);
        setSidePlanModalOpen(false);
        setQuickGuideOpen(false);
        setActiveBrushCategoryId(null);
        setPinnedCardId(null);
        return;
      }

      if (!isEditingText && (e.ctrlKey || e.metaKey)) {
        if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
        } else if (
          e.key.toLowerCase() === 'y' ||
          (e.key.toLowerCase() === 'z' && e.shiftKey)
        ) {
          e.preventDefault();
          redo();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, setActiveBrushCategoryId, setPinnedCardId]);

  if (!initialized) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] text-zinc-300 gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
        <p className="text-xs font-semibold tracking-wide">{t.loadingApp}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      <TopBar
        onOpenYdkeModal={() => setYdkeModalOpen(true)}
        onOpenQuickGuide={() => setQuickGuideOpen(true)}
      />

      <main className="flex-1 pb-14 md:pb-0">
        {activeTab === 'builder' && (
          <DeckBuilderView
            onOpenCategoryManager={() => setCatManagerOpen(true)}
            onOpenSidePlans={() => setSidePlanModalOpen(true)}
          />
        )}
        {activeTab === 'analytics' && (
          <Suspense fallback={<TabFallback />}>
            <AnalyticsView
              onOpenCategoryManager={() => setCatManagerOpen(true)}
              onOpenSidePlans={() => setSidePlanModalOpen(true)}
            />
          </Suspense>
        )}
        {activeTab === 'testhand' && (
          <Suspense fallback={<TabFallback />}>
            <TestHandView onOpenSidePlans={() => setSidePlanModalOpen(true)} />
          </Suspense>
        )}
      </main>

      {activeTab !== 'builder' && (
        <footer className="mb-16 md:mb-0 border-t border-white/[0.08] bg-[#0D0E12] px-4 py-3.5 text-center text-[11px] text-zinc-500">
          YGO HyperGeo Studio · {t.footerDataVia}{' '}
          <a
            href="https://ygoprodeck.com/api-guide/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-400 underline decoration-zinc-700 hover:text-amber-300 transition-colors"
          >
            YGOPRODeck API
          </a>{' '}
          · {t.footerDisclaimer} ·{' '}
          <a
            href="https://github.com/Luan-Diniz02/ygo-hypergeo/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-400 underline decoration-zinc-700 hover:text-amber-300 transition-colors"
          >
            {locale === 'en' ? 'Feedback / Report bug' : 'Feedback / Reportar bug'}
          </a>
        </footer>
      )}

      {ydkeModalOpen && (
        <YdkeModal open={ydkeModalOpen} onClose={() => setYdkeModalOpen(false)} />
      )}
      {catManagerOpen && (
        <CategoryManagerModal open={catManagerOpen} onClose={() => setCatManagerOpen(false)} />
      )}
      {sidePlanModalOpen && (
        <SidePlanModal open={sidePlanModalOpen} onClose={() => setSidePlanModalOpen(false)} />
      )}
      {quickGuideOpen && (
        <QuickGuideModal open={quickGuideOpen} onClose={() => setQuickGuideOpen(false)} />
      )}
      <ToastContainer />
    </div>
  );
};

export default App;
