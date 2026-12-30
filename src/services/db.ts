import Dexie, { type EntityTable } from 'dexie';
import { DeckList, YgoCard } from '../types/ygo';

class YgoHyperGeoDatabase extends Dexie {
  cards!: EntityTable<YgoCard, 'id'>;
  decks!: EntityTable<DeckList, 'id'>;

  constructor() {
    super('YgoHyperGeoStudioDB');
    this.version(1).stores({
      cards: 'id, name, type, attribute, race, archetype',
      imageBlobs: 'cardId, cachedAt',
      decks: 'id, name, updatedAt',
    });
    this.version(2).stores({
      cards: 'id, name, type, attribute, race, archetype',
      imageBlobs: null,
      decks: 'id, name, updatedAt',
    });
  }
}

export const db = new YgoHyperGeoDatabase();
