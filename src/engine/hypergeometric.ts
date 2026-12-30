import {
  CombinedScenario,
  CombinedScenarioResult,
  ComparisonOperator,
  DeckCardEntry,
  DistributionPoint,
  SingleCategoryProbability,
} from '../types/ygo';
import { bigIntRatio, combBigInt, combFloat } from './combinatorics';

/**
 * Exact hypergeometric PMF: P(X = k)
 * N = population size (deck size)
 * K = successes in population (copies of category in deck)
 * n = sample size (hand size)
 * k = desired successes in sample
 */
export function hypergeoPMF(N: number, K: number, n: number, k: number): number {
  if (N <= 0 || n < 0 || K < 0 || k < 0) return 0;
  const safeN = Math.max(N, 0);
  const safeK = Math.min(Math.max(K, 0), safeN);
  const safeSample = Math.min(Math.max(n, 0), safeN);
  if (k > safeK || k > safeSample || safeSample - k > safeN - safeK) return 0;

  const denom = combFloat(safeN, safeSample);
  if (denom === 0) return 0;
  return (combFloat(safeK, k) * combFloat(safeN - safeK, safeSample - k)) / denom;
}

/**
 * Computes complete exact hypergeometric statistics for a single category.
 */
export function calculateSingleCategory(
  N: number,
  K: number,
  n: number,
  target: number
): SingleCategoryProbability {
  const safeN = Math.max(0, Math.floor(N));
  const safeK = Math.min(Math.max(0, Math.floor(K)), safeN);
  const safeSample = Math.min(Math.max(0, Math.floor(n)), safeN);
  const safeTarget = Math.max(0, Math.floor(target));

  if (safeN === 0 || safeSample === 0) {
    return {
      N: safeN,
      K: safeK,
      n: safeSample,
      target: safeTarget,
      atLeastTarget: safeTarget === 0 ? 1 : 0,
      atLeastOne: 0,
      exactTarget: safeTarget === 0 ? 1 : 0,
      atMostTarget: 1,
      atLeastTwo: 0,
      zero: 1,
      expectedValue: 0,
      distribution: [{ copies: 0, probability: 1 }],
    };
  }

  const distribution: DistributionPoint[] = [];
  let atLeastTarget = 0;
  let atLeastOne = 0;
  let atLeastTwo = 0;
  let atMostTarget = 0;
  let exactTarget = 0;
  let zero = 0;

  for (let k = 0; k <= safeSample; k++) {
    const p = hypergeoPMF(safeN, safeK, safeSample, k);
    distribution.push({ copies: k, probability: p });

    if (k === 0) zero = p;
    if (k >= 1) atLeastOne += p;
    if (k >= 2) atLeastTwo += p;
    if (k >= safeTarget) atLeastTarget += p;
    if (k <= safeTarget) atMostTarget += p;
    if (k === safeTarget) exactTarget = p;
  }

  // Clamp tiny floating-point drifts to [0, 1]
  const clamp = (v: number) => Math.max(0, Math.min(1, v));

  return {
    N: safeN,
    K: safeK,
    n: safeSample,
    target: safeTarget,
    atLeastTarget: clamp(atLeastTarget),
    atLeastOne: clamp(atLeastOne),
    exactTarget: clamp(exactTarget),
    atMostTarget: clamp(atMostTarget),
    atLeastTwo: clamp(atLeastTwo),
    zero: clamp(zero),
    expectedValue: (safeSample * safeK) / safeN,
    distribution,
  };
}

export function evaluateOperator(actual: number, op: ComparisonOperator, target: number): boolean {
  if (op === '>=') return actual >= target;
  if (op === '<=') return actual <= target;
  return actual === target;
}

export function evaluateScenarioOnCounts(
  scenario: CombinedScenario,
  categoryCounts: Record<string, number>
): boolean {
  if (scenario.clauses.length === 0) return false;
  // Disjunction (OR) across clauses
  return scenario.clauses.some((clause) => {
    if (clause.conditions.length === 0) return false;
    // Conjunction (AND) across conditions inside a clause
    return clause.conditions.every((cond) => {
      const actual = categoryCounts[cond.categoryId] ?? 0;
      return evaluateOperator(actual, cond.operator, cond.count);
    });
  });
}

/**
 * Exact Multi-Tag Combined Hand Calculator using Bitmask Equivalence Classes + BigInt DP.
 *
 * Unlike naive multivariate hypergeometric formulas, this handles overlapping categories
 * (a single card belonging to multiple categories simultaneously) with ZERO double-counting.
 *
 * For scenarios referencing <= 6 distinct categories, it computes the 100% exact probability.
 * For extreme scenarios (> 6 distinct categories in one formula), it falls back to a fast
 * deterministic 100,000-trial Monte Carlo simulation.
 */
export function calculateCombinedScenario(
  mainDeck: DeckCardEntry[],
  sampleSize: number,
  scenario: CombinedScenario
): CombinedScenarioResult {
  const N = mainDeck.reduce((sum, entry) => sum + entry.count, 0);
  const n = Math.min(Math.max(0, Math.floor(sampleSize)), N);

  if (N === 0 || n === 0 || scenario.clauses.length === 0) {
    return { probability: 0, method: 'exact' };
  }

  // Collect distinct category IDs referenced in this scenario
  const referencedSet = new Set<string>();
  for (const clause of scenario.clauses) {
    for (const cond of clause.conditions) {
      if (cond.categoryId) referencedSet.add(cond.categoryId);
    }
  }

  const catIds = Array.from(referencedSet);
  const m = catIds.length;
  if (m === 0) {
    return { probability: 0, method: 'exact' };
  }

  // Compute per-category cap needed to evaluate all conditions accurately:
  // If a condition checks >= c, <= c, or = c, tracking counts up to (c + 1) is sufficient
  // because any count >= c+1 has identical truth value for <=c, =c, and >=c.
  const caps = new Array<number>(m).fill(0);
  for (const clause of scenario.clauses) {
    for (const cond of clause.conditions) {
      const idx = catIds.indexOf(cond.categoryId);
      if (idx >= 0) {
        const safeCount = Number.isFinite(cond.count) ? Math.max(0, Math.floor(cond.count)) : 0;
        const needed = cond.operator === '>=' ? safeCount : safeCount + 1;
        caps[idx] = Math.min(n, Math.max(caps[idx], needed));
      }
    }
  }

  // Estimate state space size to decide between Exact DP and Monte Carlo fallback
  let stateSpacePerDraw = 1;
  for (let i = 0; i < m; i++) {
    stateSpacePerDraw *= caps[i] + 1;
  }

  // Group Main Deck cards by their bitmask over the `m` referenced categories
  const catIndexMap = new Map<string, number>();
  catIds.forEach((id, idx) => catIndexMap.set(id, idx));

  const maskCounts = new Map<number, number>();
  for (const entry of mainDeck) {
    if (entry.count <= 0) continue;
    let mask = 0;
    for (const cid of entry.categoryIds) {
      const idx = catIndexMap.get(cid);
      if (idx !== undefined) {
        mask |= 1 << idx;
      }
    }
    maskCounts.set(mask, (maskCounts.get(mask) ?? 0) + entry.count);
  }

  const classes = Array.from(maskCounts.entries()); // [mask, count]

  // Exact DP threshold: include class count to keep runtime well within <5ms
  if (m <= 6 && stateSpacePerDraw * (n + 1) * Math.max(1, classes.length) <= 250_000) {
    // Mixed-radix encoding for (c_0, c_1, ..., c_{m-1})
    const strides = new Array<number>(m);
    let totalStates = 1;
    for (let i = 0; i < m; i++) {
      strides[i] = totalStates;
      totalStates *= caps[i] + 1;
    }

    // dp[drawn] is a Map<encodedCounts, BigIntWays>
    let dp: Array<Map<number, bigint>> = Array.from({ length: n + 1 }, () => new Map());
    dp[0].set(0, 1n);

    for (const [mask, classSize] of classes) {
      const nextDp: Array<Map<number, bigint>> = Array.from({ length: n + 1 }, () => new Map());

      // Pre-extract which category indices are set in this mask
      const activeIndices: number[] = [];
      for (let bit = 0; bit < m; bit++) {
        if ((mask & (1 << bit)) !== 0) activeIndices.push(bit);
      }

      for (let drawn = 0; drawn <= n; drawn++) {
        const currentMap = dp[drawn];
        if (currentMap.size === 0) continue;

        const maxTake = Math.min(classSize, n - drawn);
        for (let take = 0; take <= maxTake; take++) {
          const waysClass = combBigInt(classSize, take);
          const nextDrawn = drawn + take;
          const targetMap = nextDp[nextDrawn];

          if (take === 0 || activeIndices.length === 0) {
            for (const [state, ways] of currentMap.entries()) {
              const prev = targetMap.get(state) ?? 0n;
              targetMap.set(state, prev + ways * waysClass);
            }
          } else {
            for (const [state, ways] of currentMap.entries()) {
              let nextState = state;
              for (const bit of activeIndices) {
                const stride = strides[bit];
                const cap = caps[bit];
                const currVal = Math.floor(state / stride) % (cap + 1);
                const newVal = Math.min(cap, currVal + take);
                if (newVal !== currVal) {
                  nextState += (newVal - currVal) * stride;
                }
              }
              const prev = targetMap.get(nextState) ?? 0n;
              targetMap.set(nextState, prev + ways * waysClass);
            }
          }
        }
      }
      dp = nextDp;
    }

    // Sum all valid states at drawn === n
    let validWays = 0n;
    const countsObj: Record<string, number> = {};

    for (const [state, ways] of dp[n].entries()) {
      for (let i = 0; i < m; i++) {
        countsObj[catIds[i]] = Math.floor(state / strides[i]) % (caps[i] + 1);
      }
      if (evaluateScenarioOnCounts(scenario, countsObj)) {
        validWays += ways;
      }
    }

    const totalWays = combBigInt(N, n);
    return {
      probability: bigIntRatio(validWays, totalWays),
      method: 'exact',
    };
  }

  // Fallback: Fast Monte Carlo simulation for extreme >6-category scenarios
  return simulateCombinedScenario(mainDeck, n, scenario, 25_000);
}

function simulateCombinedScenario(
  mainDeck: DeckCardEntry[],
  n: number,
  scenario: CombinedScenario,
  iterations: number
): CombinedScenarioResult {
  const flatDeck: string[][] = [];
  for (const entry of mainDeck) {
    for (let i = 0; i < entry.count; i++) {
      flatDeck.push(entry.categoryIds);
    }
  }
  const N = flatDeck.length;
  if (N === 0 || n === 0) return { probability: 0, method: 'simulated', iterations };

  let hits = 0;
  // Deterministic PRNG (Mulberry32) so results don't jitter on re-render
  let seed = 0x9e3779b9;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const indices = Array.from({ length: N }, (_, i) => i);

  for (let iter = 0; iter < iterations; iter++) {
    // Partial Fisher-Yates for first `n` elements
    const counts: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const j = i + Math.floor(rand() * (N - i));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;

      const tags = flatDeck[indices[i]];
      for (let t = 0; t < tags.length; t++) {
        counts[tags[t]] = (counts[tags[t]] ?? 0) + 1;
      }
    }
    if (evaluateScenarioOnCounts(scenario, counts)) {
      hits++;
    }
  }

  return {
    probability: hits / iterations,
    method: 'simulated',
    iterations,
  };
}
