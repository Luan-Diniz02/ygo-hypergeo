import { Category, CategoryPolarity, DeckList, TurnScope } from '../types/ygo';

interface StapleTagRule {
  categoryName: 'Handtraps' | 'Boardbreakers' | 'Going 1st' | 'Bricks';
  scope: TurnScope;
}

const DEFAULT_CATEGORY_META: Record<
  StapleTagRule['categoryName'],
  { color: string; polarity: CategoryPolarity; aliases: string[] }
> = {
  Handtraps: {
    color: '#F43F5E',
    polarity: 'positive',
    aliases: ['handtrap', 'handtraps', 'hand trap', 'hand traps', 'non-engine'],
  },
  Boardbreakers: {
    color: '#F97316',
    polarity: 'positive',
    aliases: ['boardbreaker', 'boardbreakers', 'board breaker', 'board breakers', 'breakers'],
  },
  'Going 1st': {
    color: '#06B6D4',
    polarity: 'positive',
    aliases: ['going 1st', 'going first', 'indo 1º', 'indo 1', 'floodgate', 'floodgates', 'solemn', 'counter traps'],
  },
  Bricks: {
    color: '#A855F7',
    polarity: 'negative',
    aliases: ['brick', 'bricks', 'garnet', 'garnets', 'bricks / garnets'],
  },
};

/**
 * Curated dictionary of competitive Yu-Gi-Oh! staples (by official passcode)
 * with intelligent default categories and Going 1st / Going 2nd TurnScopes.
 */
export const STAPLE_RULES: Record<number, StapleTagRule[]> = {
  // Core Handtraps (active Going 1st & Going 2nd)
  14558127: [{ categoryName: 'Handtraps', scope: 'both' }], // Ash Blossom & Joyous Spring
  10045474: [{ categoryName: 'Handtraps', scope: 'both' }], // Infinite Impermanence
  97268402: [{ categoryName: 'Handtraps', scope: 'both' }], // Effect Veiler
  94145021: [{ categoryName: 'Handtraps', scope: 'both' }], // Droll & Lock Bird
  59438930: [{ categoryName: 'Handtraps', scope: 'both' }], // Ghost Ogre & Snow Rabbit
  73642296: [{ categoryName: 'Handtraps', scope: 'both' }], // Ghost Belle & Haunted Mansion
  52038441: [{ categoryName: 'Handtraps', scope: 'both' }], // Ghost Mourner & Moonlit Chill
  24508238: [{ categoryName: 'Handtraps', scope: 'both' }], // D.D. Crow
  67750322: [{ categoryName: 'Handtraps', scope: 'both' }], // Skull Meister
  33854624: [{ categoryName: 'Handtraps', scope: 'both' }], // Bystial Magnamhut
  6637331: [{ categoryName: 'Handtraps', scope: 'both' }], // Bystial Druiswurm
  60242223: [{ categoryName: 'Handtraps', scope: 'both' }], // Bystial Saronir
  72656408: [{ categoryName: 'Handtraps', scope: 'both' }], // Bystial Baldrake
  91800273: [{ categoryName: 'Handtraps', scope: 'both' }], // Dimension Shifter
  34267821: [{ categoryName: 'Handtraps', scope: 'both' }], // Artifact Lancea
  40366667: [{ categoryName: 'Handtraps', scope: 'both' }], // Dominus Impulse
  97045737: [{ categoryName: 'Handtraps', scope: 'both' }], // Dominus Purge
  42091632: [{ categoryName: 'Handtraps', scope: 'both' }], // Dominus Spiral
  6325660: [{ categoryName: 'Handtraps', scope: 'both' }], // Dominus Spark
  23434538: [{ categoryName: 'Handtraps', scope: 'both' }], // Maxx "C"
  38814750: [{ categoryName: 'Handtraps', scope: 'both' }], // PSY-Framegear Gamma
  74203495: [{ categoryName: 'Handtraps', scope: 'both' }], // PSY-Framegear Delta
  60643553: [{ categoryName: 'Handtraps', scope: 'both' }], // Ghost Sister & Spooky Dogwood
  43534808: [{ categoryName: 'Handtraps', scope: 'both' }], // Token Collector

  // Going 2nd Handtraps (Handtrap Going 2nd, Brick Going 1st)
  42141493: [
    { categoryName: 'Handtraps', scope: 'second' },
    { categoryName: 'Bricks', scope: 'first' },
  ], // Mulcharmy Fuwalos
  84192580: [
    { categoryName: 'Handtraps', scope: 'second' },
    { categoryName: 'Bricks', scope: 'first' },
  ], // Mulcharmy Purulia
  87126721: [
    { categoryName: 'Handtraps', scope: 'second' },
    { categoryName: 'Bricks', scope: 'first' },
  ], // Mulcharmy Meowls
  27204311: [{ categoryName: 'Handtraps', scope: 'second' }], // Nibiru, the Primal Being
  78661338: [{ categoryName: 'Handtraps', scope: 'second' }], // Fantastical Dragon Phantazmay
  46502744: [{ categoryName: 'Handtraps', scope: 'second' }], // Retaliating "C"
  87170768: [{ categoryName: 'Handtraps', scope: 'second' }], // Contact "C"

  // Going 2nd Boardbreakers
  14532163: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Lightning Storm
  24299458: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Forbidden Droplet
  25789292: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Forbidden Chalice
  54693926: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Dark Ruler No More
  15693423: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Evenly Matched
  18144506: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Harpie's Feather Duster
  48130397: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Super Polymerization
  25311006: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Triple Tactics Talent
  35269904: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Triple Tactics Thrust
  64664373: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Metaltronus
  8267140: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Cosmic Cyclone
  43898403: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Twin Twisters
  14883228: [
    { categoryName: 'Handtraps', scope: 'both' },
    { categoryName: 'Boardbreakers', scope: 'second' },
  ], // Typhoon
  2729965: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Hey, Space Trunade!
  12580477: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Raigeki
  53129443: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Dark Hole
  35480699: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Book of Eclipse
  14087893: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Book of Moon
  2263869: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Ultimate Slayer
  102380: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Lava Golem
  10000080: [{ categoryName: 'Boardbreakers', scope: 'second' }], // The Winged Dragon of Ra - Sphere Mode
  55063751: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Gameciel, the Sea Turtle Kaiju
  36956512: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Gadarla, the Mystery Dust Kaiju
  35405755: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Kurikara Divincarnate
  4031928: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Change of Heart
  37520316: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Mind Control
  19613556: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Heavy Storm
  23002292: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Red Reboot

  // Going 1st Side-In Techs (Counter Traps, Modern Floodgates & Turn-1 Locks)
  41420027: [{ categoryName: 'Going 1st', scope: 'first' }], // Solemn Judgment
  40605147: [{ categoryName: 'Going 1st', scope: 'first' }], // Solemn Strike
  84749824: [{ categoryName: 'Going 1st', scope: 'first' }], // Solemn Warning
  12682213: [{ categoryName: 'Going 1st', scope: 'first' }], // Iron Thunder
  58851034: [{ categoryName: 'Going 1st', scope: 'first' }], // Cursed Seal of the Forbidden Spell
  4227096: [{ categoryName: 'Going 1st', scope: 'first' }], // Mistaken Arrest
  30748475: [{ categoryName: 'Going 1st', scope: 'first' }], // Destructive Daruma Karma Cannon
  49299410: [{ categoryName: 'Going 1st', scope: 'first' }], // The Black Goat Laughs
  94423983: [{ categoryName: 'Going 1st', scope: 'first' }], // Simul Archfiends
  31849106: [{ categoryName: 'Going 1st', scope: 'first' }], // Different Dimension Ground
  3259760: [{ categoryName: 'Going 1st', scope: 'first' }], // Spellbound
  64964750: [{ categoryName: 'Going 1st', scope: 'first' }], // Sales Ban
  43711255: [{ categoryName: 'Going 1st', scope: 'first' }], // Prohibition
  39103226: [{ categoryName: 'Going 1st', scope: 'first' }], // Weighbridge
  67234805: [{ categoryName: 'Going 1st', scope: 'first' }], // Powersink Stone
  35027493: [{ categoryName: 'Going 1st', scope: 'first' }], // Deck Devastation Virus
  54974237: [{ categoryName: 'Going 1st', scope: 'first' }], // Eradicator Epidemic Virus
  83326048: [{ categoryName: 'Going 1st', scope: 'first' }], // Dimensional Barrier
  58921041: [{ categoryName: 'Going 1st', scope: 'first' }], // Anti-Spell Fragrance
  65681983: [{ categoryName: 'Going 1st', scope: 'first' }], // Crossout Designator
  24224830: [{ categoryName: 'Going 1st', scope: 'first' }], // Called by the Grave

  // Classic Garnets / Bricks
  49036338: [{ categoryName: 'Bricks', scope: 'both' }], // PSY-Frame Driver
  94770493: [{ categoryName: 'Bricks', scope: 'both' }], // Double or Nothing!
  91731841: [{ categoryName: 'Bricks', scope: 'both' }], // Gem-Knight Garnet
  5611760: [{ categoryName: 'Bricks', scope: 'both' }], // Rainbow Bridge of Salvation
  21698716: [{ categoryName: 'Bricks', scope: 'both' }], // Crystal Beast Cobalt Eagle
};

function findCategoryByRole(
  categories: Category[],
  role: StapleTagRule['categoryName']
): Category | undefined {
  const aliases = DEFAULT_CATEGORY_META[role].aliases;
  return categories.find((c) => {
    const lower = c.name.trim().toLowerCase();
    return aliases.some((a) => lower === a || lower.includes(a));
  });
}

export interface AutoTagResult {
  updatedDeck: DeckList;
  taggedCardsCount: number;
  createdCategories: string[];
}

/**
 * Non-destructively tags known competitive staples in Main & Side Decks,
 * automatically creating the "Boardbreakers" (or missing staple) category when needed.
 */
export function autoTagDeckStaples(deck: DeckList): AutoTagResult {
  const next: DeckList = structuredClone(deck);
  next.cardCategoryScopes = { ...(next.cardCategoryScopes ?? {}) };

  const uniqueCardIds = Array.from(new Set([...next.main, ...next.side]));
  const createdCategories: string[] = [];
  const taggedCardIds = new Set<number>();

  const ensureCategory = (role: StapleTagRule['categoryName']): Category => {
    const existing = findCategoryByRole(next.categories, role);
    if (existing) return existing;

    const meta = DEFAULT_CATEGORY_META[role];
    const created: Category = {
      id: `cat-auto-${role.toLowerCase()}-${Date.now().toString(36)}`,
      name: role,
      color: meta.color,
      target: 1,
      polarity: meta.polarity,
    };
    next.categories.push(created);
    createdCategories.push(created.name);
    return created;
  };

  for (const cardId of uniqueCardIds) {
    const rules = STAPLE_RULES[cardId];
    if (!rules || rules.length === 0) continue;

    const existingCatIds = new Set(next.cardCategories[cardId] ?? []);
    let changed = false;

    for (const rule of rules) {
      const cat = ensureCategory(rule.categoryName);
      if (!existingCatIds.has(cat.id)) {
        existingCatIds.add(cat.id);
        changed = true;
      }
      const scopeKey = `${cardId}:${cat.id}`;
      if (rule.scope !== 'both' && !next.cardCategoryScopes[scopeKey]) {
        next.cardCategoryScopes[scopeKey] = rule.scope;
        changed = true;
      }
    }

    if (changed) {
      next.cardCategories[cardId] = Array.from(existingCatIds);
      taggedCardIds.add(cardId);
    }
  }

  return {
    updatedDeck: next,
    taggedCardsCount: taggedCardIds.size,
    createdCategories,
  };
}
