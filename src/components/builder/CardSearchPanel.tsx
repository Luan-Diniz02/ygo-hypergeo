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
    setSelectedCardId,
    addCardToDeck,
    cacheCards,
  } = useDeckStore();

  const t = useT();
  const deckA = decks.find((d) => d.id === activeDeckAId);
  const [results, setResults] = useState<YgoCard[]>([]);
  const [loading, setLoading] = useState(false);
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
        const cards = await searchCardsApi(searchFilters, controller.signal);
        setResults(cards);
        cacheCards(cards);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError((err as Error).message || 'Erro ao buscar cartas.');
        }
      } finally {
        setLoading(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchFilters, cacheCards]);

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
    <aside className="flex h-full flex-col rounded-xl border border-slate-800/80 bg-[#111625] overflow-hidden">
      {/* Search Header + EDOPro Filters */}
      <div className="border-b border-slate-800 p-3 space-y-2.5 bg-[#0E1320]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={t.searchPlaceholder}
            value={searchFilters.query}
            onChange={(e) => setSearchFilters({ query: e.target.value })}
            className="w-full rounded-lg border border-slate-700/80 bg-[#0B0E17] py-1.5 pr-8 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
          {searchFilters.query && (
            <button
              onClick={() => setSearchFilters({ query: '' })}
              aria-label="Limpar busca"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Primary EDOPro Filter Row: Category + Contextual Subtype */}
        <div className="grid grid-cols-2 gap-1.5">
          <select
            aria-label="Categoria da carta"
            value={searchFilters.category}
            onChange={(e) =>
              setSearchFilters({
                category: e.target.value as typeof searchFilters.category,
                subtype: '',
              })
            }
            className="rounded-md border border-slate-700/80 bg-[#0B0E17] px-2 py-1 text-[11px] text-slate-200 focus:border-amber-500 focus:outline-none"
          >
            <option value="">{t.catAll}</option>
            <option value="Monster">Monster</option>
            <option value="Spell">Spell</option>
            <option value="Trap">Trap</option>
          </select>

          <select
            aria-label="Subtipo"
            value={searchFilters.subtype}
            onChange={(e) => setSearchFilters({ subtype: e.target.value })}
            className="rounded-md border border-slate-700/80 bg-[#0B0E17] px-2 py-1 text-[11px] text-slate-200 focus:border-amber-500 focus:outline-none"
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
              className="rounded-md border border-slate-700/80 bg-[#0B0E17] px-2 py-1 text-[11px] text-slate-200 focus:border-amber-500 focus:outline-none"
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
              className="rounded-md border border-slate-700/80 bg-[#0B0E17] px-2 py-1 text-[11px] text-slate-200 focus:border-amber-500 focus:outline-none"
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

        {/* Progressive Disclosure Toggle for Advanced EDOPro Filters (Nielsen #8) */}
        <div className="flex items-center justify-between gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200"
          >
            <Filter className="h-3 w-3" />
            <span>{t.edoproFilters}</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-slate-950">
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
              className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-amber-300"
            >
              <RotateCcw className="h-3 w-3" />
              {t.clearFilters}
            </button>
          )}
        </div>

        {/* Advanced EDOPro Filters Drawer */}
        {showAdvanced && (
          <div className="space-y-2 rounded-lg border border-slate-800 bg-[#0B0E17] p-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-slate-400">
                  Lv / Rank / Link
                </label>
                <input
                  type="text"
                  placeholder="ex: 4, <=4, 1-4"
                  value={searchFilters.levelExpr}
                  onChange={(e) => setSearchFilters({ levelExpr: e.target.value })}
                  className="font-mono-num w-full rounded border border-slate-700 bg-[#111625] px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-slate-400">
                  Pendulum Scale
                </label>
                <input
                  type="text"
                  placeholder="ex: 0-13"
                  value={searchFilters.scaleExpr}
                  onChange={(e) => setSearchFilters({ scaleExpr: e.target.value })}
                  className="font-mono-num w-full rounded border border-slate-700 bg-[#111625] px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-slate-400">
                  ATK
                </label>
                <input
                  type="text"
                  placeholder="ex: >=2000, 0"
                  value={searchFilters.atkExpr}
                  onChange={(e) => setSearchFilters({ atkExpr: e.target.value })}
                  className="font-mono-num w-full rounded border border-slate-700 bg-[#111625] px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-slate-400">
                  DEF
                </label>
                <input
                  type="text"
                  placeholder="ex: <=1500"
                  value={searchFilters.defExpr}
                  onChange={(e) => setSearchFilters({ defExpr: e.target.value })}
                  className="font-mono-num w-full rounded border border-slate-700 bg-[#111625] px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 items-end">
              <div>
                <label className="mb-0.5 block text-[10px] font-semibold text-slate-400">
                  Limit ({(deckA?.banlist ?? 'tcg').toUpperCase()})
                </label>
                <select
                  value={searchFilters.limit}
                  onChange={(e) =>
                    setSearchFilters({
                      limit: e.target.value as typeof searchFilters.limit,
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-[#111625] px-2 py-1 text-[11px] text-slate-200 focus:border-amber-500 focus:outline-none"
                >
                  <option value="">Qualquer</option>
                  <option value="0">Banida (0)</option>
                  <option value="1">Limitada (1)</option>
                  <option value="2">Semi-Limitada (2)</option>
                  <option value="3">Ilimitada (3)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowLinkPicker(!showLinkPicker)}
                className={`rounded border px-2 py-1 text-[11px] font-semibold transition-colors ${
                  searchFilters.linkMarkers.length > 0
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-[#111625] text-slate-300 hover:border-slate-500'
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

        {/* Results Count + Sort Selector (EDOPro style) */}
        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px]">
          <span className="font-mono-num text-slate-400">
            {loading ? (
              <span className="flex items-center gap-1 text-amber-300">
                <Loader2 className="h-3 w-3 animate-spin" />
                {t.searching}
              </span>
            ) : (
              <>
                {t.results}: <strong className="text-slate-200">{results.length}</strong>
              </>
            )}
          </span>
          <select
            aria-label="Ordenar resultados"
            value={searchFilters.sort}
            onChange={(e) => setSearchFilters({ sort: e.target.value as SearchSortOption })}
            className="rounded border border-slate-800 bg-[#0B0E17] px-1.5 py-0.5 text-[11px] text-slate-300 focus:border-amber-500 focus:outline-none"
          >
            <option value="level_desc">Level ↓</option>
            <option value="level_asc">Level ↑</option>
            <option value="atk_desc">ATK ↓</option>
            <option value="atk_asc">ATK ↑</option>
            <option value="def_desc">DEF ↓</option>
            <option value="name_asc">Nome A–Z</option>
            <option value="name_desc">Nome Z–A</option>
          </select>
        </div>
      </div>

      {/* Results List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {!loading && !error && results.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-slate-500">
            <p className="mb-2">{t.noResults}</p>
            {activeFilterCount > 0 && (
              <button
                onClick={resetSearchFilters}
                className="rounded-lg border border-slate-700 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-slate-800"
              >
                {t.clearFiltersBtn}
              </button>
            )}
          </div>
        )}

        {results.map((card) => (
          <div
            key={card.id}
            onMouseEnter={() => setSelectedCardId(card.id)}
            onClick={() => setSelectedCardId(card.id)}
            onContextMenu={(e) => {
              e.preventDefault();
              addCardToDeck(card, e.shiftKey ? 'side' : undefined);
            }}
            title="Clique direito: Deck · Shift + Clique direito: Side"
            className="group flex items-center gap-2.5 rounded-lg border border-slate-800/70 bg-[#0C101B] p-1.5 hover:border-slate-600/80 hover:bg-[#141B2D] transition-colors cursor-pointer"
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
              <div className="truncate text-xs font-semibold text-slate-100 group-hover:text-amber-300">
                {card.name}
              </div>
              <div className="truncate text-[10px] text-slate-400">
                {card.attribute ? `${card.attribute} · ` : ''}
                {card.race}
                {card.level !== undefined ? ` · ★${card.level}` : ''}
                {card.linkval !== undefined ? ` · LINK-${card.linkval}` : ''}
              </div>
              {card.atk !== undefined && (
                <div className="font-mono-num text-[10px] text-slate-500">
                  ATK/{card.atk} {card.def !== undefined ? `DEF/${card.def}` : ''}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1 shrink-0">
              <button
                type="button"
                title="Adicionar ao Main/Extra (segure Shift para Side)"
                onClick={(e) => {
                  e.stopPropagation();
                  addCardToDeck(card, e.shiftKey ? 'side' : undefined);
                }}
                className="flex items-center justify-center rounded bg-amber-500/15 border border-amber-500/40 p-1 text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors"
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
                className="rounded border border-slate-700 bg-slate-800/80 px-1 py-0.5 text-[9px] font-bold text-sky-300 hover:bg-sky-500 hover:text-slate-950 transition-colors"
              >
                S
              </button>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};
