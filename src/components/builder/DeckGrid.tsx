import React, { useMemo, useState } from 'react';
import {
  ArrowDownAZ,
  Paintbrush,
  Redo2,
  Settings2,
  Shuffle,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { BanlistFormat, DeckSection } from '../../types/ygo';
import { CardArtwork } from '../shared/CardArtwork';

interface DeckGridProps {
  onOpenCategoryManager: () => void;
}

interface DragPayload {
  cardId: number;
  section: DeckSection;
}

export const DeckGrid: React.FC<DeckGridProps> = ({ onOpenCategoryManager }) => {
  const {
    decks,
    activeDeckAId,
    cardCache,
    selectedCardId,
    activeBrushCategoryId,
    past,
    future,
    setSelectedCardId,
    setActiveBrushCategoryId,
    toggleCardCategory,
    removeCardFromDeck,
    reorderCardInSection,
    moveCardBetweenSections,
    renameDeck,
    setDeckBanlist,
    sortActiveDeck,
    shuffleActiveDeck,
    clearActiveDeck,
    undo,
    redo,
  } = useDeckStore();

  const [confirmClear, setConfirmClear] = useState(false);
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [dropTargetCard, setDropTargetCard] = useState<{
    section: DeckSection;
    cardId: number;
  } | null>(null);
  const [dropTargetZone, setDropTargetZone] = useState<DeckSection | null>(null);

  const deckA = decks.find((d) => d.id === activeDeckAId);

  const stats = useMemo(() => {
    if (!deckA) {
      return {
        mainTotal: 0,
        mainMonster: 0,
        mainSpell: 0,
        mainTrap: 0,
        extraTotal: 0,
        fusion: 0,
        synchro: 0,
        xyz: 0,
        link: 0,
        sideTotal: 0,
        sideMonster: 0,
        sideSpell: 0,
        sideTrap: 0,
      };
    }

    let mainTotal = 0,
      mainMonster = 0,
      mainSpell = 0,
      mainTrap = 0;
    for (const e of deckA.main) {
      mainTotal += e.count;
      const t = (cardCache[e.cardId]?.type ?? '').toLowerCase();
      if (t.includes('spell')) mainSpell += e.count;
      else if (t.includes('trap')) mainTrap += e.count;
      else mainMonster += e.count;
    }

    let extraTotal = 0,
      fusion = 0,
      synchro = 0,
      xyz = 0,
      link = 0;
    for (const e of deckA.extra) {
      extraTotal += e.count;
      const t = (cardCache[e.cardId]?.type ?? '').toLowerCase();
      if (t.includes('fusion')) fusion += e.count;
      else if (t.includes('synchro')) synchro += e.count;
      else if (t.includes('xyz')) xyz += e.count;
      else if (t.includes('link')) link += e.count;
    }

    let sideTotal = 0,
      sideMonster = 0,
      sideSpell = 0,
      sideTrap = 0;
    for (const e of deckA.side) {
      sideTotal += e.count;
      const t = (cardCache[e.cardId]?.type ?? '').toLowerCase();
      if (t.includes('spell')) sideSpell += e.count;
      else if (t.includes('trap')) sideTrap += e.count;
      else sideMonster += e.count;
    }

    return {
      mainTotal,
      mainMonster,
      mainSpell,
      mainTrap,
      extraTotal,
      fusion,
      synchro,
      xyz,
      link,
      sideTotal,
      sideMonster,
      sideSpell,
      sideTrap,
    };
  }, [deckA, cardCache]);

  if (!deckA) return null;

  const mainTiles = deckA.main.flatMap((entry) =>
    Array.from({ length: entry.count }, (_, idx) => ({
      key: `m-${entry.cardId}-${idx}`,
      cardId: entry.cardId,
      categoryIds: entry.categoryIds,
    }))
  );
  const extraTiles = deckA.extra.flatMap((entry) =>
    Array.from({ length: entry.count }, (_, idx) => ({
      key: `e-${entry.cardId}-${idx}`,
      cardId: entry.cardId,
    }))
  );
  const sideTiles = deckA.side.flatMap((entry) =>
    Array.from({ length: entry.count }, (_, idx) => ({
      key: `s-${entry.cardId}-${idx}`,
      cardId: entry.cardId,
    }))
  );

  // Adaptive columns for Main Deck so 40-60 cards fit comfortably in 4 rows (EDOPro/Dueling Book style)
  const mainCols =
    stats.mainTotal > 48 ? 15 : stats.mainTotal > 44 ? 12 : stats.mainTotal > 40 ? 11 : 10;

  const handleTileClick = (cardId: number, section: DeckSection) => {
    setSelectedCardId(cardId);
    if (section === 'main' && activeBrushCategoryId) {
      toggleCardCategory(cardId, activeBrushCategoryId);
    }
  };

  const handleDragStart = (e: React.DragEvent, cardId: number, section: DeckSection) => {
    setDragging({ cardId, section });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ cardId, section }));
  };

  const handleCardDrop = (
    e: React.DragEvent,
    targetCardId: number,
    targetSection: DeckSection
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) return;
    if (dragging.section === targetSection) {
      reorderCardInSection(targetSection, dragging.cardId, targetCardId);
    } else {
      moveCardBetweenSections(dragging.cardId, dragging.section, targetSection);
    }
    setDragging(null);
    setDropTargetCard(null);
    setDropTargetZone(null);
  };

  const handleZoneDrop = (e: React.DragEvent, targetSection: DeckSection) => {
    e.preventDefault();
    if (!dragging) return;
    if (dragging.section !== targetSection) {
      moveCardBetweenSections(dragging.cardId, dragging.section, targetSection);
    }
    setDragging(null);
    setDropTargetCard(null);
    setDropTargetZone(null);
  };

  const activeBrushCat = deckA.categories.find((c) => c.id === activeBrushCategoryId);

  return (
    <section className="flex h-full flex-col gap-2 overflow-y-auto pr-0.5">
      {/* Compact Single-Strip Deck Toolbar + Category Brush */}
      <div className="rounded-xl border border-slate-800/80 bg-[#111625] px-2.5 py-2 space-y-1.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <input
              type="text"
              aria-label="Nome do Deck"
              value={deckA.name}
              onChange={(e) => renameDeck(deckA.id, e.target.value)}
              className="w-full max-w-[210px] rounded-md border border-slate-800 bg-[#0B0E17] px-2 py-1 text-xs font-bold text-white focus:border-amber-500 focus:outline-none"
            />
            <select
              aria-label="Banlist do Deck"
              value={deckA.banlist}
              onChange={(e) => setDeckBanlist(deckA.id, e.target.value as BanlistFormat)}
              className="rounded-md border border-slate-800 bg-[#0B0E17] px-2 py-1 text-[11px] font-semibold text-amber-300 focus:border-amber-500 focus:outline-none"
            >
              <option value="tcg">TCG</option>
              <option value="ocg">OCG</option>
              <option value="goat">GOAT</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={undo}
              disabled={past.length === 0}
              title="Desfazer (Ctrl+Z)"
              className="rounded-md border border-slate-800 bg-[#0B0E17] p-1 text-slate-300 hover:border-slate-600 hover:text-white disabled:opacity-30"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={redo}
              disabled={future.length === 0}
              title="Refazer (Ctrl+Y)"
              className="rounded-md border border-slate-800 bg-[#0B0E17] p-1 text-slate-300 hover:border-slate-600 hover:text-white disabled:opacity-30"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={sortActiveDeck}
              title="Ordenar cartas (Monstros → Magias → Armadilhas)"
              className="flex items-center gap-1 rounded-md border border-slate-800 bg-[#0B0E17] px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <ArrowDownAZ className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ordenar</span>
            </button>
            <button
              onClick={shuffleActiveDeck}
              title="Embaralhar visualização"
              className="rounded-md border border-slate-800 bg-[#0B0E17] p-1 text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>

            {confirmClear ? (
              <div className="flex items-center gap-1 rounded-md border border-rose-500/50 bg-rose-500/15 px-1.5 py-0.5 text-[11px]">
                <span className="text-rose-200 font-semibold">Limpar?</span>
                <button
                  onClick={() => {
                    clearActiveDeck();
                    setConfirmClear(false);
                  }}
                  className="rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white"
                >
                  Sim
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300"
                >
                  Não
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                title="Limpar todas as cartas do deck"
                className="rounded-md border border-slate-800 bg-[#0B0E17] p-1 text-slate-400 hover:border-rose-500/50 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Brush Row + Manage Categories button */}
        <div className="flex flex-wrap items-center gap-1 border-t border-slate-800/70 pt-1.5">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            <Paintbrush className="h-3 w-3 text-amber-400" />
            Pincel:
          </span>

          {deckA.categories.map((cat) => {
            const active = activeBrushCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveBrushCategoryId(active ? null : cat.id)}
                className={`flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold transition-all ${
                  active
                    ? 'text-white ring-1 ring-white/30'
                    : 'border-slate-800 bg-[#0B0E17] text-slate-400 hover:text-slate-200'
                }`}
                style={
                  active
                    ? { borderColor: cat.color, backgroundColor: `${cat.color}33` }
                    : undefined
                }
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cat.color }} />
                {cat.name}
              </button>
            );
          })}

          {activeBrushCat && (
            <button
              onClick={() => setActiveBrushCategoryId(null)}
              title="Desativar pincel (Esc)"
              className="flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 hover:text-white"
            >
              <X className="h-2.5 w-2.5" />
              Esc
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCategoryManager}
            className="ml-auto flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/20 transition-colors"
          >
            <Settings2 className="h-3 w-3" />
            Gerenciar Categorias
          </button>
        </div>
      </div>

      {/* MAIN DECK (Compact, fits 4 rows cleanly without scroll) */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDropTargetZone('main');
        }}
        onDragLeave={() => setDropTargetZone(null)}
        onDrop={(e) => handleZoneDrop(e, 'main')}
        className={`rounded-xl border bg-[#111625] p-2 transition-colors ${
          dropTargetZone === 'main' && dragging?.section !== 'main'
            ? 'border-amber-400 bg-amber-500/5'
            : 'border-slate-800/80'
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="font-bold uppercase tracking-wider text-white">Main Deck</span>
            <span
              className={`font-mono-num rounded px-1.5 py-0.2 text-[11px] font-bold ${
                stats.mainTotal < 40 || stats.mainTotal > 60
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {stats.mainTotal}
            </span>
          </div>
          <div className="font-mono-num flex items-center gap-2.5 text-[10px] text-slate-400">
            <span>
              Monster <strong className="text-amber-300">{stats.mainMonster}</strong>
            </span>
            <span>
              Spell <strong className="text-emerald-300">{stats.mainSpell}</strong>
            </span>
            <span>
              Trap <strong className="text-pink-300">{stats.mainTrap}</strong>
            </span>
          </div>
        </div>

        {mainTiles.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-800 py-8 text-center text-xs text-slate-500">
            Main Deck vazio. Busque cartas à direita ou importe um link YDKE.
          </div>
        ) : (
          <div
            className="grid gap-1 mx-auto max-w-[780px]"
            style={{ gridTemplateColumns: `repeat(${mainCols}, minmax(0, 1fr))` }}
          >
            {mainTiles.map((tile) => (
              <CardArtwork
                key={tile.key}
                card={cardCache[tile.cardId]}
                cardId={tile.cardId}
                banlist={deckA.banlist}
                categories={deckA.categories}
                assignedCategoryIds={tile.categoryIds}
                selected={selectedCardId === tile.cardId}
                brushActive={Boolean(activeBrushCategoryId)}
                draggableCard
                isDropTarget={
                  dropTargetCard?.section === 'main' && dropTargetCard.cardId === tile.cardId
                }
                onMouseEnter={() => setSelectedCardId(tile.cardId)}
                onClick={() => handleTileClick(tile.cardId, 'main')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removeCardFromDeck(tile.cardId, 'main');
                }}
                onDragStart={(e) => handleDragStart(e, tile.cardId, 'main')}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetCard({ section: 'main', cardId: tile.cardId });
                }}
                onDragLeave={() => setDropTargetCard(null)}
                onDrop={(e) => handleCardDrop(e, tile.cardId, 'main')}
                onDragEnd={() => {
                  setDragging(null);
                  setDropTargetCard(null);
                  setDropTargetZone(null);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* EXTRA DECK (Single compact 15-col row) */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDropTargetZone('extra');
        }}
        onDragLeave={() => setDropTargetZone(null)}
        onDrop={(e) => handleZoneDrop(e, 'extra')}
        className={`rounded-xl border bg-[#111625] p-2 transition-colors ${
          dropTargetZone === 'extra' && dragging?.section !== 'extra'
            ? 'border-purple-400 bg-purple-500/5'
            : 'border-slate-800/80'
        }`}
      >
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="font-bold uppercase tracking-wider text-purple-300">Extra</span>
            <span className="font-mono-num rounded bg-purple-500/20 border border-purple-500/40 px-1.5 text-[10px] font-bold text-purple-200">
              {stats.extraTotal} / 15
            </span>
          </div>
          <div className="font-mono-num flex items-center gap-2.5 text-[10px] text-slate-400">
            <span>
              Fusion <strong className="text-purple-300">{stats.fusion}</strong>
            </span>
            <span>
              Xyz <strong className="text-slate-200">{stats.xyz}</strong>
            </span>
            <span>
              Synchro <strong className="text-white">{stats.synchro}</strong>
            </span>
            <span>
              Link <strong className="text-sky-300">{stats.link}</strong>
            </span>
          </div>
        </div>

        {extraTiles.length === 0 ? (
          <div className="rounded border border-dashed border-slate-800 py-2.5 text-center text-[10px] text-slate-500">
            Extra Deck vazio
          </div>
        ) : (
          <div
            className="grid gap-1 mx-auto max-w-[780px]"
            style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}
          >
            {extraTiles.map((tile) => (
              <CardArtwork
                key={tile.key}
                card={cardCache[tile.cardId]}
                cardId={tile.cardId}
                banlist={deckA.banlist}
                selected={selectedCardId === tile.cardId}
                draggableCard
                isDropTarget={
                  dropTargetCard?.section === 'extra' && dropTargetCard.cardId === tile.cardId
                }
                onMouseEnter={() => setSelectedCardId(tile.cardId)}
                onClick={() => handleTileClick(tile.cardId, 'extra')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removeCardFromDeck(tile.cardId, 'extra');
                }}
                onDragStart={(e) => handleDragStart(e, tile.cardId, 'extra')}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetCard({ section: 'extra', cardId: tile.cardId });
                }}
                onDragLeave={() => setDropTargetCard(null)}
                onDrop={(e) => handleCardDrop(e, tile.cardId, 'extra')}
                onDragEnd={() => {
                  setDragging(null);
                  setDropTargetCard(null);
                  setDropTargetZone(null);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* SIDE DECK (Single compact 15-col row) */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDropTargetZone('side');
        }}
        onDragLeave={() => setDropTargetZone(null)}
        onDrop={(e) => handleZoneDrop(e, 'side')}
        className={`rounded-xl border bg-[#111625] p-2 transition-colors ${
          dropTargetZone === 'side' && dragging?.section !== 'side'
            ? 'border-sky-400 bg-sky-500/5'
            : 'border-slate-800/80'
        }`}
      >
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="font-bold uppercase tracking-wider text-sky-300">Side</span>
            <span className="font-mono-num rounded bg-sky-500/20 border border-sky-500/40 px-1.5 text-[10px] font-bold text-sky-200">
              {stats.sideTotal} / 15
            </span>
          </div>
          <div className="font-mono-num flex items-center gap-2.5 text-[10px] text-slate-400">
            <span>
              Monster <strong className="text-amber-300">{stats.sideMonster}</strong>
            </span>
            <span>
              Spell <strong className="text-emerald-300">{stats.sideSpell}</strong>
            </span>
            <span>
              Trap <strong className="text-pink-300">{stats.sideTrap}</strong>
            </span>
          </div>
        </div>

        {sideTiles.length === 0 ? (
          <div className="rounded border border-dashed border-slate-800 py-2.5 text-center text-[10px] text-slate-500">
            Arraste cartas aqui ou clique em "S" na busca para montar o Side Deck
          </div>
        ) : (
          <div
            className="grid gap-1 mx-auto max-w-[780px]"
            style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}
          >
            {sideTiles.map((tile) => (
              <CardArtwork
                key={tile.key}
                card={cardCache[tile.cardId]}
                cardId={tile.cardId}
                banlist={deckA.banlist}
                selected={selectedCardId === tile.cardId}
                draggableCard
                isDropTarget={
                  dropTargetCard?.section === 'side' && dropTargetCard.cardId === tile.cardId
                }
                onMouseEnter={() => setSelectedCardId(tile.cardId)}
                onClick={() => handleTileClick(tile.cardId, 'side')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removeCardFromDeck(tile.cardId, 'side');
                }}
                onDragStart={(e) => handleDragStart(e, tile.cardId, 'side')}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetCard({ section: 'side', cardId: tile.cardId });
                }}
                onDragLeave={() => setDropTargetCard(null)}
                onDrop={(e) => handleCardDrop(e, tile.cardId, 'side')}
                onDragEnd={() => {
                  setDragging(null);
                  setDropTargetCard(null);
                  setDropTargetZone(null);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <p className="text-center text-[10px] text-slate-500">
        <strong>Arraste</strong> para reordenar ou mover entre Main/Extra ↔ Side ·{' '}
        <strong>Clique direito</strong> remove 1 cópia
      </p>
    </section>
  );
};
