import { describe, expect, it } from 'vitest';
import {
  DeckList,
  applySidePlanToDeck,
  deckToCardEntries,
  normalizeDeckList,
} from '../../types/ygo';
import { getCategoryEffectiveCount, getEffectiveDeckSize } from '../deckMetrics';
import { diagnoseHand, drawNewTestHand, drawOneMoreCard } from '../simulator';

const baseDeck: DeckList = {
  id: 'deck-test',
  name: 'Test Deck',
  banlist: 'tcg',
  main: [101, 101, 101, 202, 202, 303, 303, 404, 404, 404],
  extra: [901],
  side: [505, 505, 606],
  categories: [
    { id: 'c-starter', name: 'Starters', color: '#10B981', target: 1, polarity: 'positive' },
    { id: 'c-brick', name: 'Bricks', color: '#F43F5E', target: 1, polarity: 'negative' },
  ],
  cardCategories: {
    101: ['c-starter'],
    202: ['c-brick'],
    505: ['c-starter'],
  },
  cardCategoryScopes: {
    '101:c-starter': 'both',
    '505:c-starter': 'second',
  },
  scenarios: [
    {
      id: 'sc-1',
      name: 'Starter sem Brick',
      clauses: [
        {
          id: 'cl-1',
          conditions: [
            { id: 'cond-1', categoryId: 'c-starter', operator: '>=', count: 1 },
            { id: 'cond-2', categoryId: 'c-brick', operator: '=', count: 0 },
          ],
        },
      ],
    },
  ],
  sidePlans: [],
  updatedAt: 1000,
};

describe('Deck Model, Metrics & Test Hand Simulator', () => {
  it('migrates legacy grouped deck format and filters invalid IDs in normalizeDeckList', () => {
    const legacy = {
      id: 'legacy-1',
      name: 'Legacy',
      banlist: 'tcg',
      main: [{ cardId: 101, count: 2, categoryIds: ['c-starter'] }],
      extra: [{ cardId: 901, count: 1 }],
      side: [505, -1, 0, NaN],
      categories: [],
      scenarios: [],
    };
    const normalized = normalizeDeckList(legacy);
    expect(normalized.main).toEqual([101, 101]);
    expect(normalized.extra).toEqual([901]);
    expect(normalized.side).toEqual([505]);
    expect(normalized.cardCategories[101]).toEqual(['c-starter']);
  });

  it('applies 1:1 Side Plan virtually without mutating baseDeck', () => {
    const swapped = applySidePlanToDeck(baseDeck, {
      id: 'sp-1',
      name: 'Going 2nd',
      turnOrder: 'second',
      outIds: [202, 202],
      inIds: [505, 505],
    });
    expect(swapped.main.length).toBe(baseDeck.main.length);
    expect(swapped.main.filter((id) => id === 505).length).toBe(2);
    expect(swapped.main.filter((id) => id === 202).length).toBe(0);
    // Original deck remains untouched
    expect(baseDeck.main.filter((id) => id === 202).length).toBe(2);
  });

  it('computes dynamic What-If deck size capped at 60', () => {
    const deckWithWhatIf: DeckList = {
      ...baseDeck,
      main: Array.from({ length: 58 }, () => 101),
      categories: [
        { id: 'c-starter', name: 'Starters', color: '#10B981', target: 1, whatIfCount: 65 },
      ],
    };
    expect(getCategoryEffectiveCount(deckWithWhatIf, deckWithWhatIf.categories[0], 'first')).toBe(65);
    expect(getEffectiveDeckSize(deckWithWhatIf, 'first')).toBe(60);
  });

  it('draws test hand, draws +1 card, and diagnoses scenarios accurately', () => {
    const entries = deckToCardEntries(baseDeck, 'first');
    const hand5 = drawNewTestHand(entries, 5);
    expect(hand5.hand.length).toBe(5);
    expect(hand5.remainingDeck.length).toBe(5);

    const hand6 = drawOneMoreCard(hand5);
    expect(hand6.hand.length).toBe(6);
    expect(hand6.remainingDeck.length).toBe(4);

    const diag = diagnoseHand(
      [
        { instanceId: 'a', cardId: 101, categoryIds: ['c-starter'] },
        { instanceId: 'b', cardId: 404, categoryIds: [] },
      ],
      baseDeck.scenarios
    );
    expect(diag.categoryCounts['c-starter']).toBe(1);
    expect(diag.scenarioResults[0].passed).toBe(true);
  });
});
