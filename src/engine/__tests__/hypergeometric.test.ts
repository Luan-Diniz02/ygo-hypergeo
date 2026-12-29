import { describe, expect, it } from 'vitest';
import {
  calculateCombinedScenario,
  calculateSingleCategory,
  evaluateScenarioOnCounts,
} from '../hypergeometric';
import { CombinedScenario, DeckCardEntry } from '../../types/ygo';

/**
 * Exact brute-force enumeration of all C(N, n) hands on a small deck to cross-check
 * the Bitmask DP multi-tag combined probability engine.
 */
function bruteForceScenarioProbability(
  deck: DeckCardEntry[],
  n: number,
  scenario: CombinedScenario
): number {
  const flat: string[][] = [];
  for (const e of deck) {
    for (let i = 0; i < e.count; i++) flat.push(e.categoryIds);
  }
  const N = flat.length;
  let total = 0;
  let hits = 0;

  function recurse(start: number, picked: number, counts: Record<string, number>) {
    if (picked === n) {
      total++;
      if (evaluateScenarioOnCounts(scenario, counts)) hits++;
      return;
    }
    for (let i = start; i <= N - (n - picked); i++) {
      const tags = flat[i];
      for (const t of tags) counts[t] = (counts[t] ?? 0) + 1;
      recurse(i + 1, picked + 1, counts);
      for (const t of tags) counts[t] = (counts[t] ?? 0) - 1;
    }
  }

  recurse(0, 0, {});
  return total === 0 ? 0 : hits / total;
}

describe('Single-Category Hypergeometric Engine', () => {
  it('matches AetherHub reference values (N=40, n=5, K=12, k=1)', () => {
    const res = calculateSingleCategory(40, 12, 5, 1);
    expect(res.atLeastTarget * 100).toBeCloseTo(85.1, 1);
    expect(res.exactTarget * 100).toBeCloseTo(37.3, 1);
    expect(res.atMostTarget * 100).toBeCloseTo(52.3, 1);
    expect(res.zero * 100).toBeCloseTo(14.9, 1);
    expect(res.expectedValue).toBeCloseTo(1.5, 6);

    const sumDist = res.distribution.reduce((s, d) => s + d.probability, 0);
    expect(sumDist).toBeCloseTo(1, 12);
  });

  it('matches Dragunity prototype reference (N=40, n=5, K=15, k=2)', () => {
    const res = calculateSingleCategory(40, 15, 5, 2);
    expect(res.atLeastTarget * 100).toBeCloseTo(63.1, 1);
    expect(res.exactTarget * 100).toBeCloseTo(36.7, 1);
    expect(res.atMostTarget * 100).toBeCloseTo(73.6, 1);
    expect(res.zero * 100).toBeCloseTo(8.1, 1);
    expect(res.expectedValue).toBeCloseTo(1.875, 3);
  });

  it('handles edge cases cleanly (K=0, K=N, n>N)', () => {
    const zeroK = calculateSingleCategory(40, 0, 5, 1);
    expect(zeroK.atLeastTarget).toBe(0);
    expect(zeroK.zero).toBe(1);

    const fullK = calculateSingleCategory(40, 40, 5, 5);
    expect(fullK.exactTarget).toBe(1);
    expect(fullK.zero).toBe(0);
  });
});

describe('Exact Multi-Tag Combined Hand Engine (Bitmask DP)', () => {
  it('matches brute-force enumeration with overlapping multi-tag cards and AND/OR rules', () => {
    const deck: DeckCardEntry[] = [
      { cardId: 1, count: 3, categoryIds: ['starter', 'engine'] }, // dual-tagged!
      { cardId: 2, count: 2, categoryIds: ['starter', 'extender'] }, // dual-tagged!
      { cardId: 3, count: 2, categoryIds: ['extender'] },
      { cardId: 4, count: 2, categoryIds: ['handtrap', 'tuner'] },
      { cardId: 5, count: 2, categoryIds: ['brick'] },
      { cardId: 6, count: 3, categoryIds: [] },
    ];
    // Total N = 14, draw n = 5

    const scenario: CombinedScenario = {
      id: 'sc-1',
      name: 'Playable + Disruption without Brick OR Double Extender',
      clauses: [
        {
          id: 'cl-1',
          conditions: [
            { id: 'c1', categoryId: 'starter', operator: '>=', count: 1 },
            { id: 'c2', categoryId: 'handtrap', operator: '>=', count: 1 },
            { id: 'c3', categoryId: 'brick', operator: '=', count: 0 },
          ],
        },
        {
          id: 'cl-2',
          conditions: [
            { id: 'c4', categoryId: 'extender', operator: '>=', count: 2 },
            { id: 'c5', categoryId: 'engine', operator: '>=', count: 1 },
          ],
        },
      ],
    };

    const dpRes = calculateCombinedScenario(deck, 5, scenario);
    const expected = bruteForceScenarioProbability(deck, 5, scenario);

    expect(dpRes.method).toBe('exact');
    expect(dpRes.probability).toBeCloseTo(expected, 12);
  });

  it('handles single card satisfying two conditions simultaneously without double counting', () => {
    // 1 card in a 5-card deck that is BOTH starter and extender; draw 1 card
    // Condition: starter >= 1 AND extender >= 1 -> should be exactly 1/5 = 0.2
    const deck: DeckCardEntry[] = [
      { cardId: 100, count: 1, categoryIds: ['starter', 'extender'] },
      { cardId: 200, count: 4, categoryIds: [] },
    ];
    const scenario: CombinedScenario = {
      id: 'sc-overlap',
      name: 'Overlap test',
      clauses: [
        {
          id: 'cl-1',
          conditions: [
            { id: 'c1', categoryId: 'starter', operator: '>=', count: 1 },
            { id: 'c2', categoryId: 'extender', operator: '>=', count: 1 },
          ],
        },
      ],
    };

    const res = calculateCombinedScenario(deck, 1, scenario);
    expect(res.method).toBe('exact');
    expect(res.probability).toBeCloseTo(0.2, 12);
  });

  it('runs fast on realistic 40-card deck with 4 overlapping categories', () => {
    const deck: DeckCardEntry[] = [
      { cardId: 1, count: 9, categoryIds: ['starter'] },
      { cardId: 2, count: 4, categoryIds: ['starter', 'extender'] },
      { cardId: 3, count: 3, categoryIds: ['extender'] },
      { cardId: 4, count: 12, categoryIds: ['handtrap'] },
      { cardId: 5, count: 3, categoryIds: ['brick'] },
      { cardId: 6, count: 9, categoryIds: [] },
    ];
    const scenario: CombinedScenario = {
      id: 'sc-real',
      name: 'Starter + HT + <=1 Brick',
      clauses: [
        {
          id: 'cl-1',
          conditions: [
            { id: 'c1', categoryId: 'starter', operator: '>=', count: 1 },
            { id: 'c2', categoryId: 'handtrap', operator: '>=', count: 1 },
            { id: 'c3', categoryId: 'brick', operator: '<=', count: 1 },
          ],
        },
      ],
    };

    const t0 = performance.now();
    const res = calculateCombinedScenario(deck, 5, scenario);
    const elapsed = performance.now() - t0;

    expect(res.method).toBe('exact');
    expect(res.probability).toBeGreaterThan(0.5);
    expect(res.probability).toBeLessThan(0.95);
    expect(elapsed).toBeLessThan(50);
  });
});
