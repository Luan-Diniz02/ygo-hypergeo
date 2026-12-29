import { create } from 'zustand';
import {
  ActiveTab,
  BanlistFormat,
  Category,
  CombinedScenario,
  DeckList,
  DeckSection,
  EdoProSearchFilters,
  YgoCard,
  getCardBanLimit,
  isExtraDeckCard,
} from '../types/ygo';
import { db } from '../services/db';
import { fetchCardsByIds } from '../services/ygoprodeck';
import { CATEGORY_PRESET_COLORS, createSampleDecks } from '../services/sampleDecks';
import { flattenEntries, groupPasscodes } from '../engine/ydke';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

const DEFAULT_FILTERS: EdoProSearchFilters = {
  query: '',
  category: '',
  subtype: '',
  attribute: '',
  race: '',
  levelExpr: '',
  scaleExpr: '',
  atkExpr: '',
  defExpr: '',
  limit: '',
  banlist: 'tcg',
  linkMarkers: [],
  sort: 'level_desc',
};

interface DeckStoreState {
  initialized: boolean;
  decks: DeckList[];
  activeDeckAId: string;
  activeDeckBId: string;
  compareMode: boolean;
  handSize: number;
  activeTab: ActiveTab;
  selectedCardId: number | null;
  activeBrushCategoryId: string | null;
  selectedCategoryId: string | null;
  cardCache: Record<number, YgoCard>;
  searchFilters: EdoProSearchFilters;
  toasts: ToastMessage[];

  // Undo / Redo stacks for active Deck A (Nielsen #3: User control and freedom)
  past: DeckList[];
  future: DeckList[];

  // Lifecycle
  initStore: () => Promise<void>;
  ensureCardsLoaded: (ids: number[]) => Promise<void>;
  cacheCards: (cards: YgoCard[]) => void;

  // Navigation & UI
  setActiveTab: (tab: ActiveTab) => void;
  setActiveDeckA: (id: string) => void;
  setActiveDeckB: (id: string) => void;
  setCompareMode: (enabled: boolean) => void;
  setHandSize: (n: number) => void;
  setSelectedCardId: (cardId: number | null) => void;
  setActiveBrushCategoryId: (catId: string | null) => void;
  setSelectedCategoryId: (catId: string | null) => void;
  setSearchFilters: (patch: Partial<EdoProSearchFilters>) => void;
  resetSearchFilters: () => void;

  // Toasts
  pushToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;

  // Deck CRUD
  createNewDeck: (name?: string) => void;
  duplicateDeck: (deckId: string, setAsCompareB?: boolean) => void;
  cloneAToB: () => void;
  swapDecksAB: () => void;
  renameDeck: (deckId: string, name: string) => void;
  setDeckBanlist: (deckId: string, banlist: BanlistFormat) => void;
  deleteDeck: (deckId: string) => void;
  clearActiveDeck: () => void;
  sortActiveDeck: () => void;
  shuffleActiveDeck: () => void;
  importDeckIds: (main: number[], extra: number[], side: number[], newName?: string) => Promise<void>;

  // Card operations on Deck A (with Undo history)
  addCardToDeck: (card: YgoCard, preferredSection?: DeckSection) => void;
  removeCardFromDeck: (cardId: number, section: DeckSection) => void;
  reorderCardInSection: (section: DeckSection, sourceCardId: number, targetCardId: number) => void;
  moveCardBetweenSections: (cardId: number, fromSection: DeckSection, toSection: DeckSection) => void;
  toggleCardCategory: (cardId: number, categoryId: string) => void;

  // Category operations on Deck A
  addCategory: (name: string, color?: string) => void;
  updateCategory: (catId: string, patch: Partial<Category>) => void;
  deleteCategory: (catId: string) => void;

  // Combined Scenario operations on Deck A
  addScenario: (scenario: CombinedScenario) => void;
  updateScenario: (scenarioId: string, scenario: CombinedScenario) => void;
  deleteScenario: (scenarioId: string) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;
}

function persistDeck(deck: DeckList) {
  db.decks.put(deck).catch(() => {});
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useDeckStore = create<DeckStoreState>((set, get) => {
  const mutateActiveDeck = (updater: (deck: DeckList) => DeckList, recordUndo = true) => {
    const state = get();
    const current = state.decks.find((d) => d.id === state.activeDeckAId);
    if (!current) return;

    const updated = { ...updater(structuredClone(current)), updatedAt: Date.now() };
    const nextDecks = state.decks.map((d) => (d.id === updated.id ? updated : d));

    set({
      decks: nextDecks,
      past: recordUndo ? [...state.past.slice(-24), structuredClone(current)] : state.past,
      future: recordUndo ? [] : state.future,
    });
    persistDeck(updated);
  };

  return {
    initialized: false,
    decks: [],
    activeDeckAId: '',
    activeDeckBId: '',
    compareMode: true,
    handSize: 5,
    activeTab: 'builder',
    selectedCardId: null,
    activeBrushCategoryId: null,
    selectedCategoryId: null,
    cardCache: {},
    searchFilters: { ...DEFAULT_FILTERS },
    toasts: [],
    past: [],
    future: [],

    initStore: async () => {
      if (get().initialized) return;
      let storedDecks = await db.decks.toArray();
      const freshSamples = createSampleDecks();

      if (storedDecks.length === 0) {
        storedDecks = freshSamples;
        await db.decks.bulkPut(storedDecks);
      } else {
        // Auto-repair legacy sample decks if they still contain old placeholder passcodes
        const badSampleIds = new Set([58069384, 66022706, 21495657, 47228077, 53981499]);
        let repaired = false;
        storedDecks = storedDecks.map((d) => {
          if (
            (d.id === 'deck-dragunity-40' || d.id === 'deck-dragunity-44') &&
            d.main.some((e) => badSampleIds.has(e.cardId))
          ) {
            const replacement = freshSamples.find((s) => s.id === d.id);
            if (replacement) {
              repaired = true;
              return replacement;
            }
          }
          return d;
        });
        if (repaired) {
          await db.decks.bulkPut(storedDecks);
        }
      }

      storedDecks.sort((a, b) => b.updatedAt - a.updatedAt);
      const deckA = storedDecks[0];
      const deckB = storedDecks[1] ?? storedDecks[0];

      set({
        initialized: true,
        decks: storedDecks,
        activeDeckAId: deckA.id,
        activeDeckBId: deckB.id,
        compareMode: false,
        selectedCategoryId: deckA.categories[0]?.id ?? null,
        selectedCardId: deckA.main[0]?.cardId ?? null,
      });

      // Hydrate all cards referenced in stored decks
      const allIds: number[] = [];
      for (const d of storedDecks) {
        d.main.forEach((e) => allIds.push(e.cardId));
        d.extra.forEach((e) => allIds.push(e.cardId));
        d.side.forEach((e) => allIds.push(e.cardId));
      }
      await get().ensureCardsLoaded(allIds);
    },

    ensureCardsLoaded: async (ids: number[]) => {
      const existing = get().cardCache;
      const missing = ids.filter((id) => !existing[id]);
      if (missing.length === 0) return;
      try {
        const fetched = await fetchCardsByIds(missing);
        if (Object.keys(fetched).length > 0) {
          set((s) => ({ cardCache: { ...s.cardCache, ...fetched } }));
        }
      } catch {
        // Non-fatal if offline; cached cards still display
      }
    },

    cacheCards: (cards: YgoCard[]) => {
      if (cards.length === 0) return;
      set((s) => {
        const next = { ...s.cardCache };
        for (const c of cards) next[c.id] = c;
        return { cardCache: next };
      });
    },

    setActiveTab: (tab) => set({ activeTab: tab }),
    setActiveDeckA: (id) => {
      const deck = get().decks.find((d) => d.id === id);
      set({
        activeDeckAId: id,
        past: [],
        future: [],
        activeBrushCategoryId: null,
        selectedCategoryId: deck?.categories[0]?.id ?? null,
      });
    },
    setActiveDeckB: (id) => set({ activeDeckBId: id }),
    setCompareMode: (enabled) => set({ compareMode: enabled }),
    setHandSize: (n) => set({ handSize: Math.max(1, Math.min(20, Math.floor(n))) }),
    setSelectedCardId: (cardId) => set({ selectedCardId: cardId }),
    setActiveBrushCategoryId: (catId) => set({ activeBrushCategoryId: catId }),
    setSelectedCategoryId: (catId) => set({ selectedCategoryId: catId }),
    setSearchFilters: (patch) =>
      set((s) => ({ searchFilters: { ...s.searchFilters, ...patch } })),
    resetSearchFilters: () =>
      set((s) => ({
        searchFilters: { ...DEFAULT_FILTERS, banlist: s.searchFilters.banlist },
      })),

    pushToast: (type, message) => {
      const id = uid('toast');
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, type, message }] }));
      setTimeout(() => {
        get().dismissToast(id);
      }, 3600);
    },

    dismissToast: (id) =>
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    createNewDeck: (name) => {
      const newDeck: DeckList = {
        id: uid('deck'),
        name: name?.trim() || `Novo Deck ${get().decks.length + 1}`,
        banlist: 'tcg',
        main: [],
        extra: [],
        side: [],
        categories: [
          { id: uid('cat'), name: 'Starters', color: '#10B981', target: 1 },
          { id: uid('cat'), name: 'Extenders', color: '#3B82F6', target: 1 },
          { id: uid('cat'), name: 'Handtraps', color: '#F43F5E', target: 1 },
          { id: uid('cat'), name: 'Bricks', color: '#A855F7', target: 1 },
        ],
        scenarios: [],
        updatedAt: Date.now(),
      };
      set((s) => ({
        decks: [newDeck, ...s.decks],
        activeDeckAId: newDeck.id,
        selectedCategoryId: newDeck.categories[0].id,
        past: [],
        future: [],
      }));
      persistDeck(newDeck);
      get().pushToast('success', `Deck "${newDeck.name}" criado.`);
    },

    duplicateDeck: (deckId, setAsCompareB = false) => {
      const state = get();
      const source = state.decks.find((d) => d.id === deckId);
      if (!source) return;
      const cloned: DeckList = {
        ...structuredClone(source),
        id: uid('deck'),
        name: `${source.name} (Variação)`,
        updatedAt: Date.now(),
      };
      set((s) => ({
        decks: [cloned, ...s.decks],
        ...(setAsCompareB
          ? { activeDeckBId: cloned.id, compareMode: true }
          : { activeDeckAId: cloned.id, past: [], future: [] }),
      }));
      persistDeck(cloned);
      get().pushToast(
        'success',
        setAsCompareB
          ? `Variação "${cloned.name}" criada como Deck B para comparação!`
          : `Deck "${cloned.name}" duplicado e selecionado.`
      );
    },

    cloneAToB: () => {
      get().duplicateDeck(get().activeDeckAId, true);
    },

    swapDecksAB: () => {
      const { activeDeckAId, activeDeckBId, decks } = get();
      if (!activeDeckBId || activeDeckAId === activeDeckBId) return;
      const nextA = decks.find((d) => d.id === activeDeckBId);
      set({
        activeDeckAId: activeDeckBId,
        activeDeckBId: activeDeckAId,
        past: [],
        future: [],
        selectedCategoryId: nextA?.categories[0]?.id ?? null,
      });
      get().pushToast('info', 'Deck A e Deck B invertidos.');
    },

    renameDeck: (deckId, name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      set((s) => {
        const decks = s.decks.map((d) =>
          d.id === deckId ? { ...d, name: trimmed, updatedAt: Date.now() } : d
        );
        const updated = decks.find((d) => d.id === deckId);
        if (updated) persistDeck(updated);
        return { decks };
      });
    },

    setDeckBanlist: (deckId, banlist) => {
      set((s) => {
        const decks = s.decks.map((d) =>
          d.id === deckId ? { ...d, banlist, updatedAt: Date.now() } : d
        );
        const updated = decks.find((d) => d.id === deckId);
        if (updated) persistDeck(updated);
        return {
          decks,
          searchFilters: { ...s.searchFilters, banlist },
        };
      });
    },

    deleteDeck: (deckId) => {
      const state = get();
      if (state.decks.length <= 1) {
        get().pushToast('warning', 'Você precisa manter pelo menos 1 deck.');
        return;
      }
      const remaining = state.decks.filter((d) => d.id !== deckId);
      db.decks.delete(deckId).catch(() => {});
      set({
        decks: remaining,
        activeDeckAId: state.activeDeckAId === deckId ? remaining[0].id : state.activeDeckAId,
        activeDeckBId: state.activeDeckBId === deckId ? (remaining[1] ?? remaining[0]).id : state.activeDeckBId,
      });
      get().pushToast('info', 'Deck removido.');
    },

    clearActiveDeck: () => {
      mutateActiveDeck((deck) => ({
        ...deck,
        main: [],
        extra: [],
        side: [],
      }));
      get().pushToast('info', 'Cartas limpas (Ctrl+Z para desfazer).');
    },

    sortActiveDeck: () => {
      const cache = get().cardCache;
      const getOrder = (cardId: number) => {
        const c = cache[cardId];
        if (!c) return 99;
        const t = c.type.toLowerCase();
        if (t.includes('spell')) return 20;
        if (t.includes('trap')) return 30;
        return 10 - ((c.level ?? c.linkval ?? 0) / 100);
      };
      mutateActiveDeck((deck) => ({
        ...deck,
        main: [...deck.main].sort(
          (a, b) =>
            getOrder(a.cardId) - getOrder(b.cardId) ||
            (cache[a.cardId]?.name ?? '').localeCompare(cache[b.cardId]?.name ?? '')
        ),
        extra: [...deck.extra].sort((a, b) =>
          (cache[a.cardId]?.type ?? '').localeCompare(cache[b.cardId]?.type ?? '') ||
          (cache[a.cardId]?.name ?? '').localeCompare(cache[b.cardId]?.name ?? '')
        ),
        side: [...deck.side].sort(
          (a, b) =>
            getOrder(a.cardId) - getOrder(b.cardId) ||
            (cache[a.cardId]?.name ?? '').localeCompare(cache[b.cardId]?.name ?? '')
        ),
      }));
      get().pushToast('info', 'Deck ordenado (Monstros → Magias → Armadilhas).');
    },

    shuffleActiveDeck: () => {
      mutateActiveDeck((deck) => {
        const copy = [...deck.main];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return { ...deck, main: copy };
      });
    },

    importDeckIds: async (mainIds, extraIds, sideIds, newName) => {
      await get().ensureCardsLoaded([...mainIds, ...extraIds, ...sideIds]);
      const cache = get().cardCache;

      // Sanitize: automatically move any Extra Deck monster out of Main into Extra
      const cleanMain: number[] = [];
      const cleanExtra: number[] = [...extraIds];
      for (const id of mainIds) {
        const card = cache[id];
        if (card && isExtraDeckCard(card)) {
          cleanExtra.push(id);
        } else {
          cleanMain.push(id);
        }
      }

      mutateActiveDeck((deck) => {
        const prevCatMap = new Map(deck.main.map((e) => [e.cardId, e.categoryIds]));
        const groupedMain = groupPasscodes(cleanMain).map((e) => ({
          cardId: e.cardId,
          count: e.count,
          categoryIds: prevCatMap.get(e.cardId) ?? [],
        }));
        return {
          ...deck,
          name: newName?.trim() || deck.name,
          main: groupedMain,
          extra: groupPasscodes(cleanExtra),
          side: groupPasscodes(sideIds),
        };
      });
      get().pushToast(
        'success',
        `Importado: ${cleanMain.length} Main / ${cleanExtra.length} Extra / ${sideIds.length} Side.`
      );
    },

    addCardToDeck: (card, preferredSection) => {
      const state = get();
      const deck = state.decks.find((d) => d.id === state.activeDeckAId);
      if (!deck) return;

      // Cache card immediately
      if (!state.cardCache[card.id]) {
        get().cacheCards([card]);
      }

      const isExtra = isExtraDeckCard(card);
      const targetSection: DeckSection =
        preferredSection === 'side' ? 'side' : isExtra ? 'extra' : 'main';

      // Count total copies across Main + Extra + Side
      const mainCount = deck.main.find((e) => e.cardId === card.id)?.count ?? 0;
      const extraCount = deck.extra.find((e) => e.cardId === card.id)?.count ?? 0;
      const sideCount = deck.side.find((e) => e.cardId === card.id)?.count ?? 0;
      const totalCopies = mainCount + extraCount + sideCount;

      if (totalCopies >= 3) {
        get().pushToast('warning', `Limite máximo de 3 cópias de "${card.name}" atingido.`);
        return;
      }

      const banLimit = getCardBanLimit(card, deck.banlist);
      if (totalCopies >= banLimit) {
        get().pushToast(
          'warning',
          `"${card.name}" está ${banLimit === 0 ? 'Banida' : `limitada a ${banLimit}`} na banlist ${deck.banlist.toUpperCase()}. Adicionada mesmo assim.`
        );
      }

      if (targetSection === 'main' && flattenEntries(deck.main).length >= 60) {
        get().pushToast('warning', 'O Main Deck atingiu o limite máximo de 60 cartas.');
        return;
      }
      if (targetSection === 'extra' && flattenEntries(deck.extra).length >= 15) {
        get().pushToast('warning', 'O Extra Deck atingiu o limite máximo de 15 cartas.');
        return;
      }
      if (targetSection === 'side' && flattenEntries(deck.side).length >= 15) {
        get().pushToast('warning', 'O Side Deck atingiu o limite máximo de 15 cartas.');
        return;
      }

      mutateActiveDeck((d) => {
        if (targetSection === 'main') {
          const existing = d.main.find((e) => e.cardId === card.id);
          if (existing) {
            existing.count += 1;
          } else {
            d.main.push({
              cardId: card.id,
              count: 1,
              categoryIds: state.activeBrushCategoryId ? [state.activeBrushCategoryId] : [],
            });
          }
        } else if (targetSection === 'extra') {
          const existing = d.extra.find((e) => e.cardId === card.id);
          if (existing) existing.count += 1;
          else d.extra.push({ cardId: card.id, count: 1 });
        } else {
          const existing = d.side.find((e) => e.cardId === card.id);
          if (existing) existing.count += 1;
          else d.side.push({ cardId: card.id, count: 1 });
        }
        return d;
      });
    },

    removeCardFromDeck: (cardId, section) => {
      mutateActiveDeck((d) => {
        const list = d[section];
        const idx = list.findIndex((e) => e.cardId === cardId);
        if (idx === -1) return d;
        if (list[idx].count > 1) {
          list[idx].count -= 1;
        } else {
          list.splice(idx, 1);
        }
        return d;
      });
    },

    reorderCardInSection: (section, sourceCardId, targetCardId) => {
      if (sourceCardId === targetCardId) return;
      mutateActiveDeck((d) => {
        if (section === 'main') {
          const fromIdx = d.main.findIndex((e) => e.cardId === sourceCardId);
          const toIdx = d.main.findIndex((e) => e.cardId === targetCardId);
          if (fromIdx === -1 || toIdx === -1) return d;
          const [moved] = d.main.splice(fromIdx, 1);
          d.main.splice(toIdx, 0, moved);
        } else {
          const list = d[section];
          const fromIdx = list.findIndex((e) => e.cardId === sourceCardId);
          const toIdx = list.findIndex((e) => e.cardId === targetCardId);
          if (fromIdx === -1 || toIdx === -1) return d;
          const [moved] = list.splice(fromIdx, 1);
          list.splice(toIdx, 0, moved);
        }
        return d;
      });
    },

    moveCardBetweenSections: (cardId, fromSection, toSection) => {
      if (fromSection === toSection) return;
      const cache = get().cardCache;
      const card = cache[cardId];
      const isExtra = card ? isExtraDeckCard(card) : false;

      // Enforce Main vs Extra Deck monster rules automatically
      let resolvedTarget = toSection;
      if (resolvedTarget === 'main' && isExtra) resolvedTarget = 'extra';
      if (resolvedTarget === 'extra' && !isExtra) resolvedTarget = 'main';
      if (fromSection === resolvedTarget) return;

      mutateActiveDeck((d) => {
        const srcList = d[fromSection];
        const srcIdx = srcList.findIndex((e) => e.cardId === cardId);
        if (srcIdx === -1) return d;

        // Check destination capacity
        if (resolvedTarget === 'main' && flattenEntries(d.main).length >= 60) return d;
        if (resolvedTarget === 'extra' && flattenEntries(d.extra).length >= 15) return d;
        if (resolvedTarget === 'side' && flattenEntries(d.side).length >= 15) return d;

        // Remove 1 copy from source
        if (srcList[srcIdx].count > 1) {
          srcList[srcIdx].count -= 1;
        } else {
          srcList.splice(srcIdx, 1);
        }

        // Add 1 copy to target
        if (resolvedTarget === 'main') {
          const existing = d.main.find((e) => e.cardId === cardId);
          if (existing) existing.count += 1;
          else d.main.push({ cardId, count: 1, categoryIds: [] });
        } else {
          const dstList = d[resolvedTarget];
          const existing = dstList.find((e) => e.cardId === cardId);
          if (existing) existing.count += 1;
          else dstList.push({ cardId, count: 1 });
        }
        return d;
      });
    },

    toggleCardCategory: (cardId, categoryId) => {
      mutateActiveDeck((d) => {
        const entry = d.main.find((e) => e.cardId === cardId);
        if (!entry) return d;
        if (entry.categoryIds.includes(categoryId)) {
          entry.categoryIds = entry.categoryIds.filter((id) => id !== categoryId);
        } else {
          entry.categoryIds = [...entry.categoryIds, categoryId];
        }
        return d;
      });
    },

    addCategory: (name, color) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const newId = uid('cat');
      mutateActiveDeck((d) => {
        const nextColor =
          color || CATEGORY_PRESET_COLORS[d.categories.length % CATEGORY_PRESET_COLORS.length];
        d.categories.push({ id: newId, name: trimmed, color: nextColor, target: 1 });
        return d;
      });
      set({ selectedCategoryId: newId });
    },

    updateCategory: (catId, patch) => {
      mutateActiveDeck((d) => {
        d.categories = d.categories.map((c) => (c.id === catId ? { ...c, ...patch } : c));
        return d;
      }, false);
    },

    deleteCategory: (catId) => {
      mutateActiveDeck((d) => {
        d.categories = d.categories.filter((c) => c.id !== catId);
        d.main.forEach((e) => {
          e.categoryIds = e.categoryIds.filter((id) => id !== catId);
        });
        d.scenarios = d.scenarios
          .map((sc) => ({
            ...sc,
            clauses: sc.clauses
              .map((cl) => ({
                ...cl,
                conditions: cl.conditions.filter((cond) => cond.categoryId !== catId),
              }))
              .filter((cl) => cl.conditions.length > 0),
          }))
          .filter((sc) => sc.clauses.length > 0);
        return d;
      });
      const deck = get().decks.find((d) => d.id === get().activeDeckAId);
      if (get().selectedCategoryId === catId) {
        set({ selectedCategoryId: deck?.categories[0]?.id ?? null });
      }
      if (get().activeBrushCategoryId === catId) {
        set({ activeBrushCategoryId: null });
      }
    },

    addScenario: (scenario) => {
      mutateActiveDeck((d) => {
        d.scenarios.push(scenario);
        return d;
      });
      get().pushToast('success', `Cenário "${scenario.name}" salvo!`);
    },

    updateScenario: (scenarioId, scenario) => {
      mutateActiveDeck((d) => {
        d.scenarios = d.scenarios.map((sc) => (sc.id === scenarioId ? scenario : sc));
        return d;
      });
    },

    deleteScenario: (scenarioId) => {
      mutateActiveDeck((d) => {
        d.scenarios = d.scenarios.filter((sc) => sc.id !== scenarioId);
        return d;
      });
    },

    undo: () => {
      const state = get();
      if (state.past.length === 0) return;
      const previous = state.past[state.past.length - 1];
      const current = state.decks.find((d) => d.id === state.activeDeckAId);
      if (!current) return;

      const nextDecks = state.decks.map((d) => (d.id === previous.id ? previous : d));
      set({
        decks: nextDecks,
        past: state.past.slice(0, -1),
        future: [structuredClone(current), ...state.future.slice(0, 24)],
      });
      persistDeck(previous);
      get().pushToast('info', 'Alteração desfeita (Ctrl+Z).');
    },

    redo: () => {
      const state = get();
      if (state.future.length === 0) return;
      const next = state.future[0];
      const current = state.decks.find((d) => d.id === state.activeDeckAId);
      if (!current) return;

      const nextDecks = state.decks.map((d) => (d.id === next.id ? next : d));
      set({
        decks: nextDecks,
        past: [...state.past.slice(-24), structuredClone(current)],
        future: state.future.slice(1),
      });
      persistDeck(next);
      get().pushToast('info', 'Alteração refeita (Ctrl+Y).');
    },
  };
});
