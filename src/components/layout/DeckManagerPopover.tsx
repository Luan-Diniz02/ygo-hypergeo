import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  FolderOpen,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { useT } from '../../i18n/translations';

export const DeckManagerPopover: React.FC = () => {
  const decks = useDeckStore((s) => s.decks);
  const activeDeckAId = useDeckStore((s) => s.activeDeckAId);
  const setActiveDeckA = useDeckStore((s) => s.setActiveDeckA);
  const createNewDeck = useDeckStore((s) => s.createNewDeck);
  const duplicateDeck = useDeckStore((s) => s.duplicateDeck);
  const renameDeck = useDeckStore((s) => s.renameDeck);
  const deleteDeck = useDeckStore((s) => s.deleteDeck);

  const t = useT();
  const [open, setOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [newDeckName, setNewDeckName] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeDeck = decks.find((d) => d.id === activeDeckAId);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setConfirmDeleteId(null);
        setEditingId(null);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  if (!activeDeck) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createNewDeck(newDeckName.trim() || undefined);
    setNewDeckName('');
    setOpen(false);
  };

  const commitRename = (deckId: string) => {
    if (editingName.trim()) {
      renameDeck(deckId, editingName.trim());
    }
    setEditingId(null);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (!next) {
            setConfirmDeleteId(null);
            setEditingId(null);
          }
        }}
        className="flex items-center gap-2 rounded-lg border border-white/[0.10] bg-[#15171E] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:border-white/[0.18] hover:bg-[#1A1C24] transition-colors"
      >
        <FolderOpen className="h-3.5 w-3.5 text-amber-400 shrink-0" />
        <span className="max-w-[90px] sm:max-w-[150px] md:max-w-[170px] truncate">{activeDeck.name}</span>
        <span className="font-mono-num rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
          {activeDeck.main.length}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-84 rounded-xl surface-elevated p-3 z-50">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-400">
              {t.myDecks} ({decks.length})
            </span>
          </div>

          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5 mb-3">
            {decks.map((d) => {
              const isActive = d.id === activeDeckAId;
              const isConfirming = confirmDeleteId === d.id;
              const isEditing = editingId === d.id;

              return (
                <div
                  key={d.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                    isActive
                      ? 'border-amber-500/40 bg-amber-500/[0.08]'
                      : 'border-white/[0.07] bg-[#0D0E12] hover:border-white/[0.14]'
                  }`}
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitRename(d.id);
                      }}
                      className="flex flex-1 items-center gap-1"
                    >
                      <input
                        type="text"
                        maxLength={80}
                        autoFocus
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onBlur={() => commitRename(d.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="flex-1 rounded border border-amber-500/60 bg-[#121318] px-2 py-0.5 text-xs font-bold text-white focus:outline-none"
                      />
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDeckA(d.id);
                        setOpen(false);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        {isActive && <Check className="h-3 w-3 shrink-0 text-amber-400" />}
                        <span className="truncate text-xs font-bold text-zinc-100">{d.name}</span>
                      </div>
                      <div className="font-mono-num text-[10px] text-zinc-400 mt-0.5">
                        Main {d.main.length} · Extra {d.extra.length} · Side {d.side.length}
                      </div>
                    </button>
                  )}

                  {isConfirming ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          deleteDeck(d.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-400"
                      >
                        {t.deleteConfirm}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] text-zinc-300"
                      >
                        {t.no}
                      </button>
                    </div>
                  ) : !isEditing ? (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        title={t.renameDeck}
                        onClick={() => {
                          setEditingId(d.id);
                          setEditingName(d.name);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded p-1 text-zinc-400 hover:bg-white/[0.07] hover:text-amber-300 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title={t.duplicateDeck}
                        onClick={() => {
                          duplicateDeck(d.id, false);
                          setOpen(false);
                        }}
                        className="rounded p-1 text-zinc-400 hover:bg-white/[0.07] hover:text-sky-300 transition-colors"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title={decks.length <= 1 ? t.keepOneDeck : t.deleteDeck}
                        disabled={decks.length <= 1}
                        onClick={() => setConfirmDeleteId(d.id)}
                        className="rounded p-1 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleCreate} className="flex gap-1.5 border-t border-white/[0.08] pt-2.5">
            <input
              type="text"
              maxLength={80}
              placeholder={t.newDeckPlaceholder}
              value={newDeckName}
              onChange={(e) => setNewDeckName(e.target.value)}
              className="flex-1 rounded-lg border border-white/[0.10] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
            <button
              type="submit"
              className="flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.newBtn}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
