import { describe, expect, it } from 'vitest';
import { validateDeckBanlist } from '../banlistValidation';
import { DeckList, YgoCard } from '../../types/ygo';

const makeDeck = (overrides: Partial<DeckList> = {}): DeckList => ({
  id: 'd1',
  name: 'Test',
  banlist: 'tcg',
  main: Array(40).fill(100),
  extra: [],
  side: [],
  categories: [],
  cardCategories: {},
  scenarios: [],
  updatedAt: 0,
  ...overrides,
});

const makeCard = (overrides: Partial<YgoCard> & { id: number; name: string }): YgoCard => ({
  type: 'Effect Monster',
  desc: '',
  race: 'Dragon',
  card_images: [],
  ...overrides,
});

describe('validateDeckBanlist', () => {
  it('flags banned and limited cards across Main + Extra + Side combined', () => {
    const cache: Record<number, YgoCard> = {
      100: makeCard({ id: 100, name: 'Normal Card' }),
      200: makeCard({
        id: 200,
        name: 'Limited Card',
        type: 'Spell Card',
        race: 'Normal',
        banlist_info: { ban_tcg: 'Limited' },
      }),
      300: makeCard({
        id: 300,
        name: 'Forbidden Card',
        type: 'Trap Card',
        race: 'Normal',
        banlist_info: { ban_tcg: 'Forbidden' },
      }),
      400: makeCard({
        id: 400,
        name: 'Semi-Limited Card',
        type: 'Spell Card',
        race: 'Normal',
        banlist_info: { ban_tcg: 'Semi-Limited' },
      }),
    };

    const main = [...Array(35).fill(100), 200, 300, 400, 400, 400];
    const side = [200]; // 2nd copy of Limited Card in Side!
    const res = validateDeckBanlist(makeDeck({ main, side }), cache);

    expect(res.valid).toBe(false);
    expect(res.violatingCardIds.has(200)).toBe(true);
    expect(res.violatingCardIds.has(300)).toBe(true);
    expect(res.violatingCardIds.has(400)).toBe(true); // 3 copies > 2 (Semi-Limited)
    expect(res.violatingCardIds.has(100)).toBe(true); // 35 copies > 3
  });

  it('passes a legal 40-card deck', () => {
    const main: number[] = [];
    const cache: Record<number, YgoCard> = {};
    for (let i = 1; i <= 14; i++) {
      cache[i] = makeCard({ id: i, name: `Card ${i}` });
      const copies = i <= 12 ? 3 : 2;
      for (let c = 0; c < copies; c++) main.push(i);
    }
    const res = validateDeckBanlist(makeDeck({ main }), cache);
    expect(res.valid).toBe(true);
    expect(res.issues).toHaveLength(0);
  });
});
