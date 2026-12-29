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
  section: DeckSection;
  index: number;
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
    removeCardAtIndex,
    reorderSlotInSection,
    moveSlotBetweenSections,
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
  const [dropTargetSlot, setDropTargetSlot] = useState<DragPayload | null>(null);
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

    let mainMonster = 0,
      mainSpell = 0,
      mainTrap = 0;
    for (const id of deckA.main) {
      const t = (cardCache[id]?.type ?? '').toLowerCase();
      if (t.includes('spell')) mainSpell++;
      else if (t.includes('trap')) mainTrap++;
      else mainMonster++;
    }

    let fusion = 0,
      synchro = 0,
      xyz = 0,
      link = 0;
    for (const id of deckA.extra) {
      const t = (cardCache[id]?.type ?? '').toLowerCase();
      if (t.includes('fusion')) fusion++;
      else if (t.includes('synchro')) synchro++;
      else if (t.includes('xyz')) xyz++;
      else if (t.includes('link')) link++;
    }

    let sideMonster = 0,
      sideSpell = 0,
      sideTrap = 0;
    for (const id of deckA.side) {
      const t = (cardCache[id]?.type ?? '').toLowerCase();
      if (t.includes('spell')) sideSpell++;
      else if (t.includes('trap')) sideTrap++;
      else sideMonster++;
    }

    return {
      mainTotal: deckA.main.length,
      mainMonster,
      mainSpell,
      mainTrap,
      extraTotal: deckA.extra.length,
      fusion,
      synchro,
      xyz,
      link,
      sideTotal: deckA.side.length,
      sideMonster,
      sideSpell,
      sideTrap,
    };
  }, [deckA, cardCache]);

  if (!deckA) return null;

  const handleTileClick = (cardId: number, section: DeckSection) => {
    setSelectedCardId(cardId);
    if (section === 'main' && activeBrushCategoryId) {
      toggleCardCategory(cardId, activeBrushCategoryId);
    }
  };

  const handleDragStart = (e: React.DragEvent, section: DeckSection, index: number) => {
    setDragging({ section, index });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ section, index }));
  };

  const handleSlotDrop = (
    e: React.DragEvent,
    targetSection: DeckSection,
    targetIndex: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) return;
    if (dragging.section === targetSection) {
      reorderSlotInSection(targetSection, dragging.index, targetIndex);
    } else {
      moveSlotBetweenSections(dragging.section, dragging.index, targetSection, targetIndex);
    }
    setDragging(null);
    setDropTargetSlot(null);
    setDropTargetZone(null);
  };

  const handleZoneDrop = (e: React.DragEvent, targetSection: DeckSection) => {
    e.preventDefault();
    if (!dragging) return;
    if (dragging.section !== targetSection) {
      moveSlotBetweenSections(dragging.section, dragging.index, targetSection);
    }
    setDragging(null);
    setDropTargetSlot(null);
    setDropTargetZone(null);
  };

  const clearDragState = () => {
    setDragging(null);
    setDropTargetSlot(null);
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

      {/* MAIN DECK — Fixed 10 cards per row (Dueling Book style) */}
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
              className={`font-mono-num rounded px-1.5 text-[11px] font-bold ${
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

        {deckA.main.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-800 py-8 text-center text-xs text-slate-500">
            Main Deck vazio. Busque cartas à direita ou importe um link YDKE.
          </div>
        ) : (
          <div
            className="grid gap-1 mx-auto max-w-[680px]"
            style={{ gridTemplateColumns: 'repeat(10, minmax(0, 1fr))' }}
          >
            {deckA.main.map((cardId, idx) => (
              <CardArtwork
                key={`m-${idx}-${cardId}`}
                card={cardCache[cardId]}
                cardId={cardId}
                banlist={deckA.banlist}
                categories={deckA.categories}
                assignedCategoryIds={deckA.cardCategories[cardId] ?? []}
                selected={selectedCardId === cardId}
                brushActive={Boolean(activeBrushCategoryId)}
                draggableCard
                isDropTarget={
                  dropTargetSlot?.section === 'main' && dropTargetSlot.index === idx
                }
                onMouseEnter={() => setSelectedCardId(cardId)}
                onClick={() => handleTileClick(cardId, 'main')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removeCardAtIndex('main', idx);
                }}
                onDragStart={(e) => handleDragStart(e, 'main', idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetSlot({ section: 'main', index: idx });
                }}
                onDragLeave={() => setDropTargetSlot(null)}
                onDrop={(e) => handleSlotDrop(e, 'main', idx)}
                onDragEnd={clearDragState}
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

        {deckA.extra.length === 0 ? (
          <div className="rounded border border-dashed border-slate-800 py-2.5 text-center text-[10px] text-slate-500">
            Extra Deck vazio
          </div>
        ) : (
          <div
            className="grid gap-1 mx-auto max-w-[680px]"
            style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}
          >
            {deckA.extra.map((cardId, idx) => (
              <CardArtwork
                key={`e-${idx}-${cardId}`}
                card={cardCache[cardId]}
                cardId={cardId}
                banlist={deckA.banlist}
                selected={selectedCardId === cardId}
                draggableCard
                isDropTarget={
                  dropTargetSlot?.section === 'extra' && dropTargetSlot.index === idx
                }
                onMouseEnter={() => setSelectedCardId(cardId)}
                onClick={() => handleTileClick(cardId, 'extra')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removeCardAtIndex('extra', idx);
                }}
                onDragStart={(e) => handleDragStart(e, 'extra', idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetSlot({ section: 'extra', index: idx });
                }}
                onDragLeave={() => setDropTargetSlot(null)}
                onDrop={(e) => handleSlotDrop(e, 'extra', idx)}
                onDragEnd={clearDragState}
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

        {deckA.side.length === 0 ? (
          <div className="rounded border border-dashed border-slate-800 py-2.5 text-center text-[10px] text-slate-500">
            Arraste cartas aqui ou use <strong>Shift + Clique direito</strong> na busca para o Side
          </div>
        ) : (
          <div
            className="grid gap-1 mx-auto max-w-[680px]"
            style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}
          >
            {deckA.side.map((cardId, idx) => (
              <CardArtwork
                key={`s-${idx}-${cardId}`}
                card={cardCache[cardId]}
                cardId={cardId}
                banlist={deckA.banlist}
                selected={selectedCardId === cardId}
                draggableCard
                isDropTarget={
                  dropTargetSlot?.section === 'side' && dropTargetSlot.index === idx
                }
                onMouseEnter={() => setSelectedCardId(cardId)}
                onClick={() => handleTileClick(cardId, 'side')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removeCardAtIndex('side', idx);
                }}
                onDragStart={(e) => handleDragStart(e, 'side', idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetSlot({ section: 'side', index: idx });
                }}
                onDragLeave={() => setDropTargetSlot(null)}
                onDrop={(e) => handleSlotDrop(e, 'side', idx)}
                onDragEnd={clearDragState}
              />
            ))}
          </div>
        )}
      </div>

      <p className="text-center text-[10px] text-slate-500">
        <strong>Arraste</strong> qualquer cópia para reordenar ou mover entre zonas ·{' '}
        <strong>Clique direito</strong> remove · Na busca: <strong>Shift + Clique direito</strong>{' '}
        adiciona ao Side
      </p>
    </section>
  );
};
