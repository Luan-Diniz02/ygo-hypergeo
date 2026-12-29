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

export interface Category {
  id: string;
  name: string;
  color: string;
  /** Target minimum copies to open (k >= target) */
  target: number;
  /** Optional manual What-If override for K (null = derived from tagged cards in Main Deck) */
  whatIfCount?: number | null;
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

export interface DeckList {
  id: string;
  name: string;
  banlist: BanlistFormat;
  main: DeckCardEntry[];
  extra: { cardId: number; count: number }[];
  side: { cardId: number; count: number }[];
  categories: Category[];
  scenarios: CombinedScenario[];
  updatedAt: number;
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
