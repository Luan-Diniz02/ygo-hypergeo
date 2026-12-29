import { DeckList, YgoCard, getCardBanLimit } from '../types/ygo';

export interface BanlistIssue {
  kind: 'size' | 'banlist';
  cardId?: number;
  cardName?: string;
  count: number;
  limit: number;
  section?: 'main' | 'extra' | 'side';
}

export interface DeckValidationResult {
  valid: boolean;
  issues: BanlistIssue[];
  violatingCardIds: Set<number>;
}

/**
 * Validates Main/Extra/Side size limits and total copies (Main + Extra + Side)
 * against the active banlist format (TCG / OCG / GOAT).
 */
export function validateDeckBanlist(
  deck: DeckList,
  cardCache: Record<number, YgoCard>
): DeckValidationResult {
  const issues: BanlistIssue[] = [];
  const violatingCardIds = new Set<number>();

  if (deck.main.length < 40) {
    issues.push({ kind: 'size', section: 'main', count: deck.main.length, limit: 40 });
  } else if (deck.main.length > 60) {
    issues.push({ kind: 'size', section: 'main', count: deck.main.length, limit: 60 });
  }

  if (deck.extra.length > 15) {
    issues.push({ kind: 'size', section: 'extra', count: deck.extra.length, limit: 15 });
  }

  if (deck.side.length > 15) {
    issues.push({ kind: 'size', section: 'side', count: deck.side.length, limit: 15 });
  }

  const counts = new Map<number, number>();
  for (const id of deck.main) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const id of deck.extra) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const id of deck.side) counts.set(id, (counts.get(id) ?? 0) + 1);

  for (const [cardId, count] of counts.entries()) {
    const card = cardCache[cardId];
    const limit = getCardBanLimit(card, deck.banlist);
    if (count > limit) {
      violatingCardIds.add(cardId);
      issues.push({
        kind: 'banlist',
        cardId,
        cardName: card?.name ?? `#${cardId}`,
        count,
        limit,
      });
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    violatingCardIds,
  };
}
