import { Category, DeckList, SidePlan } from '../types/ygo';

export const CATEGORY_PRESET_COLORS = [
  '#10B981', // Emerald (Starters)
  '#3B82F6', // Blue (Extenders)
  '#F43F5E', // Rose (Handtraps)
  '#F97316', // Orange (Boardbreakers)
  '#A855F7', // Purple (Bricks / Garnets)
  '#F59E0B', // Amber (Engine)
  '#06B6D4', // Cyan (Techs)
  '#84CC16', // Lime (Draw Power)
];

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-starters', name: 'Starters', color: '#10B981', target: 1, polarity: 'positive' },
  { id: 'cat-extenders', name: 'Extenders', color: '#3B82F6', target: 1, polarity: 'positive' },
  { id: 'cat-handtraps', name: 'Handtraps', color: '#F43F5E', target: 2, polarity: 'positive' },
  { id: 'cat-boardbreakers', name: 'Boardbreakers', color: '#F97316', target: 1, polarity: 'positive' },
  { id: 'cat-bricks', name: 'Bricks / Garnets', color: '#A855F7', target: 1, polarity: 'negative' },
];

// YCS Bologna (Dec 2026) — Runner-Up: Aristeidis Samaras (40 / 15 / 15)
const ANGELECHY_40_MAIN = [
  14558127, 14558127, 14558127, // 3x Ash Blossom & Joyous Spring
  59438930, 59438930, 59438930, // 3x Ghost Ogre & Snow Rabbit
  94145021, // 1x Droll & Lock Bird
  97268402, 97268402, // 2x Effect Veiler
  17782288, 17782288, 17782288, // 3x Angelechy Problem
  13068112, 13068112, 13068112, // 3x Angelechy Strategy Score
  86457955, 86457955, 86457955, // 3x Angelechy Opposition
  59062857, // 1x Angelechy Brilliant Move
  12845564, // 1x Angelechy Endgame Problem
  35261759, 35261759, // 2x Pot of Desires
  35726888, 35726888, 35726888, // 3x Foolish Burial Goods
  73628505, // 1x Terraforming
  97045737, 97045737, 97045737, // 3x Dominus Purge
  40366667, 40366667, 40366667, // 3x Dominus Impulse
  14883228, 14883228, // 2x Typhoon
  80565021, 80565021, 80565021, // 3x Angelechy Opening to e4
  54171327, // 1x Angelechy Disturbance
  48340269, 48340269, // 2x Angelechy Verdict
];

const ANGELECHY_40_EXTRA = [
  42410161, 42410161, // 2x Angelechy Shatranga
  81797573, 81797573, // 2x Angelechy Enlisted
  50284408, 50284408, // 2x Angelechy Castellan
  86673403, // 1x Angelechy Seneschal
  28904860, 28904860, // 2x Angelechy Bastion
  55393975, 55393975, // 2x Angelechy Destrier
  22850702, // 1x Chaos Angel
  15982593, // 1x Centur-Ion Legatia
  63101468, // 1x Masterflare Hyperion
  31114334, // 1x Assault Blackwing - Kusanagi the Gathering Storm
];

const ANGELECHY_40_SIDE = [
  78783557, 78783557, // 2x Veidos the Eruption Dragon of Extinction
  42141493, 42141493, 42141493, // 3x Mulcharmy Fuwalos
  27204311, 27204311, // 2x Nibiru, the Primal Being
  8267140, 8267140, 8267140, // 3x Cosmic Cyclone
  2729965, 2729965, // 2x Hey, Space Trunade!
  6325660, 6325660, // 2x Dominus Spark
  14883228, // 1x Typhoon
];

// YCS Bologna (Dec 2026) — Top 16: Denis Galla Peeters (44 / 15 / 15)
const ANGELECHY_TOON_44_MAIN = [
  45536531, 45536531, 45536531, // 3x Funny Dark Rabbit
  72921536, // 1x Animimicat
  8915275, // 1x Evil Box
  34314989, // 1x Dark-Eyes Illusionist Faceless Mage
  42141493, 42141493, 42141493, // 3x Mulcharmy Fuwalos
  14558127, 14558127, 14558127, // 3x Ash Blossom & Joyous Spring
  59438930, 59438930, 59438930, // 3x Ghost Ogre & Snow Rabbit
  97268402, 97268402, 97268402, // 3x Effect Veiler
  94145021, // 1x Droll & Lock Bird
  7293697, 7293697, 7293697, // 3x Perfect Toon World
  91500017, // 1x Toon Bookmark
  89997728, // 1x Toon Table of Contents
  86457955, 86457955, 86457955, // 3x Angelechy Opposition
  13068112, 13068112, 13068112, // 3x Angelechy Strategy Score
  17782288, 17782288, // 2x Angelechy Problem
  73628505, // 1x Terraforming
  73468603, // 1x Set Rotation
  32236916, // 1x Rainbow Bridge Bifrost
  59062857, // 1x Angelechy Brilliant Move
  34298391, // 1x Mind Scan
  80565021, 80565021, 80565021, // 3x Angelechy Opening to e4
  40366667, 40366667, 40366667, // 3x Dominus Impulse
  48340269, // 1x Angelechy Verdict
];

const ANGELECHY_TOON_44_EXTRA = [
  86673403, // 1x Angelechy Seneschal
  42410161, 42410161, // 2x Angelechy Shatranga
  28904860, 28904860, // 2x Angelechy Bastion
  55393975, 55393975, // 2x Angelechy Destrier
  50284408, // 1x Angelechy Castellan
  81797573, 81797573, // 2x Angelechy Enlisted
  52445243, // 1x Tri-Edge Master
  31114334, // 1x Assault Blackwing - Kusanagi the Gathering Storm
  22850702, // 1x Chaos Angel
  63101468, // 1x Masterflare Hyperion
  15982593, // 1x Centur-Ion Legatia
];

const ANGELECHY_TOON_44_SIDE = [
  78783557, 78783557, 78783557, // 3x Veidos the Eruption Dragon of Extinction
  67750322, 67750322, 67750322, // 3x Skull Meister
  32236916, // 1x Rainbow Bridge Bifrost
  17782288, // 1x Angelechy Problem
  2729965, 2729965, 2729965, // 3x Hey, Space Trunade!
  53094821, // 1x Toon Terror
  6325660, 6325660, 6325660, // 3x Dominus Spark
];

const ANGELECHY_CARD_CATEGORIES: Record<number, string[]> = {
  // Angelechy Starters & Engine Access
  80565021: ['cat-starters', 'cat-handtraps'], // Angelechy Opening to e4 (Starter + Turn-0 Handtrap going 2nd)
  86457955: ['cat-starters', 'cat-extenders'], // Angelechy Opposition
  13068112: ['cat-starters', 'cat-extenders'], // Angelechy Strategy Score
  17782288: ['cat-starters'], // Angelechy Problem
  73628505: ['cat-starters'], // Terraforming
  35726888: ['cat-starters', 'cat-extenders'], // Foolish Burial Goods
  73468603: ['cat-starters'], // Set Rotation
  32236916: ['cat-starters'], // Rainbow Bridge Bifrost (searches any Field Spell)

  // Toon Engine Starters / Extenders (Deck B)
  45536531: ['cat-starters'], // Funny Dark Rabbit
  7293697: ['cat-starters', 'cat-extenders'], // Perfect Toon World
  91500017: ['cat-starters'], // Toon Bookmark
  89997728: ['cat-starters'], // Toon Table of Contents
  72921536: ['cat-extenders'], // Animimicat (searchable Toon combo extender)
  8915275: ['cat-extenders'], // Evil Box (SS from hand w/ Toon World + searches Toon Trap)
  34314989: ['cat-extenders'], // Dark-Eyes Illusionist Faceless Mage (discards to place Mind Scan / revive Toon)

  // Extenders & Consistency
  59062857: ['cat-extenders'], // Angelechy Brilliant Move
  35261759: ['cat-extenders'], // Pot of Desires

  // Handtraps
  14558127: ['cat-handtraps'], // Ash Blossom & Joyous Spring
  59438930: ['cat-handtraps'], // Ghost Ogre & Snow Rabbit
  94145021: ['cat-handtraps'], // Droll & Lock Bird
  97268402: ['cat-handtraps'], // Effect Veiler
  97045737: ['cat-handtraps'], // Dominus Purge
  40366667: ['cat-handtraps'], // Dominus Impulse
  6325660: ['cat-handtraps'], // Dominus Spark
  67750322: ['cat-handtraps'], // Skull Meister
  42141493: ['cat-handtraps', 'cat-bricks'], // Mulcharmy Fuwalos (HT 2nd / Brick 1st)
  27204311: ['cat-handtraps'], // Nibiru, the Primal Being

  // Boardbreakers & Backrow Removal
  14883228: ['cat-handtraps', 'cat-boardbreakers'], // Typhoon (Handtrap 1st/2nd vs Opening to e4 Turn-0 & backrow)
  8267140: ['cat-boardbreakers'], // Cosmic Cyclone
  2729965: ['cat-boardbreakers'], // Hey, Space Trunade!
  78783557: ['cat-handtraps', 'cat-boardbreakers'], // Veidos (Quick Effect pops Field Zone from hand)

  // Bricks / Soft Garnets / Traps
  12845564: ['cat-bricks'], // Angelechy Endgame Problem
  54171327: ['cat-bricks'], // Angelechy Disturbance
  48340269: ['cat-bricks'], // Angelechy Verdict
  34298391: ['cat-bricks'], // Mind Scan (placed from Deck by Faceless Mage)
  53094821: ['cat-bricks'], // Toon Terror
};

const ANGELECHY_SCOPES: Record<string, 'both' | 'first' | 'second'> = {
  '80565021:cat-handtraps': 'second',
  '42141493:cat-handtraps': 'second',
  '42141493:cat-bricks': 'first',
  '27204311:cat-handtraps': 'second',
  '14883228:cat-boardbreakers': 'second',
  '2729965:cat-boardbreakers': 'second',
  '78783557:cat-boardbreakers': 'second',
};

function createBaseScenarios() {
  return [
    {
      id: 'sc-starter-ht',
      name: 'Starter + 2 Handtraps (Sem Brick)',
      clauses: [
        {
          id: 'cl-1',
          conditions: [
            { id: 'c1', categoryId: 'cat-starters', operator: '>=' as const, count: 1 },
            { id: 'c2', categoryId: 'cat-handtraps', operator: '>=' as const, count: 2 },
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

function createAngelechySidePlans(): SidePlan[] {
  return [
    {
      id: 'sp-angelechy-g2-ht',
      name: 'Going 2nd — Fuwalos & Nibiru',
      turnOrder: 'second',
      outIds: [14883228, 14883228, 54171327, 12845564, 48340269],
      inIds: [42141493, 42141493, 42141493, 27204311, 27204311],
    },
    {
      id: 'sp-angelechy-g2-backrow',
      name: 'Going 2nd — Backrow Removal',
      turnOrder: 'second',
      outIds: [97268402, 97268402, 94145021, 54171327, 48340269],
      inIds: [8267140, 8267140, 8267140, 2729965, 2729965],
    },
  ];
}

export function createSampleDecks(): DeckList[] {
  const now = Date.now();

  const deckA: DeckList = {
    id: 'deck-angelechy-40',
    name: 'Angelechy (YCS Bologna)',
    banlist: 'tcg',
    main: [...ANGELECHY_40_MAIN],
    extra: [...ANGELECHY_40_EXTRA],
    side: [...ANGELECHY_40_SIDE],
    cardCategories: structuredClone(ANGELECHY_CARD_CATEGORIES),
    cardCategoryScopes: { ...ANGELECHY_SCOPES },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    scenarios: createBaseScenarios(),
    sidePlans: createAngelechySidePlans(),
    updatedAt: now,
  };

  const deckB: DeckList = {
    id: 'deck-angelechy-toon-44',
    name: 'Angelechy Toon (YCS Bologna)',
    banlist: 'tcg',
    main: [...ANGELECHY_TOON_44_MAIN],
    extra: [...ANGELECHY_TOON_44_EXTRA],
    side: [...ANGELECHY_TOON_44_SIDE],
    cardCategories: structuredClone(ANGELECHY_CARD_CATEGORIES),
    cardCategoryScopes: { ...ANGELECHY_SCOPES },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    scenarios: createBaseScenarios(),
    sidePlans: [],
    updatedAt: now - 1000,
  };

  return [deckA, deckB];
}
