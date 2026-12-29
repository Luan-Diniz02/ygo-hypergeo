import { describe, expect, it } from 'vitest';
import {
  analyzeDeckComparisonImpact,
  analyzeMarginalReturns,
  evaluateDeltaImpact,
} from '../impactAnalysis';
import { DeckList, getCategoryPolarity } from '../../types/ygo';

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

  it('computes marginal return curve and detects redundancy zone accurately', () => {
    // 40-card deck, 15 Starters, target >= 1, hand = 5
    const fixed = analyzeMarginalReturns(40, 15, 5, 1, 'fixedN');
    expect(fixed.points.length).toBeGreaterThan(5);
    expect(fixed.currentPoint.kValue).toBe(15);
    expect(fixed.currentPoint.probTargetPct).toBeCloseTo(91.7, 0);
    // At K=15 in 40c, P(X>=2) is already > 60% so redundancy should be flagged
    expect(fixed.redundancyStartK).not.toBeNull();

    // Growing deck mode computes negative dilution on untouched 12-card category
    const grow = analyzeMarginalReturns(40, 12, 5, 1, 'growN', [12]);
    const plus4 = grow.points.find((p) => p.deltaK === 4);
    expect(plus4).toBeDefined();
    expect(plus4!.deckSize).toBe(44);
    expect(plus4!.avgDilutionPct).toBeLessThan(0);
  });
});
