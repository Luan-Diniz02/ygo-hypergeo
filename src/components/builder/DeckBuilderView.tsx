import React from 'react';
import { CardInspector } from './CardInspector';
import { DeckGrid } from './DeckGrid';
import { CardSearchPanel } from './CardSearchPanel';

export const DeckBuilderView: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr_310px] gap-3 h-[calc(100vh-64px)] p-3 overflow-hidden">
      <div className="hidden lg:block h-full overflow-hidden">
        <CardInspector />
      </div>
      <div className="h-full overflow-hidden">
        <DeckGrid />
      </div>
      <div className="h-full overflow-hidden">
        <CardSearchPanel />
      </div>
    </div>
  );
};
