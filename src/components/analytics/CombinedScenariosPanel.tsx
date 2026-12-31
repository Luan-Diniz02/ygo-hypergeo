import React, { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import {
  CombinedScenario,
  ComparisonOperator,
  DeckList,
  ScenarioClause,
  applySidePlanToDeck,
  deckToCardEntries,
} from '../../types/ygo';
import { calculateCombinedScenario } from '../../engine/hypergeometric';
import { HelpTooltipButton } from '../shared/HelpTooltipButton';

function makeUid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function getScenarioSignature(clauses: ScenarioClause[]): string {
  return clauses
    .map((cl) =>
      cl.conditions
        .map((c) => `${c.categoryId}:${c.operator}:${c.count}`)
        .sort()
        .join('&')
    )
    .sort()
    .join('|');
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
    activeSidePlanId,
    compareMode,
    handSize,
    turnOrder,
    locale,
    addScenario,
    updateScenario,
    deleteScenario,
    pushToast,
  } = useDeckStore();

  const isEn = locale === 'en';

  const deckA = decks.find((d) => d.id === activeDeckAId);
  const rawDeckB = decks.find((d) => d.id === activeDeckBId && d.id !== activeDeckAId);
  const activeSidePlan = activeSidePlanId
    ? (deckA?.sidePlans ?? []).find((p) => p.id === activeSidePlanId) ?? null
    : null;
  const isSidePlanActive = Boolean(deckA && activeSidePlan);
  const effectiveCompareMode = compareMode || isSidePlanActive;
  const deckB = useMemo(() => {
    if (deckA && activeSidePlan) {
      return applySidePlanToDeck(deckA, activeSidePlan);
    }
    return rawDeckB;
  }, [deckA, activeSidePlan, rawDeckB]);

  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [clauses, setClauses] = useState<ScenarioClause[]>([]);

  // Reset open scenario editor when switching active deck so stale category IDs never leak
  useEffect(() => {
    setCreating(false);
    setEditingId(null);
    setName('');
    setClauses([]);
  }, [activeDeckAId]);

  const existingSignatures = useMemo(() => {
    const map = new Map<string, string>();
    for (const sc of deckA?.scenarios ?? []) {
      map.set(getScenarioSignature(sc.clauses), sc.id);
    }
    return map;
  }, [deckA?.scenarios]);

  const scenarioEvaluations = useMemo(() => {
    if (!deckA) return [];
    const entriesA = deckToCardEntries(deckA, turnOrder);
    const entriesB = effectiveCompareMode && deckB ? deckToCardEntries(deckB, turnOrder) : null;
    return deckA.scenarios.map((sc) => {
      const resA = calculateCombinedScenario(entriesA, handSize, sc);
      const resB =
        entriesB && deckB
          ? calculateCombinedScenario(entriesB, handSize, adaptScenarioForDeckB(sc, deckA, deckB))
          : null;
      const delta = resB ? (resB.probability - resA.probability) * 100 : null;
      return { sc, resA, resB, delta };
    });
  }, [deckA, deckB, turnOrder, handSize, effectiveCompareMode]);

  if (!deckA) return null;

  const startCreating = () => {
    const firstCat = deckA.categories[0]?.id ?? '';
    const secondCat = deckA.categories[1]?.id ?? firstCat;
    setEditingId(null);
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

  const startEditing = (sc: CombinedScenario) => {
    setEditingId(sc.id);
    setName(sc.name);
    setClauses(structuredClone(sc.clauses));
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

    const sig = getScenarioSignature(clauses);
    const dupId = existingSignatures.get(sig);
    if (dupId && dupId !== editingId) {
      pushToast(
        'warning',
        isEn ? 'An identical scenario already exists.' : 'Já existe um cenário idêntico salvo.'
      );
      return;
    }

    const scenario: CombinedScenario = {
      id: editingId ?? makeUid('sc'),
      name: name.trim() || `Cenário ${deckA.scenarios.length + 1}`,
      clauses,
    };

    if (editingId) {
      updateScenario(editingId, scenario);
    } else {
      addScenario(scenario);
    }
    setCreating(false);
    setEditingId(null);
  };

  const catMap = new Map(deckA.categories.map((c) => [c.id, c]));

  const findCat = (keywords: string[]) =>
    deckA.categories.find((c) =>
      keywords.some((kw) => c.name.toLowerCase().includes(kw))
    );

  const starterCat = findCat(['starter']);
  const extenderCat = findCat(['extender']);
  const htCat = findCat(['handtrap', 'hand trap']);
  const brickCat = findCat(['brick', 'garnet']);

  const buildPresetClauses = (
    preset: 'starter_ht2' | 'starter_no_brick' | 'full_combo'
  ): ScenarioClause[] | null => {
    if (preset === 'starter_ht2' && starterCat && htCat) {
      return [
        {
          id: makeUid('cl'),
          conditions: [
            { id: makeUid('c'), categoryId: starterCat.id, operator: '>=', count: 1 },
            { id: makeUid('c'), categoryId: htCat.id, operator: '>=', count: 2 },
          ],
        },
      ];
    }
    if (preset === 'starter_no_brick' && starterCat && brickCat) {
      return [
        {
          id: makeUid('cl'),
          conditions: [
            { id: makeUid('c'), categoryId: starterCat.id, operator: '>=', count: 1 },
            { id: makeUid('c'), categoryId: brickCat.id, operator: '=', count: 0 },
          ],
        },
      ];
    }
    if (preset === 'full_combo' && starterCat && extenderCat && htCat && brickCat) {
      return [
        {
          id: makeUid('cl'),
          conditions: [
            { id: makeUid('c'), categoryId: starterCat.id, operator: '>=', count: 1 },
            { id: makeUid('c'), categoryId: extenderCat.id, operator: '>=', count: 1 },
            { id: makeUid('c'), categoryId: htCat.id, operator: '>=', count: 2 },
            { id: makeUid('c'), categoryId: brickCat.id, operator: '=', count: 0 },
          ],
        },
      ];
    }
    return null;
  };

  const hasPreset = (preset: 'starter_ht2' | 'starter_no_brick' | 'full_combo') => {
    const cl = buildPresetClauses(preset);
    if (!cl) return false;
    return existingSignatures.has(getScenarioSignature(cl));
  };

  const applyPreset = (preset: 'starter_ht2' | 'starter_no_brick' | 'full_combo') => {
    const cl = buildPresetClauses(preset);
    if (!cl) return;
    if (existingSignatures.has(getScenarioSignature(cl))) {
      pushToast(
        'info',
        isEn ? 'This preset scenario is already added.' : 'Este cenário padrão já foi adicionado.'
      );
      return;
    }
    const label =
      preset === 'starter_ht2'
        ? 'Starter + 2 HT'
        : preset === 'starter_no_brick'
          ? isEn
            ? 'Starter (No Bricks)'
            : 'Starter sem Bricks'
          : 'Full Combo';
    addScenario({ id: makeUid('sc'), name: label, clauses: cl });
  };

  return (
    <div className="rounded-xl surface-panel p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-200">
            {isEn ? 'Combined Hands' : 'Mãos Combinadas'}
          </h3>
          <HelpTooltipButton
            title={
              isEn ? 'Exact opening hand combinations' : 'Combinações exatas na mão inicial'
            }
            description={
              isEn
                ? 'Calculates the exact probability of opening multiple categories together — even when one card has more than one tag (never double-counted).'
                : 'Calcula a probabilidade real de abrir múltiplas categorias juntas — mesmo quando uma mesma carta tem mais de uma tag (sem dupla contagem).'
            }
            bullets={[
              {
                label: isEn ? 'AND' : 'E',
                text: isEn
                  ? 'Requires all conditions in the same hand.'
                  : 'Exige todas as condições na mesma mão.',
                accent: 'amber',
              },
              {
                label: isEn ? 'OR' : 'OU',
                text: isEn
                  ? 'Accepts alternative playable hands.'
                  : 'Aceita caminhos alternativos de mão jogável.',
                accent: 'sky',
              },
              {
                label: isEn ? 'NOT (0)' : 'NÃO (0)',
                text: isEn
                  ? 'Ensures zero copies of a category (e.g. no Bricks).'
                  : 'Garante zero cópias de uma categoria (ex.: sem Bricks).',
                accent: 'rose',
              },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {starterCat && htCat && (
            <button
              type="button"
              disabled={hasPreset('starter_ht2')}
              onClick={() => applyPreset('starter_ht2')}
              className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#0A0B0E] px-2 py-1 text-[10px] font-semibold text-zinc-300 hover:border-amber-500/40 hover:text-amber-200 disabled:opacity-45 disabled:cursor-default transition-colors"
            >
              {hasPreset('starter_ht2') ? <Check className="h-2.5 w-2.5 text-emerald-400" /> : '+'}
              Starter &amp; 2 HT
            </button>
          )}
          {starterCat && brickCat && (
            <button
              type="button"
              disabled={hasPreset('starter_no_brick')}
              onClick={() => applyPreset('starter_no_brick')}
              className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#0A0B0E] px-2 py-1 text-[10px] font-semibold text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-200 disabled:opacity-45 disabled:cursor-default transition-colors"
            >
              {hasPreset('starter_no_brick') ? <Check className="h-2.5 w-2.5 text-emerald-400" /> : '+'}
              {isEn ? 'Starter (0 Bricks)' : 'Starter sem Brick'}
            </button>
          )}
          {starterCat && extenderCat && htCat && brickCat && (
            <button
              type="button"
              disabled={hasPreset('full_combo')}
              onClick={() => applyPreset('full_combo')}
              className="flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#0A0B0E] px-2 py-1 text-[10px] font-semibold text-zinc-300 hover:border-sky-400/40 hover:text-sky-200 disabled:opacity-45 disabled:cursor-default transition-colors"
            >
              {hasPreset('full_combo') ? <Check className="h-2.5 w-2.5 text-emerald-400" /> : '+'}
              Full Combo
            </button>
          )}
          <button
            type="button"
            onClick={
              creating
                ? () => {
                    setCreating(false);
                    setEditingId(null);
                  }
                : startCreating
            }
            disabled={deckA.categories.length === 0}
            className="flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/25 disabled:opacity-40 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            {creating ? (isEn ? 'Cancel' : 'Cancelar') : isEn ? 'New Scenario' : 'Novo Cenário'}
          </button>
        </div>
      </div>

      {/* Scenario Builder Form */}
      {creating && (
        <form
          onSubmit={handleSave}
          className="mb-4 rounded-xl border border-amber-500/35 bg-[#0A0B0E] p-3.5 space-y-3"
        >
          <input
            type="text"
            maxLength={80}
            placeholder="Nome do cenário (ex: Full Combo + Handtrap sem Brick)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-white/[0.10] bg-[#14151B] px-3 py-1.5 text-xs font-semibold text-white placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
          />

          <div className="space-y-2.5">
            {clauses.map((clause, cIdx) => (
              <div key={clause.id}>
                {cIdx > 0 && (
                  <div className="my-2 flex items-center gap-2">
                    <div className="h-px flex-1 bg-white/[0.08]" />
                    <span className="rounded bg-sky-400/15 px-2 py-0.5 text-[10px] font-extrabold text-sky-300">
                      OU
                    </span>
                    <div className="h-px flex-1 bg-white/[0.08]" />
                  </div>
                )}

                <div className="rounded-lg border border-white/[0.08] bg-[#121318] p-2.5 space-y-2">
                  {clause.conditions.map((cond, idx) => (
                    <div key={cond.id} className="flex flex-wrap items-center gap-1.5">
                      {idx > 0 && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                          {isEn ? 'AND' : 'E'}
                        </span>
                      )}
                      <select
                        value={cond.categoryId}
                        onChange={(e) =>
                          updateCond(clause.id, cond.id, { categoryId: e.target.value })
                        }
                        className="flex-1 min-w-[140px] rounded border border-white/[0.10] bg-[#0A0B0E] px-2 py-1 text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                      >
                        {deckA.categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={cond.operator === '=' && cond.count === 0 ? 'NOT' : cond.operator}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === 'NOT') {
                            updateCond(clause.id, cond.id, { operator: '=', count: 0 });
                          } else {
                            updateCond(clause.id, cond.id, {
                              operator: val as ComparisonOperator,
                              count: cond.count === 0 ? 1 : cond.count,
                            });
                          }
                        }}
                        className="font-mono-num rounded border border-white/[0.10] bg-[#0A0B0E] px-2 py-1 text-xs font-bold text-amber-300 focus:border-amber-500/60 focus:outline-none"
                      >
                        <option value=">=">≥ ({isEn ? 'at least' : 'pelo menos'})</option>
                        <option value="=">= ({isEn ? 'exact' : 'exato'})</option>
                        <option value="<=">≤ ({isEn ? 'at most' : 'no máximo'})</option>
                        <option value="NOT">{isEn ? 'NOT open (= 0)' : 'NÃO abrir (= 0)'}</option>
                      </select>

                      {!(cond.operator === '=' && cond.count === 0) && (
                        <input
                          type="number"
                          min={0}
                          max={handSize}
                          value={cond.count}
                          onChange={(e) =>
                            updateCond(clause.id, cond.id, {
                              count: Math.min(
                                handSize,
                                Math.max(0, Math.floor(Number(e.target.value) || 0))
                              ),
                            })
                          }
                          className="font-mono-num w-14 rounded border border-white/[0.10] bg-[#0A0B0E] px-2 py-1 text-center text-xs font-bold text-white focus:border-amber-500/60 focus:outline-none"
                        />
                      )}

                      <button
                        type="button"
                        onClick={() => removeCond(clause.id, cond.id)}
                        className="p-1 text-zinc-500 hover:text-rose-400 transition-colors"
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
                    {isEn ? '+ Add condition (AND)' : '+ Adicionar condição (E)'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={addOrClause}
              className="rounded-lg border border-sky-400/30 bg-sky-400/10 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-400/20"
            >
              {isEn ? '+ Alternative (OR)' : '+ Alternativa (OU)'}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
            >
              {isEn ? 'Save Scenario' : 'Salvar Cenário'}
            </button>
          </div>
        </form>
      )}

      {/* Saved Scenarios List */}
      {deckA.scenarios.length === 0 ? (
        <div className="rounded-lg border border-dashed border-white/[0.10] py-6 text-center text-xs text-zinc-500">
          {isEn ? (
            <>
              No combined scenarios created yet. Click <strong>+ New Scenario</strong> to calculate
              combinations like <em>Starter ≥ 1 AND Extender ≥ 1 AND Brick = 0</em>.
            </>
          ) : (
            <>
              Nenhum cenário combinado criado ainda. Clique em <strong>+ Novo Cenário</strong> para
              calcular combinações como <em>Starter ≥ 1 E Extender ≥ 1 E Brick = 0</em>.
            </>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {scenarioEvaluations.map(({ sc, resA, resB, delta }) => {
            return (
              <div
                key={sc.id}
                className="rounded-xl border border-white/[0.08] bg-[#0D0E12] p-3 transition-colors hover:border-white/[0.15]"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="text-xs font-bold text-zinc-100">{sc.name}</span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          resA.method === 'exact'
                            ? 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/25'
                            : 'bg-purple-500/12 text-purple-300 border border-purple-500/25'
                        }`}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        {resA.method === 'exact'
                          ? isEn
                            ? 'Exact'
                            : 'Exato'
                          : isEn
                            ? 'Simulated 25k'
                            : 'Simulado 25k'}
                      </span>
                    </div>

                    {/* Visual formula chips */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px]">
                      {sc.clauses.map((cl, cIdx) => (
                        <React.Fragment key={cl.id}>
                          {cIdx > 0 && (
                            <span className="mx-1 font-extrabold text-sky-400">
                              {isEn ? 'OR' : 'OU'}
                            </span>
                          )}
                          <span className="inline-flex flex-wrap items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#14151B] px-2 py-0.5">
                            {cl.conditions.map((cond, idx) => {
                              const cat = catMap.get(cond.categoryId);
                              return (
                                <React.Fragment key={cond.id}>
                                  {idx > 0 && (
                                    <span className="text-[10px] font-bold text-amber-400">
                                      {isEn ? 'AND' : 'E'}
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-1 text-zinc-200">
                                    <span
                                      className="h-2 w-2 rounded-full"
                                      style={{ backgroundColor: cat?.color ?? '#94A3B8' }}
                                    />
                                    <span>{cat?.name ?? 'Categoria'}</span>
                                    <strong
                                      className={`font-mono-num ${
                                        cond.operator === '=' && cond.count === 0
                                          ? 'text-rose-400'
                                          : 'text-amber-300'
                                      }`}
                                    >
                                      {cond.operator === '=' && cond.count === 0
                                        ? isEn
                                          ? 'NOT (0)'
                                          : 'NÃO (0)'
                                        : `${
                                            cond.operator === '>='
                                              ? '≥'
                                              : cond.operator === '<='
                                                ? '≤'
                                                : '='
                                          }${cond.count}`}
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

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="font-mono-num text-xl font-extrabold text-zinc-100 leading-none">
                        {(resA.probability * 100).toFixed(1)}%
                      </div>
                      {resB && delta !== null && (
                        <div className="font-mono-num mt-1 text-[11px] text-sky-300">
                          {isSidePlanActive ? (isEn ? 'Post: ' : 'Pós: ') : 'B: '}
                          {(resB.probability * 100).toFixed(1)}%{' '}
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
                      onClick={() => startEditing(sc)}
                      title={isEn ? 'Edit scenario' : 'Editar cenário'}
                      aria-label={isEn ? 'Edit scenario' : 'Editar cenário'}
                      className="rounded p-2 sm:p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-amber-300 transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteScenario(sc.id)}
                      title={isEn ? 'Delete scenario' : 'Excluir cenário'}
                      aria-label={isEn ? 'Delete scenario' : 'Excluir cenário'}
                      className="rounded p-2 sm:p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-rose-400 transition-colors"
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
