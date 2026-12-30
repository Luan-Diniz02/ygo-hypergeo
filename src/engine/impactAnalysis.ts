import {
  Category,
  CategoryPolarity,
  DeckList,
  TurnContext,
  getCardCategoryScope,
  getCategoryPolarity,
  isScopeActiveForTurn,
} from '../types/ygo';
import { calculateSingleCategory } from './hypergeometric';

export type ImpactSentiment = 'positive' | 'negative' | 'neutral';

export interface DeltaImpact {
  sentiment: ImpactSentiment;
  /** Signed impact score where > 0 is always good and < 0 is always bad (in percentage points) */
  effectiveDelta: number;
  rawDelta: number;
}

/**
 * Classifies a percentage-point delta (B - A) into positive / negative / neutral
 * considering both the category's polarity AND whether the viewed metric is `0 copies`.
 *
 * Noise threshold: |delta| < 1.0% is treated as neutral/marginal.
 */
export function evaluateDeltaImpact(
  deltaPct: number,
  polarity: CategoryPolarity,
  isZeroMetric = false,
  noiseThresholdPct = 1.0
): DeltaImpact {
  if (polarity === 'neutral') {
    return { sentiment: 'neutral', effectiveDelta: 0, rawDelta: deltaPct };
  }

  // For `0 copies` metric, higher probability means drawing NONE of that category,
  // which flips the semantic sign (more 0-Starters = bad; more 0-Bricks = good).
  const direction =
    (polarity === 'positive' ? 1 : -1) * (isZeroMetric ? -1 : 1);
  const effectiveDelta = deltaPct * direction;

  if (Math.abs(effectiveDelta) < noiseThresholdPct) {
    return { sentiment: 'neutral', effectiveDelta, rawDelta: deltaPct };
  }

  return {
    sentiment: effectiveDelta > 0 ? 'positive' : 'negative',
    effectiveDelta,
    rawDelta: deltaPct,
  };
}

export interface CategoryImpactItem {
  categoryId: string;
  categoryName: string;
  color: string;
  polarity: CategoryPolarity;
  probA: number; // 0..100
  probB: number; // 0..100
  rawDelta: number; // B - A in pct points
  effectiveDelta: number;
  sentiment: ImpactSentiment;
  countA: number;
  countB: number;
}

export interface DilutionNote {
  categoryName: string;
  countUnchanged: number;
  deltaPct: number;
}

export interface DeckComparisonVerdict {
  verdict: 'positive' | 'tradeoff' | 'negative' | 'neutral';
  headline: string;
  summary: string;
  deckSizeDelta: number;
  rewards: CategoryImpactItem[];
  risks: CategoryImpactItem[];
  neutrals: CategoryImpactItem[];
  dilutionNotes: DilutionNote[];
}

function getEffectiveCategoryCount(
  deck: DeckList,
  cat: Category,
  turn: TurnContext
): number {
  if (cat.whatIfCount !== undefined && cat.whatIfCount !== null) {
    return cat.whatIfCount;
  }
  return deck.main.filter(
    (id) =>
      (deck.cardCategories[id] ?? []).includes(cat.id) &&
      isScopeActiveForTurn(getCardCategoryScope(deck, id, cat.id), turn)
  ).length;
}

/**
 * Evaluates the overall Risk vs. Reward impact of moving from Deck A to Deck B.
 */
export function analyzeDeckComparisonImpact(
  deckA: DeckList,
  deckB: DeckList,
  handSize: number,
  turn: TurnContext = 'first',
  locale: 'pt' | 'en' = 'pt'
): DeckComparisonVerdict {
  const sizeA = deckA.main.length;
  const sizeB = deckB.main.length;
  const deckSizeDelta = sizeB - sizeA;

  const rewards: CategoryImpactItem[] = [];
  const risks: CategoryImpactItem[] = [];
  const neutrals: CategoryImpactItem[] = [];
  const dilutionNotes: DilutionNote[] = [];

  for (const catA of deckA.categories) {
    const catB =
      deckB.categories.find((c) => c.id === catA.id) ??
      deckB.categories.find((c) => c.name.toLowerCase() === catA.name.toLowerCase());
    if (!catB) continue;

    const polarity = getCategoryPolarity(catA);
    const countA = getEffectiveCategoryCount(deckA, catA, turn);
    const countB = getEffectiveCategoryCount(deckB, catB, turn);

    const statsA = calculateSingleCategory(sizeA, countA, handSize, catA.target);
    const statsB = calculateSingleCategory(sizeB, countB, handSize, catA.target);

    const probA = statsA.atLeastTarget * 100;
    const probB = statsB.atLeastTarget * 100;
    const rawDelta = probB - probA;

    const impact = evaluateDeltaImpact(rawDelta, polarity, false, 1.0);
    const item: CategoryImpactItem = {
      categoryId: catA.id,
      categoryName: catA.name,
      color: catA.color,
      polarity,
      probA,
      probB,
      rawDelta,
      effectiveDelta: impact.effectiveDelta,
      sentiment: impact.sentiment,
      countA,
      countB,
    };

    if (impact.sentiment === 'positive') rewards.push(item);
    else if (impact.sentiment === 'negative') risks.push(item);
    else neutrals.push(item);

    // Detect pure dilution when deck grew without changing this desirable category's count
    if (
      deckSizeDelta > 0 &&
      polarity === 'positive' &&
      countA === countB &&
      countA > 0 &&
      rawDelta <= -0.8
    ) {
      dilutionNotes.push({
        categoryName: catA.name,
        countUnchanged: countA,
        deltaPct: rawDelta,
      });
    }
  }

  rewards.sort((a, b) => b.effectiveDelta - a.effectiveDelta);
  risks.sort((a, b) => a.effectiveDelta - b.effectiveDelta);

  const totalReward = rewards.reduce((s, i) => s + i.effectiveDelta, 0);
  const totalRisk = risks.reduce((s, i) => s + Math.abs(i.effectiveDelta), 0);

  const isEn = locale === 'en';
  let verdict: DeckComparisonVerdict['verdict'] = 'neutral';
  let headline = isEn ? 'Neutral / Marginal Impact' : 'Impacto Neutro / Marginal';
  let summary = isEn
    ? 'Changes between Deck A and Deck B produce shifts below 1% across primary categories.'
    : 'As alterações entre o Deck A e o Deck B produzem variações abaixo de 1% nas categorias principais.';

  if (rewards.length > 0 && risks.length === 0) {
    verdict = 'positive';
    headline = isEn ? 'Positive Impact' : 'Impacto Positivo';
    summary = isEn
      ? `Deck B delivers consistent net gains (${rewards.length} improvement${rewards.length > 1 ? 's' : ''}) without notable losses in other categories.`
      : `O Deck B traz ganhos líquidos consistentes (${rewards.length} melhoria${rewards.length > 1 ? 's' : ''}) sem perdas relevantes nas demais categorias.`;
  } else if (risks.length > 0 && rewards.length === 0) {
    verdict = 'negative';
    headline = isEn ? 'High Risk / Negative Impact' : 'Alto Risco / Impacto Negativo';
    summary = isEn
      ? `Deck B reduces consistency (${risks.length} loss${risks.length > 1 ? 'es' : ''}) without offsetting gains.`
      : `O Deck B reduz a consistência (${risks.length} perda${risks.length > 1 ? 's' : ''}) sem compensar com ganhos equivalentes.`;
  } else if (rewards.length > 0 && risks.length > 0) {
    if (totalReward >= totalRisk * 1.6) {
      verdict = 'positive';
      headline = isEn ? 'Reward Outweighs Risk' : 'Recompensa Supera o Risco';
      summary = isEn
        ? `There is a trade-off, but gains (+${totalReward.toFixed(1)} pts) comfortably outweigh costs (-${totalRisk.toFixed(1)} pts).`
        : `Há trade-off, mas os ganhos (+${totalReward.toFixed(1)} pts) compensam bem o custo (-${totalRisk.toFixed(1)} pts).`;
    } else if (totalRisk >= totalReward * 1.6) {
      verdict = 'negative';
      headline = isEn ? 'Risk Outweighs Reward' : 'Risco Supera a Recompensa';
      summary = isEn
        ? `Losses (-${totalRisk.toFixed(1)} pts) outweigh gains (+${totalReward.toFixed(1)} pts). Consider cutting cards instead of diluting the deck.`
        : `As perdas (-${totalRisk.toFixed(1)} pts) superam os ganhos (+${totalReward.toFixed(1)} pts). Avalie cortar cartas em vez de diluir o deck.`;
    } else {
      verdict = 'tradeoff';
      headline = isEn ? 'Balanced Trade-off' : 'Trade-off Equilibrado';
      summary = isEn
        ? `This change trades consistency across categories (+${totalReward.toFixed(1)} pts gain vs -${totalRisk.toFixed(1)} pts risk).`
        : `A edição troca consistência entre categorias (+${totalReward.toFixed(1)} pts de ganho vs -${totalRisk.toFixed(1)} pts de risco).`;
    }
  }

  return {
    verdict,
    headline,
    summary,
    deckSizeDelta,
    rewards,
    risks,
    neutrals,
    dilutionNotes,
  };
}

export type MarginalMode = 'fixedN' | 'growN';
export type MarginalZone = 'high_gain' | 'sweet_spot' | 'redundant';

export interface MarginalReturnPoint {
  deltaK: number; // e.g., -2, -1, 0 (current), +1, ..., +8
  kValue: number;
  deckSize: number;
  probTargetPct: number; // P(X >= target) * 100
  marginalGainPct: number; // Gain vs previous copy (K-1)
  excessRiskPct: number; // P(X >= target + 1) * 100 (redundancy / multiples in hand)
  avgDilutionPct: number; // Average impact on untouched desirable categories when growing N
  zone: MarginalZone;
  isCurrent: boolean;
}

export interface MarginalReturnAnalysis {
  mode: MarginalMode;
  polarity: CategoryPolarity;
  currentK: number;
  currentN: number;
  target: number;
  points: MarginalReturnPoint[];
  sweetSpotK: number;
  idealRange: [number, number] | null;
  redundancyStartK: number | null;
  currentPoint: MarginalReturnPoint;
}

/**
 * Computes the Marginal Return & Redundancy curve for a category.
 * - For `positive`/`neutral` categories (Starters, Handtraps, Extenders):
 *   - High Gain: marginal gain >= 3.0%/card
 *   - Ideal (Sweet Spot): marginal gain in [1.6%, 3.0%) -> lands on 12-15 cards in 40c (30%-37.5%)
 *   - Redundancy: marginal gain < 1.6%/card -> starts at 16+ cards in 40c
 * - For `negative` categories (Bricks / Garnets):
 *   - Simulates down to 0 copies and classifies by opening-brick risk P(X >= target):
 *   - Safe (high_gain): <= 25% (0-2 bricks in 40c)
 *   - Caution (sweet_spot): 25%-40% (3-4 bricks in 40c)
 *   - High Risk (redundant): > 40% (5+ bricks in 40c)
 */
export function analyzeMarginalReturns(
  baseN: number,
  baseK: number,
  handSize: number,
  target: number,
  mode: MarginalMode,
  otherDesirableCounts: number[] = [],
  polarity: CategoryPolarity = 'positive'
): MarginalReturnAnalysis {
  const safeN = Math.max(handSize, baseN);
  const safeK = Math.max(0, Math.min(baseK, safeN));
  const safeTarget = Math.max(1, Math.min(handSize, target));
  const isNegative = polarity === 'negative';

  const minDelta = isNegative ? -safeK : -Math.min(4, safeK);
  const maxDelta = isNegative
    ? mode === 'fixedN'
      ? Math.min(3, safeN - safeK)
      : Math.min(3, 60 - safeN)
    : mode === 'fixedN'
      ? Math.min(8, safeN - safeK)
      : Math.min(8, 60 - safeN);

  const points: MarginalReturnPoint[] = [];

  for (let delta = minDelta; delta <= maxDelta; delta++) {
    const kVal = safeK + delta;
    const nDeck = mode === 'growN' ? Math.max(handSize, safeN + delta) : safeN;
    if (kVal < 0 || kVal > nDeck) continue;

    const stats = calculateSingleCategory(nDeck, kVal, handSize, safeTarget);
    const probTargetPct = stats.atLeastTarget * 100;

    const prevK = Math.max(0, kVal - 1);
    const prevN = mode === 'growN' ? Math.max(handSize, nDeck - 1) : nDeck;
    const prevProbPct =
      kVal === 0
        ? 0
        : calculateSingleCategory(prevN, prevK, handSize, safeTarget).atLeastTarget * 100;
    const marginalGainPct = kVal === 0 ? 0 : probTargetPct - prevProbPct;

    const excessTarget = safeTarget + 1;
    const excessRiskPct =
      excessTarget <= handSize
        ? calculateSingleCategory(nDeck, kVal, handSize, excessTarget).atLeastTarget * 100
        : 0;

    let avgDilutionPct = 0;
    if (mode === 'growN' && otherDesirableCounts.length > 0 && nDeck !== safeN) {
      let sumDiff = 0;
      for (const otherK of otherDesirableCounts) {
        const baseOther = calculateSingleCategory(safeN, otherK, handSize, 1).atLeastOne * 100;
        const nextOther = calculateSingleCategory(nDeck, otherK, handSize, 1).atLeastOne * 100;
        sumDiff += nextOther - baseOther;
      }
      avgDilutionPct = sumDiff / otherDesirableCounts.length;
    }

    let zone: MarginalZone;
    if (isNegative) {
      if (probTargetPct <= 25) zone = 'high_gain'; // Safe
      else if (probTargetPct <= 40) zone = 'sweet_spot'; // Caution
      else zone = 'redundant'; // High Risk
    } else {
      if (kVal === 0) zone = 'high_gain';
      else if (marginalGainPct >= 3.5) zone = 'high_gain';
      else if (marginalGainPct >= 1.75) zone = 'sweet_spot';
      else zone = 'redundant';
    }

    points.push({
      deltaK: delta,
      kValue: kVal,
      deckSize: nDeck,
      probTargetPct,
      marginalGainPct,
      excessRiskPct,
      avgDilutionPct,
      zone,
      isCurrent: delta === 0,
    });
  }

  let sweetSpotK: number;
  let idealRange: [number, number] | null = null;
  let redundancyStartK: number | null;

  if (isNegative) {
    const safePoints = points.filter((p) => p.zone === 'high_gain');
    sweetSpotK = safePoints.length > 0 ? safePoints[safePoints.length - 1].kValue : 0;
    const firstHighRisk = points.find((p) => p.zone === 'redundant');
    redundancyStartK = firstHighRisk ? firstHighRisk.kValue : null;
  } else {
    const idealPoints = points.filter((p) => p.zone === 'sweet_spot');
    if (idealPoints.length > 0) {
      idealRange = [idealPoints[0].kValue, idealPoints[idealPoints.length - 1].kValue];
      sweetSpotK = idealPoints[idealPoints.length - 1].kValue;
    } else {
      const nonRedundant = points.filter((p) => p.zone !== 'redundant');
      sweetSpotK =
        nonRedundant.length > 0
          ? nonRedundant[nonRedundant.length - 1].kValue
          : points[0]?.kValue ?? safeK;
    }
    const firstRedundant = points.find((p) => p.zone === 'redundant');
    redundancyStartK = firstRedundant ? firstRedundant.kValue : null;
  }

  const currentPoint =
    points.find((p) => p.isCurrent) ??
    points[0] ?? {
      deltaK: 0,
      kValue: safeK,
      deckSize: safeN,
      probTargetPct: 0,
      marginalGainPct: 0,
      excessRiskPct: 0,
      avgDilutionPct: 0,
      zone: 'sweet_spot',
      isCurrent: true,
    };

  return {
    mode,
    polarity,
    currentK: safeK,
    currentN: safeN,
    target: safeTarget,
    points,
    sweetSpotK,
    idealRange,
    redundancyStartK,
    currentPoint,
  };
}
