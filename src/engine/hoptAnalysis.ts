import { DeckList, YgoCard } from '../types/ygo';
import { bigIntRatio, combBigInt } from './combinatorics';

function exactPmf(N: number, K: number, n: number, k: number): number {
  if (k < 0 || k > K || k > n || n - k > N - K) return 0;
  return bigIntRatio(
    combBigInt(K, k) * combBigInt(N - K, n - k),
    combBigInt(N, n)
  );
}

const HOPT_PATTERNS: RegExp[] = [
  /you can only activate (?:1|one) ["“][^"”]+["”] per turn/i,
  /you can only use each of the following effects of ["“][^"”]+["”] once per turn/i,
  /you can only use (?:1|one) of the following effects of ["“][^"”]+["”] per turn/i,
  /you can only use (?:each|this|1|one) effect(?:s)? of ["“][^"”]+["”] once per turn/i,
  /you can only use (?:1|one) ["“][^"”]+["”] effect per turn/i,
  /once per turn, and only once that turn/i,
  /you can only special summon ["“][^"”]+["”]\(s\) once per turn/i,
];

/**
 * Automatically detects whether a card has a Hard Once Per Turn (HOPT) restriction
 * by inspecting its official Problem-Solving Card Text (PSCT).
 */
export function detectHoptFromCard(card: Pick<YgoCard, 'desc'> | undefined): boolean {
  if (!card?.desc) return false;
  return HOPT_PATTERNS.some((re) => re.test(card.desc));
}

export function isCardHopt(
  cardId: number,
  deck: Pick<DeckList, 'cardHoptOverrides'>,
  cardCache: Record<number, YgoCard>
): { isHopt: boolean; source: 'manual' | 'auto' } {
  const override = deck.cardHoptOverrides?.[cardId];
  if (override !== undefined) {
    return { isHopt: override, source: 'manual' };
  }
  return { isHopt: detectHoptFromCard(cardCache[cardId]), source: 'auto' };
}

export interface HoptCardRisk {
  cardId: number;
  name: string;
  copies: number;
  source: 'manual' | 'auto';
  /** Exact probability (0..1) of opening >= 2 copies of this card */
  duplicateProb: number;
  /** Expected dead extra copies E[max(0, X - 1)] */
  expectedDeadCopies: number;
}

export interface HoptAnalysisResult {
  /** Exact probability (0..1) of opening >= 2 copies of ANY HOPT card */
  anyDuplicateProb: number;
  /** Exact total expected dead HOPT copies in opening hand */
  expectedTotalDeadCopies: number;
  /** HOPT cards with >= 2 copies in Main Deck, sorted by duplicate risk descending */
  cards: HoptCardRisk[];
}

/**
 * Exact BigInt DP calculation for HOPT dead-duplicate risk:
 * P(at least one HOPT card appears >= 2 times) = 1 - P(every HOPT card appears <= 1 time).
 * Complexity: O(m * n), where m <= 15 and n <= 6 — exact in <0.1ms.
 */
export function analyzeHoptDuplicates(
  deck: Pick<DeckList, 'main' | 'cardHoptOverrides'>,
  cardCache: Record<number, YgoCard>,
  handSize: number
): HoptAnalysisResult {
  const N = deck.main.length;
  const n = Math.max(0, Math.min(handSize, N));
  if (N === 0 || n < 2) {
    return { anyDuplicateProb: 0, expectedTotalDeadCopies: 0, cards: [] };
  }

  const counts = new Map<number, number>();
  for (const id of deck.main) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  const hoptCards: HoptCardRisk[] = [];
  let totalHoptCopiesInMultiples = 0;
  let expectedTotalDeadCopies = 0;

  for (const [cardId, copies] of counts.entries()) {
    if (copies < 2) continue;
    const { isHopt, source } = isCardHopt(cardId, deck, cardCache);
    if (!isHopt) continue;

    totalHoptCopiesInMultiples += copies;
    const p0 = exactPmf(N, copies, n, 0);
    const p1 = exactPmf(N, copies, n, 1);
    const duplicateProb = Math.max(0, 1 - p0 - p1);

    let expectedDead = 0;
    const maxK = Math.min(copies, n);
    for (let k = 2; k <= maxK; k++) {
      expectedDead += (k - 1) * exactPmf(N, copies, n, k);
    }
    expectedTotalDeadCopies += expectedDead;

    hoptCards.push({
      cardId,
      name: cardCache[cardId]?.name ?? `#${cardId}`,
      copies,
      source,
      duplicateProb,
      expectedDeadCopies: expectedDead,
    });
  }

  if (hoptCards.length === 0) {
    return { anyDuplicateProb: 0, expectedTotalDeadCopies: 0, cards: [] };
  }

  // Exact BigInt DP: ways to draw `j` cards from HOPT playsets with at most 1 copy of each
  let dp: bigint[] = new Array(n + 1).fill(0n);
  dp[0] = 1n;

  for (const c of hoptCards) {
    const next: bigint[] = new Array(n + 1).fill(0n);
    const cBig = BigInt(c.copies);
    for (let j = 0; j <= n; j++) {
      if (dp[j] === 0n) continue;
      // 0 copies of this card
      next[j] += dp[j];
      // 1 copy of this card
      if (j + 1 <= n) {
        next[j + 1] += dp[j] * cBig;
      }
    }
    dp = next;
  }

  const remainingCards = N - totalHoptCopiesInMultiples;
  let cleanHands = 0n;
  for (let j = 0; j <= n; j++) {
    const needRest = n - j;
    if (needRest <= remainingCards && dp[j] > 0n) {
      cleanHands += dp[j] * combBigInt(remainingCards, needRest);
    }
  }

  const totalHands = combBigInt(N, n);
  const cleanProb = totalHands > 0n ? bigIntRatio(cleanHands, totalHands) : 1;
  const anyDuplicateProb = Math.max(0, Math.min(1, 1 - cleanProb));

  hoptCards.sort((a, b) => b.duplicateProb - a.duplicateProb || a.name.localeCompare(b.name));

  return {
    anyDuplicateProb,
    expectedTotalDeadCopies,
    cards: hoptCards,
  };
}
