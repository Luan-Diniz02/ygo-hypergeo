import { CombinedScenario, DeckCardEntry } from '../types/ygo';
import { evaluateScenarioOnCounts } from './hypergeometric';

export interface DrawnCardInstance {
  instanceId: string;
  cardId: number;
  categoryIds: string[];
}

export interface TestHandState {
  hand: DrawnCardInstance[];
  remainingDeck: DrawnCardInstance[];
}

/**
 * Creates a shuffled flat deck from Main Deck entries and draws `initialDraw` cards.
 */
export function drawNewTestHand(mainDeck: DeckCardEntry[], initialDraw: number): TestHandState {
  const pool: DrawnCardInstance[] = [];
  let seq = 0;
  for (const entry of mainDeck) {
    for (let i = 0; i < entry.count; i++) {
      pool.push({
        instanceId: `${entry.cardId}-${seq++}`,
        cardId: entry.cardId,
        categoryIds: [...entry.categoryIds],
      });
    }
  }

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  const drawCount = Math.min(Math.max(0, initialDraw), pool.length);
  return {
    hand: pool.slice(0, drawCount),
    remainingDeck: pool.slice(drawCount),
  };
}

/**
 * Draws 1 additional card from the top of the remaining deck.
 */
export function drawOneMoreCard(state: TestHandState): TestHandState {
  if (state.remainingDeck.length === 0) return state;
  return {
    hand: [...state.hand, state.remainingDeck[0]],
    remainingDeck: state.remainingDeck.slice(1),
  };
}

/**
 * Summarizes category hits and scenario evaluations for the current hand.
 */
export function diagnoseHand(
  hand: DrawnCardInstance[],
  scenarios: CombinedScenario[]
): {
  categoryCounts: Record<string, number>;
  scenarioResults: Array<{ scenario: CombinedScenario; passed: boolean }>;
} {
  const categoryCounts: Record<string, number> = {};
  for (const card of hand) {
    for (const cid of card.categoryIds) {
      categoryCounts[cid] = (categoryCounts[cid] ?? 0) + 1;
    }
  }

  const scenarioResults = scenarios.map((scenario) => ({
    scenario,
    passed: evaluateScenarioOnCounts(scenario, categoryCounts),
  }));

  return { categoryCounts, scenarioResults };
}
