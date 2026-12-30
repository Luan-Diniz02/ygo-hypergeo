import { Category, CategoryPolarity, DeckList, TurnScope } from '../types/ygo';

interface StapleTagRule {
  categoryName: 'Handtraps' | 'Boardbreakers' | 'Bricks';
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
  97077563: [{ categoryName: 'Handtraps', scope: 'both' }], // Skull Meister
  33854624: [{ categoryName: 'Handtraps', scope: 'both' }], // Bystial Magnamhut
  6637331: [{ categoryName: 'Handtraps', scope: 'both' }], // Bystial Druiswurm
  60242223: [{ categoryName: 'Handtraps', scope: 'both' }], // Bystial Saronir
  72656408: [{ categoryName: 'Handtraps', scope: 'both' }], // Bystial Baldrake
  91800273: [{ categoryName: 'Handtraps', scope: 'both' }], // Dimension Shifter
  34267821: [{ categoryName: 'Handtraps', scope: 'both' }], // Artifact Lancea
  40366667: [{ categoryName: 'Handtraps', scope: 'both' }], // Dominus Impulse
  97045737: [{ categoryName: 'Handtraps', scope: 'both' }], // Dominus Purge
  23434538: [{ categoryName: 'Handtraps', scope: 'both' }], // Maxx "C"
  38814750: [{ categoryName: 'Handtraps', scope: 'both' }], // PSY-Framegear Gamma

  // Going 2nd Handtraps (Handtrap Going 2nd, Brick Going 1st)
  42141493: [
    { categoryName: 'Handtraps', scope: 'second' },
    { categoryName: 'Bricks', scope: 'first' },
  ], // Mulcharmy Fuwalos
  84121193: [
    { categoryName: 'Handtraps', scope: 'second' },
    { categoryName: 'Bricks', scope: 'first' },
  ], // Mulcharmy Purulia
  87126721: [
    { categoryName: 'Handtraps', scope: 'second' },
    { categoryName: 'Bricks', scope: 'first' },
  ], // Mulcharmy Meowls
  27204311: [{ categoryName: 'Handtraps', scope: 'second' }], // Nibiru, the Primal Being
  78661338: [{ categoryName: 'Handtraps', scope: 'second' }], // Fantastical Dragon Phantazmay

  // Going 2nd Boardbreakers
  14532163: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Lightning Storm
  24299458: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Forbidden Droplet
  54693926: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Dark Ruler No More
  15693423: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Evenly Matched
  18144506: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Harpie's Feather Duster
  48130397: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Super Polymerization
  25311006: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Triple Tactics Talent
  35269904: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Triple Tactics Thrust
  8267140: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Cosmic Cyclone
  12580477: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Raigeki
  35480699: [{ categoryName: 'Boardbreakers', scope: 'both' }], // Book of Eclipse
  2263869: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Ultimate Slayer
  102380: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Lava Golem
  35405755: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Kurikara Divincarnate
  4031928: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Change of Heart
  37520316: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Mind Control
  19613556: [{ categoryName: 'Boardbreakers', scope: 'second' }], // Heavy Storm

  // Classic Garnets / Bricks
  49036338: [{ categoryName: 'Bricks', scope: 'both' }], // PSY-Frame Driver
  94770493: [{ categoryName: 'Bricks', scope: 'both' }], // Double or Nothing!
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
