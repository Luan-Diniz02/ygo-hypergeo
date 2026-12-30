import {
  BanlistFormat,
  Category,
  CategoryPolarity,
  CombinedScenario,
  ComparisonOperator,
  DeckList,
  ScenarioClause,
  ScenarioCondition,
  SidePlan,
  TurnScope,
  normalizeDeckList,
} from '../types/ygo';
import { decodeYdke, encodeYdke } from './ydke';

interface CompactSharePayload {
  v: 1;
  n: string;
  b: BanlistFormat;
  y: string; // ydke body without "ydke://"
  c: Array<[string, string, number, CategoryPolarity?]>;
  m: Array<[number, number[]]>; // [cardId, categoryIndices[]]
  s?: Array<[number, number, 'f' | 's']>; // non-'both' TurnScope entries
  sc?: Array<{
    n: string;
    cl: Array<Array<[number, ComparisonOperator, number]>>; // OR of AND clauses
  }>;
  sp?: Array<{
    n: string;
    t: 'f' | 's';
    o: number[];
    i: number[];
  }>;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(b64url)) {
    throw new Error('Token do link compartilhado inválido ou corrompido.');
  }
  const padded =
    b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressDeflateRaw(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(data as unknown as BufferSource);
    writer.close();
    const out = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(out);
  } catch {
    return null;
  }
}

const MAX_TOKEN_CHARS = 32_768;
const MAX_DECOMPRESSED_BYTES = 128 * 1024;
const MAX_CATEGORIES = 24;
const MAX_SCENARIOS = 20;
const MAX_CLAUSES = 10;
const MAX_CONDITIONS = 10;
const MAX_SIDE_PLANS = 20;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const VALID_POLARITIES = new Set<CategoryPolarity>(['positive', 'negative', 'neutral']);
const VALID_OPERATORS = new Set<ComparisonOperator>(['>=', '<=', '=']);

function isValidCardId(id: unknown): id is number {
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 && id <= 0xffffffff;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(val)));
}

function safeString(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

async function decompressDeflateRaw(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Este navegador não suporta descompressão de links compartilhados.');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const writePromise = writer
    .write(data as unknown as BufferSource)
    .then(() => writer.close())
    .catch(() => {});

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > MAX_DECOMPRESSED_BYTES) {
          await reader.cancel().catch(() => {});
          await writer.abort().catch(() => {});
          throw new Error('Payload do link compartilhado excede o limite máximo permitido.');
        }
        chunks.push(value);
      }
    }
  } catch (err) {
    await writer.abort().catch(() => {});
    throw err;
  } finally {
    await writePromise;
  }

  const out = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/**
 * Encodes a complete DeckList (cards, categories, multi-tag assignments, Going 1st/2nd scopes,
 * and combined scenarios) into a compact URL-safe token.
 */
export async function encodeSharePayload(deck: DeckList): Promise<string> {
  const ydkeFull = encodeYdke(deck.main, deck.extra, deck.side);
  const ydkeBody = ydkeFull.replace(/^ydke:\/\//i, '');

  const catIndexMap = new Map<string, number>();
  const compactCats: CompactSharePayload['c'] = deck.categories.map((cat, idx) => {
    catIndexMap.set(cat.id, idx);
    return cat.polarity
      ? [cat.name, cat.color, cat.target, cat.polarity]
      : [cat.name, cat.color, cat.target];
  });

  const compactMap: CompactSharePayload['m'] = [];
  for (const [cardIdStr, catIds] of Object.entries(deck.cardCategories)) {
    const indices = catIds
      .map((cid) => catIndexMap.get(cid))
      .filter((idx): idx is number => idx !== undefined);
    if (indices.length > 0) {
      compactMap.push([Number(cardIdStr), indices]);
    }
  }

  const compactScopes: NonNullable<CompactSharePayload['s']> = [];
  if (deck.cardCategoryScopes) {
    for (const [key, scope] of Object.entries(deck.cardCategoryScopes)) {
      if (scope === 'both') continue;
      const [cardIdStr, catId] = key.split(':');
      const idx = catIndexMap.get(catId);
      if (idx !== undefined) {
        compactScopes.push([Number(cardIdStr), idx, scope === 'first' ? 'f' : 's']);
      }
    }
  }

  const compactScenarios: NonNullable<CompactSharePayload['sc']> = [];
  for (const sc of deck.scenarios) {
    const cl: Array<Array<[number, ComparisonOperator, number]>> = [];
    for (const clause of sc.clauses) {
      const conds = clause.conditions
        .map((cond): [number, ComparisonOperator, number] | null => {
          const idx = catIndexMap.get(cond.categoryId);
          return idx !== undefined ? [idx, cond.operator, cond.count] : null;
        })
        .filter((c): c is [number, ComparisonOperator, number] => c !== null);
      if (conds.length > 0) cl.push(conds);
    }
    if (cl.length > 0) {
      compactScenarios.push({ n: sc.name, cl });
    }
  }

  const compactSidePlans: NonNullable<CompactSharePayload['sp']> = (deck.sidePlans ?? []).map(
    (p) => ({
      n: p.name,
      t: p.turnOrder === 'second' ? 's' : 'f',
      o: p.outIds,
      i: p.inIds,
    })
  );

  const payload: CompactSharePayload = {
    v: 1,
    n: deck.name,
    b: deck.banlist,
    y: ydkeBody,
    c: compactCats,
    m: compactMap,
    ...(compactScopes.length > 0 ? { s: compactScopes } : {}),
    ...(compactScenarios.length > 0 ? { sc: compactScenarios } : {}),
    ...(compactSidePlans.length > 0 ? { sp: compactSidePlans } : {}),
  };

  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  const compressed = await compressDeflateRaw(jsonBytes);

  if (compressed && compressed.length < jsonBytes.length) {
    return `z.${bytesToBase64Url(compressed)}`;
  }
  return `j.${bytesToBase64Url(jsonBytes)}`;
}

/**
 * Decodes a share token back into a fresh DeckList ready to be imported into the store.
 */
export async function decodeSharePayload(token: string): Promise<DeckList> {
  const trimmed = token.trim();
  if (!trimmed) throw new Error('Link compartilhado vazio.');
  if (trimmed.length > MAX_TOKEN_CHARS) {
    throw new Error('Link compartilhado excede o tamanho máximo permitido.');
  }

  let jsonBytes: Uint8Array;
  if (trimmed.startsWith('z.')) {
    const raw = base64UrlToBytes(trimmed.slice(2));
    jsonBytes = await decompressDeflateRaw(raw);
  } else if (trimmed.startsWith('j.')) {
    jsonBytes = base64UrlToBytes(trimmed.slice(2));
    if (jsonBytes.byteLength > MAX_DECOMPRESSED_BYTES) {
      throw new Error('Payload do link compartilhado excede o limite máximo permitido.');
    }
  } else {
    throw new Error('Formato de link compartilhado inválido.');
  }

  const parsed = JSON.parse(new TextDecoder().decode(jsonBytes)) as Partial<CompactSharePayload>;
  if (!parsed || typeof parsed !== 'object' || parsed.v !== 1 || typeof parsed.y !== 'string') {
    throw new Error('Versão ou estrutura do deck compartilhado não suportada.');
  }

  const decodedCards = decodeYdke(`ydke://${parsed.y}`);
  const stamp = Date.now().toString(36);

  const rawCategories = Array.isArray(parsed.c) ? parsed.c.slice(0, MAX_CATEGORIES) : [];
  const categories: Category[] = rawCategories.map((tuple, idx) => {
    const arr = Array.isArray(tuple) ? tuple : [];
    const rawColor = typeof arr[1] === 'string' && HEX_COLOR_RE.test(arr[1]) ? arr[1] : '#10B981';
    const rawPolarity =
      typeof arr[3] === 'string' && VALID_POLARITIES.has(arr[3] as CategoryPolarity)
        ? (arr[3] as CategoryPolarity)
        : undefined;
    return {
      id: `cat-sh-${stamp}-${idx}`,
      name: safeString(arr[0], 40, `Categoria ${idx + 1}`),
      color: rawColor,
      target: clampInt(arr[2], 0, 15, 1),
      ...(rawPolarity ? { polarity: rawPolarity } : {}),
    };
  });

  const cardCategories: Record<number, string[]> = {};
  if (Array.isArray(parsed.m)) {
    for (const entry of parsed.m.slice(0, 200)) {
      if (!Array.isArray(entry) || entry.length < 2) continue;
      const [cardId, catIndices] = entry;
      if (!isValidCardId(cardId) || !Array.isArray(catIndices)) continue;
      const mapped = Array.from(
        new Set(
          catIndices
            .filter((i): i is number => typeof i === 'number' && Number.isInteger(i) && i >= 0)
            .map((i) => categories[i]?.id)
            .filter((id): id is string => Boolean(id))
        )
      );
      if (mapped.length > 0) {
        cardCategories[cardId] = mapped;
      }
    }
  }

  const cardCategoryScopes: Record<string, TurnScope> = {};
  if (Array.isArray(parsed.s)) {
    for (const entry of parsed.s.slice(0, 400)) {
      if (!Array.isArray(entry) || entry.length < 3) continue;
      const [cardId, catIdx, shortScope] = entry;
      if (!isValidCardId(cardId) || typeof catIdx !== 'number' || !Number.isInteger(catIdx)) continue;
      if (shortScope !== 'f' && shortScope !== 's') continue;
      const catId = categories[catIdx]?.id;
      if (catId) {
        cardCategoryScopes[`${cardId}:${catId}`] = shortScope === 'f' ? 'first' : 'second';
      }
    }
  }

  const rawScenarios = Array.isArray(parsed.sc) ? parsed.sc.slice(0, MAX_SCENARIOS) : [];
  const scenarios: CombinedScenario[] = rawScenarios
    .filter((sc): sc is NonNullable<CompactSharePayload['sc']>[number] => Boolean(sc && typeof sc === 'object'))
    .map((sc, sIdx) => {
      const rawClauses = Array.isArray(sc.cl) ? sc.cl.slice(0, MAX_CLAUSES) : [];
      const clauses: ScenarioClause[] = rawClauses
        .filter((cl) => Array.isArray(cl))
        .map((clauseConds, cIdx) => {
          const conditions: ScenarioCondition[] = clauseConds
            .slice(0, MAX_CONDITIONS)
            .map((condTuple, condIdx): ScenarioCondition | null => {
              if (!Array.isArray(condTuple) || condTuple.length < 3) return null;
              const [catIdx, operator, count] = condTuple;
              if (typeof catIdx !== 'number' || !Number.isInteger(catIdx)) return null;
              if (typeof operator !== 'string' || !VALID_OPERATORS.has(operator as ComparisonOperator)) {
                return null;
              }
              const categoryId = categories[catIdx]?.id;
              return categoryId
                ? {
                    id: `cond-sh-${stamp}-${sIdx}-${cIdx}-${condIdx}`,
                    categoryId,
                    operator: operator as ComparisonOperator,
                    count: clampInt(count, 0, 15, 1),
                  }
                : null;
            })
            .filter((c): c is ScenarioCondition => c !== null);
          return {
            id: `cl-sh-${stamp}-${sIdx}-${cIdx}`,
            conditions,
          };
        })
        .filter((cl) => cl.conditions.length > 0);

      return {
        id: `sc-sh-${stamp}-${sIdx}`,
        name: safeString(sc.n, 60, `Cenário ${sIdx + 1}`),
        clauses,
      };
    });

  const rawSidePlans = Array.isArray(parsed.sp) ? parsed.sp.slice(0, MAX_SIDE_PLANS) : [];
  const sidePlans: SidePlan[] = rawSidePlans
    .filter((p): p is NonNullable<CompactSharePayload['sp']>[number] => Boolean(p && typeof p === 'object'))
    .map((p, idx) => ({
      id: `sp-sh-${stamp}-${idx}`,
      name: safeString(p.n, 60, `Plano ${idx + 1}`),
      turnOrder: p.t === 's' ? 'second' : 'first',
      outIds: Array.isArray(p.o) ? p.o.filter(isValidCardId).slice(0, 15) : [],
      inIds: Array.isArray(p.i) ? p.i.filter(isValidCardId).slice(0, 15) : [],
    }));

  return normalizeDeckList({
    id: `deck-sh-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
    name: safeString(parsed.n, 80, 'Deck Compartilhado'),
    banlist: parsed.b === 'ocg' || parsed.b === 'goat' ? parsed.b : 'tcg',
    main: decodedCards.main,
    extra: decodedCards.extra,
    side: decodedCards.side,
    categories,
    cardCategories,
    cardCategoryScopes,
    scenarios,
    sidePlans,
    updatedAt: Date.now(),
  });
}

export async function buildShareUrl(deck: DeckList): Promise<string> {
  const token = await encodeSharePayload(deck);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#share=${token}`;
}

export function extractShareTokenFromHash(hash: string): string | null {
  if (!hash) return null;
  const match = hash.match(/[#&]share=([A-Za-z0-9._-]+)/);
  return match ? match[1] : null;
}
