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

export const DeckManagerPopover: React.FC = () => {
  const {
    decks,
    activeDeckAId,
    setActiveDeckA,
    createNewDeck,
    duplicateDeck,
    renameDeck,
    deleteDeck,
  } = useDeckStore();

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
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#131826] px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-amber-500/50 transition-colors"
      >
        <FolderOpen className="h-3.5 w-3.5 text-amber-400" />
        <span className="max-w-[180px] truncate">{activeDeck.name}</span>
        <span className="font-mono-num rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
          {activeDeck.main.length}c
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-84 rounded-xl border border-slate-700/80 bg-[#111625] p-3 shadow-2xl z-50">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Meus Decks ({decks.length})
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
                      ? 'border-amber-500/50 bg-amber-500/10'
                      : 'border-slate-800 bg-[#0B0E17] hover:border-slate-700'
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
                        autoFocus
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onBlur={() => commitRename(d.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="flex-1 rounded border border-amber-500 bg-[#111625] px-2 py-0.5 text-xs font-bold text-white focus:outline-none"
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
                        <span className="truncate text-xs font-bold text-slate-100">{d.name}</span>
                      </div>
                      <div className="font-mono-num text-[10px] text-slate-400 mt-0.5">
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
                        Excluir
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300"
                      >
                        Não
                      </button>
                    </div>
                  ) : !isEditing ? (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        title="Renomear deck"
                        onClick={() => {
                          setEditingId(d.id);
                          setEditingName(d.name);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-amber-300"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Duplicar deck"
                        onClick={() => {
                          duplicateDeck(d.id, false);
                          setOpen(false);
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title={
                          decks.length <= 1 ? 'Mantenha pelo menos 1 deck' : 'Excluir deck'
                        }
                        disabled={decks.length <= 1}
                        onClick={() => setConfirmDeleteId(d.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleCreate} className="flex gap-1.5 border-t border-slate-800 pt-2.5">
            <input
              type="text"
              placeholder="Nome do novo deck..."
              value={newDeckName}
              onChange={(e) => setNewDeckName(e.target.value)}
              className="flex-1 rounded-lg border border-slate-700 bg-[#0B0E17] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
            <button
              type="submit"
              className="flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
