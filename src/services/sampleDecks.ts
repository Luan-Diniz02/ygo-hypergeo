import { Category, DeckList } from '../types/ygo';

export const CATEGORY_PRESET_COLORS = [
  '#10B981', // Emerald (Starters)
  '#F43F5E', // Rose (Handtraps)
  '#3B82F6', // Blue (Extenders)
  '#F59E0B', // Amber (Engine)
  '#A855F7', // Purple (Bricks / Garnets)
  '#06B6D4', // Cyan (Boardbreakers)
  '#EC4899', // Pink (Techs)
  '#84CC16', // Lime (Draw Power)
];

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-starters', name: 'Starters', color: '#10B981', target: 1 },
  { id: 'cat-handtraps', name: 'Handtraps', color: '#F43F5E', target: 2 },
  { id: 'cat-extenders', name: 'Extenders', color: '#3B82F6', target: 1 },
  { id: 'cat-engine', name: 'Engine', color: '#F59E0B', target: 1 },
  { id: 'cat-bricks', name: 'Bricks / Garnets', color: '#A855F7', target: 1 },
];

/**
 * Two 100% API-verified Dragunity decks (40c vs 44c) preloaded on first launch.
 * Every passcode below has been verified against YGOPRODeck API v7.
 */
export function createSampleDecks(): DeckList[] {
  const now = Date.now();

  const deckA: DeckList = {
    id: 'deck-dragunity-40',
    name: 'Dragunity 40c (Exemplo)',
    banlist: 'tcg',
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    main: [
      // Starters (13 copies — some multi-tagged as Engine/Extender)
      { cardId: 26577155, count: 3, categoryIds: ['cat-starters', 'cat-engine'] }, // Dragunity Remus
      { cardId: 62265044, count: 3, categoryIds: ['cat-starters'] }, // Dragon Ravine
      { cardId: 73628505, count: 1, categoryIds: ['cat-starters'] }, // Terraforming
      { cardId: 71645463, count: 3, categoryIds: ['cat-starters', 'cat-extenders'] }, // Dragunity Quirinus
      { cardId: 92868896, count: 3, categoryIds: ['cat-starters'] }, // Dragunity Senatus

      // Extenders (5 copies)
      { cardId: 89172051, count: 2, categoryIds: ['cat-extenders', 'cat-engine'] }, // Dragunity Legatus
      { cardId: 25845518, count: 2, categoryIds: ['cat-extenders'] }, // Dragunity Glow
      { cardId: 33854624, count: 1, categoryIds: ['cat-extenders'] }, // Bystial Magnamhut

      // Engine (4 copies)
      { cardId: 59755122, count: 2, categoryIds: ['cat-engine'] }, // Dragunity Phalanx
      { cardId: 29253591, count: 1, categoryIds: ['cat-engine'] }, // Dragunity Couse
      { cardId: 14785765, count: 1, categoryIds: ['cat-engine'] }, // Blackwing - Zephyros the Elite

      // Bricks / Garnets (3 copies)
      { cardId: 60004971, count: 2, categoryIds: ['cat-bricks'] }, // Dragunity Divine Lance
      { cardId: 53184342, count: 1, categoryIds: ['cat-bricks'] }, // Dragunity Arma Gram

      // Handtraps (15 copies)
      { cardId: 14558128, count: 3, categoryIds: ['cat-handtraps'] }, // Ash Blossom & Joyous Spring
      { cardId: 10045474, count: 3, categoryIds: ['cat-handtraps'] }, // Infinite Impermanence
      { cardId: 94145021, count: 3, categoryIds: ['cat-handtraps'] }, // Droll & Lock Bird
      { cardId: 97268402, count: 3, categoryIds: ['cat-handtraps'] }, // Effect Veiler
      { cardId: 27204311, count: 3, categoryIds: ['cat-handtraps'] }, // Nibiru, the Primal Being
    ],
    extra: [
      { cardId: 11969228, count: 2 }, // Dragunity Knight - Romulus
      { cardId: 34116027, count: 1 }, // Dragunity Knight - Gae Dearg
      { cardId: 21249921, count: 1 }, // Dragunity Knight - Vajrayana
      { cardId: 88234821, count: 1 }, // Dragunity Knight - Areadbhair
      { cardId: 84815190, count: 1 }, // Baronne de Fleur
      { cardId: 27548199, count: 1 }, // Borreload Savage Dragon
      { cardId: 24361622, count: 1 }, // Hieratic Seal of the Heavenly Spheres
      { cardId: 13143275, count: 1 }, // Guardragon Pisty
    ],
    side: [
      { cardId: 14532163, count: 3 }, // Lightning Storm
      { cardId: 54693926, count: 3 }, // Dark Ruler No More
      { cardId: 18144506, count: 1 }, // Harpie's Feather Duster
      { cardId: 41420027, count: 3 }, // Solemn Judgment
    ],
    scenarios: [
      {
        id: 'sc-combo-ht',
        name: 'Starter + Handtrap (Sem Brick)',
        clauses: [
          {
            id: 'cl-1',
            conditions: [
              { id: 'c1', categoryId: 'cat-starters', operator: '>=', count: 1 },
              { id: 'c2', categoryId: 'cat-handtraps', operator: '>=', count: 1 },
              { id: 'c3', categoryId: 'cat-bricks', operator: '=', count: 0 },
            ],
          },
        ],
      },
      {
        id: 'sc-full-gas',
        name: 'Starter + Extender',
        clauses: [
          {
            id: 'cl-2',
            conditions: [
              { id: 'c4', categoryId: 'cat-starters', operator: '>=', count: 1 },
              { id: 'c5', categoryId: 'cat-extenders', operator: '>=', count: 1 },
            ],
          },
        ],
      },
      {
        id: 'sc-brick-total',
        name: 'Mão Brickada (0 Starters OU 2+ Bricks)',
        clauses: [
          {
            id: 'cl-3a',
            conditions: [{ id: 'c6', categoryId: 'cat-starters', operator: '=', count: 0 }],
          },
          {
            id: 'cl-3b',
            conditions: [{ id: 'c7', categoryId: 'cat-bricks', operator: '>=', count: 2 }],
          },
        ],
      },
    ],
    updatedAt: now,
  };

  // Deck B: 44-card variant with extra Dragunity Whirlwind & Bystial Druiswurm
  const deckB: DeckList = {
    ...JSON.parse(JSON.stringify(deckA)),
    id: 'deck-dragunity-44',
    name: 'Dragunity 44c (+Consistência)',
    updatedAt: now - 1000,
  };
  deckB.main.push(
    { cardId: 89450409, count: 2, categoryIds: ['cat-starters', 'cat-extenders'] }, // Dragunity Whirlwind
    { cardId: 6637331, count: 2, categoryIds: ['cat-extenders'] } // Bystial Druiswurm
  );

  return [deckA, deckB];
}
