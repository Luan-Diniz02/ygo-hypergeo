import { Category, DeckList } from '../types/ygo';
import { decodeYdke } from '../engine/ydke';

export const CATEGORY_PRESET_COLORS = [
  '#10B981', // Emerald (Starters)
  '#3B82F6', // Blue (Extenders)
  '#F43F5E', // Rose (Handtraps)
  '#F59E0B', // Amber (Engine)
  '#A855F7', // Purple (Bricks / Garnets)
  '#06B6D4', // Cyan (Boardbreakers)
  '#EC4899', // Pink (Techs)
  '#84CC16', // Lime (Draw Power)
];

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-starters', name: 'Starters', color: '#10B981', target: 1, polarity: 'positive' },
  { id: 'cat-extenders', name: 'Extenders', color: '#3B82F6', target: 1, polarity: 'positive' },
  { id: 'cat-handtraps', name: 'Handtraps', color: '#F43F5E', target: 2, polarity: 'positive' },
  { id: 'cat-engine', name: 'Engine', color: '#F59E0B', target: 1, polarity: 'positive' },
  { id: 'cat-bricks', name: 'Bricks / Garnets', color: '#A855F7', target: 1, polarity: 'negative' },
];

const MATHMECH_IGNISTER_YDKE =
  'ydke://W0UtApuTywGbk8sBm5PLAcgxaAPIMWgDyDFoA9eOVgXXjlYF145WBZPGngHt1hEB7dYRAe3WEQHYnT8E2J0/BNidPwSWrLUEuATWAM3JOwX+zzgAzqL5AM6i+QCzbdMEs23TBDUHgwI1B4MCNQeDAtcanwHXGp8B1xqfAa8j3gCvI94AryPeALIyzAWyMswFsjLMBSJImQAiSJkAIkiZAA==!io4bBYqOGwWTGz8F+0gCAddCggWuyNMDxEQhBYFdzALoiKYDCjRABZgbJANpTOYFSw97Adoj6wPKGr8B!oJQEAhNHZQAYplQEreIKAq3iCgKt4goCOLFjBDixYwQ4sWMEHjeCARAtGgIQLRoCEC0aApzhvQA=!';

const MATHMECH_FIREWALL_YDKE =
  'ydke://W0UtAj0fOAE9HzgBPR84AcgxaAPIMWgDyDFoA9eOVgXXjlYF145WBZPGngHt1hEB7dYRAe3WEQHYnT8E2J0/BNidPwS4BNYAzck7Bc6i+QDOovkAs23TBLNt0wQ1B4MCNQeDAjUHgwLXGp8B1xqfAdcanwGAfSkFryPeAK8j3gCvI94AsjLMBbIyzAWyMswFIkiZACJImQAiSJkAeKDbAA==!io4bBYqOGwWTGz8F+0gCAddCggWuyNMDxEQhBYFdzALoiKYDCjRABZgbJANpTOYFSw97Adoj6wPKGr8B!oJQEAhNHZQAYplQEreIKAq3iCgKt4goCOLFjBDixYwQ4sWMEHjeCARAtGgIQLRoCEC0aApzhvQA=!';

const MATHMECH_CARD_CATEGORIES: Record<number, string[]> = {
  // Starters
  36521307: ['cat-starters', 'cat-extenders'], // Mathmech Circular
  30118811: ['cat-starters', 'cat-extenders'], // Backup @Ignister
  20455229: ['cat-starters'], // Firewall Defenser
  57160136: ['cat-starters'], // Cynet Mining
  89558743: ['cat-starters'], // Small World
  79015062: ['cat-starters'], // A.I. Connect

  // Extenders / Engine
  16360142: ['cat-extenders'], // Mathmech Subtraction
  80965043: ['cat-extenders'], // Mathmech Addition
  71278040: ['cat-extenders'], // Parallel eXceed
  27182739: ['cat-extenders', 'cat-engine'], // Mathmech Sigma
  17946349: ['cat-engine'], // Mathmech Diameter
  14025912: ['cat-extenders', 'cat-engine'], // Mathmech Equation
  3723262: ['cat-extenders', 'cat-engine'], // Wizard @Ignister

  // Handtraps
  14558127: ['cat-handtraps'], // Ash Blossom & Joyous Spring
  97268402: ['cat-handtraps'], // Effect Veiler
  10045474: ['cat-handtraps'], // Infinite Impermanence
  42141493: ['cat-handtraps', 'cat-bricks'], // Mulcharmy Fuwalos (HT going 2nd, Brick going 1st)
  27204311: ['cat-handtraps'], // Nibiru, the Primal Being

  // Bricks / Garnets
  87804365: ['cat-bricks', 'cat-engine'], // Mathmech Superfactorial
  86605184: ['cat-bricks', 'cat-engine'], // Firewall Guardian
  14393464: ['cat-bricks', 'cat-engine'], // Mathmech Induction
};

function createBaseScenarios() {
  return [
    {
      id: 'sc-starter-ht',
      name: 'Starter + Handtrap (Sem Brick)',
      clauses: [
        {
          id: 'cl-1',
          conditions: [
            { id: 'c1', categoryId: 'cat-starters', operator: '>=' as const, count: 1 },
            { id: 'c2', categoryId: 'cat-handtraps', operator: '>=' as const, count: 1 },
            { id: 'c3', categoryId: 'cat-bricks', operator: '=' as const, count: 0 },
          ],
        },
      ],
    },
    {
      id: 'sc-starter-extender',
      name: 'Starter + Extender',
      clauses: [
        {
          id: 'cl-2',
          conditions: [
            { id: 'c4', categoryId: 'cat-starters', operator: '>=' as const, count: 1 },
            { id: 'c5', categoryId: 'cat-extenders', operator: '>=' as const, count: 1 },
          ],
        },
      ],
    },
    {
      id: 'sc-brick-hand',
      name: 'Mão Travada (0 Starters OU 2+ Bricks)',
      clauses: [
        {
          id: 'cl-3a',
          conditions: [{ id: 'c6', categoryId: 'cat-starters', operator: '=' as const, count: 0 }],
        },
        {
          id: 'cl-3b',
          conditions: [{ id: 'c7', categoryId: 'cat-bricks', operator: '>=' as const, count: 2 }],
        },
      ],
    },
  ];
}

export function createSampleDecks(): DeckList[] {
  const now = Date.now();
  const ignister = decodeYdke(MATHMECH_IGNISTER_YDKE);
  const firewall = decodeYdke(MATHMECH_FIREWALL_YDKE);

  const deckA: DeckList = {
    id: 'deck-mathmech-ignister',
    name: 'Mathmech Ignister',
    banlist: 'tcg',
    main: ignister.main,
    extra: ignister.extra,
    side: ignister.side,
    cardCategories: structuredClone(MATHMECH_CARD_CATEGORIES),
    cardCategoryScopes: {
      '42141493:cat-handtraps': 'second',
      '42141493:cat-bricks': 'first',
    },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    scenarios: createBaseScenarios(),
    updatedAt: now,
  };

  const deckB: DeckList = {
    id: 'deck-mathmech-firewall',
    name: 'Mathmech Firewall',
    banlist: 'tcg',
    main: firewall.main,
    extra: firewall.extra,
    side: firewall.side,
    cardCategories: structuredClone(MATHMECH_CARD_CATEGORIES),
    cardCategoryScopes: {
      '42141493:cat-handtraps': 'second',
      '42141493:cat-bricks': 'first',
    },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    scenarios: createBaseScenarios(),
    updatedAt: now - 1000,
  };

  return [deckA, deckB];
}
