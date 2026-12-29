import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useDeckStore } from './store/useDeckStore';
import { TopBar } from './components/layout/TopBar';
import { DeckBuilderView } from './components/builder/DeckBuilderView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { TestHandView } from './components/testhand/TestHandView';
import { YdkeModal } from './components/modals/YdkeModal';
import { CategoryManagerModal } from './components/modals/CategoryManagerModal';
import { ToastContainer } from './components/shared/ToastContainer';

export const App: React.FC = () => {
  const {
    initialized,
    activeTab,
    initStore,
    undo,
    redo,
    setActiveBrushCategoryId,
  } = useDeckStore();

  const [ydkeModalOpen, setYdkeModalOpen] = useState(false);
  const [catManagerOpen, setCatManagerOpen] = useState(false);

  useEffect(() => {
    initStore();
  }, [initStore]);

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
        setActiveBrushCategoryId(null);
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
  }, [undo, redo, setActiveBrushCategoryId]);

  if (!initialized) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0E17] text-slate-300 gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
        <p className="text-xs font-semibold tracking-wide">
          Carregando YGO HyperGeo Studio...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0E17] text-slate-100 flex flex-col">
      <TopBar onOpenYdkeModal={() => setYdkeModalOpen(true)} />

      <main className="flex-1">
        {activeTab === 'builder' && (
          <DeckBuilderView onOpenCategoryManager={() => setCatManagerOpen(true)} />
        )}
        {activeTab === 'analytics' && (
          <AnalyticsView onOpenCategoryManager={() => setCatManagerOpen(true)} />
        )}
        {activeTab === 'testhand' && <TestHandView />}
      </main>

      <YdkeModal open={ydkeModalOpen} onClose={() => setYdkeModalOpen(false)} />
      <CategoryManagerModal open={catManagerOpen} onClose={() => setCatManagerOpen(false)} />
      <ToastContainer />
    </div>
  );
};

export default App;
