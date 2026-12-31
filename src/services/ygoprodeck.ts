import {
  BanlistStatus,
  EdoProSearchFilters,
  YgoCard,
  getCardBanLimit,
} from '../types/ygo';
import { db } from './db';

const API_BASE = 'https://db.ygoprodeck.com/api/v7/cardinfo.php';
const FETCH_TIMEOUT_MS = 10_000;
const MAX_FETCH_IDS = 180;
const ALLOWED_IMAGE_HOST = 'images.ygoprodeck.com';

/**
 * Simple client-side rate limiter (max ~8 req/sec, well under YGOPRODeck's 20 req/sec limit).
 */
let nextAllowedTime = 0;
async function throttledFetch(url: string, signal?: AbortSignal): Promise<Response> {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  const now = Date.now();
  const waitMs = Math.max(0, nextAllowedTime - now);
  nextAllowedTime = Math.max(now, nextAllowedTime) + 125;
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

// In-memory cache of resolved artwork URLs for the current session
const objectUrlCache = new Map<number, string>();

function sanitizeArtworkUrl(rawUrl: string | undefined): string {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' && parsed.hostname === ALLOWED_IMAGE_HOST) {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return '';
}

/**
 * Synchronous helper returning the validated thumbnail URL.
 * Uses browser HTTP caching via <img> without triggering CORS fetch() errors against images.ygoprodeck.com.
 */
export function getCardImageUrl(card: YgoCard): string {
  const existing = objectUrlCache.get(card.id);
  if (existing) return existing;

  const remoteUrl =
    sanitizeArtworkUrl(card.card_images?.[0]?.image_url_small) ||
    sanitizeArtworkUrl(card.card_images?.[0]?.image_url);
  if (remoteUrl) {
    if (objectUrlCache.size >= 2000) {
      objectUrlCache.clear();
    }
    objectUrlCache.set(card.id, remoteUrl);
  }
  return remoteUrl;
}

/**
 * Resolves a list of card passcodes using IndexedDB first, then batches missing IDs
 * in a single YGOPRODeck API v7 request (`?id=id1,id2,...`).
 */
export async function fetchCardsByIds(ids: number[]): Promise<Record<number, YgoCard>> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id) => Number.isSafeInteger(id) && id > 0 && id <= 0xffffffff))
  ).slice(0, MAX_FETCH_IDS);
  const result: Record<number, YgoCard> = {};
  if (uniqueIds.length === 0) return result;

  const cached = await db.cards.bulkGet(uniqueIds).catch(() => [] as Array<YgoCard | undefined>);
  const missing: number[] = [];

  uniqueIds.forEach((id, idx) => {
    const card = cached[idx];
    if (card) {
      result[id] = card;
    } else {
      missing.push(id);
    }
  });

  if (missing.length === 0) return result;

  // Query in chunks of 60 IDs to keep URLs well under browser limits
  for (let i = 0; i < missing.length; i += 60) {
    const chunk = missing.slice(i, i + 60);
    const url = `${API_BASE}?id=${chunk.join(',')}&misc=yes`;
    try {
      const res = await throttledFetch(url);
      if (res.status === 429) break;
      if (!res.ok) continue;
      const json = (await res.json()) as { data?: unknown[] };
      const validCards = (json.data ?? []).filter(
        (c): c is YgoCard =>
          typeof c === 'object' &&
          c !== null &&
          typeof (c as YgoCard).id === 'number' &&
          Number.isSafeInteger((c as YgoCard).id) &&
          typeof (c as YgoCard).name === 'string' &&
          typeof (c as YgoCard).type === 'string'
      );
      if (validCards.length) {
        db.cards.bulkPut(validCards).catch(() => {});
        for (const card of validCards) {
          result[card.id] = card;
        }
      }
    } catch {
      continue;
    }
  }

  return result;
}

/**
 * Parses numeric filter expressions like "4", "<=4", ">=2000", "1-4", "0".
 */
function matchesNumericExpr(value: number | undefined, rawExpr: string): boolean {
  const expr = rawExpr.trim();
  if (!expr) return true;
  if (value === undefined || value === null) return false;

  const rangeMatch = expr.match(/^(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const min = Number(rangeMatch[1]);
    const max = Number(rangeMatch[2]);
    return value >= min && value <= max;
  }

  const opMatch = expr.match(/^(<=|>=|<|>|=)?\s*(\d+)$/);
  if (!opMatch) return true;
  const op = opMatch[1] || '=';
  const target = Number(opMatch[2]);

  if (op === '<=') return value <= target;
  if (op === '>=') return value >= target;
  if (op === '<') return value < target;
  if (op === '>') return value > target;
  return value === target;
}

function matchesEdoProClientFilters(card: YgoCard, filters: EdoProSearchFilters): boolean {
  const typeLower = card.type.toLowerCase();

  // Category filter
  if (filters.category === 'Spell' && !typeLower.includes('spell')) return false;
  if (filters.category === 'Trap' && !typeLower.includes('trap')) return false;
  if (
    filters.category === 'Monster' &&
    (typeLower.includes('spell') || typeLower.includes('trap') || typeLower.includes('skill'))
  ) {
    return false;
  }

  // Contextual subtype filter
  if (filters.subtype) {
    const sub = filters.subtype.toLowerCase();
    if (filters.category === 'Spell' || filters.category === 'Trap') {
      if (card.race.toLowerCase() !== sub) return false;
    } else {
      if (!typeLower.includes(sub)) return false;
    }
  }

  // Attribute
  if (filters.attribute && card.attribute?.toUpperCase() !== filters.attribute.toUpperCase()) {
    return false;
  }

  // Monster Race / Type
  if (filters.race && card.race.toLowerCase() !== filters.race.toLowerCase()) {
    return false;
  }

  // Level / Rank / Link Rating
  if (filters.levelExpr.trim()) {
    const lvlOrLink = card.level ?? card.linkval;
    if (!matchesNumericExpr(lvlOrLink, filters.levelExpr)) return false;
  }

  // Pendulum Scale
  if (filters.scaleExpr.trim()) {
    if (!matchesNumericExpr(card.scale, filters.scaleExpr)) return false;
  }

  // ATK / DEF
  if (filters.atkExpr.trim() && !matchesNumericExpr(card.atk, filters.atkExpr)) {
    return false;
  }
  if (filters.defExpr.trim() && !matchesNumericExpr(card.def, filters.defExpr)) {
    return false;
  }

  // Link Markers (card must contain ALL selected arrows)
  if (filters.linkMarkers.length > 0) {
    const markers = card.linkmarkers ?? [];
    for (const req of filters.linkMarkers) {
      if (!markers.includes(req)) return false;
    }
  }

  // Banlist Limit filter
  if (filters.limit !== '') {
    const limitVal = getCardBanLimit(card, filters.banlist);
    if (String(limitVal) !== filters.limit) return false;
  }

  return true;
}

function sortCards(cards: YgoCard[], sort: EdoProSearchFilters['sort']): YgoCard[] {
  const copy = [...cards];
  copy.sort((a, b) => {
    switch (sort) {
      case 'name_asc':
        return a.name.localeCompare(b.name);
      case 'name_desc':
        return b.name.localeCompare(a.name);
      case 'level_desc':
        return (b.level ?? b.linkval ?? -1) - (a.level ?? a.linkval ?? -1) || a.name.localeCompare(b.name);
      case 'level_asc':
        return (a.level ?? a.linkval ?? 99) - (b.level ?? b.linkval ?? 99) || a.name.localeCompare(b.name);
      case 'atk_desc':
        return (b.atk ?? -1) - (a.atk ?? -1) || a.name.localeCompare(b.name);
      case 'atk_asc':
        return (a.atk ?? 999999) - (b.atk ?? 999999) || a.name.localeCompare(b.name);
      case 'def_desc':
        return (b.def ?? -1) - (a.def ?? -1) || a.name.localeCompare(b.name);
      case 'def_asc':
        return (a.def ?? 999999) - (b.def ?? 999999) || a.name.localeCompare(b.name);
      default:
        return a.name.localeCompare(b.name);
    }
  });
  return copy;
}

const MONSTER_SUBTYPE_API_TYPES: Record<string, string> = {
  normal: 'Normal Monster,Normal Tuner Monster,Pendulum Normal Monster',
  effect:
    'Effect Monster,Flip Effect Monster,Flip Tuner Effect Monster,Gemini Monster,Pendulum Effect Monster,Pendulum Flip Effect Monster,Pendulum Tuner Effect Monster,Spirit Monster,Toon Monster,Tuner Monster,Union Effect Monster',
  ritual: 'Ritual Monster,Ritual Effect Monster,Pendulum Effect Ritual Monster',
  fusion: 'Fusion Monster,Pendulum Effect Fusion Monster',
  synchro: 'Synchro Monster,Synchro Tuner Monster,Synchro Pendulum Effect Monster',
  xyz: 'XYZ Monster,XYZ Pendulum Effect Monster',
  pendulum:
    'Pendulum Normal Monster,Pendulum Effect Monster,Pendulum Tuner Effect Monster,Pendulum Flip Effect Monster,Pendulum Effect Fusion Monster,Synchro Pendulum Effect Monster,XYZ Pendulum Effect Monster,Pendulum Effect Ritual Monster',
  link: 'Link Monster',
  tuner:
    'Tuner Monster,Normal Tuner Monster,Flip Tuner Effect Monster,Pendulum Tuner Effect Monster,Synchro Tuner Monster',
  flip: 'Flip Effect Monster,Flip Tuner Effect Monster,Pendulum Flip Effect Monster',
  spirit: 'Spirit Monster',
  union: 'Union Effect Monster',
  gemini: 'Gemini Monster',
  toon: 'Toon Monster',
};

const ALL_MONSTER_API_TYPES = [
  'Normal Monster',
  'Normal Tuner Monster',
  'Effect Monster',
  'Tuner Monster',
  'Flip Effect Monster',
  'Flip Tuner Effect Monster',
  'Spirit Monster',
  'Union Effect Monster',
  'Gemini Monster',
  'Toon Monster',
  'Ritual Monster',
  'Ritual Effect Monster',
  'Fusion Monster',
  'Synchro Monster',
  'Synchro Tuner Monster',
  'Synchro Pendulum Effect Monster',
  'XYZ Monster',
  'XYZ Pendulum Effect Monster',
  'Link Monster',
  'Pendulum Normal Monster',
  'Pendulum Effect Monster',
  'Pendulum Tuner Effect Monster',
  'Pendulum Flip Effect Monster',
  'Pendulum Effect Fusion Monster',
  'Pendulum Effect Ritual Monster',
].join(',');

function toApiNumericParam(expr: string): string | null {
  const s = expr.trim();
  if (!s) return null;
  if (/^\d+$/.test(s)) return s;
  const opMatch = s.match(/^(>=|<=|>|<)(\d+)$/);
  if (!opMatch) return null;
  const opMap: Record<string, string> = {
    '>=': 'gte',
    '<=': 'lte',
    '>': 'gt',
    '<': 'lt',
  };
  return `${opMap[opMatch[1]]}${opMatch[2]}`;
}

export interface SearchCardsResult {
  cards: YgoCard[];
  totalRows: number;
  hasMore: boolean;
  nextOffset: number;
}

const SEARCH_PAGE_SIZE = 120;

/**
 * Queries YGOPRODeck API v7 with EDOPro-style filters, caches returned cards in IndexedDB,
 * and applies exact client-side refinement (ranges, banlist limit, contextual subtypes, sorting).
 */
export async function searchCardsApi(
  filters: EdoProSearchFilters,
  signal?: AbortSignal,
  offset = 0
): Promise<SearchCardsResult> {
  const params = new URLSearchParams();
  params.set('num', String(SEARCH_PAGE_SIZE));
  params.set('offset', String(Math.max(0, offset)));

  const q = filters.query.trim();
  if (q) {
    params.set('fname', q);
  }

  if (filters.attribute) {
    params.set('attribute', filters.attribute);
  }

  if (filters.race) {
    params.set('race', filters.race);
  } else if ((filters.category === 'Spell' || filters.category === 'Trap') && filters.subtype) {
    params.set('race', filters.subtype);
  }

  if (filters.category === 'Spell') {
    params.set('type', 'Spell Card');
  } else if (filters.category === 'Trap') {
    params.set('type', 'Trap Card');
  } else if (filters.subtype) {
    const mapped = MONSTER_SUBTYPE_API_TYPES[filters.subtype.toLowerCase()];
    if (mapped) {
      params.set('type', mapped);
    }
  } else if (filters.category === 'Monster') {
    params.set('type', ALL_MONSTER_API_TYPES);
  }

  if (filters.linkMarkers.length > 0) {
    params.set('linkmarker', filters.linkMarkers.join(','));
  }

  if (filters.limit === '0' || filters.limit === '1' || filters.limit === '2') {
    params.set('banlist', filters.banlist);
  }

  // Forward exact/operator numeric filters directly to API so generic searches aren't truncated
  const apiLevel = filters.linkMarkers.length === 0 ? toApiNumericParam(filters.levelExpr) : null;
  if (apiLevel) {
    params.set('level', apiLevel);
  }
  const apiScale = toApiNumericParam(filters.scaleExpr);
  if (apiScale) {
    params.set('scale', apiScale);
  }
  const apiAtk = toApiNumericParam(filters.atkExpr);
  if (apiAtk) {
    params.set('atk', apiAtk);
  }
  const apiDef = toApiNumericParam(filters.defExpr);
  if (apiDef) {
    params.set('def', apiDef);
  }

  const hasAnyFilter =
    Boolean(q) ||
    Boolean(filters.category) ||
    Boolean(filters.subtype) ||
    Boolean(filters.attribute) ||
    Boolean(filters.race) ||
    Boolean(filters.levelExpr.trim()) ||
    Boolean(filters.scaleExpr.trim()) ||
    Boolean(filters.atkExpr.trim()) ||
    Boolean(filters.defExpr.trim()) ||
    Boolean(filters.limit) ||
    filters.linkMarkers.length > 0;

  if (!hasAnyFilter) {
    params.set('sort', 'views');
    params.set('num', '60');
  } else if (filters.sort === 'name_asc') {
    params.set('sort', 'name');
  } else if (filters.sort === 'level_asc') {
    params.set('sort', 'level');
  } else if (filters.sort === 'atk_asc') {
    params.set('sort', 'atk');
  } else if (filters.sort === 'def_asc') {
    params.set('sort', 'def');
  } else {
    // Popular/meta cards first for descending sorts & generic browsing
    params.set('sort', 'views');
  }

  const res = await throttledFetch(`${API_BASE}?${params.toString()}`, signal);
  if (res.status === 400) {
    // YGOPRODeck returns HTTP 400 when 0 cards match the query
    return { cards: [], totalRows: 0, hasMore: false, nextOffset: offset };
  }
  if (!res.ok) {
    throw new Error(`Erro na API YGOPRODeck (HTTP ${res.status}). Tente novamente em instantes.`);
  }

  const json = (await res.json()) as {
    data?: unknown[];
    meta?: { total_rows?: number; rows_remaining?: number; current_rows?: number };
  };
  const rawCards = (json.data ?? []).filter(
    (c): c is YgoCard =>
      typeof c === 'object' &&
      c !== null &&
      typeof (c as YgoCard).id === 'number' &&
      Number.isSafeInteger((c as YgoCard).id) &&
      typeof (c as YgoCard).name === 'string' &&
      typeof (c as YgoCard).type === 'string' &&
      !(c as YgoCard).type.toLowerCase().includes('skill')
  );

  // Cache cards in IndexedDB in the background
  if (rawCards.length > 0) {
    db.cards.bulkPut(rawCards).catch(() => {});
  }

  const filtered = rawCards.filter((card) => matchesEdoProClientFilters(card, filters));
  const sorted = sortCards(filtered, filters.sort);
  const rowsRemaining = json.meta?.rows_remaining ?? 0;
  const totalRows = json.meta?.total_rows ?? sorted.length;
  const pageSize = hasAnyFilter ? SEARCH_PAGE_SIZE : 60;

  return {
    cards: sorted,
    totalRows: hasAnyFilter ? totalRows : sorted.length,
    hasMore: hasAnyFilter && rowsRemaining > 0,
    nextOffset: offset + pageSize,
  };
}

const BANLIST_SYNC_KEY = 'ygo-hypergeo-banlist-sync-v1';
const BANLIST_SYNC_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Refreshes `banlist_info` (TCG & OCG) for locally cached IndexedDB cards at most once
 * every 24 hours so cards never stay stuck on an outdated banlist.
 * Returns any updated YgoCard entries so in-memory caches can merge them.
 */
export async function syncBanlistCache(): Promise<YgoCard[]> {
  try {
    const lastSyncRaw = window.localStorage.getItem(BANLIST_SYNC_KEY);
    const lastSync = lastSyncRaw ? Number(lastSyncRaw) : 0;
    if (lastSync && Date.now() - lastSync < BANLIST_SYNC_TTL_MS) {
      return [];
    }

    const cachedCards = await db.cards.toArray();
    if (cachedCards.length === 0) {
      window.localStorage.setItem(BANLIST_SYNC_KEY, String(Date.now()));
      return [];
    }

    const [tcgRes, ocgRes] = await Promise.all([
      throttledFetch(`${API_BASE}?banlist=tcg`),
      throttledFetch(`${API_BASE}?banlist=ocg`),
    ]);
    if (!tcgRes.ok || !ocgRes.ok) return [];

    const tcgJson = (await tcgRes.json()) as { data?: YgoCard[] };
    const ocgJson = (await ocgRes.json()) as { data?: YgoCard[] };

    const tcgMap = new Map<number, BanlistStatus>();
    for (const c of tcgJson.data ?? []) {
      if (c.banlist_info?.ban_tcg) tcgMap.set(c.id, c.banlist_info.ban_tcg);
    }
    const ocgMap = new Map<number, BanlistStatus>();
    for (const c of ocgJson.data ?? []) {
      if (c.banlist_info?.ban_ocg) ocgMap.set(c.id, c.banlist_info.ban_ocg);
    }

    const updatedCards: YgoCard[] = [];
    for (const card of cachedCards) {
      const nextTcg = tcgMap.get(card.id);
      const nextOcg = ocgMap.get(card.id);
      const prevTcg = card.banlist_info?.ban_tcg;
      const prevOcg = card.banlist_info?.ban_ocg;

      if (nextTcg !== prevTcg || nextOcg !== prevOcg) {
        const nextInfo = {
          ...(card.banlist_info ?? {}),
          ban_tcg: nextTcg,
          ban_ocg: nextOcg,
        };
        if (!nextInfo.ban_tcg) delete nextInfo.ban_tcg;
        if (!nextInfo.ban_ocg) delete nextInfo.ban_ocg;

        updatedCards.push({
          ...card,
          banlist_info: Object.keys(nextInfo).length > 0 ? nextInfo : undefined,
        });
      }
    }

    if (updatedCards.length > 0) {
      await db.cards.bulkPut(updatedCards);
    }
    window.localStorage.setItem(BANLIST_SYNC_KEY, String(Date.now()));
    return updatedCards;
  } catch {
    return [];
  }
}
