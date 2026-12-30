import { describe, expect, it } from 'vitest';
import { analyzeHoptDuplicates, detectHoptFromCard } from '../hoptAnalysis';
import { DeckList, YgoCard } from '../../types/ygo';

const makeCard = (id: number, name: string, desc: string): YgoCard => ({
  id,
  name,
  type: 'Spell Card',
  race: 'Normal',
  desc,
  card_images: [],
});

describe('hoptAnalysis', () => {
  it('detects official PSCT HOPT clauses from card text', () => {
    expect(
      detectHoptFromCard(
        makeCard(1, 'Ash Blossom', 'You can only use this effect of "Ash Blossom" once per turn.')
      )
    ).toBe(true);
    expect(
      detectHoptFromCard(
        makeCard(2, 'Pot of Desires', 'You can only activate 1 "Pot of Desires" per turn.')
      )
    ).toBe(true);
    expect(
      detectHoptFromCard(
        makeCard(
          4,
          'Dragunity Quirinus',
          'You can only use each of the following effects of "Dragunity Quirinus" once per turn.'
        )
      )
    ).toBe(true);
    expect(
      detectHoptFromCard(
        makeCard(
          5,
          'Dragunity Legatus',
          'You can only use each effect of "Dragunity Legatus" once per turn.'
        )
      )
    ).toBe(true);
    expect(
      detectHoptFromCard(makeCard(3, 'Upstart Goblin', 'Draw 1 card, then your opponent gains 1000 LP.'))
    ).toBe(false);
  });

  it('computes exact aggregate HOPT duplicate probability via BigInt DP', () => {
    // 40-card deck with 1 HOPT playset (3 copies) in a 5-card hand:
    // Exact P(X >= 2) = [C(3,2)*C(37,3) + C(3,3)*C(37,2)] / C(40,5)
    // = [3*7770 + 1*666] / 658008 = 23976 / 658008 ≈ 0.036437247
    const cache: Record<number, YgoCard> = {
      10: makeCard(10, 'HOPT Card A', 'You can only activate 1 "HOPT Card A" per turn.'),
      20: makeCard(20, 'Vanilla', 'No restriction.'),
    };
    const deck: Pick<DeckList, 'main' | 'cardHoptOverrides'> = {
      main: [10, 10, 10, ...Array(37).fill(20)],
      cardHoptOverrides: {},
    };

    const res = analyzeHoptDuplicates(deck, cache, 5);
    expect(res.cards).toHaveLength(1);
    expect(res.cards[0].duplicateProb).toBeCloseTo(23976 / 658008, 10);
    expect(res.anyDuplicateProb).toBeCloseTo(23976 / 658008, 10);
  });

  it('respects manual HOPT overrides', () => {
    const cache: Record<number, YgoCard> = {
      10: makeCard(10, 'HOPT Card A', 'You can only activate 1 "HOPT Card A" per turn.'),
      20: makeCard(20, 'Custom Card', 'No restriction.'),
    };
    const deck: Pick<DeckList, 'main' | 'cardHoptOverrides'> = {
      main: [10, 10, 10, 20, 20, 20, ...Array(34).fill(99)],
      cardHoptOverrides: { 10: false, 20: true },
    };

    const res = analyzeHoptDuplicates(deck, cache, 5);
    expect(res.cards.map((c) => c.cardId)).toEqual([20]);
    expect(res.cards[0].source).toBe('manual');
  });
});
