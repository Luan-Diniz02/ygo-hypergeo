import React from 'react';
import { CardInspector } from './CardInspector';
import { DeckGrid } from './DeckGrid';
import { CardSearchPanel } from './CardSearchPanel';

interface DeckBuilderViewProps {
  onOpenCategoryManager: () => void;
}

export const DeckBuilderView: React.FC<DeckBuilderViewProps> = ({ onOpenCategoryManager }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_300px] gap-2.5 h-[calc(100vh-48px)] p-2.5 overflow-hidden">
      <div className="hidden lg:block h-full overflow-hidden">
        <CardInspector />
      </div>
      <div className="h-full overflow-hidden">
        <DeckGrid onOpenCategoryManager={onOpenCategoryManager} />
      </div>
      <div className="h-full overflow-hidden">
        <CardSearchPanel />
      </div>
    </div>
  );
};
