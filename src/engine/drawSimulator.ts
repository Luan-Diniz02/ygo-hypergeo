import {
  DeckList,
  DrawCardConfig,
  TurnContext,
  YgoCard,
  getActiveCategoryIdsForCard,
  getCategoryPolarity,
} from '../types/ygo';

/**
 * Built-in competitive draw & excavate staples (by official passcode).
 */
export const BUILTIN_DRAW_CARDS: Record<number, DrawCardConfig & { label: string }> = {
  70368879: { label: 'Upstart Goblin', kind: 'draw', count: 1, hopt: false },
  67616300: { label: 'Chicken Game', kind: 'draw', count: 1, hopt: false },
  93946239: { label: 'Into the Void', kind: 'draw', count: 1, hopt: false },
  35261759: { label: 'Pot of Desires', kind: 'draw', count: 2, banishFirst: 10, hopt: true },
  49238328: {
    label: 'Pot of Extravagance',
    kind: 'draw',
    count: 2,
    hopt: true,
    blocksOtherDraws: true,
  },
  84211599: {
    label: 'Pot of Prosperity',
    kind: 'excavate',
    count: 6,
    hopt: true,
    blocksOtherDraws: true,
  },
  98645731: { label: 'Pot of Duality', kind: 'excavate', count: 3, hopt: true },
  1475311: { label: 'Allure of Darkness', kind: 'draw', count: 2, hopt: false },
  38120068: { label: 'Trade-In', kind: 'draw', count: 2, hopt: false },
  67169062: { label: 'Pot of Avarice', kind: 'draw', count: 2, hopt: false },
};

export interface ResolvedDrawCard {
  cardId: number;
  name: string;
  copies: number;
  config: DrawCardConfig;
  source: 'builtin' | 'custom';
}

export function getDeckDrawCards(
  deck: Pick<DeckList, 'main' | 'customDrawCards'>,
  cardCache: Record<number, YgoCard>
): ResolvedDrawCard[] {
  const counts = new Map<number, number>();
  for (const id of deck.main) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  const list: ResolvedDrawCard[] = [];
  for (const [cardId, copies] of counts.entries()) {
    const custom = deck.customDrawCards?.[cardId];
    const builtin = BUILTIN_DRAW_CARDS[cardId];

    if (custom) {
      list.push({
        cardId,
        name: cardCache[cardId]?.name ?? builtin?.label ?? `#${cardId}`,
        copies,
        config: custom,
        source: 'custom',
      });
    } else if (builtin) {
      list.push({
        cardId,
        name: cardCache[cardId]?.name ?? builtin.label,
        copies,
        config: builtin,
        source: 'builtin',
      });
    }
  }

  return list.sort((a, b) => a.name.localeCompare(b.name));
}

export interface DrawSimulationCategoryResult {
  categoryId: string;
  categoryName: string;
  color: string;
  target: number;
  isNegative: boolean;
  baseProb: number; // 0..1
  postDrawProb: number; // 0..1
  deltaPct: number; // percentage points
}

export interface DrawSimulationResult {
  iterations: number;
  activeDrawCardCopies: number;
  categories: DrawSimulationCategoryResult[];
}

// Fast deterministic PRNG (Mulberry32) so simulations never jitter across renders
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic Monte Carlo simulator for draw & excavate cards (Pots, Upstart, Desires,
 * Prosperity, custom draw cards). Resolves non-blocking draws first, then blocking
 * draws/excavates, and compares Base vs Post-Draw opening probabilities per category.
 */
export function simulateDrawCards(
  deck: DeckList,
  cardCache: Record<number, YgoCard>,
  handSize: number,
  turnOrder: TurnContext,
  focusCategoryId: string | null,
  iterations = 25000
): DrawSimulationResult {
  const N = deck.main.length;
  const n = Math.max(0, Math.min(handSize, N));
  const resolved = getDeckDrawCards(deck, cardCache).filter((r) => !r.config.disabled);
  const activeDrawCardCopies = resolved.reduce((acc, r) => acc + r.copies, 0);

  if (N === 0 || n === 0 || deck.categories.length === 0) {
    return { iterations, activeDrawCardCopies, categories: [] };
  }

  const drawConfigMap = new Map<number, DrawCardConfig>();
  for (const r of resolved) {
    drawConfigMap.set(r.cardId, r.config);
  }

  const cats = deck.categories;
  const catCount = cats.length;
  const catIdToIdx = new Map<string, number>();
  cats.forEach((c, i) => catIdToIdx.set(c.id, i));

  // Precompute bitmask of active categories for every slot in deck.main
  const slotCardIds = deck.main.slice();
  const slotMasks = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    const activeIds = getActiveCategoryIdsForCard(deck, slotCardIds[i], turnOrder);
    let mask = 0;
    for (const cid of activeIds) {
      const idx = catIdToIdx.get(cid);
      if (idx !== undefined && idx < 30) mask |= 1 << idx;
    }
    slotMasks[i] = mask;
  }

  const focusIdx =
    focusCategoryId && catIdToIdx.has(focusCategoryId)
      ? catIdToIdx.get(focusCategoryId)!
      : cats.findIndex((c) => getCategoryPolarity(c) === 'positive');
  const desirableMask = cats.reduce(
    (m, c, idx) => (idx < 30 && getCategoryPolarity(c) === 'positive' ? m | (1 << idx) : m),
    0
  );

  const baseHits = new Int32Array(catCount);
  const postHits = new Int32Array(catCount);
  const catCounts = new Int32Array(catCount);

  const indices = new Int32Array(N);
  const rng = createSeededRng(1337 ^ (N * 31) ^ (n * 7) ^ activeDrawCardCopies);

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < N; i++) indices[i] = i;

    // Partial Fisher-Yates shuffle (enough for hand + all possible draws/banishes)
    const shuffleLimit = Math.min(N, n + 24);
    for (let i = 0; i < shuffleLimit; i++) {
      const j = i + Math.floor(rng() * (N - i));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
    }

    // 1. Evaluate base hand (0..n-1)
    catCounts.fill(0);
    const hand: number[] = [];
    for (let i = 0; i < n; i++) {
      const slot = indices[i];
      hand.push(slot);
      const mask = slotMasks[slot];
      for (let c = 0; c < catCount; c++) {
        if (mask & (1 << c)) catCounts[c]++;
      }
    }

    for (let c = 0; c < catCount; c++) {
      if (catCounts[c] >= cats[c].target) baseHits[c]++;
    }

    // 2. Resolve draw / excavate cards if present
    if (activeDrawCardCopies > 0) {
      let deckPtr = n;
      const usedHopt = new Set<number>();
      let blockedFurtherDraws = false;

      // Pass A: non-blocking draws (e.g. Upstart, Chicken Game, Desires, Allure)
      let progress = true;
      let guard = 0;
      while (progress && !blockedFurtherDraws && guard < 12) {
        progress = false;
        guard++;
        for (let h = 0; h < hand.length; h++) {
          const slot = hand[h];
          const cardId = slotCardIds[slot];
          const cfg = drawConfigMap.get(cardId);
          if (!cfg || cfg.kind !== 'draw' || cfg.blocksOtherDraws) continue;
          if (cfg.hopt && usedHopt.has(cardId)) continue;

          const banish = cfg.banishFirst ?? 0;
          if (deckPtr + banish + cfg.count > N) continue;

          // Consume this draw card from hand
          hand.splice(h, 1);
          if (cfg.hopt) usedHopt.add(cardId);
          deckPtr += banish;

          for (let d = 0; d < cfg.count && deckPtr < N; d++) {
            const drawnSlot = indices[deckPtr++];
            hand.push(drawnSlot);
            const m = slotMasks[drawnSlot];
            for (let c = 0; c < catCount; c++) {
              if (m & (1 << c)) catCounts[c]++;
            }
          }
          progress = true;
          break;
        }
      }

      // Pass B: blocking draw or excavate (Prosperity / Extravagance / Duality)
      if (!blockedFurtherDraws) {
        for (let h = 0; h < hand.length; h++) {
          const slot = hand[h];
          const cardId = slotCardIds[slot];
          const cfg = drawConfigMap.get(cardId);
          if (!cfg) continue;
          if (cfg.kind === 'draw' && !cfg.blocksOtherDraws) continue;
          if (cfg.hopt && usedHopt.has(cardId)) continue;

          if (cfg.kind === 'draw') {
            if (deckPtr + cfg.count > N) continue;
            hand.splice(h, 1);
            if (cfg.hopt) usedHopt.add(cardId);
            for (let d = 0; d < cfg.count && deckPtr < N; d++) {
              const drawnSlot = indices[deckPtr++];
              hand.push(drawnSlot);
              const m = slotMasks[drawnSlot];
              for (let c = 0; c < catCount; c++) {
                if (m & (1 << c)) catCounts[c]++;
              }
            }
            if (cfg.blocksOtherDraws) {
              blockedFurtherDraws = true;
              break;
            }
          } else if (cfg.kind === 'excavate') {
            const avail = Math.min(cfg.count, N - deckPtr);
            if (avail <= 0) continue;
            hand.splice(h, 1);
            if (cfg.hopt) usedHopt.add(cardId);

            // Pick best card among excavated: prioritize missing focus category, then any missing positive category
            let bestSlot = indices[deckPtr];
            let bestScore = -1;
            for (let e = 0; e < avail; e++) {
              const candSlot = indices[deckPtr + e];
              const m = slotMasks[candSlot];
              let score = 0;
              if (focusIdx >= 0 && catCounts[focusIdx] < cats[focusIdx].target && (m & (1 << focusIdx))) {
                score += 100;
              }
              for (let c = 0; c < catCount; c++) {
                if ((desirableMask & (1 << c)) && catCounts[c] < cats[c].target && (m & (1 << c))) {
                  score += 10;
                }
              }
              if (score > bestScore) {
                bestScore = score;
                bestSlot = candSlot;
              }
            }
            deckPtr += avail;
            hand.push(bestSlot);
            const chosenMask = slotMasks[bestSlot];
            for (let c = 0; c < catCount; c++) {
              if (chosenMask & (1 << c)) catCounts[c]++;
            }

            if (cfg.blocksOtherDraws) {
              blockedFurtherDraws = true;
              break;
            }
          }
        }
      }
    }

    for (let c = 0; c < catCount; c++) {
      if (catCounts[c] >= cats[c].target) postHits[c]++;
    }
  }

  return {
    iterations,
    activeDrawCardCopies,
    categories: cats.map((cat, idx) => {
      const baseProb = baseHits[idx] / iterations;
      const postDrawProb = postHits[idx] / iterations;
      return {
        categoryId: cat.id,
        categoryName: cat.name,
        color: cat.color,
        target: cat.target,
        isNegative: getCategoryPolarity(cat) === 'negative',
        baseProb,
        postDrawProb,
        deltaPct: (postDrawProb - baseProb) * 100,
      };
    }),
  };
}
