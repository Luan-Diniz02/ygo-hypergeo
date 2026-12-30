import React, { useState } from 'react';
import { Pencil, Plus, RotateCcw, Settings2, Sparkles, X } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import {
  Category,
  DeckList,
  TurnContext,
  getCardCategoryScope,
  isScopeActiveForTurn,
} from '../../types/ygo';
import { calculateSingleCategory } from '../../engine/hypergeometric';
import { CATEGORY_PRESET_COLORS } from '../../services/sampleDecks';

interface CategorySidebarProps {
  onOpenCategoryManager: () => void;
}

export function getCategoryEffectiveCount(
  deck: DeckList,
  cat: Category,
  turn: TurnContext = 'first'
): number {
  if (cat.whatIfCount !== undefined && cat.whatIfCount !== null) {
    return cat.whatIfCount;
  }
  return getCategoryRealCount(deck, cat.id, turn);
}

export function getCategoryRealCount(
  deck: DeckList,
  catId: string,
  turn: TurnContext = 'first'
): number {
  return deck.main.filter(
    (id) =>
      (deck.cardCategories[id] ?? []).includes(catId) &&
      isScopeActiveForTurn(getCardCategoryScope(deck, id, catId), turn)
  ).length;
}

/**
 * Computes effective Main Deck size when What-If sliders are active,
 * automatically reflecting added/removed copies while capping at 60 cards.
 */
export function getEffectiveDeckSize(
  deck: DeckList,
  turn: TurnContext = 'first'
): number {
  let delta = 0;
  for (const cat of deck.categories) {
    if (cat.whatIfCount !== undefined && cat.whatIfCount !== null) {
      delta += cat.whatIfCount - getCategoryRealCount(deck, cat.id, turn);
    }
  }
  return Math.max(1, Math.min(60, deck.main.length + delta));
}

export const CategorySidebar: React.FC<CategorySidebarProps> = ({
  onOpenCategoryManager,
}) => {
  const {
    decks,
    activeDeckAId,
    handSize,
    turnOrder,
    locale,
    selectedCategoryId,
    setSelectedCategoryId,
    setActiveTab,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useDeckStore();

  const deckA = decks.find((d) => d.id === activeDeckAId);
  const [newCatName, setNewCatName] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  if (!deckA) return null;

  const isEn = locale === 'en';
  const baseDeckSize = deckA.main.length;
  const deckSize = getEffectiveDeckSize(deckA, turnOrder);
  const totalWhatIfDelta = deckSize - baseDeckSize;
  const categorizedUniqueCopies = deckA.main.filter(
    (id) => (deckA.cardCategories[id] ?? []).length > 0
  ).length;

  const hasAnyWhatIf = deckA.categories.some(
    (c) => c.whatIfCount !== undefined && c.whatIfCount !== null
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory(newCatName.trim());
    setNewCatName('');
    setShowAddForm(false);
  };

  return (
    <aside className="flex flex-col gap-3 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto lg:pr-0.5">
      {/* Deck Coverage Summary Card */}
      <div className="rounded-xl surface-panel p-4">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-500">
              {isEn ? 'Active Deck' : 'Deck Ativo'}
            </span>
            <h2 className="text-sm font-bold text-zinc-100 leading-snug">{deckA.name}</h2>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-500">
              {isEn ? 'Cards' : 'Cartas'}
            </span>
            <div className="font-mono-num text-xl font-extrabold leading-none mt-0.5 flex items-baseline justify-end gap-1">
              {deckSize !== baseDeckSize && (
                <span className="text-[11px] font-semibold text-zinc-500 line-through">
                  {baseDeckSize}
                </span>
              )}
              <span className={deckSize !== baseDeckSize ? 'text-sky-300' : 'text-amber-400'}>
                {deckSize}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <span className="text-zinc-400">
            <strong className="text-zinc-200">{categorizedUniqueCopies}</strong> / {deckSize}{' '}
            {isEn ? 'tagged cards' : 'cartas categorizadas'}
          </span>
          <button
            onClick={() => setActiveTab('testhand')}
            className="font-semibold text-amber-400 hover:text-amber-300 transition-colors"
          >
            {isEn ? 'Test Hand →' : 'Testar Mão →'}
          </button>
        </div>

        {/* Segmented Coverage Bar */}
        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
          {deckSize > 0 &&
            deckA.categories.map((cat) => {
              const k = getCategoryEffectiveCount(deckA, cat, turnOrder);
              const pct = Math.min(100, (k / Math.max(deckSize, 1)) * 100);
              if (pct <= 0) return null;
              return (
                <div
                  key={cat.id}
                  title={`${cat.name}: ${k} cartas`}
                  style={{ width: `${pct}%`, backgroundColor: cat.color }}
                  className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full opacity-90"
                />
              );
            })}
        </div>
      </div>

      {/* Categories List */}
      <div className="rounded-xl surface-panel p-3.5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-300">
              {isEn ? 'Categories' : 'Categorias'}
            </h3>
            <span className="font-mono-num rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-bold text-zinc-300">
              {deckA.categories.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenCategoryManager}
              title="Gerenciar todas as categorias"
              className="rounded-lg border border-white/[0.10] bg-[#0A0B0E] p-1 text-zinc-400 hover:border-amber-500/45 hover:text-amber-300 transition-colors"
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              {isEn ? 'Category' : 'Categoria'}
            </button>
          </div>
        </div>

        {hasAnyWhatIf && (
          <button
            type="button"
            onClick={() =>
              deckA.categories.forEach((c) => updateCategory(c.id, { whatIfCount: null }))
            }
            title="Restaurar contagens reais do deck (desativar simulações What-If)"
            className="mb-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 hover:bg-sky-400/20 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isEn ? 'Reset What-If' : 'Resetar What-If'}
          </button>
        )}

        {showAddForm && (
          <form onSubmit={handleCreate} className="mb-3 flex gap-1.5">
            <input
              type="text"
              autoFocus
              placeholder="Ex: Boardbreakers, Techs..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="flex-1 rounded-lg border border-white/[0.10] bg-[#0A0B0E] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
            >
              Criar
            </button>
          </form>
        )}

        <div className="space-y-2">
          {deckA.categories.map((cat) => {
            const realK = getCategoryRealCount(deckA, cat.id, turnOrder);
            const otherTurn: TurnContext = turnOrder === 'first' ? 'second' : 'first';
            const otherTurnK = getCategoryRealCount(deckA, cat.id, otherTurn);
            const effectiveK = getCategoryEffectiveCount(deckA, cat, turnOrder);
            const isWhatIf = cat.whatIfCount !== undefined && cat.whatIfCount !== null;
            const stats = calculateSingleCategory(deckSize, effectiveK, handSize, cat.target);
            const isSelected = selectedCategoryId === cat.id;

            return (
              <div
                key={cat.id}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`rounded-xl border p-3 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-amber-500/45 bg-[#181A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                    : 'border-white/[0.07] bg-[#0D0E12] hover:border-white/[0.14]'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      title="Trocar cor da categoria"
                      onClick={(e) => {
                        e.stopPropagation();
                        const idx = CATEGORY_PRESET_COLORS.indexOf(cat.color);
                        const nextColor =
                          CATEGORY_PRESET_COLORS[(idx + 1) % CATEGORY_PRESET_COLORS.length];
                        updateCategory(cat.id, { color: nextColor });
                      }}
                      className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white/10 hover:scale-110 transition-transform"
                      style={{ backgroundColor: cat.color }}
                    />
                    {editingCatId === cat.id ? (
                      <input
                        type="text"
                        autoFocus
                        value={cat.name}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => updateCategory(cat.id, { name: e.target.value })}
                        onBlur={() => setEditingCatId(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') setEditingCatId(null);
                        }}
                        className="w-full rounded border border-amber-500/60 bg-[#0A0B0E] px-1.5 py-0.5 text-xs font-bold text-white focus:outline-none"
                      />
                    ) : (
                      <span
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditingCatId(cat.id);
                        }}
                        title="Duplo clique para renomear"
                        className="truncate text-xs font-bold text-zinc-100"
                      >
                        {cat.name}
                      </span>
                    )}
                    {isWhatIf && (
                      <span
                        title={`Simulação What-If ativa (real no deck: ${realK})`}
                        className="flex items-center gap-0.5 rounded bg-sky-400/15 px-1 py-0.5 text-[9px] font-bold text-sky-300"
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        What-If
                      </span>
                    )}
                    {!isWhatIf && otherTurnK !== realK && (
                      <span
                        title={`Esta categoria tem ${otherTurnK} cópias indo ${otherTurn === 'first' ? '1º' : '2º'}`}
                        className="font-mono-num rounded bg-white/[0.06] px-1 py-0.5 text-[9px] font-semibold text-zinc-300 shrink-0"
                      >
                        {otherTurn === 'first' ? '1º:' : '2º:'} {otherTurnK}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-num text-xs font-extrabold text-zinc-100">
                      {(stats.atLeastTarget * 100).toFixed(1)}%
                    </span>
                    <button
                      type="button"
                      title="Renomear categoria"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCatId(cat.id);
                      }}
                      className="text-zinc-500 hover:text-amber-300 transition-colors"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Excluir categoria"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCategory(cat.id);
                      }}
                      className="text-zinc-500 hover:text-rose-400 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Slider (What-If simulation capped so total deck <= 60) + K & Target inputs */}
                {(() => {
                  const thisDelta = isWhatIf ? effectiveK - realK : 0;
                  const otherDelta = totalWhatIfDelta - thisDelta;
                  const remainingBudget = Math.max(0, 60 - (baseDeckSize + otherDelta));
                  const maxAllowedK = Math.min(60, Math.max(effectiveK, realK + remainingBudget));

                  return (
                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="range"
                        min={0}
                        max={maxAllowedK}
                        value={effectiveK}
                        onChange={(e) => {
                          const val = Math.min(maxAllowedK, Math.max(0, Number(e.target.value)));
                          updateCategory(cat.id, {
                            whatIfCount: val === realK ? null : val,
                          });
                        }}
                        className="flex-1 h-2 cursor-pointer"
                      />

                      <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                        <span>K:</span>
                        <input
                          type="number"
                          min={0}
                          max={maxAllowedK}
                          aria-label={`Cópias em ${cat.name}`}
                          value={effectiveK}
                          onChange={(e) => {
                            const val = Math.min(
                              maxAllowedK,
                              Math.max(0, Number(e.target.value) || 0)
                            );
                            updateCategory(cat.id, {
                              whatIfCount: val === realK ? null : val,
                            });
                          }}
                          className="font-mono-num w-11 rounded border border-white/[0.10] bg-[#0A0B0E] px-1 py-0.5 text-center text-xs font-bold text-white focus:border-amber-500/60 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                        <span>k≥</span>
                        <input
                          type="number"
                          min={1}
                          max={handSize}
                          aria-label={`Alvo mínimo de ${cat.name}`}
                          value={cat.target}
                          onChange={(e) =>
                            updateCategory(cat.id, {
                              target: Math.max(1, Math.min(handSize, Number(e.target.value) || 1)),
                            })
                          }
                          className="font-mono-num w-10 rounded border border-white/[0.10] bg-[#0A0B0E] px-1 py-0.5 text-center text-xs font-bold text-amber-300 focus:border-amber-500/60 focus:outline-none"
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
