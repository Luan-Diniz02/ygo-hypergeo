import { describe, expect, it } from 'vitest';
import {
  analyzeDeckComparisonImpact,
  analyzeMarginalReturns,
  evaluateDeltaImpact,
} from '../impactAnalysis';
import { DeckList, deckToCardEntries, getCategoryPolarity } from '../../types/ygo';

describe('Impact & Polarity Analysis Engine', () => {
  it('auto-detects negative polarity for Bricks / Garnets', () => {
    expect(getCategoryPolarity({ name: 'Bricks / Garnets' })).toBe('negative');
    expect(getCategoryPolarity({ name: 'Soft Brick' })).toBe('negative');
    expect(getCategoryPolarity({ name: 'Starters' })).toBe('positive');
    expect(getCategoryPolarity({ name: 'Custom', polarity: 'neutral' })).toBe('neutral');
  });

  it('evaluates delta impact with polarity and zero-metric inversion', () => {
    // Increasing Bricks by +3.2% is NEGATIVE
    expect(evaluateDeltaImpact(3.2, 'negative', false).sentiment).toBe('negative');
    // Decreasing Bricks by -2.5% is POSITIVE
    expect(evaluateDeltaImpact(-2.5, 'negative', false).sentiment).toBe('positive');
    // Increasing Starters by +3.0% is POSITIVE
    expect(evaluateDeltaImpact(3.0, 'positive', false).sentiment).toBe('positive');
    // Increasing `0 Starters` by +3.0% is NEGATIVE
    expect(evaluateDeltaImpact(3.0, 'positive', true).sentiment).toBe('negative');
    // Increasing `0 Bricks` by +3.0% is POSITIVE
    expect(evaluateDeltaImpact(3.0, 'negative', true).sentiment).toBe('positive');
    // Noise below 1% is NEUTRAL
    expect(evaluateDeltaImpact(0.6, 'positive', false).sentiment).toBe('neutral');
  });

  it('detects dilution when Deck B expands deck size without adding Handtraps', () => {
    const baseDeck: DeckList = {
      id: 'a',
      name: 'Deck 40c',
      banlist: 'tcg',
      main: [
        ...Array(12).fill(1), // Starters
        ...Array(12).fill(2), // Handtraps
        ...Array(2).fill(3), // Bricks
        ...Array(14).fill(4), // Other
      ],
      extra: [],
      side: [],
      cardCategories: {
        1: ['s'],
        2: ['h'],
        3: ['b'],
      },
      categories: [
        { id: 's', name: 'Starters', color: '#10B981', target: 1, polarity: 'positive' },
        { id: 'h', name: 'Handtraps', color: '#F43F5E', target: 1, polarity: 'positive' },
        { id: 'b', name: 'Bricks', color: '#A855F7', target: 1, polarity: 'negative' },
      ],
      scenarios: [],
      updatedAt: 0,
    };

    const expandedDeck: DeckList = {
      ...structuredClone(baseDeck),
      id: 'b',
      name: 'Deck 46c',
      main: [...baseDeck.main, ...Array(6).fill(1)], // +6 Starters -> 46 cards
    };

    const verdict = analyzeDeckComparisonImpact(baseDeck, expandedDeck, 5);
    expect(verdict.deckSizeDelta).toBe(6);
    expect(verdict.rewards.some((r) => r.categoryId === 's')).toBe(true);
    expect(verdict.rewards.some((r) => r.categoryId === 'b')).toBe(true); // Bricks diluted = reward!
    expect(verdict.risks.some((r) => r.categoryId === 'h')).toBe(true); // Handtraps diluted = risk!
    expect(verdict.dilutionNotes.length).toBeGreaterThan(0);
    expect(verdict.dilutionNotes[0].categoryName).toBe('Handtraps');
  });

  it('calibrates 12-15 as Ideal range in 40c and flags 16+ as Redundancy', () => {
    const fixed = analyzeMarginalReturns(40, 12, 5, 1, 'fixedN', [], 'positive');
    expect(fixed.idealRange).toEqual([12, 15]);
    expect(fixed.redundancyStartK).toBe(16);

    const k11 = fixed.points.find((p) => p.kValue === 11);
    const k12 = fixed.points.find((p) => p.kValue === 12);
    const k15 = fixed.points.find((p) => p.kValue === 15);
    const k16 = fixed.points.find((p) => p.kValue === 16);
    expect(k11?.zone).toBe('high_gain');
    expect(k12?.zone).toBe('sweet_spot');
    expect(k15?.zone).toBe('sweet_spot');
    expect(k16?.zone).toBe('redundant');

    // Growing deck mode computes negative dilution on untouched 12-card category
    const grow = analyzeMarginalReturns(40, 12, 5, 1, 'growN', [12], 'positive');
    const plus4 = grow.points.find((p) => p.deltaK === 4);
    expect(plus4).toBeDefined();
    expect(plus4!.deckSize).toBe(44);
    expect(plus4!.avgDilutionPct).toBeLessThan(0);
  });

  it('inverts curve for Bricks (polarity=negative): 0-2 Safe, 3 Caution, 4+ High Risk (>40%)', () => {
    const bricks = analyzeMarginalReturns(40, 6, 5, 1, 'fixedN', [], 'negative');
    expect(bricks.points[0].kValue).toBe(0);
    expect(bricks.sweetSpotK).toBe(2); // Safe limit <= 25% (23.7%)
    expect(bricks.redundancyStartK).toBe(4); // 4 bricks in 40c = 42.7% (>40%)
    expect(bricks.currentPoint.zone).toBe('redundant');
  });

  it('filters card categories by TurnScope (e.g., Fuwalos = Brick going 1st, Handtrap going 2nd)', () => {
    const deck: Pick<DeckList, 'main' | 'cardCategories' | 'cardCategoryScopes'> = {
      main: [42141493, 42141493, 42141493, 14558127], // 3 Fuwalos + 1 Ash
      cardCategories: {
        42141493: ['ht', 'brick'],
        14558127: ['ht'],
      },
      cardCategoryScopes: {
        '42141493:ht': 'second',
        '42141493:brick': 'first',
      },
    };

    const firstEntries = deckToCardEntries(deck, 'first');
    const fuwalosFirst = firstEntries.find((e) => e.cardId === 42141493);
    expect(fuwalosFirst?.categoryIds).toEqual(['brick']);

    const secondEntries = deckToCardEntries(deck, 'second');
    const fuwalosSecond = secondEntries.find((e) => e.cardId === 42141493);
    expect(fuwalosSecond?.categoryIds).toEqual(['ht']);
  });
});
