import React, { useMemo, useState } from 'react';
import {
  ArrowDownAZ,
  Paintbrush,
  Redo2,
  Shuffle,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { BanlistFormat, DeckSection } from '../../types/ygo';
import { CardArtwork } from '../shared/CardArtwork';

export const DeckGrid: React.FC = () => {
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
    renameDeck,
    setDeckBanlist,
    sortActiveDeck,
    shuffleActiveDeck,
    clearActiveDeck,
    undo,
    redo,
  } = useDeckStore();

  const [confirmClear, setConfirmClear] = useState(false);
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

  // Expand entries into individual card tiles so grids look authentic like EDOPro/Dueling Book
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

  const handleTileClick = (cardId: number, section: DeckSection) => {
    setSelectedCardId(cardId);
    if (section === 'main' && activeBrushCategoryId) {
      toggleCardCategory(cardId, activeBrushCategoryId);
    }
  };

  const activeBrushCat = deckA.categories.find((c) => c.id === activeBrushCategoryId);

  return (
    <section className="flex h-full flex-col gap-3 overflow-y-auto pr-1">
      {/* Deck Controls Toolbar (EDOPro-inspired + Nielsen #3 Undo/Redo) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-[#111625] px-3 py-2">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <input
            type="text"
            aria-label="Nome do Deck"
            value={deckA.name}
            onChange={(e) => renameDeck(deckA.id, e.target.value)}
            className="w-full max-w-[240px] rounded-lg border border-slate-800 bg-[#0B0E17] px-2.5 py-1 text-xs font-bold text-white focus:border-amber-500 focus:outline-none"
          />
          <select
            aria-label="Banlist do Deck"
            value={deckA.banlist}
            onChange={(e) => setDeckBanlist(deckA.id, e.target.value as BanlistFormat)}
            className="rounded-lg border border-slate-800 bg-[#0B0E17] px-2 py-1 text-xs font-semibold text-amber-300 focus:border-amber-500 focus:outline-none"
          >
            <option value="tcg">Banlist: TCG</option>
            <option value="ocg">Banlist: OCG</option>
            <option value="goat">Banlist: GOAT</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={undo}
            disabled={past.length === 0}
            title="Desfazer (Ctrl+Z)"
            className="rounded-lg border border-slate-800 bg-[#0B0E17] p-1.5 text-slate-300 hover:border-slate-600 hover:text-white disabled:opacity-30"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={redo}
            disabled={future.length === 0}
            title="Refazer (Ctrl+Y)"
            className="rounded-lg border border-slate-800 bg-[#0B0E17] p-1.5 text-slate-300 hover:border-slate-600 hover:text-white disabled:opacity-30"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={sortActiveDeck}
            title="Ordenar cartas (Monstros → Magias → Armadilhas)"
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B0E17] px-2 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
          >
            <ArrowDownAZ className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ordenar</span>
          </button>
          <button
            onClick={shuffleActiveDeck}
            title="Embaralhar visualização do Main Deck"
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B0E17] px-2 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-500/15 px-2 py-1 text-xs">
              <span className="text-rose-200 font-semibold">Limpar?</span>
              <button
                onClick={() => {
                  clearActiveDeck();
                  setConfirmClear(false);
                }}
                className="rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-rose-400"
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
              className="rounded-lg border border-slate-800 bg-[#0B0E17] p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Brush Bar (Nielsen #7: Flexibility & Efficiency) */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800/80 bg-[#111625] px-3 py-2">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
          <Paintbrush className="h-3.5 w-3.5 text-amber-400" />
          Pincel de Categoria:
        </span>

        {deckA.categories.map((cat) => {
          const active = activeBrushCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveBrushCategoryId(active ? null : cat.id)}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold transition-all ${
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
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
              {cat.name}
            </button>
          );
        })}

        {activeBrushCat && (
          <button
            onClick={() => setActiveBrushCategoryId(null)}
            className="ml-auto flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:text-white"
          >
            <X className="h-3 w-3" />
            Desativar pincel (Esc)
          </button>
        )}
      </div>

      {activeBrushCat && (
        <div
          className="rounded-lg border px-3 py-1.5 text-xs flex items-center justify-between"
          style={{
            borderColor: `${activeBrushCat.color}66`,
            backgroundColor: `${activeBrushCat.color}18`,
          }}
        >
          <span className="text-slate-200">
            Modo Pincel ativo para <strong>{activeBrushCat.name}</strong> — clique nas cartas do{' '}
            <strong>Main Deck</strong> para marcar/desmarcar rapidamente. Clique direito remove a carta.
          </span>
        </div>
      )}

      {/* MAIN DECK */}
      <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-white">Main Deck</span>
            <span
              className={`font-mono-num rounded px-1.5 py-0.5 text-xs font-bold ${
                stats.mainTotal < 40 || stats.mainTotal > 60
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}
            >
              {stats.mainTotal}
            </span>
            {stats.mainTotal < 40 && (
              <span className="text-[11px] text-rose-400">(Mínimo 40)</span>
            )}
          </div>
          <div className="font-mono-num flex items-center gap-3 text-[11px] text-slate-400">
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
          <div className="rounded-lg border border-dashed border-slate-800 py-10 text-center text-xs text-slate-500">
            Main Deck vazio. Busque cartas à direita ou importe um link YDKE.
          </div>
        ) : (
          <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5">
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
                onMouseEnter={() => setSelectedCardId(tile.cardId)}
                onClick={() => handleTileClick(tile.cardId, 'main')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removeCardFromDeck(tile.cardId, 'main');
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* EXTRA DECK */}
      <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-purple-300">Extra Deck</span>
            <span className="font-mono-num rounded bg-purple-500/20 border border-purple-500/40 px-1.5 py-0.5 text-xs font-bold text-purple-200">
              {stats.extraTotal} / 15
            </span>
          </div>
          <div className="font-mono-num flex items-center gap-3 text-[11px] text-slate-400">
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
          <div className="rounded-lg border border-dashed border-slate-800 py-4 text-center text-[11px] text-slate-500">
            Nenhuma carta no Extra Deck.
          </div>
        ) : (
          <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 xl:grid-cols-15 gap-1.5">
            {extraTiles.map((tile) => (
              <CardArtwork
                key={tile.key}
                card={cardCache[tile.cardId]}
                cardId={tile.cardId}
                banlist={deckA.banlist}
                selected={selectedCardId === tile.cardId}
                onMouseEnter={() => setSelectedCardId(tile.cardId)}
                onClick={() => handleTileClick(tile.cardId, 'extra')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removeCardFromDeck(tile.cardId, 'extra');
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* SIDE DECK */}
      <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-sky-300">Side Deck</span>
            <span className="font-mono-num rounded bg-sky-500/20 border border-sky-500/40 px-1.5 py-0.5 text-xs font-bold text-sky-200">
              {stats.sideTotal} / 15
            </span>
          </div>
          <div className="font-mono-num flex items-center gap-3 text-[11px] text-slate-400">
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
          <div className="rounded-lg border border-dashed border-slate-800 py-4 text-center text-[11px] text-slate-500">
            Nenhuma carta no Side Deck.
          </div>
        ) : (
          <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 xl:grid-cols-15 gap-1.5">
            {sideTiles.map((tile) => (
              <CardArtwork
                key={tile.key}
                card={cardCache[tile.cardId]}
                cardId={tile.cardId}
                banlist={deckA.banlist}
                selected={selectedCardId === tile.cardId}
                onMouseEnter={() => setSelectedCardId(tile.cardId)}
                onClick={() => handleTileClick(tile.cardId, 'side')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  removeCardFromDeck(tile.cardId, 'side');
                }}
              />
            ))}
          </div>
        )}
      </div>

      <p className="text-center text-[11px] text-slate-500 pb-2">
        Dica: <strong>Clique direito</strong> em qualquer carta do deck para remover 1 cópia ·{' '}
        <strong>Clique esquerdo</strong> para inspecionar ou aplicar o pincel de categoria.
      </p>
    </section>
  );
};
