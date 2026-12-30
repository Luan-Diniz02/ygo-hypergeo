import { describe, expect, it } from 'vitest';
import { getDeckDrawCards, simulateDrawCards } from '../drawSimulator';
import { DeckList } from '../../types/ygo';

describe('drawSimulator (Pots / Draw / Excavate)', () => {
  it('increases starter consistency with Upstart Goblin and Pot of Prosperity', () => {
    // 40-card deck: 12 Starters + 3 Pot of Prosperity (84211599) + 1 Upstart (70368879) + 24 others
    const deck: DeckList = {
      id: 'd1',
      name: 'Pot Test',
      banlist: 'tcg',
      main: [
        ...Array(12).fill(1),
        84211599,
        84211599,
        84211599,
        70368879,
        ...Array(24).fill(2),
      ],
      extra: [],
      side: [],
      categories: [{ id: 'c1', name: 'Starters', color: '#10B981', target: 1, polarity: 'positive' }],
      cardCategories: { 1: ['c1'] },
      scenarios: [],
      updatedAt: 0,
    };

    const detected = getDeckDrawCards(deck, {});
    expect(detected).toHaveLength(2);

    const res = simulateDrawCards(deck, {}, 5, 'first', 'c1', 15000);
    expect(res.activeDrawCardCopies).toBe(4);
    expect(res.categories).toHaveLength(1);
    const starter = res.categories[0];

    // Base 12/40 in 5 cards is ~85.1%; with 3 Prosperity (excavate 6) + 1 Upstart, should jump > 91%
    expect(starter.baseProb).toBeGreaterThan(0.83);
    expect(starter.baseProb).toBeLessThan(0.87);
    expect(starter.postDrawProb).toBeGreaterThan(starter.baseProb + 0.05);
    expect(starter.deltaPct).toBeGreaterThan(5);
  });

  it('supports custom user-configured draw cards', () => {
    const deck: DeckList = {
      id: 'd2',
      name: 'Custom Draw',
      banlist: 'tcg',
      main: [...Array(10).fill(1), 999, 999, 999, ...Array(27).fill(2)],
      extra: [],
      side: [],
      categories: [{ id: 'c1', name: 'Starters', color: '#10B981', target: 1, polarity: 'positive' }],
      cardCategories: { 1: ['c1'] },
      customDrawCards: {
        999: { kind: 'draw', count: 2, hopt: true },
      },
      scenarios: [],
      updatedAt: 0,
    };

    const res = simulateDrawCards(deck, {}, 5, 'first', 'c1', 10000);
    expect(res.activeDrawCardCopies).toBe(3);
    expect(res.categories[0].postDrawProb).toBeGreaterThan(res.categories[0].baseProb + 0.03);
  });
});
