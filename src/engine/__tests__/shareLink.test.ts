import { describe, expect, it } from 'vitest';
import {
  decodeSharePayload,
  encodeSharePayload,
  extractShareTokenFromHash,
} from '../shareLink';
import { DeckList, applySidePlanToDeck } from '../../types/ygo';

describe('shareLink codec', () => {
  it('round-trips a full deck with exact slot order, categories, TurnScopes, and scenarios', async () => {
    const sample: DeckList = {
      id: 'deck-test-1',
      name: 'Dragunity Regional',
      banlist: 'tcg',
      main: [14558127, 14558127, 14558127, 24224830, 84121193],
      extra: [50588353],
      side: [27204311, 27204311],
      categories: [
        { id: 'c1', name: 'Starters', color: '#10B981', target: 1, polarity: 'positive' },
        { id: 'c2', name: 'Handtraps', color: '#F43F5E', target: 1, polarity: 'positive' },
        { id: 'c3', name: 'Bricks', color: '#A855F7', target: 1, polarity: 'negative' },
      ],
      cardCategories: {
        14558127: ['c2'],
        84121193: ['c2', 'c3'],
      },
      cardCategoryScopes: {
        '84121193:c2': 'second',
        '84121193:c3': 'first',
      },
      scenarios: [
        {
          id: 'sc1',
          name: 'Starter + Handtrap',
          clauses: [
            {
              id: 'cl1',
              conditions: [
                { id: 'cond1', categoryId: 'c1', operator: '>=', count: 1 },
                { id: 'cond2', categoryId: 'c2', operator: '>=', count: 1 },
              ],
            },
          ],
        },
      ],
      sidePlans: [
        {
          id: 'sp1',
          name: 'vs Maliss (2º)',
          turnOrder: 'second',
          outIds: [24224830],
          inIds: [27204311],
        },
      ],
      updatedAt: 1700000000000,
    };

    const token = await encodeSharePayload(sample);
    expect(token.startsWith('z.') || token.startsWith('j.')).toBe(true);

    const decoded = await decodeSharePayload(token);
    expect(decoded.name).toBe('Dragunity Regional');
    expect(decoded.banlist).toBe('tcg');
    expect(decoded.main).toEqual(sample.main);
    expect(decoded.extra).toEqual(sample.extra);
    expect(decoded.side).toEqual(sample.side);
    expect(decoded.categories.map((c) => c.name)).toEqual(['Starters', 'Handtraps', 'Bricks']);
    expect(decoded.categories[2].polarity).toBe('negative');

    const htId = decoded.categories[1].id;
    const brickId = decoded.categories[2].id;
    expect(decoded.cardCategories[14558127]).toEqual([htId]);
    expect(decoded.cardCategories[84121193]).toEqual([htId, brickId]);
    expect(decoded.cardCategoryScopes?.[`84121193:${htId}`]).toBe('second');
    expect(decoded.cardCategoryScopes?.[`84121193:${brickId}`]).toBe('first');
    expect(decoded.scenarios).toHaveLength(1);
    expect(decoded.scenarios[0].name).toBe('Starter + Handtrap');
    expect(decoded.scenarios[0].clauses).toHaveLength(1);
    expect(decoded.scenarios[0].clauses[0].conditions).toHaveLength(2);
    expect(decoded.sidePlans).toHaveLength(1);
    expect(decoded.sidePlans?.[0].name).toBe('vs Maliss (2º)');
    expect(decoded.sidePlans?.[0].outIds).toEqual([24224830]);
    expect(decoded.sidePlans?.[0].inIds).toEqual([27204311]);

    // Verify virtual Post-Side application
    const postSide = applySidePlanToDeck(decoded, decoded.sidePlans![0]);
    expect(postSide.main).not.toContain(24224830);
    expect(postSide.main).toContain(27204311);
    expect(postSide.main).toHaveLength(decoded.main.length);
  });

  it('extracts share token cleanly from URL hash', () => {
    expect(extractShareTokenFromHash('#share=z.abc_123-XYZ')).toBe('z.abc_123-XYZ');
    expect(extractShareTokenFromHash('#foo=1&share=j.test99')).toBe('j.test99');
    expect(extractShareTokenFromHash('')).toBeNull();
  });

  it('rejects oversized tokens and sanitizes invalid colors and __proto__ keys', async () => {
    const oversized = `j.${'a'.repeat(40_000)}`;
    await expect(decodeSharePayload(oversized)).rejects.toThrow(/tamanho máximo/i);

    const maliciousJson = JSON.stringify({
      v: 1,
      n: 'Malicious',
      b: 'tcg',
      y: '!!!',
      c: [['Evil', 'url(javascript:alert(1))', 999, 'invalid']],
      m: [['__proto__', [0]]],
    });
    const b64url = btoa(maliciousJson).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const decoded = await decodeSharePayload(`j.${b64url}`);
    expect(decoded.categories[0].color).toBe('#10B981');
    expect(decoded.categories[0].target).toBe(15);
    expect(decoded.categories[0].polarity).toBeUndefined();
    expect(Object.keys(decoded.cardCategories)).toEqual([]);
  });
});
