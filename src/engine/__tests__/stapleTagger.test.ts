import { describe, expect, it } from 'vitest';
import { autoTagDeckStaples } from '../stapleTagger';
import { DeckList } from '../../types/ygo';

const makeDeck = (overrides: Partial<DeckList> = {}): DeckList => ({
  id: 'd1',
  name: 'Test Deck',
  banlist: 'tcg',
  main: [14558127, 42141493, 14532163], // Ash, Fuwalos, Lightning Storm
  extra: [],
  side: [27204311, 24299458], // Nibiru, Droplet
  categories: [
    { id: 'c-s', name: 'Starters', color: '#10B981', target: 1, polarity: 'positive' },
    { id: 'c-ht', name: 'Handtraps', color: '#F43F5E', target: 1, polarity: 'positive' },
    { id: 'c-br', name: 'Bricks', color: '#A855F7', target: 1, polarity: 'negative' },
  ],
  cardCategories: {},
  cardCategoryScopes: {},
  scenarios: [],
  updatedAt: 0,
  ...overrides,
});

describe('autoTagDeckStaples', () => {
  it('tags Main and Side staples with TurnScope and auto-creates Boardbreakers', () => {
    const res = autoTagDeckStaples(makeDeck());

    expect(res.taggedCardsCount).toBe(5);
    expect(res.createdCategories).toEqual(['Boardbreakers']);

    const bbCat = res.updatedDeck.categories.find((c) => c.name === 'Boardbreakers');
    expect(bbCat).toBeDefined();

    // Ash Blossom -> Handtraps (both)
    expect(res.updatedDeck.cardCategories[14558127]).toContain('c-ht');
    expect(res.updatedDeck.cardCategoryScopes?.['14558127:c-ht']).toBeUndefined();

    // Mulcharmy Fuwalos -> Handtraps (second) + Bricks (first)
    expect(res.updatedDeck.cardCategories[42141493]).toEqual(
      expect.arrayContaining(['c-ht', 'c-br'])
    );
    expect(res.updatedDeck.cardCategoryScopes?.['42141493:c-ht']).toBe('second');
    expect(res.updatedDeck.cardCategoryScopes?.['42141493:c-br']).toBe('first');

    // Lightning Storm -> Boardbreakers (second)
    expect(res.updatedDeck.cardCategories[14532163]).toContain(bbCat!.id);
    expect(res.updatedDeck.cardCategoryScopes?.[`14532163:${bbCat!.id}`]).toBe('second');

    // Side Deck Nibiru -> Handtraps (second)
    expect(res.updatedDeck.cardCategories[27204311]).toContain('c-ht');
    expect(res.updatedDeck.cardCategoryScopes?.['27204311:c-ht']).toBe('second');
  });

  it('is idempotent and preserves existing user tags', () => {
    const initial = makeDeck({
      cardCategories: { 14558127: ['c-s'] },
    });
    const first = autoTagDeckStaples(initial);
    expect(first.updatedDeck.cardCategories[14558127]).toEqual(
      expect.arrayContaining(['c-s', 'c-ht'])
    );

    const second = autoTagDeckStaples(first.updatedDeck);
    expect(second.taggedCardsCount).toBe(0);
    expect(second.createdCategories).toEqual([]);
  });

  it('recognizes modern format staples (Dominus Spiral, Metaltronus, Retaliating C, Sphere Mode, Garnets)', () => {
    const deck = makeDeck({
      main: [42091632, 64664373, 91731841], // Dominus Spiral, Metaltronus, Gem-Knight Garnet
      side: [46502744, 10000080], // Retaliating "C", Sphere Mode
    });
    const res = autoTagDeckStaples(deck);
    const bbCat = res.updatedDeck.categories.find((c) => c.name === 'Boardbreakers');

    expect(res.taggedCardsCount).toBe(5);
    expect(res.updatedDeck.cardCategories[42091632]).toContain('c-ht');
    expect(res.updatedDeck.cardCategories[64664373]).toContain(bbCat!.id);
    expect(res.updatedDeck.cardCategories[91731841]).toContain('c-br');
    expect(res.updatedDeck.cardCategories[46502744]).toContain('c-ht');
    expect(res.updatedDeck.cardCategoryScopes?.['46502744:c-ht']).toBe('second');
    expect(res.updatedDeck.cardCategories[10000080]).toContain(bbCat!.id);
    expect(res.updatedDeck.cardCategoryScopes?.[`10000080:${bbCat!.id}`]).toBe('second');
  });

  it('recognizes all three Mulcharmys (Fuwalos, Purulia, Meowls) as Handtrap 2nd / Brick 1st', () => {
    const deck = makeDeck({
      main: [42141493, 84192580, 87126721], // Fuwalos, Purulia, Meowls
      side: [],
    });
    const res = autoTagDeckStaples(deck);

    expect(res.taggedCardsCount).toBe(3);
    for (const id of [42141493, 84192580, 87126721]) {
      expect(res.updatedDeck.cardCategories[id]).toEqual(
        expect.arrayContaining(['c-ht', 'c-br'])
      );
      expect(res.updatedDeck.cardCategoryScopes?.[`${id}:c-ht`]).toBe('second');
      expect(res.updatedDeck.cardCategoryScopes?.[`${id}:c-br`]).toBe('first');
    }
  });

  it('auto-creates Going 1st category with first-turn scope for Solemns, Iron Thunder, and Mistaken Arrest', () => {
    const deck = makeDeck({
      main: [14558127],
      side: [41420027, 12682213, 4227096, 30748475], // Solemn Judgment, Iron Thunder, Mistaken Arrest, Daruma
    });
    const res = autoTagDeckStaples(deck);
    const g1Cat = res.updatedDeck.categories.find((c) => c.name === 'Going 1st');

    expect(g1Cat).toBeDefined();
    expect(res.createdCategories).toContain('Going 1st');
    for (const id of [41420027, 12682213, 4227096, 30748475]) {
      expect(res.updatedDeck.cardCategories[id]).toContain(g1Cat!.id);
      expect(res.updatedDeck.cardCategoryScopes?.[`${id}:${g1Cat!.id}`]).toBe('first');
    }
  });
});
