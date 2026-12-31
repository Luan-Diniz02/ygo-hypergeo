import React, { useState } from 'react';
import { Plus, Tag, Trash2, X } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { CategoryPolarity, getCategoryPolarity } from '../../types/ygo';
import { CATEGORY_PRESET_COLORS } from '../../services/sampleDecks';
import { CompactStepper } from '../shared/NumericInput';

interface CategoryManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({ open, onClose }) => {
  const decks = useDeckStore((s) => s.decks);
  const activeDeckAId = useDeckStore((s) => s.activeDeckAId);
  const locale = useDeckStore((s) => s.locale);
  const addCategory = useDeckStore((s) => s.addCategory);
  const updateCategory = useDeckStore((s) => s.updateCategory);
  const deleteCategory = useDeckStore((s) => s.deleteCategory);
  const isEn = locale === 'en';
  const deckA = decks.find((d) => d.id === activeDeckAId);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(CATEGORY_PRESET_COLORS[0]);

  if (!open || !deckA) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addCategory(newName.trim(), newColor);
    setNewName('');
    const nextIdx = (CATEGORY_PRESET_COLORS.indexOf(newColor) + 1) % CATEGORY_PRESET_COLORS.length;
    setNewColor(CATEGORY_PRESET_COLORS[nextIdx]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl surface-elevated p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <Tag className="h-4 w-4" />
            </div>
            <div>
              <h2 id="cat-modal-title" className="text-sm font-bold text-zinc-100">
                {isEn ? 'Manage Categories' : 'Gerenciar Categorias'} — {deckA.name}
              </h2>
              <p className="text-[11px] text-zinc-400">
                {isEn
                  ? 'Create, rename, recolor, or remove categories for this deck.'
                  : 'Crie, renomeie, troque a cor ou exclua categorias deste deck.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.07] hover:text-white transition-colors"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Create new category */}
        <form onSubmit={handleAdd} className="mb-4 flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0 rounded-lg border border-white/[0.08] bg-[#0A0B0E] px-2 py-1.5">
            {CATEGORY_PRESET_COLORS.slice(0, 6).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewColor(c)}
                className={`h-4 w-4 rounded-full transition-transform ${
                  newColor === c ? 'scale-125 ring-2 ring-white' : 'opacity-65 hover:opacity-100'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Cor ${c}`}
              />
            ))}
          </div>
          <div className="flex flex-1 min-w-0 items-center gap-2">
            <input
              type="text"
              maxLength={40}
              placeholder={
                isEn
                  ? 'e.g. Boardbreakers, Fusions...'
                  : 'Ex: Boardbreakers, Fusões...'
              }
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="flex-1 min-w-0 rounded-lg border border-white/[0.10] bg-[#0A0B0E] px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-40 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              {isEn ? 'Create' : 'Criar'}
            </button>
          </div>
        </form>

        {/* Editable Category List */}
        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {deckA.categories.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              {isEn
                ? 'No categories created in this deck yet.'
                : 'Nenhuma categoria criada neste deck ainda.'}
            </p>
          ) : (
            deckA.categories.map((cat) => {
              const countInMain = deckA.main.filter((id) =>
                (deckA.cardCategories[id] ?? []).includes(cat.id)
              ).length;
              return (
                <div
                  key={cat.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0D0E12] px-2.5 py-2"
                >
                  <div className="flex flex-1 min-w-0 items-center gap-2">
                    {/* Color cycle dot */}
                    <button
                      type="button"
                      title="Clique para trocar a cor"
                      onClick={() => {
                        const idx = CATEGORY_PRESET_COLORS.indexOf(cat.color);
                        const nextColor =
                          CATEGORY_PRESET_COLORS[(idx + 1) % CATEGORY_PRESET_COLORS.length];
                        updateCategory(cat.id, { color: nextColor });
                      }}
                      className="h-4 w-4 shrink-0 rounded-full ring-2 ring-white/15 hover:scale-110 transition-transform"
                      style={{ backgroundColor: cat.color }}
                    />

                    {/* Inline editable name */}
                    <input
                      type="text"
                      maxLength={40}
                      aria-label="Nome da categoria"
                      value={cat.name}
                      onChange={(e) => updateCategory(cat.id, { name: e.target.value })}
                      className="flex-1 min-w-0 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs font-semibold text-zinc-100 hover:border-white/[0.12] focus:border-amber-500/60 focus:bg-[#121318] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    {/* Semantic Polarity selector */}
                    <select
                      aria-label={`Polaridade de ${cat.name}`}
                      value={getCategoryPolarity(cat)}
                      onChange={(e) =>
                        updateCategory(cat.id, {
                          polarity: e.target.value as CategoryPolarity,
                        })
                      }
                      className="rounded border border-white/[0.10] bg-[#15171E] px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200 focus:border-amber-500/60 focus:outline-none shrink-0"
                    >
                      <option value="positive">{isEn ? '↑ Desirable' : '↑ Desejável'}</option>
                      <option value="negative">↓ Brick</option>
                      <option value="neutral">{isEn ? '• Neutral' : '• Neutro'}</option>
                    </select>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-[11px] text-zinc-300 shrink-0">
                        {countInMain}
                      </span>

                      <div className="flex items-center gap-1 text-[11px] text-zinc-400 shrink-0">
                        <span>k≥</span>
                        <CompactStepper
                          min={1}
                          max={10}
                          ariaLabel={`Alvo mínimo de ${cat.name}`}
                          value={cat.target}
                          onChange={(target) => updateCategory(cat.id, { target })}
                        />
                      </div>

                      <button
                        type="button"
                        title="Excluir categoria"
                        onClick={() => deleteCategory(cat.id)}
                        className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-4 flex justify-end border-t border-white/[0.08] pt-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-white/[0.12] bg-white/[0.05] px-4 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/[0.10] transition-colors"
          >
            {isEn ? 'Done' : 'Concluir'}
          </button>
        </div>
      </div>
    </div>
  );
};
