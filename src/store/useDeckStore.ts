import { create } from 'zustand';
import {
  ActiveTab,
  BanlistFormat,
  Category,
  CombinedScenario,
  DeckList,
  DeckSection,
  EdoProSearchFilters,
  SidePlan,
  TurnContext,
  TurnScope,
  YgoCard,
  getCardBanLimit,
  isExtraDeckCard,
  normalizeDeckList,
} from '../types/ygo';
import { db } from '../services/db';
import { fetchCardsByIds, syncBanlistCache } from '../services/ygoprodeck';
import { CATEGORY_PRESET_COLORS, createSampleDecks } from '../services/sampleDecks';
import { autoTagDeckStaples } from '../engine/stapleTagger';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
  groupKey?: string;
}

export type AppLocale = 'pt' | 'en';

function getInitialLocale(): AppLocale {
  if (typeof window === 'undefined') return 'pt';
  try {
    const saved = window.localStorage.getItem('ygo-hypergeo-locale');
    if (saved === 'en' || saved === 'pt') return saved;
  } catch {
    // Ignore storage errors in private mode
  }
  return 'pt';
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
  locale: AppLocale;
  decks: DeckList[];
  activeDeckAId: string;
  activeDeckBId: string;
  activeSidePlanId: string | null;
  compareMode: boolean;
  handSize: number;
  turnOrder: TurnContext;
  activeTab: ActiveTab;
  selectedCardId: number | null;
  pinnedCardId: number | null;
  activeBrushCategoryId: string | null;
  selectedCategoryId: string | null;
  cardCache: Record<number, YgoCard>;
  searchFilters: EdoProSearchFilters;
  toasts: ToastMessage[];

  past: DeckList[];
  future: DeckList[];

  initStore: () => Promise<void>;
  ensureCardsLoaded: (ids: number[]) => Promise<void>;
  cacheCards: (cards: YgoCard[]) => void;

  setActiveTab: (tab: ActiveTab) => void;
  setLocale: (locale: AppLocale) => void;
  setActiveDeckA: (id: string) => void;
  setActiveDeckB: (id: string) => void;
  setActiveSidePlanId: (planId: string | null) => void;
  setCompareMode: (enabled: boolean) => void;
  setHandSize: (n: number) => void;
  setTurnPreset: (turn: TurnContext) => void;
  setSelectedCardId: (cardId: number | null) => void;
  setPinnedCardId: (cardId: number | null) => void;
  hoverCardId: (cardId: number) => void;
  setActiveBrushCategoryId: (catId: string | null) => void;
  setSelectedCategoryId: (catId: string | null) => void;
  setSearchFilters: (patch: Partial<EdoProSearchFilters>) => void;
  resetSearchFilters: () => void;

  pushToast: (
    type: ToastMessage['type'],
    message: string,
    options?: { groupKey?: string; durationMs?: number }
  ) => void;
  dismissToast: (id: string) => void;

  createNewDeck: (name?: string) => void;
  duplicateDeck: (deckId: string, setAsCompareB?: boolean) => void;
  addSidePlan: (plan: Omit<SidePlan, 'id'>) => string;
  updateSidePlan: (planId: string, patch: Partial<SidePlan>) => void;
  deleteSidePlan: (planId: string) => void;
  importSharedDeck: (deck: DeckList) => Promise<void>;
  cloneAToB: () => void;
  swapDecksAB: () => void;
  renameDeck: (deckId: string, name: string) => void;
  setDeckBanlist: (deckId: string, banlist: BanlistFormat) => void;
  deleteDeck: (deckId: string) => void;
  clearActiveDeck: () => void;
  sortActiveDeck: () => void;
  shuffleActiveDeck: () => void;
  importDeckIds: (
    main: number[],
    extra: number[],
    side: number[],
    newName?: string
  ) => Promise<void>;

  addCardToDeck: (card: YgoCard, preferredSection?: DeckSection) => void;
  removeCardAtIndex: (section: DeckSection, index: number) => void;
  reorderSlotInSection: (section: DeckSection, fromIndex: number, toIndex: number) => void;
  moveSlotBetweenSections: (
    fromSection: DeckSection,
    fromIndex: number,
    toSection: DeckSection,
    toIndex?: number
  ) => void;
  toggleCardCategory: (cardId: number, categoryId: string) => void;
  cycleCardCategoryScope: (cardId: number, categoryId: string) => void;
  setCardHoptOverride: (cardId: number, isHopt: boolean | null) => void;
  autoTagStaples: () => void;

  addCategory: (name: string, color?: string) => void;
  updateCategory: (catId: string, patch: Partial<Category>) => void;
  deleteCategory: (catId: string) => void;

  addScenario: (scenario: CombinedScenario) => void;
  updateScenario: (scenarioId: string, scenario: CombinedScenario) => void;
  deleteScenario: (scenarioId: string) => void;

  undo: () => void;
  redo: () => void;
}

function persistDeck(deck: DeckList, onError?: (err: unknown) => void) {
  db.decks.put(deck).catch((err) => {
    onError?.(err);
  });
}

function pickDistinctDeckB(
  decks: DeckList[],
  deckAId: string,
  preferredBId?: string
): string {
  if (
    preferredBId &&
    preferredBId !== deckAId &&
    decks.some((d) => d.id === preferredBId)
  ) {
    return preferredBId;
  }
  return decks.find((d) => d.id !== deckAId)?.id ?? '';
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useDeckStore = create<DeckStoreState>((set, get) => {
  const handlePersistError = (err: unknown) => {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    const isEn = get().locale === 'en';
    get().pushToast(
      'warning',
      isQuota
        ? isEn
          ? 'Local storage quota exceeded. Export your deck via YDKE/.ydk to avoid data loss.'
          : 'Espaço de armazenamento local esgotado. Exporte seu deck via YDKE/.ydk para não perder alterações.'
        : isEn
          ? 'Could not save changes to local storage.'
          : 'Não foi possível salvar as alterações no armazenamento local.',
      { groupKey: 'persist-error' }
    );
  };

  const saveDeck = (deck: DeckList) => persistDeck(deck, handlePersistError);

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
    saveDeck(updated);
  };

  return {
    initialized: false,
    locale: getInitialLocale(),
    decks: [],
    activeDeckAId: '',
    activeDeckBId: '',
    activeSidePlanId: null,
    compareMode: false,
    handSize: 5,
    turnOrder: 'first',
    activeTab: 'builder',
    selectedCardId: null,
    pinnedCardId: null,
    activeBrushCategoryId: null,
    selectedCategoryId: null,
    cardCache: {},
    searchFilters: { ...DEFAULT_FILTERS },
    toasts: [],
    past: [],
    future: [],

    initStore: async () => {
      if (get().initialized) return;
      const freshSamples = createSampleDecks();
      let storedDecks: DeckList[];
      let storageUnavailable = false;

      try {
        const rawStored = await db.decks.toArray();

        if (rawStored.length === 0) {
          storedDecks = freshSamples;
          await db.decks.bulkPut(storedDecks);
        } else {
          const needsMigration = rawStored.some((raw) => {
            const r = raw as unknown as Record<string, unknown>;
            const arr = r.main as unknown[] | undefined;
            return Array.isArray(arr) && arr.length > 0 && typeof arr[0] === 'object';
          });
          storedDecks = rawStored.map((r) => normalizeDeckList(r));

          const legacyIds = new Set([
            'deck-dragunity-40',
            'deck-dragunity-44',
            'deck-mathmech-ignister',
            'deck-mathmech-firewall',
          ]);
          const hasLegacy = storedDecks.some((d) => legacyIds.has(d.id));
          const hasNewSamples = storedDecks.some(
            (d) => d.id === 'deck-angelechy-40' || d.id === 'deck-angelechy-toon-44'
          );

          if (hasLegacy && !hasNewSamples) {
            const customDecks = storedDecks.filter((d) => !legacyIds.has(d.id));
            await db.decks.bulkDelete(Array.from(legacyIds));
            storedDecks = [...freshSamples, ...customDecks];
            await db.decks.bulkPut(storedDecks);
          } else if (needsMigration) {
            await db.decks.bulkPut(storedDecks);
          }
        }
      } catch {
        storageUnavailable = true;
        storedDecks = freshSamples;
      }

      storedDecks.sort((a, b) => b.updatedAt - a.updatedAt);
      const deckA = storedDecks[0];
      const deckBId = pickDistinctDeckB(storedDecks, deckA.id);

      set({
        initialized: true,
        decks: storedDecks,
        activeDeckAId: deckA.id,
        activeDeckBId: deckBId,
        compareMode: false,
        selectedCategoryId: deckA.categories[0]?.id ?? null,
        selectedCardId: deckA.main[0] ?? null,
      });

      if (storageUnavailable) {
        const isEn = get().locale === 'en';
        get().pushToast(
          'warning',
          isEn
            ? 'Local storage (IndexedDB) is unavailable. Running in temporary memory mode.'
            : 'Armazenamento local (IndexedDB) indisponível. Operando em modo temporário em memória.'
        );
      }

      const allIds: number[] = [];
      for (const d of storedDecks) {
        allIds.push(...d.main, ...d.extra, ...d.side);
      }
      await get().ensureCardsLoaded(allIds);

      // Refresh cached banlist statuses in the background (24h TTL)
      syncBanlistCache()
        .then((updated) => {
          if (updated.length > 0) {
            get().cacheCards(updated);
          }
        })
        .catch(() => {});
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
        // Non-fatal if offline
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
    setLocale: (locale) => {
      try {
        window.localStorage.setItem('ygo-hypergeo-locale', locale);
      } catch {
        // Ignore storage errors
      }
      set({ locale });
    },
    setActiveDeckA: (id) => {
      const state = get();
      const deck = state.decks.find((d) => d.id === id);
      const nextDeckBId =
        state.activeDeckBId === id
          ? pickDistinctDeckB(state.decks, id, state.activeDeckAId)
          : pickDistinctDeckB(state.decks, id, state.activeDeckBId);
      set({
        activeDeckAId: id,
        activeDeckBId: nextDeckBId,
        activeSidePlanId: null,
        past: [],
        future: [],
        activeBrushCategoryId: null,
        pinnedCardId: null,
        selectedCategoryId: deck?.categories[0]?.id ?? null,
        selectedCardId: deck?.main[0] ?? null,
      });
    },
    setActiveDeckB: (id) => {
      const state = get();
      if (id === state.activeDeckAId) return;
      set({ activeDeckBId: id });
    },
    setActiveSidePlanId: (planId) => {
      const state = get();
      const deck = state.decks.find((d) => d.id === state.activeDeckAId);
      const plan = planId ? (deck?.sidePlans ?? []).find((p) => p.id === planId) : null;
      if (plan && (plan.outIds.length === 0 || plan.outIds.length !== plan.inIds.length)) {
        get().pushToast(
          'warning',
          state.locale === 'en'
            ? `Plan "${plan.name}" must swap the same number of cards (${plan.outIds.length} OUT · ${plan.inIds.length} IN).`
            : `O plano "${plan.name}" precisa ter a mesma quantidade saindo e entrando (${plan.outIds.length} OUT · ${plan.inIds.length} IN).`
        );
        return;
      }
      set({
        activeSidePlanId: plan ? plan.id : null,
        ...(plan
          ? {
              turnOrder: plan.turnOrder,
              handSize: plan.turnOrder === 'first' ? 5 : 6,
            }
          : {}),
      });
    },
    setCompareMode: (enabled) => {
      const state = get();
      set({
        compareMode: enabled,
        ...(enabled
          ? {
              activeDeckBId: pickDistinctDeckB(
                state.decks,
                state.activeDeckAId,
                state.activeDeckBId
              ),
            }
          : {}),
      });
    },
    setHandSize: (n) => set({ handSize: Math.max(1, Math.min(20, Math.floor(n))) }),
    setTurnPreset: (turn) =>
      set({
        turnOrder: turn,
        handSize: turn === 'first' ? 5 : 6,
      }),
    setSelectedCardId: (cardId) => set({ selectedCardId: cardId }),
    setPinnedCardId: (cardId) =>
      set((s) => ({
        pinnedCardId: cardId,
        selectedCardId: cardId !== null ? cardId : s.selectedCardId,
      })),
    hoverCardId: (cardId) => {
      if (get().pinnedCardId !== null) return;
      if (get().selectedCardId !== cardId) {
        set({ selectedCardId: cardId });
      }
    },
    setActiveBrushCategoryId: (catId) => set({ activeBrushCategoryId: catId }),
    setSelectedCategoryId: (catId) => set({ selectedCategoryId: catId }),
    setSearchFilters: (patch) =>
      set((s) => ({ searchFilters: { ...s.searchFilters, ...patch } })),
    resetSearchFilters: () =>
      set((s) => ({
        searchFilters: { ...DEFAULT_FILTERS, banlist: s.searchFilters.banlist },
      })),

    pushToast: (type, message, options) => {
      const id = uid('toast');
      const groupKey = options?.groupKey;
      const durationMs = options?.durationMs ?? 3600;
      set((s) => {
        const filtered = groupKey
          ? s.toasts.filter((t) => t.groupKey !== groupKey)
          : s.toasts;
        return { toasts: [...filtered.slice(-3), { id, type, message, groupKey }] };
      });
      setTimeout(() => {
        get().dismissToast(id);
      }, durationMs);
    },

    dismissToast: (id) =>
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    createNewDeck: (name) => {
      const isEn = get().locale === 'en';
      const newDeck: DeckList = {
        id: uid('deck'),
        name:
          (name?.trim().slice(0, 80)) ||
          (isEn ? `New Deck ${get().decks.length + 1}` : `Novo Deck ${get().decks.length + 1}`),
        banlist: 'tcg',
        main: [],
        extra: [],
        side: [],
        cardCategories: {},
        categories: [
          { id: uid('cat'), name: 'Starters', color: '#10B981', target: 1 },
          { id: uid('cat'), name: 'Extenders', color: '#3B82F6', target: 1 },
          { id: uid('cat'), name: 'Handtraps', color: '#F43F5E', target: 1 },
          { id: uid('cat'), name: 'Bricks', color: '#A855F7', target: 1 },
        ],
        scenarios: [],
        updatedAt: Date.now(),
      };
      set((s) => {
        const nextDecks = [newDeck, ...s.decks];
        return {
          decks: nextDecks,
          activeDeckAId: newDeck.id,
          activeDeckBId: pickDistinctDeckB(nextDecks, newDeck.id, s.activeDeckBId),
          activeSidePlanId: null,
          activeBrushCategoryId: null,
          pinnedCardId: null,
          selectedCategoryId: newDeck.categories[0].id,
          selectedCardId: null,
          past: [],
          future: [],
        };
      });
      saveDeck(newDeck);
      get().pushToast(
        'success',
        isEn ? `Deck "${newDeck.name}" created.` : `Deck "${newDeck.name}" criado.`
      );
    },

    duplicateDeck: (deckId, setAsCompareB = false) => {
      const state = get();
      const isEn = state.locale === 'en';
      const source = state.decks.find((d) => d.id === deckId);
      if (!source) return;
      const cloned: DeckList = {
        ...structuredClone(source),
        id: uid('deck'),
        name: `${source.name} (${isEn ? 'Variant' : 'Variação'})`.slice(0, 80),
        updatedAt: Date.now(),
      };
      set((s) => {
        const nextDecks = [cloned, ...s.decks];
        return {
          decks: nextDecks,
          ...(setAsCompareB
            ? { activeDeckBId: cloned.id, compareMode: true }
            : {
                activeDeckAId: cloned.id,
                activeDeckBId: pickDistinctDeckB(nextDecks, cloned.id, s.activeDeckBId),
                activeSidePlanId: null,
                activeBrushCategoryId: null,
                pinnedCardId: null,
                selectedCategoryId: cloned.categories[0]?.id ?? null,
                selectedCardId: cloned.main[0] ?? null,
                past: [],
                future: [],
              }),
        };
      });
      saveDeck(cloned);
      get().pushToast(
        'success',
        setAsCompareB
          ? isEn
            ? `Variant "${cloned.name}" created as Deck B for comparison!`
            : `Variação "${cloned.name}" criada como Deck B para comparação!`
          : isEn
            ? `Deck "${cloned.name}" duplicated and selected.`
            : `Deck "${cloned.name}" duplicado e selecionado.`
      );
    },

    cloneAToB: () => {
      get().duplicateDeck(get().activeDeckAId, true);
    },

    addSidePlan: (plan) => {
      const id = uid('sp');
      const newPlan: SidePlan = { ...plan, id };
      mutateActiveDeck((d) => ({
        ...d,
        sidePlans: [...(d.sidePlans ?? []), newPlan],
      }));
      return id;
    },

    updateSidePlan: (planId, patch) => {
      mutateActiveDeck((d) => ({
        ...d,
        sidePlans: (d.sidePlans ?? []).map((p) => (p.id === planId ? { ...p, ...patch } : p)),
      }));
      const state = get();
      if (state.activeSidePlanId === planId) {
        const deck = state.decks.find((d) => d.id === state.activeDeckAId);
        const updatedPlan = (deck?.sidePlans ?? []).find((p) => p.id === planId);
        if (
          !updatedPlan ||
          updatedPlan.outIds.length === 0 ||
          updatedPlan.outIds.length !== updatedPlan.inIds.length
        ) {
          set({ activeSidePlanId: null });
        } else if (patch.turnOrder) {
          set({
            turnOrder: updatedPlan.turnOrder,
            handSize: updatedPlan.turnOrder === 'first' ? 5 : 6,
          });
        }
      }
    },

    deleteSidePlan: (planId) => {
      mutateActiveDeck((d) => ({
        ...d,
        sidePlans: (d.sidePlans ?? []).filter((p) => p.id !== planId),
      }));
      if (get().activeSidePlanId === planId) {
        set({ activeSidePlanId: null });
      }
    },

    importSharedDeck: async (sharedDeck) => {
      const normalized = normalizeDeckList(sharedDeck);
      set((s) => {
        const nextDecks = [normalized, ...s.decks];
        return {
          decks: nextDecks,
          activeDeckAId: normalized.id,
          activeDeckBId: pickDistinctDeckB(nextDecks, normalized.id, s.activeDeckBId),
          activeSidePlanId: null,
          activeBrushCategoryId: null,
          pinnedCardId: null,
          selectedCategoryId: normalized.categories[0]?.id ?? null,
          selectedCardId: normalized.main[0] ?? null,
          past: [],
          future: [],
        };
      });
      saveDeck(normalized);
      await get().ensureCardsLoaded([...normalized.main, ...normalized.extra, ...normalized.side]);
      get().pushToast(
        'success',
        get().locale === 'en'
          ? `Shared deck "${normalized.name}" imported with categories & scenarios!`
          : `Deck compartilhado "${normalized.name}" importado com categorias e cenários!`
      );
    },

    swapDecksAB: () => {
      const { activeDeckAId, activeDeckBId, decks } = get();
      if (!activeDeckBId || activeDeckAId === activeDeckBId) return;
      const nextA = decks.find((d) => d.id === activeDeckBId);
      set({
        activeDeckAId: activeDeckBId,
        activeDeckBId: activeDeckAId,
        activeSidePlanId: null,
        activeBrushCategoryId: null,
        pinnedCardId: null,
        past: [],
        future: [],
        selectedCategoryId: nextA?.categories[0]?.id ?? null,
      });
      get().pushToast(
        'info',
        get().locale === 'en' ? 'Deck A and Deck B swapped.' : 'Deck A e Deck B invertidos.'
      );
    },

    renameDeck: (deckId, name) => {
      const cleaned = name.trim().slice(0, 80);
      if (!cleaned) return;
      set((s) => {
        const decks = s.decks.map((d) =>
          d.id === deckId ? { ...d, name: cleaned, updatedAt: Date.now() } : d
        );
        const updated = decks.find((d) => d.id === deckId);
        if (updated) saveDeck(updated);
        return { decks };
      });
    },

    setDeckBanlist: (deckId, banlist) => {
      set((s) => {
        const decks = s.decks.map((d) =>
          d.id === deckId ? { ...d, banlist, updatedAt: Date.now() } : d
        );
        const updated = decks.find((d) => d.id === deckId);
        if (updated) saveDeck(updated);
        return {
          decks,
          searchFilters: { ...s.searchFilters, banlist },
        };
      });
    },

    deleteDeck: (deckId) => {
      const state = get();
      const isEn = state.locale === 'en';
      if (state.decks.length <= 1) {
        get().pushToast(
          'warning',
          isEn ? 'You must keep at least 1 deck.' : 'Você precisa manter pelo menos 1 deck.'
        );
        return;
      }
      const remaining = state.decks.filter((d) => d.id !== deckId);
      db.decks.delete(deckId).catch(() => {});
      const switchedA = state.activeDeckAId === deckId;
      const nextA = switchedA ? remaining[0] : state.decks.find((d) => d.id === state.activeDeckAId);
      const nextAId = nextA?.id ?? remaining[0].id;
      const nextBId = pickDistinctDeckB(
        remaining,
        nextAId,
        state.activeDeckBId === deckId ? undefined : state.activeDeckBId
      );
      set({
        decks: remaining,
        activeDeckAId: nextAId,
        activeDeckBId: nextBId,
        compareMode: remaining.length > 1 ? state.compareMode : false,
        ...(switchedA
          ? {
              activeSidePlanId: null,
              activeBrushCategoryId: null,
              pinnedCardId: null,
              past: [],
              future: [],
              selectedCategoryId: nextA?.categories[0]?.id ?? null,
              selectedCardId: nextA?.main[0] ?? null,
            }
          : {}),
      });
      get().pushToast('info', isEn ? 'Deck deleted.' : 'Deck removido.');
    },

    clearActiveDeck: () => {
      mutateActiveDeck((deck) => ({
        ...deck,
        main: [],
        extra: [],
        side: [],
      }));
      set({ activeSidePlanId: null });
      const isEn = get().locale === 'en';
      get().pushToast(
        'info',
        isEn ? 'Cards cleared (Ctrl+Z to undo).' : 'Cartas limpas (Ctrl+Z para desfazer).'
      );
    },

    sortActiveDeck: () => {
      const cache = get().cardCache;
      const getOrder = (cardId: number) => {
        const c = cache[cardId];
        if (!c) return 99;
        const t = c.type.toLowerCase();
        if (t.includes('spell')) return 20;
        if (t.includes('trap')) return 30;
        return 10 - (c.level ?? c.linkval ?? 0) / 100;
      };
      const sortFn = (a: number, b: number) =>
        getOrder(a) - getOrder(b) ||
        (cache[a]?.name ?? '').localeCompare(cache[b]?.name ?? '') ||
        a - b;

      mutateActiveDeck((deck) => ({
        ...deck,
        main: [...deck.main].sort(sortFn),
        extra: [...deck.extra].sort(
          (a, b) =>
            (cache[a]?.type ?? '').localeCompare(cache[b]?.type ?? '') ||
            (cache[a]?.name ?? '').localeCompare(cache[b]?.name ?? '') ||
            a - b
        ),
        side: [...deck.side].sort(sortFn),
      }));
      get().pushToast(
        'info',
        get().locale === 'en'
          ? 'Deck sorted (Monsters → Spells → Traps).'
          : 'Deck ordenado (Monstros → Magias → Armadilhas).'
      );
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

      // Preserve 1:1 exact slot order while sanitizing Extra Deck monsters out of Main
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

      mutateActiveDeck((deck) => ({
        ...deck,
        name: newName?.trim().slice(0, 80) || deck.name,
        main: cleanMain,
        extra: cleanExtra,
        side: [...sideIds],
      }));
      set({ activeSidePlanId: null });
      const isEn = get().locale === 'en';
      get().pushToast(
        'success',
        isEn
          ? `Imported (original order preserved): ${cleanMain.length} Main / ${cleanExtra.length} Extra / ${sideIds.length} Side.`
          : `Importado (ordem original preservada): ${cleanMain.length} Main / ${cleanExtra.length} Extra / ${sideIds.length} Side.`
      );
    },

    addCardToDeck: (card, preferredSection) => {
      const state = get();
      const isEn = state.locale === 'en';
      const deck = state.decks.find((d) => d.id === state.activeDeckAId);
      if (!deck) return;

      if (!state.cardCache[card.id]) {
        get().cacheCards([card]);
      }

      const isExtra = isExtraDeckCard(card);
      const targetSection: DeckSection =
        preferredSection === 'side' ? 'side' : isExtra ? 'extra' : 'main';

      const totalCopies =
        deck.main.filter((id) => id === card.id).length +
        deck.extra.filter((id) => id === card.id).length +
        deck.side.filter((id) => id === card.id).length;

      if (totalCopies >= 3) {
        get().pushToast(
          'warning',
          isEn
            ? `Maximum limit of 3 copies of "${card.name}" reached.`
            : `Limite máximo de 3 cópias de "${card.name}" atingido.`
        );
        return;
      }

      const banLimit = getCardBanLimit(card, deck.banlist);
      const exceededBanLimit = totalCopies >= banLimit;
      if (exceededBanLimit) {
        get().pushToast(
          'warning',
          isEn
            ? `"${card.name}" is ${banLimit === 0 ? 'Forbidden' : `limited to ${banLimit}`} on the ${deck.banlist.toUpperCase()} banlist. Added anyway.`
            : `"${card.name}" está ${banLimit === 0 ? 'Banida' : `limitada a ${banLimit}`} na banlist ${deck.banlist.toUpperCase()}. Adicionada mesmo assim.`
        );
      }

      if (targetSection === 'main' && deck.main.length >= 60) {
        get().pushToast(
          'warning',
          isEn
            ? 'Main Deck reached the 60-card maximum.'
            : 'O Main Deck atingiu o limite máximo de 60 cartas.'
        );
        return;
      }
      if (targetSection === 'extra' && deck.extra.length >= 15) {
        get().pushToast(
          'warning',
          isEn
            ? 'Extra Deck reached the 15-card maximum.'
            : 'O Extra Deck atingiu o limite máximo de 15 cartas.'
        );
        return;
      }
      if (targetSection === 'side' && deck.side.length >= 15) {
        get().pushToast(
          'warning',
          isEn
            ? 'Side Deck reached the 15-card maximum.'
            : 'O Side Deck atingiu o limite máximo de 15 cartas.'
        );
        return;
      }

      mutateActiveDeck((d) => {
        d[targetSection].push(card.id);
        if (
          (targetSection === 'main' || targetSection === 'side') &&
          state.activeBrushCategoryId &&
          !(d.cardCategories[card.id] ?? []).includes(state.activeBrushCategoryId)
        ) {
          d.cardCategories[card.id] = [
            ...(d.cardCategories[card.id] ?? []),
            state.activeBrushCategoryId,
          ];
        }
        return d;
      });

      if (!exceededBanLimit) {
        const sectionLabel =
          targetSection === 'main' ? 'Main' : targetSection === 'extra' ? 'Extra' : 'Side';
        get().pushToast(
          'success',
          `+1 ${card.name} → ${sectionLabel} (${totalCopies + 1}/3)`,
          { groupKey: 'deck-card-mutation', durationMs: 2000 }
        );
      }
    },

    removeCardAtIndex: (section, index) => {
      const state = get();
      const deck = state.decks.find((d) => d.id === state.activeDeckAId);
      const removedCardId =
        deck && index >= 0 && index < deck[section].length ? deck[section][index] : undefined;

      mutateActiveDeck((d) => {
        if (index < 0 || index >= d[section].length) return d;
        d[section].splice(index, 1);
        return d;
      });

      if (removedCardId != null) {
        const cardName = state.cardCache[removedCardId]?.name ?? `#${removedCardId}`;
        const sectionLabel =
          section === 'main' ? 'Main' : section === 'extra' ? 'Extra' : 'Side';
        get().pushToast('info', `-1 ${cardName} (${sectionLabel})`, {
          groupKey: 'deck-card-mutation',
          durationMs: 2000,
        });
      }
    },

    reorderSlotInSection: (section, fromIndex, toIndex) => {
      if (fromIndex === toIndex) return;
      mutateActiveDeck((d) => {
        const list = d[section];
        if (
          fromIndex < 0 ||
          fromIndex >= list.length ||
          toIndex < 0 ||
          toIndex >= list.length
        ) {
          return d;
        }
        const [moved] = list.splice(fromIndex, 1);
        list.splice(toIndex, 0, moved);
        return d;
      });
    },

    moveSlotBetweenSections: (fromSection, fromIndex, toSection, toIndex) => {
      if (fromSection === toSection) return;
      const state = get();
      const deck = state.decks.find((d) => d.id === state.activeDeckAId);
      if (!deck) return;
      const cardId = deck[fromSection][fromIndex];
      if (!cardId) return;

      const card = state.cardCache[cardId];
      const isExtra = card ? isExtraDeckCard(card) : false;

      let resolvedTarget = toSection;
      if (resolvedTarget === 'main' && isExtra) resolvedTarget = 'extra';
      if (resolvedTarget === 'extra' && !isExtra) resolvedTarget = 'main';
      if (fromSection === resolvedTarget) return;

      const isEn = state.locale === 'en';
      if (resolvedTarget === 'main' && deck.main.length >= 60) {
        get().pushToast(
          'warning',
          isEn
            ? 'Main Deck reached the 60-card maximum.'
            : 'O Main Deck atingiu o limite máximo de 60 cartas.'
        );
        return;
      }
      if (resolvedTarget === 'extra' && deck.extra.length >= 15) {
        get().pushToast(
          'warning',
          isEn
            ? 'Extra Deck reached the 15-card maximum.'
            : 'O Extra Deck atingiu o limite máximo de 15 cartas.'
        );
        return;
      }
      if (resolvedTarget === 'side' && deck.side.length >= 15) {
        get().pushToast(
          'warning',
          isEn
            ? 'Side Deck reached the 15-card maximum.'
            : 'O Side Deck atingiu o limite máximo de 15 cartas.'
        );
        return;
      }

      mutateActiveDeck((d) => {
        const [moved] = d[fromSection].splice(fromIndex, 1);
        if (moved === undefined) return d;

        if (toIndex !== undefined && toIndex >= 0 && toIndex <= d[resolvedTarget].length) {
          d[resolvedTarget].splice(toIndex, 0, moved);
        } else {
          d[resolvedTarget].push(moved);
        }
        return d;
      });
    },

    toggleCardCategory: (cardId, categoryId) => {
      mutateActiveDeck((d) => {
        const current = d.cardCategories[cardId] ?? [];
        if (current.includes(categoryId)) {
          d.cardCategories[cardId] = current.filter((id) => id !== categoryId);
          if (d.cardCategoryScopes) {
            delete d.cardCategoryScopes[`${cardId}:${categoryId}`];
          }
        } else {
          d.cardCategories[cardId] = [...current, categoryId];
        }
        return d;
      });
    },

    cycleCardCategoryScope: (cardId, categoryId) => {
      mutateActiveDeck((d) => {
        if (!d.cardCategoryScopes) d.cardCategoryScopes = {};
        const key = `${cardId}:${categoryId}`;
        const curr: TurnScope = d.cardCategoryScopes[key] ?? 'both';
        const next: TurnScope =
          curr === 'both' ? 'first' : curr === 'first' ? 'second' : 'both';
        if (next === 'both') {
          delete d.cardCategoryScopes[key];
        } else {
          d.cardCategoryScopes[key] = next;
        }
        return d;
      });
    },

    setCardHoptOverride: (cardId, isHopt) => {
      mutateActiveDeck((d) => {
        const next = { ...(d.cardHoptOverrides ?? {}) };
        if (isHopt === null) {
          delete next[cardId];
        } else {
          next[cardId] = isHopt;
        }
        return { ...d, cardHoptOverrides: next };
      });
    },

    autoTagStaples: () => {
      const state = get();
      const current = state.decks.find((d) => d.id === state.activeDeckAId);
      if (!current) return;

      const { updatedDeck, taggedCardsCount, createdCategories } = autoTagDeckStaples(current);
      if (taggedCardsCount === 0) {
        get().pushToast(
          'info',
          state.locale === 'en'
            ? 'All recognized staples in this deck are already tagged.'
            : 'Todas as staples reconhecidas neste deck já estão tagueadas.'
        );
        return;
      }

      mutateActiveDeck(() => updatedDeck);
      const extraNote =
        createdCategories.length > 0
          ? state.locale === 'en'
            ? ` (created: ${createdCategories.join(', ')})`
            : ` (criada: ${createdCategories.join(', ')})`
          : '';
      get().pushToast(
        'success',
        state.locale === 'en'
          ? `Auto-tagged ${taggedCardsCount} staple(s) with turn scopes${extraNote}.`
          : `Auto-tag aplicada em ${taggedCardsCount} staple(s) com escopo de turno${extraNote}.`
      );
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
        for (const key of Object.keys(d.cardCategories)) {
          const numKey = Number(key);
          d.cardCategories[numKey] = (d.cardCategories[numKey] ?? []).filter(
            (id) => id !== catId
          );
        }
        if (d.cardCategoryScopes) {
          const suffix = `:${catId}`;
          for (const scopeKey of Object.keys(d.cardCategoryScopes)) {
            if (scopeKey.endsWith(suffix)) {
              delete d.cardCategoryScopes[scopeKey];
            }
          }
        }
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
      const isEn = get().locale === 'en';
      get().pushToast(
        'success',
        isEn ? `Scenario "${scenario.name}" saved!` : `Cenário "${scenario.name}" salvo!`
      );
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
      if (!current || previous.id !== current.id) return;

      const nextDecks = state.decks.map((d) => (d.id === previous.id ? previous : d));
      const validBrush = previous.categories.some((c) => c.id === state.activeBrushCategoryId)
        ? state.activeBrushCategoryId
        : null;
      const validCat = previous.categories.some((c) => c.id === state.selectedCategoryId)
        ? state.selectedCategoryId
        : previous.categories[0]?.id ?? null;
      const restoredPlan = state.activeSidePlanId
        ? (previous.sidePlans ?? []).find((p) => p.id === state.activeSidePlanId)
        : null;
      const validSidePlanId =
        restoredPlan &&
        restoredPlan.outIds.length > 0 &&
        restoredPlan.outIds.length === restoredPlan.inIds.length
          ? restoredPlan.id
          : null;

      set({
        decks: nextDecks,
        past: state.past.slice(0, -1),
        future: [structuredClone(current), ...state.future.slice(0, 24)],
        activeBrushCategoryId: validBrush,
        selectedCategoryId: validCat,
        activeSidePlanId: validSidePlanId,
      });
      saveDeck(previous);
      get().pushToast(
        'info',
        state.locale === 'en' ? 'Change undone (Ctrl+Z).' : 'Alteração desfeita (Ctrl+Z).'
      );
    },

    redo: () => {
      const state = get();
      if (state.future.length === 0) return;
      const next = state.future[0];
      const current = state.decks.find((d) => d.id === state.activeDeckAId);
      if (!current || next.id !== current.id) return;

      const nextDecks = state.decks.map((d) => (d.id === next.id ? next : d));
      const validBrush = next.categories.some((c) => c.id === state.activeBrushCategoryId)
        ? state.activeBrushCategoryId
        : null;
      const validCat = next.categories.some((c) => c.id === state.selectedCategoryId)
        ? state.selectedCategoryId
        : next.categories[0]?.id ?? null;
      const restoredPlan = state.activeSidePlanId
        ? (next.sidePlans ?? []).find((p) => p.id === state.activeSidePlanId)
        : null;
      const validSidePlanId =
        restoredPlan &&
        restoredPlan.outIds.length > 0 &&
        restoredPlan.outIds.length === restoredPlan.inIds.length
          ? restoredPlan.id
          : null;

      set({
        decks: nextDecks,
        past: [...state.past.slice(-24), structuredClone(current)],
        future: state.future.slice(1),
        activeBrushCategoryId: validBrush,
        selectedCategoryId: validCat,
        activeSidePlanId: validSidePlanId,
      });
      saveDeck(next);
      get().pushToast(
        'info',
        state.locale === 'en' ? 'Change redone (Ctrl+Y).' : 'Alteração refeita (Ctrl+Y).'
      );
    },
  };
});
