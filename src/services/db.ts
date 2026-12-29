import Dexie, { type EntityTable } from 'dexie';
import { DeckList, YgoCard } from '../types/ygo';

export interface CachedImageRecord {
  cardId: number;
  blob: Blob;
  cachedAt: number;
}

class YgoHyperGeoDatabase extends Dexie {
  cards!: EntityTable<YgoCard, 'id'>;
  imageBlobs!: EntityTable<CachedImageRecord, 'cardId'>;
  decks!: EntityTable<DeckList, 'id'>;

  constructor() {
    super('YgoHyperGeoStudioDB');
    this.version(1).stores({
      cards: 'id, name, type, attribute, race, archetype',
      imageBlobs: 'cardId, cachedAt',
      decks: 'id, name, updatedAt',
    });
  }
}

export const db = new YgoHyperGeoDatabase();
