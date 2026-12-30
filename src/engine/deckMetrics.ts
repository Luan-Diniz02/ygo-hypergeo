import {
  Category,
  DeckList,
  TurnContext,
  getCardCategoryScope,
  isScopeActiveForTurn,
} from '../types/ygo';

export function getCategoryRealCount(
  deck: DeckList,
  catId: string,
  turn: TurnContext = 'first'
): number {
  return deck.main.filter(
    (id) =>
      (deck.cardCategories[id] ?? []).includes(catId) &&
      isScopeActiveForTurn(getCardCategoryScope(deck, id, catId), turn)
  ).length;
}

export function getCategoryEffectiveCount(
  deck: DeckList,
  cat: Category,
  turn: TurnContext = 'first'
): number {
  if (cat.whatIfCount !== undefined && cat.whatIfCount !== null) {
    return cat.whatIfCount;
  }
  return getCategoryRealCount(deck, cat.id, turn);
}

/**
 * Computes effective Main Deck size when What-If sliders are active,
 * automatically reflecting added/removed copies while capping at 60 cards.
 */
export function getEffectiveDeckSize(
  deck: DeckList,
  turn: TurnContext = 'first'
): number {
  let delta = 0;
  for (const cat of deck.categories) {
    if (cat.whatIfCount !== undefined && cat.whatIfCount !== null) {
      delta += cat.whatIfCount - getCategoryRealCount(deck, cat.id, turn);
    }
  }
  return Math.max(0, Math.min(60, deck.main.length + delta));
}
