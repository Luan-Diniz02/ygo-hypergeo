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

async function decompressDeflateRaw(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Este navegador não suporta descompressão de links compartilhados.');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(data as unknown as BufferSource);
  writer.close();
  const out = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(out);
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

  let jsonBytes: Uint8Array;
  if (trimmed.startsWith('z.')) {
    const raw = base64UrlToBytes(trimmed.slice(2));
    jsonBytes = await decompressDeflateRaw(raw);
  } else if (trimmed.startsWith('j.')) {
    jsonBytes = base64UrlToBytes(trimmed.slice(2));
  } else {
    throw new Error('Formato de link compartilhado inválido.');
  }

  const parsed = JSON.parse(new TextDecoder().decode(jsonBytes)) as CompactSharePayload;
  if (!parsed || parsed.v !== 1 || typeof parsed.y !== 'string') {
    throw new Error('Versão ou estrutura do deck compartilhado não suportada.');
  }

  const decodedCards = decodeYdke(`ydke://${parsed.y}`);
  const stamp = Date.now().toString(36);

  const categories: Category[] = (parsed.c ?? []).map((tuple, idx) => ({
    id: `cat-sh-${stamp}-${idx}`,
    name: tuple[0] || `Categoria ${idx + 1}`,
    color: tuple[1] || '#10B981',
    target: typeof tuple[2] === 'number' ? tuple[2] : 1,
    ...(tuple[3] ? { polarity: tuple[3] } : {}),
  }));

  const cardCategories: Record<number, string[]> = {};
  for (const [cardId, catIndices] of parsed.m ?? []) {
    const mapped = catIndices
      .map((i) => categories[i]?.id)
      .filter((id): id is string => Boolean(id));
    if (mapped.length > 0) {
      cardCategories[cardId] = mapped;
    }
  }

  const cardCategoryScopes: Record<string, TurnScope> = {};
  for (const [cardId, catIdx, shortScope] of parsed.s ?? []) {
    const catId = categories[catIdx]?.id;
    if (catId) {
      cardCategoryScopes[`${cardId}:${catId}`] = shortScope === 'f' ? 'first' : 'second';
    }
  }

  const scenarios: CombinedScenario[] = (parsed.sc ?? []).map((sc, sIdx) => {
    const clauses: ScenarioClause[] = (sc.cl ?? [])
      .map((clauseConds, cIdx) => {
        const conditions: ScenarioCondition[] = clauseConds
          .map(([catIdx, operator, count], condIdx): ScenarioCondition | null => {
            const categoryId = categories[catIdx]?.id;
            return categoryId
              ? {
                  id: `cond-sh-${stamp}-${sIdx}-${cIdx}-${condIdx}`,
                  categoryId,
                  operator,
                  count,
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
      name: sc.n || `Cenário ${sIdx + 1}`,
      clauses,
    };
  });

  const sidePlans: SidePlan[] = (parsed.sp ?? []).map((p, idx) => ({
    id: `sp-sh-${stamp}-${idx}`,
    name: p.n || `Plano ${idx + 1}`,
    turnOrder: p.t === 's' ? 'second' : 'first',
    outIds: Array.isArray(p.o) ? p.o : [],
    inIds: Array.isArray(p.i) ? p.i : [],
  }));

  return normalizeDeckList({
    id: `deck-sh-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
    name: parsed.n?.trim() || 'Deck Compartilhado',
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
