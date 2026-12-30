export type BanlistFormat = 'tcg' | 'ocg' | 'goat';
export type BanlistStatus = 'Banned' | 'Limited' | 'Semi-Limited';
export type DeckSection = 'main' | 'extra' | 'side';
export type ActiveTab = 'builder' | 'analytics' | 'testhand';

export interface YgoCardImage {
  id: number;
  image_url: string;
  image_url_small: string;
  image_url_cropped?: string;
}

export interface YgoBanlistInfo {
  ban_tcg?: BanlistStatus;
  ban_ocg?: BanlistStatus;
  ban_goat?: BanlistStatus;
}

export interface YgoCard {
  id: number;
  name: string;
  type: string;
  frameType?: string;
  humanReadableCardType?: string;
  desc: string;
  race: string;
  archetype?: string;
  atk?: number;
  def?: number;
  level?: number;
  scale?: number;
  linkval?: number;
  linkmarkers?: string[];
  attribute?: string;
  banlist_info?: YgoBanlistInfo;
  card_images: YgoCardImage[];
}

export interface DeckCardEntry {
  cardId: number;
  count: number;
  /** Multi-tag category IDs assigned to this card in the Main Deck */
  categoryIds: string[];
}

export type CategoryPolarity = 'positive' | 'negative' | 'neutral';
export type TurnScope = 'both' | 'first' | 'second';
export type TurnContext = 'first' | 'second';

export interface Category {
  id: string;
  name: string;
  color: string;
  /** Target minimum copies to open (k >= target) */
  target: number;
  /** Semantic role for Risk/Reward impact analysis */
  polarity?: CategoryPolarity;
  /** Optional manual What-If override for K (null = derived from tagged cards in Main Deck) */
  whatIfCount?: number | null;
}

/**
 * Resolves a category's semantic polarity with automatic fallback detection
 * for existing decks whose categories don't yet have an explicit polarity field.
 */
export function getCategoryPolarity(
  cat: Pick<Category, 'name' | 'polarity'>
): CategoryPolarity {
  if (cat.polarity) return cat.polarity;
  const lower = cat.name.toLowerCase();
  if (
    lower.includes('brick') ||
    lower.includes('garnet') ||
    lower.includes('morto') ||
    lower.includes('dead')
  ) {
    return 'negative';
  }
  return 'positive';
}

export type ComparisonOperator = '>=' | '<=' | '=';

export interface ScenarioCondition {
  id: string;
  categoryId: string;
  operator: ComparisonOperator;
  count: number;
}

/** A conjunction (AND) of conditions: all conditions inside must hold */
export interface ScenarioClause {
  id: string;
  conditions: ScenarioCondition[];
}

/** A disjunction (OR) of clauses: at least one clause must hold */
export interface CombinedScenario {
  id: string;
  name: string;
  clauses: ScenarioClause[];
}

export interface SidePlan {
  id: string;
  name: string;
  turnOrder: TurnContext;
  /** Card passcodes leaving the Main Deck (1 entry = 1 copy) */
  outIds: number[];
  /** Card passcodes entering from the Side Deck (1 entry = 1 copy) */
  inIds: number[];
}

export type DrawCardKind = 'draw' | 'excavate';

export interface DrawCardConfig {
  kind: DrawCardKind;
  /** Number of cards drawn (for 'draw') or excavated (for 'excavate') */
  count: number;
  /** Optional cards banished from top of deck before drawing (e.g. Pot of Desires = 10) */
  banishFirst?: number;
  /** Hard Once Per Turn restriction */
  hopt?: boolean;
  /** Whether resolving this card prevents other draw effects this turn (e.g. Prosperity/Extravagance) */
  blocksOtherDraws?: boolean;
  /** Allow explicitly disabling a built-in draw card */
  disabled?: boolean;
}

export interface DeckList {
  id: string;
  name: string;
  banlist: BanlistFormat;
  /** Exact ordered card passcodes in the Main Deck (1 slot = 1 copy) */
  main: number[];
  /** Exact ordered card passcodes in the Extra Deck */
  extra: number[];
  /** Exact ordered card passcodes in the Side Deck */
  side: number[];
  /** Multi-tag category IDs assigned per card passcode */
  cardCategories: Record<number, string[]>;
  /** Optional turn scope per `${cardId}:${categoryId}` (defaults to 'both') */
  cardCategoryScopes?: Record<string, TurnScope>;
  categories: Category[];
  scenarios: CombinedScenario[];
  /** Neuron-style Side Deck swap plans per matchup */
  sidePlans?: SidePlan[];
  /** Manual HOPT overrides per card passcode (undefined = auto-detected from card.desc) */
  cardHoptOverrides?: Record<number, boolean>;
  /** Custom draw/excavate overrides per card passcode */
  customDrawCards?: Record<number, DrawCardConfig>;
  updatedAt: number;
}

export function getCardCategoryScope(
  deck: Pick<DeckList, 'cardCategoryScopes'>,
  cardId: number,
  categoryId: string
): TurnScope {
  return deck.cardCategoryScopes?.[`${cardId}:${categoryId}`] ?? 'both';
}

export function isScopeActiveForTurn(scope: TurnScope, turn: TurnContext): boolean {
  return scope === 'both' || scope === turn;
}

export function getActiveCategoryIdsForCard(
  deck: Pick<DeckList, 'cardCategories' | 'cardCategoryScopes'>,
  cardId: number,
  turn: TurnContext
): string[] {
  const cats = deck.cardCategories[cardId] ?? [];
  return cats.filter((catId) =>
    isScopeActiveForTurn(getCardCategoryScope(deck, cardId, catId), turn)
  );
}

/**
 * Aggregates ordered Main Deck slots + per-card category map into DeckCardEntry[]
 * filtered by the active turn context ('first' | 'second').
 */
export function deckToCardEntries(
  deck: Pick<DeckList, 'main' | 'cardCategories' | 'cardCategoryScopes'>,
  turn: TurnContext = 'first'
): DeckCardEntry[] {
  const counts = new Map<number, number>();
  for (const id of deck.main) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([cardId, count]) => ({
    cardId,
    count,
    categoryIds: getActiveCategoryIdsForCard(deck, cardId, turn),
  }));
}

/**
 * Seamlessly migrates legacy grouped decks ({ cardId, count, categoryIds }[])
 * into the new flat ordered-slot DeckList format without losing cards or tags.
 */
export function normalizeDeckList(raw: unknown): DeckList {
  const d = raw as Record<string, unknown>;
  const rawMain = (d.main as unknown[]) ?? [];
  const rawExtra = (d.extra as unknown[]) ?? [];
  const rawSide = (d.side as unknown[]) ?? [];
  const existingCatMap = (d.cardCategories as Record<number, string[]>) ?? {};

  const isLegacyMain =
    rawMain.length > 0 && typeof rawMain[0] === 'object' && rawMain[0] !== null;
  const isLegacyExtra =
    rawExtra.length > 0 && typeof rawExtra[0] === 'object' && rawExtra[0] !== null;
  const isLegacySide =
    rawSide.length > 0 && typeof rawSide[0] === 'object' && rawSide[0] !== null;

  const cardCategories: Record<number, string[]> = { ...existingCatMap };

  const main: number[] = isLegacyMain
    ? (rawMain as DeckCardEntry[]).flatMap((e) => {
        if (e.categoryIds?.length) {
          cardCategories[e.cardId] = [...e.categoryIds];
        }
        return Array.from({ length: e.count }, () => e.cardId);
      })
    : (rawMain as number[]);

  const extra: number[] = isLegacyExtra
    ? (rawExtra as Array<{ cardId: number; count: number }>).flatMap((e) =>
        Array.from({ length: e.count }, () => e.cardId)
      )
    : (rawExtra as number[]);

  const side: number[] = isLegacySide
    ? (rawSide as Array<{ cardId: number; count: number }>).flatMap((e) =>
        Array.from({ length: e.count }, () => e.cardId)
      )
    : (rawSide as number[]);

  return {
    id: String(d.id ?? ''),
    name: String(d.name ?? 'Deck'),
    banlist: (d.banlist as BanlistFormat) ?? 'tcg',
    main,
    extra,
    side,
    cardCategories,
    cardCategoryScopes: (d.cardCategoryScopes as Record<string, TurnScope>) ?? {},
    categories: (d.categories as Category[]) ?? [],
    scenarios: (d.scenarios as CombinedScenario[]) ?? [],
    sidePlans: Array.isArray(d.sidePlans) ? (d.sidePlans as SidePlan[]) : [],
    cardHoptOverrides: (d.cardHoptOverrides as Record<number, boolean>) ?? {},
    customDrawCards: (d.customDrawCards as Record<number, DrawCardConfig>) ?? {},
    updatedAt: Number(d.updatedAt ?? Date.now()),
  };
}

/**
 * Applies a Neuron-style Side Plan virtually onto a DeckList without duplicating
 * or mutating the original deck: removes each copy in `outIds` from Main and appends `inIds`.
 */
export function applySidePlanToDeck(deck: DeckList, plan: SidePlan): DeckList {
  const nextMain = [...deck.main];
  const nextSide = [...deck.side];

  for (const outId of plan.outIds) {
    const idx = nextMain.indexOf(outId);
    if (idx !== -1) {
      nextMain.splice(idx, 1);
      nextSide.push(outId);
    }
  }

  for (const inId of plan.inIds) {
    const idx = nextSide.indexOf(inId);
    if (idx !== -1) {
      nextSide.splice(idx, 1);
      nextMain.push(inId);
    }
  }

  return {
    ...deck,
    id: `${deck.id}::plan::${plan.id}`,
    name: `${deck.name} · ${plan.name}`,
    main: nextMain,
    side: nextSide,
  };
}

export interface DistributionPoint {
  copies: number;
  probability: number; // 0..1
}

export interface SingleCategoryProbability {
  N: number;
  K: number;
  n: number;
  target: number;
  atLeastTarget: number;
  atLeastOne: number;
  exactTarget: number;
  atMostTarget: number;
  atLeastTwo: number;
  zero: number;
  expectedValue: number;
  distribution: DistributionPoint[];
}

export interface CombinedScenarioResult {
  probability: number; // 0..1
  method: 'exact' | 'simulated';
  iterations?: number;
}

export type LinkMarkerDirection =
  | 'Top-Left'
  | 'Top'
  | 'Top-Right'
  | 'Left'
  | 'Right'
  | 'Bottom-Left'
  | 'Bottom'
  | 'Bottom-Right';

export type SearchSortOption =
  | 'name_asc'
  | 'name_desc'
  | 'level_desc'
  | 'level_asc'
  | 'atk_desc'
  | 'atk_asc'
  | 'def_desc'
  | 'def_asc';

export interface EdoProSearchFilters {
  query: string;
  category: '' | 'Monster' | 'Spell' | 'Trap';
  subtype: string;
  attribute: string;
  race: string;
  levelExpr: string;
  scaleExpr: string;
  atkExpr: string;
  defExpr: string;
  limit: '' | '0' | '1' | '2' | '3';
  banlist: BanlistFormat;
  linkMarkers: LinkMarkerDirection[];
  sort: SearchSortOption;
}

export function isExtraDeckCard(card: Pick<YgoCard, 'type' | 'frameType'>): boolean {
  const t = `${card.type} ${card.frameType ?? ''}`.toLowerCase();
  return (
    t.includes('fusion') ||
    t.includes('synchro') ||
    t.includes('xyz') ||
    t.includes('link')
  );
}

export function getCardBanLimit(card: YgoCard | undefined, format: BanlistFormat): number {
  if (!card?.banlist_info) return 3;
  const status =
    format === 'tcg'
      ? card.banlist_info.ban_tcg
      : format === 'ocg'
        ? card.banlist_info.ban_ocg
        : card.banlist_info.ban_goat;
  if (status === 'Banned') return 0;
  if (status === 'Limited') return 1;
  if (status === 'Semi-Limited') return 2;
  return 3;
}
