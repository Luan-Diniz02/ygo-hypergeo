import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Filter,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { searchCardsApi } from '../../services/ygoprodeck';
import { SearchSortOption, YgoCard } from '../../types/ygo';
import { CardArtwork } from '../shared/CardArtwork';
import { LinkMarkerPicker } from './LinkMarkerPicker';
import { useT } from '../../i18n/translations';

const MONSTER_SUBTYPES = [
  'Normal',
  'Effect',
  'Ritual',
  'Fusion',
  'Synchro',
  'Xyz',
  'Pendulum',
  'Link',
  'Tuner',
  'Flip',
  'Spirit',
  'Union',
  'Gemini',
  'Toon',
];

const SPELL_SUBTYPES = ['Normal', 'Continuous', 'Quick-Play', 'Field', 'Equip', 'Ritual'];
const TRAP_SUBTYPES = ['Normal', 'Continuous', 'Counter'];

const ATTRIBUTES = ['DARK', 'LIGHT', 'EARTH', 'WATER', 'FIRE', 'WIND', 'DIVINE'];

const MONSTER_RACES = [
  'Aqua',
  'Beast',
  'Beast-Warrior',
  'Cyberse',
  'Dinosaur',
  'Divine-Beast',
  'Dragon',
  'Fairy',
  'Fiend',
  'Fish',
  'Illusion',
  'Insect',
  'Machine',
  'Plant',
  'Psychic',
  'Pyro',
  'Reptile',
  'Rock',
  'Sea Serpent',
  'Spellcaster',
  'Thunder',
  'Warrior',
  'Winged Beast',
  'Wyrm',
  'Zombie',
];

export const CardSearchPanel: React.FC = () => {
  const {
    decks,
    activeDeckAId,
    searchFilters,
    setSearchFilters,
    resetSearchFilters,
    hoverCardId,
    setPinnedCardId,
    addCardToDeck,
    cacheCards,
  } = useDeckStore();

  const t = useT();
  const deckA = decks.find((d) => d.id === activeDeckAId);

  const deckCardCounts = useMemo(() => {
    const map = new Map<number, { main: number; extra: number; side: number }>();
    if (!deckA) return map;
    for (const id of deckA.main) {
      const entry = map.get(id) ?? { main: 0, extra: 0, side: 0 };
      entry.main += 1;
      map.set(id, entry);
    }
    for (const id of deckA.extra) {
      const entry = map.get(id) ?? { main: 0, extra: 0, side: 0 };
      entry.extra += 1;
      map.set(id, entry);
    }
    for (const id of deckA.side) {
      const entry = map.get(id) ?? { main: 0, extra: 0, side: 0 };
      entry.side += 1;
      map.set(id, entry);
    }
    return map;
  }, [deckA]);
  const [results, setResults] = useState<YgoCard[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const locale = useDeckStore((s) => s.locale);
  const isEn = locale === 'en';
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Keyboard shortcut `/` to focus search (Nielsen #7: Flexibility & efficiency)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Debounced live search against YGOPRODeck API
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await searchCardsApi(searchFilters, controller.signal, 0);
        setResults(res.cards);
        setTotalRows(res.totalRows);
        setHasMore(res.hasMore);
        setNextOffset(res.nextOffset);
        cacheCards(res.cards);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError((err as Error).message || 'Erro ao buscar cartas.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchFilters, cacheCards]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await searchCardsApi(searchFilters, undefined, nextOffset);
      setResults((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        const merged = [...prev];
        for (const card of res.cards) {
          if (!seen.has(card.id)) {
            seen.add(card.id);
            merged.push(card);
          }
        }
        return merged;
      });
      setHasMore(res.hasMore);
      setNextOffset(res.nextOffset);
      cacheCards(res.cards);
    } catch (err) {
      setError((err as Error).message || 'Erro ao carregar mais cartas.');
    } finally {
      setLoadingMore(false);
    }
  };

  const subtypeOptions = useMemo(() => {
    if (searchFilters.category === 'Spell') return SPELL_SUBTYPES;
    if (searchFilters.category === 'Trap') return TRAP_SUBTYPES;
    return MONSTER_SUBTYPES;
  }, [searchFilters.category]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchFilters.category) count++;
    if (searchFilters.subtype) count++;
    if (searchFilters.attribute) count++;
    if (searchFilters.race) count++;
    if (searchFilters.levelExpr.trim()) count++;
    if (searchFilters.scaleExpr.trim()) count++;
    if (searchFilters.atkExpr.trim()) count++;
    if (searchFilters.defExpr.trim()) count++;
    if (searchFilters.limit !== '') count++;
    if (searchFilters.linkMarkers.length > 0) count++;
    return count;
  }, [searchFilters]);

  return (
    <aside className="flex h-full flex-col rounded-xl surface-panel overflow-hidden">
      {/* Search Header + Filters */}
      <div className="border-b border-white/[0.08] p-3 space-y-2.5 bg-[#0D0E12]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={t.searchPlaceholder}
            value={searchFilters.query}
            onChange={(e) => setSearchFilters({ query: e.target.value })}
            className="w-full rounded-lg border border-white/[0.10] bg-[#0A0B0E] py-1.5 pr-8 pl-8 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none transition-colors"
          />
          {searchFilters.query ? (
            <button
              onClick={() => setSearchFilters({ query: '' })}
              aria-label="Limpar busca"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-zinc-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="kbd-chip hidden lg:inline-flex pointer-events-none absolute top-1/2 right-2 -translate-y-1/2">
              /
            </kbd>
          )}
        </div>

        {/* Primary Filter Row: Category + Contextual Subtype */}
        <div className="grid grid-cols-2 gap-1.5">
          <select
            aria-label={isEn ? 'Card category' : 'Categoria da carta'}
            value={searchFilters.category}
            onChange={(e) =>
              setSearchFilters({
                category: e.target.value as typeof searchFilters.category,
                subtype: '',
              })
            }
            className="min-w-0 truncate rounded-md border border-white/[0.10] bg-[#0A0B0E] px-1.5 py-2 lg:py-1 text-[11px] text-zinc-200 focus:border-amber-500/60 focus:outline-none"
          >
            <option value="">{t.catAll}</option>
            <option value="Monster">Monster</option>
            <option value="Spell">Spell</option>
            <option value="Trap">Trap</option>
          </select>

          <select
            aria-label={isEn ? 'Subtype' : 'Subtipo'}
            value={searchFilters.subtype}
            onChange={(e) => setSearchFilters({ subtype: e.target.value })}
            className="min-w-0 truncate rounded-md border border-white/[0.10] bg-[#0A0B0E] px-1.5 py-2 lg:py-1 text-[11px] text-zinc-200 focus:border-amber-500/60 focus:outline-none"
          >
            <option value="">{t.subAll}</option>
            {subtypeOptions.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* Second Row: Attribute + Monster Type */}
        {searchFilters.category !== 'Spell' && searchFilters.category !== 'Trap' && (
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Atributo"
              value={searchFilters.attribute}
              onChange={(e) => setSearchFilters({ attribute: e.target.value })}
              className="rounded-md border border-white/[0.10] bg-[#0A0B0E] px-2 py-2 lg:py-1 text-[11px] text-zinc-200 focus:border-amber-500/60 focus:outline-none"
            >
              <option value="">{t.attrAll}</option>
              {ATTRIBUTES.map((attr) => (
                <option key={attr} value={attr}>
                  {attr}
                </option>
              ))}
            </select>

            <select
              aria-label="Raça / Tipo de Monstro"
              value={searchFilters.race}
              onChange={(e) => setSearchFilters({ race: e.target.value })}
              className="rounded-md border border-white/[0.10] bg-[#0A0B0E] px-2 py-2 lg:py-1 text-[11px] text-zinc-200 focus:border-amber-500/60 focus:outline-none"
            >
              <option value="">{t.raceAll}</option>
              {MONSTER_RACES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Progressive Disclosure Toggle for Advanced Filters */}
        <div className="flex items-center justify-between gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-1 text-[11px] font-semibold text-zinc-300 hover:text-amber-300 transition-colors"
          >
            <Filter className="h-3 w-3 text-sky-400" />
            <span>{t.edoproFilters}</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-zinc-950">
                {activeFilterCount}
              </span>
            )}
            {showAdvanced ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetSearchFilters}
              className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-amber-300 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              {t.clearFilters}
            </button>
          )}
        </div>

        {/* Advanced Filters Drawer */}
        {showAdvanced && (
          <div className="space-y-2 rounded-lg surface-recessed p-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-zinc-400">
                  Lv / Rank / Link
                </label>
                <input
                  type="text"
                  maxLength={12}
                  placeholder="ex: 4, <=4, 1-4"
                  value={searchFilters.levelExpr}
                  onChange={(e) =>
                    setSearchFilters({ levelExpr: e.target.value.replace(/[^0-9<>=-]/g, '') })
                  }
                  className="font-mono-num w-full rounded border border-white/[0.10] bg-[#14151B] px-2 py-1 text-[11px] text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-zinc-400">
                  Pendulum Scale
                </label>
                <input
                  type="text"
                  maxLength={12}
                  placeholder="ex: 0-13"
                  value={searchFilters.scaleExpr}
                  onChange={(e) =>
                    setSearchFilters({ scaleExpr: e.target.value.replace(/[^0-9<>=-]/g, '') })
                  }
                  className="font-mono-num w-full rounded border border-white/[0.10] bg-[#14151B] px-2 py-1 text-[11px] text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-zinc-400">
                  ATK
                </label>
                <input
                  type="text"
                  maxLength={12}
                  placeholder="ex: >=2000, 0"
                  value={searchFilters.atkExpr}
                  onChange={(e) =>
                    setSearchFilters({ atkExpr: e.target.value.replace(/[^0-9<>=-]/g, '') })
                  }
                  className="font-mono-num w-full rounded border border-white/[0.10] bg-[#14151B] px-2 py-1 text-[11px] text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-zinc-400">
                  DEF
                </label>
                <input
                  type="text"
                  maxLength={12}
                  placeholder="ex: <=1500"
                  value={searchFilters.defExpr}
                  onChange={(e) =>
                    setSearchFilters({ defExpr: e.target.value.replace(/[^0-9<>=-]/g, '') })
                  }
                  className="font-mono-num w-full rounded border border-white/[0.10] bg-[#14151B] px-2 py-1 text-[11px] text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 items-end">
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-zinc-400">
                  Limit ({(deckA?.banlist ?? 'tcg').toUpperCase()})
                </label>
                <select
                  value={searchFilters.limit}
                  onChange={(e) =>
                    setSearchFilters({
                      limit: e.target.value as typeof searchFilters.limit,
                    })
                  }
                  className="w-full rounded border border-white/[0.10] bg-[#14151B] px-2 py-1 text-[11px] text-zinc-200 focus:border-amber-500/60 focus:outline-none"
                >
                  <option value="">{isEn ? 'Any' : 'Qualquer'}</option>
                  <option value="0">{isEn ? 'Forbidden (0)' : 'Banida (0)'}</option>
                  <option value="1">{isEn ? 'Limited (1)' : 'Limitada (1)'}</option>
                  <option value="2">{isEn ? 'Semi-Limited (2)' : 'Semi-Limitada (2)'}</option>
                  <option value="3">{isEn ? 'Unlimited (3)' : 'Ilimitada (3)'}</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowLinkPicker(!showLinkPicker)}
                className={`rounded border px-2 py-1 text-[11px] font-semibold transition-colors ${
                  searchFilters.linkMarkers.length > 0
                    ? 'border-sky-400/50 bg-sky-400/15 text-sky-200'
                    : 'border-white/[0.10] bg-[#14151B] text-zinc-300 hover:border-white/[0.20]'
                }`}
              >
                Link Markers{' '}
                {searchFilters.linkMarkers.length > 0
                  ? `(${searchFilters.linkMarkers.length})`
                  : ''}
              </button>
            </div>

            {showLinkPicker && (
              <LinkMarkerPicker
                selected={searchFilters.linkMarkers}
                onChange={(next) => setSearchFilters({ linkMarkers: next })}
              />
            )}
          </div>
        )}

        {/* Results Count + Sort Selector */}
        <div className="flex items-center justify-between border-t border-white/[0.08] pt-2 text-[11px]">
          <span className="font-mono-num text-zinc-400">
            {loading ? (
              <span className="flex items-center gap-1 text-amber-300">
                <Loader2 className="h-3 w-3 animate-spin" />
                {t.searching}
              </span>
            ) : (
              <>
                {t.results}:{' '}
                <strong className="text-zinc-200">
                  {hasMore && totalRows > results.length
                    ? `${results.length} / ${totalRows}`
                    : results.length}
                </strong>
              </>
            )}
          </span>
          <select
            aria-label={isEn ? 'Sort results' : 'Ordenar resultados'}
            value={searchFilters.sort}
            onChange={(e) => setSearchFilters({ sort: e.target.value as SearchSortOption })}
            className="rounded border border-white/[0.09] bg-[#0A0B0E] px-1.5 py-0.5 text-[11px] text-zinc-300 focus:border-amber-500/60 focus:outline-none"
          >
            <option value="level_desc">Level ↓</option>
            <option value="level_asc">Level ↑</option>
            <option value="atk_desc">ATK ↓</option>
            <option value="atk_asc">ATK ↑</option>
            <option value="def_desc">DEF ↓</option>
            <option value="name_asc">{isEn ? 'Name A–Z' : 'Nome A–Z'}</option>
            <option value="name_desc">{isEn ? 'Name Z–A' : 'Nome Z–A'}</option>
          </select>
        </div>
      </div>

      {/* Results List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {!loading && !error && results.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-zinc-500">
            <p className="mb-2">{t.noResults}</p>
            {activeFilterCount > 0 && (
              <button
                onClick={resetSearchFilters}
                className="rounded-lg border border-white/[0.12] px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-white/[0.06]"
              >
                {t.clearFiltersBtn}
              </button>
            )}
          </div>
        )}

        {results.map((card) => {
          const counts = deckCardCounts.get(card.id);
          return (
            <div
              key={card.id}
              onMouseEnter={() => hoverCardId(card.id)}
              onClick={() => setPinnedCardId(card.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                addCardToDeck(card, e.shiftKey ? 'side' : undefined);
              }}
              title="Clique direito: Deck · Shift + Clique direito: Side"
              className="group flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-[#0D0E12] p-1.5 hover:border-white/[0.14] hover:bg-[#171921] transition-colors cursor-pointer"
            >
              <div className="w-10 shrink-0">
                <CardArtwork
                  card={card}
                  cardId={card.id}
                  banlist={deckA?.banlist}
                  showTooltipName={false}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors">
                  {card.name}
                </div>
                <div className="truncate text-[10px] text-zinc-400">
                  {card.attribute ? `${card.attribute} · ` : ''}
                  {card.race}
                  {card.level != null ? ` · ★${card.level}` : ''}
                  {card.linkval != null ? ` · LINK-${card.linkval}` : ''}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  {card.atk != null && (
                    <span className="font-mono-num text-[10px] text-zinc-500">
                      ATK/{card.atk} {card.def != null ? `DEF/${card.def}` : ''}
                    </span>
                  )}
                  {counts && (counts.main > 0 || counts.extra > 0) && (
                    <span className="font-mono-num rounded bg-amber-500/15 border border-amber-500/35 px-1 py-0.2 text-[9px] font-bold text-amber-300">
                      {counts.main > 0 ? `${counts.main}× Main` : `${counts.extra}× Extra`}
                    </span>
                  )}
                  {counts && counts.side > 0 && (
                    <span className="font-mono-num rounded bg-sky-400/15 border border-sky-400/35 px-1 py-0.2 text-[9px] font-bold text-sky-300">
                      {counts.side}× Side
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                <button
                  type="button"
                  title="Adicionar ao Main/Extra (segure Shift para Side)"
                  onClick={(e) => {
                    e.stopPropagation();
                    addCardToDeck(card, e.shiftKey ? 'side' : undefined);
                  }}
                  className="flex items-center justify-center rounded bg-amber-500/12 border border-amber-500/35 p-1 text-amber-300 hover:bg-amber-500 hover:text-zinc-950 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Adicionar ao Side Deck"
                  onClick={(e) => {
                    e.stopPropagation();
                    addCardToDeck(card, 'side');
                  }}
                  className="rounded border border-white/[0.10] bg-white/[0.04] px-1 py-0.5 text-[9px] font-bold text-sky-300 hover:bg-sky-400 hover:text-zinc-950 transition-colors"
                >
                  S
                </button>
              </div>
            </div>
          );
        })}

        {!loading && hasMore && (
          <button
            type="button"
            disabled={loadingMore}
            onClick={handleLoadMore}
            className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/[0.10] bg-[#14151B] py-2 text-xs font-semibold text-amber-300 hover:border-amber-500/40 hover:bg-amber-500/10 disabled:opacity-50 transition-colors"
          >
            {loadingMore ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {isEn ? 'Loading more...' : 'Carregando...'}
              </>
            ) : (
              <>
                {isEn
                  ? `Load more (${Math.max(0, totalRows - results.length)} remaining)`
                  : `Carregar mais (${Math.max(0, totalRows - results.length)} restantes)`}
              </>
            )}
          </button>
        )}
      </div>
    </aside>
  );
};
