import React, { useState } from 'react';
import { HelpCircle, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import {
  CombinedScenario,
  ComparisonOperator,
  DeckList,
  ScenarioClause,
  deckToCardEntries,
} from '../../types/ygo';
import { calculateCombinedScenario } from '../../engine/hypergeometric';

function makeUid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Remaps a scenario's category IDs from Deck A to Deck B by matching category name
 * (fallback to same ID) so A vs B comparison works seamlessly even across independent decks.
 */
function adaptScenarioForDeckB(
  scenario: CombinedScenario,
  deckA: DeckList,
  deckB: DeckList
): CombinedScenario {
  const nameByIdA = new Map(deckA.categories.map((c) => [c.id, c.name.toLowerCase()]));
  const idByNameB = new Map(deckB.categories.map((c) => [c.name.toLowerCase(), c.id]));

  return {
    ...scenario,
    clauses: scenario.clauses.map((cl) => ({
      ...cl,
      conditions: cl.conditions.map((cond) => {
        if (deckB.categories.some((c) => c.id === cond.categoryId)) return cond;
        const nameA = nameByIdA.get(cond.categoryId);
        const matchedId = nameA ? idByNameB.get(nameA) : undefined;
        return { ...cond, categoryId: matchedId ?? cond.categoryId };
      }),
    })),
  };
}

export const CombinedScenariosPanel: React.FC = () => {
  const {
    decks,
    activeDeckAId,
    activeDeckBId,
    compareMode,
    handSize,
    turnOrder,
    locale,
    addScenario,
    deleteScenario,
  } = useDeckStore();

  const isEn = locale === 'en';

  const deckA = decks.find((d) => d.id === activeDeckAId);
  const deckB = decks.find((d) => d.id === activeDeckBId);

  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [clauses, setClauses] = useState<ScenarioClause[]>([]);

  if (!deckA) return null;

  const startCreating = () => {
    const firstCat = deckA.categories[0]?.id ?? '';
    const secondCat = deckA.categories[1]?.id ?? firstCat;
    setName('');
    setClauses([
      {
        id: makeUid('cl'),
        conditions: [
          { id: makeUid('c'), categoryId: firstCat, operator: '>=', count: 1 },
          ...(secondCat && secondCat !== firstCat
            ? [{ id: makeUid('c'), categoryId: secondCat, operator: '>=' as const, count: 1 }]
            : []),
        ],
      },
    ]);
    setCreating(true);
  };

  const addConditionToClause = (clauseId: string) => {
    const defaultCat = deckA.categories[0]?.id ?? '';
    setClauses((prev) =>
      prev.map((cl) =>
        cl.id === clauseId
          ? {
              ...cl,
              conditions: [
                ...cl.conditions,
                { id: makeUid('c'), categoryId: defaultCat, operator: '>=', count: 1 },
              ],
            }
          : cl
      )
    );
  };

  const addOrClause = () => {
    const defaultCat = deckA.categories[0]?.id ?? '';
    setClauses((prev) => [
      ...prev,
      {
        id: makeUid('cl'),
        conditions: [{ id: makeUid('c'), categoryId: defaultCat, operator: '>=', count: 1 }],
      },
    ]);
  };

  const updateCond = (
    clauseId: string,
    condId: string,
    patch: Partial<{ categoryId: string; operator: ComparisonOperator; count: number }>
  ) => {
    setClauses((prev) =>
      prev.map((cl) =>
        cl.id === clauseId
          ? {
              ...cl,
              conditions: cl.conditions.map((c) => (c.id === condId ? { ...c, ...patch } : c)),
            }
          : cl
      )
    );
  };

  const removeCond = (clauseId: string, condId: string) => {
    setClauses((prev) =>
      prev
        .map((cl) =>
          cl.id === clauseId
            ? { ...cl, conditions: cl.conditions.filter((c) => c.id !== condId) }
            : cl
        )
        .filter((cl) => cl.conditions.length > 0)
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (clauses.length === 0) return;
    const scenario: CombinedScenario = {
      id: makeUid('sc'),
      name: name.trim() || `Cenário ${deckA.scenarios.length + 1}`,
      clauses,
    };
    addScenario(scenario);
    setCreating(false);
  };

  const catMap = new Map(deckA.categories.map((c) => [c.id, c]));

  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#111625] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            {isEn ? 'Combined Hands' : 'Mãos Combinadas'}
          </h3>
          <span
            title="Cálculo matemático EXATO por Programação Dinâmica Multi-Tag: mesmo se uma carta pertencer a duas categorias ao mesmo tempo (ex: Starter e Extender), ela não é contada em dobro."
            className="cursor-help text-slate-400 hover:text-amber-300"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </span>
        </div>

        <button
          type="button"
          onClick={creating ? () => setCreating(false) : startCreating}
          disabled={deckA.categories.length === 0}
          className="flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          {creating ? 'Cancelar' : 'Novo Cenário'}
        </button>
      </div>

      {/* Scenario Builder Form */}
      {creating && (
        <form
          onSubmit={handleSave}
          className="mb-4 rounded-xl border border-amber-500/40 bg-[#0B0E17] p-3.5 space-y-3"
        >
          <input
            type="text"
            placeholder="Nome do cenário (ex: Full Combo + Handtrap sem Brick)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#111625] px-3 py-1.5 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />

          <div className="space-y-2.5">
            {clauses.map((clause, cIdx) => (
              <div key={clause.id}>
                {cIdx > 0 && (
                  <div className="my-2 flex items-center gap-2">
                    <div className="h-px flex-1 bg-slate-800" />
                    <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-extrabold text-sky-300">
                      OU
                    </span>
                    <div className="h-px flex-1 bg-slate-800" />
                  </div>
                )}

                <div className="rounded-lg border border-slate-800 bg-[#111625] p-2.5 space-y-2">
                  {clause.conditions.map((cond, idx) => (
                    <div key={cond.id} className="flex flex-wrap items-center gap-1.5">
                      {idx > 0 && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                          E
                        </span>
                      )}
                      <select
                        value={cond.categoryId}
                        onChange={(e) =>
                          updateCond(clause.id, cond.id, { categoryId: e.target.value })
                        }
                        className="flex-1 min-w-[140px] rounded border border-slate-700 bg-[#0B0E17] px-2 py-1 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                      >
                        {deckA.categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={cond.operator}
                        onChange={(e) =>
                          updateCond(clause.id, cond.id, {
                            operator: e.target.value as ComparisonOperator,
                          })
                        }
                        className="font-mono-num rounded border border-slate-700 bg-[#0B0E17] px-2 py-1 text-xs font-bold text-amber-300 focus:border-amber-500 focus:outline-none"
                      >
                        <option value=">=">≥</option>
                        <option value="=">=</option>
                        <option value="<=">≤</option>
                      </select>

                      <input
                        type="number"
                        min={0}
                        max={handSize}
                        value={cond.count}
                        onChange={(e) =>
                          updateCond(clause.id, cond.id, {
                            count: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="font-mono-num w-14 rounded border border-slate-700 bg-[#0B0E17] px-2 py-1 text-center text-xs font-bold text-white focus:border-amber-500 focus:outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => removeCond(clause.id, cond.id)}
                        className="p-1 text-slate-500 hover:text-rose-400"
                        title="Remover condição"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => addConditionToClause(clause.id)}
                    className="text-[11px] font-semibold text-amber-400 hover:text-amber-300"
                  >
                    + Adicionar condição (E)
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={addOrClause}
              className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-500/20"
            >
              + Alternativa (OU)
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              Salvar Cenário
            </button>
          </div>
        </form>
      )}

      {/* Saved Scenarios List */}
      {deckA.scenarios.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-800 py-6 text-center text-xs text-slate-500">
          Nenhum cenário combinado criado ainda. Clique em <strong>+ Novo Cenário</strong> para
          calcular combinações como <em>Starter ≥ 1 E Extender ≥ 1 E Brick = 0</em>.
        </div>
      ) : (
        <div className="space-y-2.5">
          {deckA.scenarios.map((sc) => {
            const resA = calculateCombinedScenario(
              deckToCardEntries(deckA, turnOrder),
              handSize,
              sc
            );
            const resB =
              compareMode && deckB
                ? calculateCombinedScenario(
                    deckToCardEntries(deckB, turnOrder),
                    handSize,
                    adaptScenarioForDeckB(sc, deckA, deckB)
                  )
                : null;
            const delta = resB ? (resB.probability - resA.probability) * 100 : null;

            return (
              <div
                key={sc.id}
                className="rounded-xl border border-slate-800 bg-[#0B0E17] p-3 transition-colors hover:border-slate-700"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{sc.name}</span>
                      <span
                        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          resA.method === 'exact'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                        }`}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        {resA.method === 'exact' ? 'Exato' : 'Simulado 100k'}
                      </span>
                    </div>

                    {/* Visual formula chips */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px]">
                      {sc.clauses.map((cl, cIdx) => (
                        <React.Fragment key={cl.id}>
                          {cIdx > 0 && (
                            <span className="mx-1 font-extrabold text-sky-400">OU</span>
                          )}
                          <span className="inline-flex flex-wrap items-center gap-1 rounded-md border border-slate-800 bg-[#111625] px-2 py-0.5">
                            {cl.conditions.map((cond, idx) => {
                              const cat = catMap.get(cond.categoryId);
                              return (
                                <React.Fragment key={cond.id}>
                                  {idx > 0 && (
                                    <span className="text-[10px] font-bold text-amber-400">E</span>
                                  )}
                                  <span className="inline-flex items-center gap-1 text-slate-200">
                                    <span
                                      className="h-2 w-2 rounded-full"
                                      style={{ backgroundColor: cat?.color ?? '#94A3B8' }}
                                    />
                                    <span>{cat?.name ?? 'Categoria'}</span>
                                    <strong className="font-mono-num text-amber-300">
                                      {cond.operator === '>='
                                        ? '≥'
                                        : cond.operator === '<='
                                          ? '≤'
                                          : '='}
                                      {cond.count}
                                    </strong>
                                  </span>
                                </React.Fragment>
                              );
                            })}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-mono-num text-lg font-extrabold text-purple-300 leading-none">
                        {(resA.probability * 100).toFixed(1)}%
                      </div>
                      {resB && delta !== null && (
                        <div className="font-mono-num mt-1 text-[11px] text-sky-300">
                          B: {(resB.probability * 100).toFixed(1)}%{' '}
                          <span
                            className={
                              delta >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'
                            }
                          >
                            ({delta >= 0 ? '+' : ''}
                            {delta.toFixed(1)}%)
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteScenario(sc.id)}
                      title="Excluir cenário"
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
