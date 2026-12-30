import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownAZ,
  ArrowLeftRight,
  Paintbrush,
  Redo2,
  Settings2,
  Shuffle,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useDeckStore } from '../../store/useDeckStore';
import { BanlistFormat, DeckSection } from '../../types/ygo';
import { CardArtwork } from '../shared/CardArtwork';
import { HelpTooltipButton } from '../shared/HelpTooltipButton';
import { validateDeckBanlist } from '../../engine/banlistValidation';
import { useT } from '../../i18n/translations';

interface DeckGridProps {
  onOpenCategoryManager: () => void;
  onOpenSidePlans: () => void;
  onInspectCard?: () => void;
}

interface DragPayload {
  section: DeckSection;
  index: number;
}

const CARD_ASPECT = 614 / 421; // ~1.45843 (standard YGO card height / width)
const GRID_GAP_PX = 3;
const LEFT_RAIL_WIDTH_PX = 50; // w-12 (48px) + border

export const DeckGrid: React.FC<DeckGridProps> = ({
  onOpenCategoryManager,
  onOpenSidePlans,
  onInspectCard,
}) => {
  const {
    decks,
    activeDeckAId,
    cardCache,
    selectedCardId,
    pinnedCardId,
    activeBrushCategoryId,
    locale,
    past,
    future,
    setSelectedCardId,
    setPinnedCardId,
    hoverCardId,
    setActiveBrushCategoryId,
    toggleCardCategory,
    removeCardAtIndex,
    reorderSlotInSection,
    moveSlotBetweenSections,
    setDeckBanlist,
    sortActiveDeck,
    shuffleActiveDeck,
    clearActiveDeck,
    autoTagStaples,
    undo,
    redo,
  } = useDeckStore();

  const t = useT();
  const [confirmClear, setConfirmClear] = useState(false);
  const [showBanIssues, setShowBanIssues] = useState(false);
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [dropTargetSlot, setDropTargetSlot] = useState<DragPayload | null>(null);
  const [dropTargetZone, setDropTargetZone] = useState<DeckSection | null>(null);
  const [touchDrag, setTouchDrag] = useState<{
    section: DeckSection;
    index: number;
    cardId: number;
    x: number;
    y: number;
  } | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const touchOriginRef = useRef<{
    section: DeckSection;
    index: number;
    cardId: number;
    x: number;
    y: number;
  } | null>(null);
  const touchDragActiveRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const dropTargetSlotRef = useRef<DragPayload | null>(null);
  const dropTargetZoneRef = useRef<DeckSection | null>(null);

  const zonesRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onMqChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onMqChange);
    return () => mq.removeEventListener('change', onMqChange);
  }, []);

  useEffect(() => {
    const el = zonesRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setContainerSize((prev) =>
        Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
          ? prev
          : { width, height }
      );
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const deckA = decks.find((d) => d.id === activeDeckAId);

  const validation = useMemo(
    () => (deckA ? validateDeckBanlist(deckA, cardCache) : { valid: true, issues: [], violatingCardIds: new Set<number>() }),
    [deckA, cardCache]
  );

  const stats = useMemo(() => {
    if (!deckA) {
      return {
        mainTotal: 0,
        mainMonster: 0,
        mainSpell: 0,
        mainTrap: 0,
        extraTotal: 0,
        fusion: 0,
        synchro: 0,
        xyz: 0,
        link: 0,
        sideTotal: 0,
        sideMonster: 0,
        sideSpell: 0,
        sideTrap: 0,
      };
    }

    let mainMonster = 0,
      mainSpell = 0,
      mainTrap = 0;
    for (const id of deckA.main) {
      const t = (cardCache[id]?.type ?? '').toLowerCase();
      if (t.includes('spell')) mainSpell++;
      else if (t.includes('trap')) mainTrap++;
      else mainMonster++;
    }

    let fusion = 0,
      synchro = 0,
      xyz = 0,
      link = 0;
    for (const id of deckA.extra) {
      const t = (cardCache[id]?.type ?? '').toLowerCase();
      if (t.includes('fusion')) fusion++;
      else if (t.includes('synchro')) synchro++;
      else if (t.includes('xyz')) xyz++;
      else if (t.includes('link')) link++;
    }

    let sideMonster = 0,
      sideSpell = 0,
      sideTrap = 0;
    for (const id of deckA.side) {
      const t = (cardCache[id]?.type ?? '').toLowerCase();
      if (t.includes('spell')) sideSpell++;
      else if (t.includes('trap')) sideTrap++;
      else sideMonster++;
    }

    return {
      mainTotal: deckA.main.length,
      mainMonster,
      mainSpell,
      mainTrap,
      extraTotal: deckA.extra.length,
      fusion,
      synchro,
      xyz,
      link,
      sideTotal: deckA.side.length,
      sideMonster,
      sideSpell,
      sideTrap,
    };
  }, [deckA, cardCache]);

  /**
   * Dueling Book-style proportional sizing with vertical left-rail headers:
   * Eliminates horizontal zone headers so virtually 100% of viewport height goes to card artwork.
   */
  const adaptiveGridWidth = useMemo(() => {
    if (!deckA || !isDesktop || containerSize.width <= 0 || containerSize.height <= 0) {
      return undefined;
    }

    const mainRows = Math.max(4, Math.ceil(Math.max(1, deckA.main.length) / 10));
    const hasMain = deckA.main.length > 0;
    const hasExtra = deckA.extra.length > 0;
    const hasSide = deckA.side.length > 0;

    // 3 zone boxes * (p-1 = 8px + border = 2px) = 30px + 2 gaps (8px) + safety (6px) = 44px
    const chromeHeight = 44;
    const emptyBoxesHeight =
      (!hasMain ? 80 : 0) + (!hasExtra ? 40 : 0) + (!hasSide ? 40 : 0);

    const availCardsHeight = Math.max(140, containerSize.height - chromeHeight - emptyBoxesHeight);

    const mainFactor = hasMain ? mainRows / 10 : 0;
    const extraFactor = hasExtra ? 1 / 15 : 0;
    const sideFactor = hasSide ? 1 / 15 : 0;
    const totalFactor = mainFactor + extraFactor + sideFactor;

    // Subtract left rail (50px) + zone padding/border (14px)
    const widthByContainer = Math.max(220, containerSize.width - LEFT_RAIL_WIDTH_PX - 14);

    if (totalFactor <= 0) {
      return Math.floor(Math.min(widthByContainer, 1080));
    }

    const gapOffset =
      ((hasMain ? (9 * mainRows) / 10 : 0) +
        (hasExtra ? 14 / 15 : 0) +
        (hasSide ? 14 / 15 : 0)) *
        CARD_ASPECT *
        GRID_GAP_PX -
      (hasMain ? (mainRows - 1) * GRID_GAP_PX : 0);

    const widthByHeight = (availCardsHeight + gapOffset) / (totalFactor * CARD_ASPECT);

    const target = Math.min(widthByContainer, widthByHeight, 1080);
    return Math.floor(Math.max(200, target));
  }, [deckA, isDesktop, containerSize]);

  // Long-press (~280ms) + drag-and-drop for touch screens (mobile/tablet)
  useEffect(() => {
    const cancelLongPressTimer = () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const origin = touchOriginRef.current;
      if (!origin || e.touches.length === 0) return;
      const touch = e.touches[0];

      if (!touchDragActiveRef.current) {
        const dx = touch.clientX - origin.x;
        const dy = touch.clientY - origin.y;
        // User started scrolling before long-press fired -> cancel drag timer
        if (Math.hypot(dx, dy) > 8) {
          cancelLongPressTimer();
          touchOriginRef.current = null;
        }
        return;
      }

      // Active touch drag: prevent page scroll & track destination slot
      e.preventDefault();
      const { clientX, clientY } = touch;
      setTouchDrag({
        section: origin.section,
        index: origin.index,
        cardId: origin.cardId,
        x: clientX,
        y: clientY,
      });

      // Gentle auto-scroll when dragging near top/bottom edges of zones container
      const scrollEl = zonesRef.current;
      if (scrollEl) {
        const rect = scrollEl.getBoundingClientRect();
        if (clientY < rect.top + 48) {
          scrollEl.scrollTop -= 10;
        } else if (clientY > rect.bottom - 48) {
          scrollEl.scrollTop += 10;
        }
      }

      const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      const slotEl = el?.closest('[data-slot-section]') as HTMLElement | null;
      if (slotEl) {
        const sec = slotEl.dataset.slotSection as DeckSection | undefined;
        const idx = Number(slotEl.dataset.slotIndex);
        if (sec && Number.isInteger(idx)) {
          const nextSlot: DragPayload = { section: sec, index: idx };
          dropTargetSlotRef.current = nextSlot;
          dropTargetZoneRef.current = sec;
          setDropTargetSlot(nextSlot);
          setDropTargetZone(sec);
          return;
        }
      }

      const zoneEl = el?.closest('[data-zone-section]') as HTMLElement | null;
      if (zoneEl) {
        const sec = zoneEl.dataset.zoneSection as DeckSection | undefined;
        if (sec) {
          dropTargetSlotRef.current = null;
          dropTargetZoneRef.current = sec;
          setDropTargetSlot(null);
          setDropTargetZone(sec);
          return;
        }
      }

      dropTargetSlotRef.current = null;
      dropTargetZoneRef.current = null;
      setDropTargetSlot(null);
      setDropTargetZone(null);
    };

    const handleTouchEnd = () => {
      cancelLongPressTimer();
      const origin = touchOriginRef.current;
      const wasActive = touchDragActiveRef.current;

      touchOriginRef.current = null;
      touchDragActiveRef.current = false;

      if (wasActive && origin) {
        const targetSlot = dropTargetSlotRef.current;
        const targetZone = dropTargetZoneRef.current;

        if (targetSlot) {
          if (origin.section === targetSlot.section) {
            if (origin.index !== targetSlot.index) {
              reorderSlotInSection(targetSlot.section, origin.index, targetSlot.index);
            }
          } else {
            moveSlotBetweenSections(
              origin.section,
              origin.index,
              targetSlot.section,
              targetSlot.index
            );
          }
        } else if (targetZone && targetZone !== origin.section) {
          moveSlotBetweenSections(origin.section, origin.index, targetZone);
        }

        setTouchDrag(null);
        setDropTargetSlot(null);
        setDropTargetZone(null);
        dropTargetSlotRef.current = null;
        dropTargetZoneRef.current = null;

        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 120);
      }
    };

    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);
    window.addEventListener('touchcancel', handleTouchEnd);
    return () => {
      cancelLongPressTimer();
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [reorderSlotInSection, moveSlotBetweenSections]);

  if (!deckA) return null;

  const handleSlotTouchStart = (
    e: React.TouchEvent,
    section: DeckSection,
    index: number,
    cardId: number
  ) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
    }
    const origin = { section, index, cardId, x: touch.clientX, y: touch.clientY };
    touchOriginRef.current = origin;
    touchDragActiveRef.current = false;

    longPressTimerRef.current = window.setTimeout(() => {
      if (!touchOriginRef.current) return;
      touchDragActiveRef.current = true;
      suppressNextClickRef.current = true;
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(15);
        } catch {
          // ignore vibration errors
        }
      }
      setSelectedCardId(cardId);
      setTouchDrag(origin);
    }, 280);
  };

  const handleTileClick = (cardId: number, section: DeckSection) => {
    if (suppressNextClickRef.current) return;
    setSelectedCardId(cardId);
    if ((section === 'main' || section === 'side') && activeBrushCategoryId) {
      toggleCardCategory(cardId, activeBrushCategoryId);
    } else if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setPinnedCardId(pinnedCardId === cardId ? null : cardId);
    } else if (onInspectCard) {
      onInspectCard();
    }
  };

  const handleDragStart = (e: React.DragEvent, section: DeckSection, index: number) => {
    setDragging({ section, index });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ section, index }));
  };

  const handleSlotDrop = (
    e: React.DragEvent,
    targetSection: DeckSection,
    targetIndex: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) return;
    if (dragging.section === targetSection) {
      reorderSlotInSection(targetSection, dragging.index, targetIndex);
    } else {
      moveSlotBetweenSections(dragging.section, dragging.index, targetSection, targetIndex);
    }
    setDragging(null);
    setDropTargetSlot(null);
    setDropTargetZone(null);
  };

  const handleZoneDrop = (e: React.DragEvent, targetSection: DeckSection) => {
    e.preventDefault();
    if (!dragging) return;
    if (dragging.section !== targetSection) {
      moveSlotBetweenSections(dragging.section, dragging.index, targetSection);
    }
    setDragging(null);
    setDropTargetSlot(null);
    setDropTargetZone(null);
  };

  const clearDragState = () => {
    setDragging(null);
    setDropTargetSlot(null);
    setDropTargetZone(null);
  };

  const activeBrushCat = deckA.categories.find((c) => c.id === activeBrushCategoryId);

  return (
    <section className="flex h-full flex-col gap-1.5 overflow-hidden">
      {/* Ultra-Compact Unified Toolbar (1 line on wide desktop, wraps gracefully on smaller screens) */}
      <div className="rounded-xl surface-panel px-2 py-1.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          {/* Banlist + Quick Actions */}
          <div className="flex items-center gap-1.5 min-w-0">
            <select
              aria-label="Banlist do Deck"
              value={deckA.banlist}
              onChange={(e) => setDeckBanlist(deckA.id, e.target.value as BanlistFormat)}
              className="rounded-md border border-white/[0.09] bg-[#0A0B0E] px-1.5 py-0.5 text-[11px] font-semibold text-amber-300 focus:border-amber-500/60 focus:outline-none"
            >
              <option value="tcg">TCG</option>
              <option value="ocg">OCG</option>
              <option value="goat">GOAT</option>
            </select>

            {/* Real-time Banlist & Deck Size Validation Badge */}
            {!validation.valid && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowBanIssues((v) => !v)}
                  title={t.banlistTitle}
                  className="flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/12 px-1.5 py-0.5 text-[10px] font-bold text-rose-300 hover:bg-rose-500/20 transition-colors"
                >
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  <span>
                    {validation.issues.length}{' '}
                    {validation.issues.length === 1 ? t.banlistIssueSingle : t.banlistIssues}
                  </span>
                </button>
                {showBanIssues && (
                  <div className="absolute left-0 top-full mt-1.5 w-72 rounded-xl surface-elevated border-rose-500/35 p-2.5 z-40">
                    <div className="mb-1.5 flex items-center justify-between border-b border-white/[0.08] pb-1">
                      <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-rose-300">
                        {t.banlistTitle} ({deckA.banlist.toUpperCase()})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowBanIssues(false)}
                        className="text-zinc-400 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <ul className="max-h-48 space-y-1 overflow-y-auto text-[11px] text-zinc-200">
                      {validation.issues.map((issue, i) => (
                        <li key={i} className="flex items-center justify-between gap-2 rounded bg-[#0A0B0E] px-2 py-1">
                          <span className="truncate">
                            {issue.kind === 'size'
                              ? `${(issue.section ?? 'main').toUpperCase()} Deck`
                              : issue.cardName}
                          </span>
                          <span className="font-mono-num shrink-0 font-bold text-rose-400">
                            {issue.kind === 'size'
                              ? `${issue.count} / ${issue.limit}`
                              : `${issue.count}x (max ${issue.limit})`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-0.5 border-l border-white/[0.08] pl-1.5">
              <button
                onClick={undo}
                disabled={past.length === 0}
                title="Desfazer (Ctrl+Z)"
                aria-label="Desfazer"
                className="rounded-md p-1.5 sm:p-1 text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100 disabled:opacity-30 transition-colors"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={redo}
                disabled={future.length === 0}
                title="Refazer (Ctrl+Y)"
                aria-label="Refazer"
                className="rounded-md p-1.5 sm:p-1 text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100 disabled:opacity-30 transition-colors"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={sortActiveDeck}
                title="Ordenar cartas (Monstros → Magias → Armadilhas)"
                aria-label="Ordenar cartas"
                className="rounded-md p-1.5 sm:p-1 text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100 transition-colors"
              >
                <ArrowDownAZ className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={shuffleActiveDeck}
                title="Embaralhar visualização"
                aria-label="Embaralhar visualização"
                className="rounded-md p-1.5 sm:p-1 text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100 transition-colors"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>

              {confirmClear ? (
                <div className="flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px]">
                  <span className="text-rose-200 font-semibold">{t.clearPrompt}</span>
                  <button
                    onClick={() => {
                      clearActiveDeck();
                      setConfirmClear(false);
                    }}
                    className="rounded bg-rose-500 px-1 py-0.2 text-[10px] font-bold text-white"
                  >
                    {t.yes}
                  </button>
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="rounded bg-white/[0.08] px-1 py-0.2 text-[10px] text-zinc-300"
                  >
                    {t.no}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmClear(true)}
                  title="Limpar todas as cartas do deck"
                  aria-label="Limpar deck"
                  className="rounded-md p-1.5 sm:p-1 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}

              <HelpTooltipButton
                title={locale === 'en' ? 'Deck Builder Shortcuts' : 'Atalhos do Deck Builder'}
                ariaLabel={locale === 'en' ? 'Help' : 'Ajuda'}
                description={
                  locale === 'en'
                    ? 'Use mouse or keyboard to build and tag decks quickly:'
                    : 'Use o mouse ou teclado para montar e taguear decks rapidamente:'
                }
                bullets={
                  locale === 'en'
                    ? [
                        {
                          label: 'Click card',
                          text: 'Pins it in the side Inspector to edit tags, 1st/2nd scope, and HOPT without losing focus.',
                        },
                        {
                          label: 'Right-click / Shift',
                          text: 'Removes 1 copy from deck (Shift + Right-click sends directly to Side).',
                        },
                        {
                          label: 'Keyboard',
                          text: '/ focuses search · Ctrl+Z / Ctrl+Y undo/redo · Esc clears pin and brush.',
                        },
                      ]
                    : [
                        {
                          label: 'Clique na carta',
                          text: 'Fixa (Pin) no Inspetor lateral para editar tags, 1º/2º e HOPT sem perder o foco.',
                        },
                        {
                          label: 'Clique direito / Shift',
                          text: 'Remove 1 cópia do deck (Shift + Clique direito envia direto ao Side).',
                        },
                        {
                          label: 'Teclado',
                          text: '/ foca a busca · Ctrl+Z / Ctrl+Y desfaz/refaz · Esc solta pin e pincel.',
                        },
                      ]
                }
              />

              <button
                type="button"
                onClick={onOpenSidePlans}
                title={t.sidePlansTooltip}
                aria-label={
                  (deckA.sidePlans?.length ?? 0) > 0
                    ? `${t.sidePlansBtn} (${deckA.sidePlans!.length})`
                    : t.sidePlansBtn
                }
                className="ml-1 flex items-center gap-1 rounded-md border border-sky-400/30 bg-sky-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300 hover:bg-sky-400/20 hover:border-sky-400/45 transition-colors"
              >
                <ArrowLeftRight className="h-3 w-3" />
                <span className="hidden xl:inline">{t.sidePlansBtn}</span>
                {(deckA.sidePlans?.length ?? 0) > 0 && (
                  <span
                    aria-hidden="true"
                    className="font-mono-num rounded bg-sky-400/20 px-1 text-[9px] text-sky-200"
                  >
                    {deckA.sidePlans!.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Inline Category Brush (single horizontal scroll row on mobile) + Manage Categories */}
          <div className="flex w-full sm:w-auto items-center gap-1 min-w-0">
            <div className="no-scrollbar flex flex-1 sm:flex-none flex-nowrap sm:flex-wrap items-center gap-1 overflow-x-auto py-0.5">
              <Paintbrush
                className="h-3 w-3 text-zinc-400 shrink-0"
                aria-label="Pincel de categorias"
              />
              {deckA.categories.map((cat) => {
                const active = activeBrushCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveBrushCategoryId(active ? null : cat.id)}
                    title={`Pincel: ${cat.name}`}
                    className={`flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-all ${
                      active
                        ? 'text-white ring-1 ring-white/25'
                        : 'border-white/[0.08] bg-[#0A0B0E] text-zinc-400 hover:border-white/[0.16] hover:text-zinc-200'
                    }`}
                    style={
                      active
                        ? { borderColor: cat.color, backgroundColor: `${cat.color}2e` }
                        : undefined
                    }
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.name}
                  </button>
                );
              })}

              {activeBrushCat && (
                <button
                  onClick={() => setActiveBrushCategoryId(null)}
                  title="Desativar pincel (Esc)"
                  className="flex shrink-0 items-center gap-0.5 rounded-md border border-white/[0.12] bg-white/[0.06] px-1 py-0.5 text-[10px] font-semibold text-zinc-300 hover:text-white"
                >
                  <X className="h-2.5 w-2.5" />
                  Esc
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={autoTagStaples}
              title="Auto-tag de staples conhecidas (Handtraps, Boardbreakers, Bricks com escopo 1º/2º)"
              className="flex shrink-0 items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-500/50 transition-colors"
            >
              <Sparkles className="h-3 w-3" />
              <span className="hidden xl:inline">Auto-Tag</span>
            </button>

            <button
              type="button"
              onClick={onOpenCategoryManager}
              title={t.manageCategories}
              className="flex shrink-0 items-center gap-1 rounded-md border border-white/[0.10] bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300 hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-300 transition-colors"
            >
              <Settings2 className="h-3 w-3" />
              <span className="hidden xl:inline">{t.categories}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Measured Adaptive Zones Container (Dueling Book left-rail layout — chromeHeight=44 synchronized) */}
      <div
        ref={zonesRef}
        className="flex flex-1 min-h-0 flex-col justify-center gap-1 overflow-y-auto lg:overflow-hidden"
      >
        {/* MAIN DECK */}
        <div
          data-zone-section="main"
          onDragOver={(e) => {
            e.preventDefault();
            setDropTargetZone('main');
          }}
          onDragLeave={() => setDropTargetZone(null)}
          onDrop={(e) => handleZoneDrop(e, 'main')}
          style={
            activeBrushCat && dropTargetZone !== 'main'
              ? {
                  borderColor: `${activeBrushCat.color}80`,
                  boxShadow: `inset 0 0 0 1px ${activeBrushCat.color}30`,
                }
              : undefined
          }
          className={`flex flex-col sm:flex-row items-stretch rounded-xl border bg-[#0E0F14] overflow-hidden transition-colors shrink-0 ${
            dropTargetZone === 'main' &&
            ((dragging && dragging.section !== 'main') ||
              (touchDrag && touchDrag.section !== 'main'))
              ? 'border-amber-400 bg-amber-500/5'
              : 'border-white/[0.09]'
          }`}
        >
          {/* Left Rail (desktop/tablet) / Top Bar (mobile) */}
          <div className="flex sm:flex-col items-center justify-between sm:w-12 shrink-0 border-b sm:border-b-0 sm:border-r border-white/[0.08] bg-[#121318] px-2 py-1 sm:px-1 sm:py-2 select-none">
            <div className="flex sm:flex-col items-center gap-1.5 sm:gap-1">
              <span
                title={`Main Deck: ${stats.mainTotal} cartas`}
                className={`font-mono-num rounded px-1.5 py-0.5 text-xs font-extrabold leading-none ${
                  stats.mainTotal < 40 || stats.mainTotal > 60
                    ? 'bg-rose-500/15 text-rose-300 border border-rose-500/35'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                }`}
              >
                {stats.mainTotal}
              </span>

              <div className="font-mono-num flex sm:flex-col items-center gap-1.5 sm:gap-0.5 text-[10px] font-bold">
                <span
                  title={`Monstros: ${stats.mainMonster}`}
                  className="rounded bg-amber-500/10 px-1 text-amber-300/90"
                >
                  {stats.mainMonster}
                </span>
                <span
                  title={`Magias: ${stats.mainSpell}`}
                  className="rounded bg-emerald-500/10 px-1 text-emerald-300/90"
                >
                  {stats.mainSpell}
                </span>
                <span
                  title={`Armadilhas: ${stats.mainTrap}`}
                  className="rounded bg-pink-500/10 px-1 text-pink-300/90"
                >
                  {stats.mainTrap}
                </span>
              </div>
            </div>

            <span className="text-[10px] font-black uppercase tracking-[0.22em] text-zinc-500 sm:[writing-mode:vertical-rl] sm:rotate-180">
              MAIN
            </span>
          </div>

          {/* Main Deck Grid */}
          <div className="flex-1 flex items-center justify-center p-1">
            {deckA.main.length === 0 ? (
              <div className="w-full rounded-lg border border-dashed border-white/[0.10] py-7 text-center text-xs text-zinc-500">
                {t.emptyMain}
              </div>
            ) : (
              <div
                className="grid gap-[3px] w-full sm:w-auto grid-cols-5 sm:grid-cols-10"
                style={
                  adaptiveGridWidth
                    ? {
                        width: `${adaptiveGridWidth}px`,
                        gridTemplateColumns: 'repeat(10, minmax(0, 1fr))',
                      }
                    : undefined
                }
              >
                {deckA.main.map((cardId, idx) => (
                  <div
                    key={`m-${idx}-${cardId}`}
                    data-slot-section="main"
                    data-slot-index={idx}
                    style={{ WebkitTouchCallout: 'none' }}
                    onTouchStart={(e) => handleSlotTouchStart(e, 'main', idx, cardId)}
                    className={`select-none transition-opacity ${
                      touchDrag?.section === 'main' && touchDrag.index === idx
                        ? 'opacity-35'
                        : ''
                    }`}
                  >
                    <CardArtwork
                      card={cardCache[cardId]}
                      cardId={cardId}
                      banlist={deckA.banlist}
                      categories={deckA.categories}
                      assignedCategoryIds={deckA.cardCategories[cardId] ?? []}
                      selected={selectedCardId === cardId}
                      banViolation={validation.violatingCardIds.has(cardId)}
                      brushActive={Boolean(activeBrushCategoryId)}
                      draggableCard
                      isDropTarget={
                        dropTargetSlot?.section === 'main' && dropTargetSlot.index === idx
                      }
                      onMouseEnter={() => hoverCardId(cardId)}
                      onClick={() => handleTileClick(cardId, 'main')}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (touchDragActiveRef.current || suppressNextClickRef.current) return;
                        removeCardAtIndex('main', idx);
                      }}
                      onDragStart={(e) => handleDragStart(e, 'main', idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDropTargetSlot({ section: 'main', index: idx });
                      }}
                      onDragLeave={() => setDropTargetSlot(null)}
                      onDrop={(e) => handleSlotDrop(e, 'main', idx)}
                      onDragEnd={clearDragState}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* EXTRA DECK */}
        <div
          data-zone-section="extra"
          onDragOver={(e) => {
            e.preventDefault();
            setDropTargetZone('extra');
          }}
          onDragLeave={() => setDropTargetZone(null)}
          onDrop={(e) => handleZoneDrop(e, 'extra')}
          className={`flex flex-col sm:flex-row items-stretch rounded-xl border bg-[#0E0F14] overflow-hidden transition-colors shrink-0 ${
            dropTargetZone === 'extra' &&
            ((dragging && dragging.section !== 'extra') ||
              (touchDrag && touchDrag.section !== 'extra'))
              ? 'border-purple-400 bg-purple-500/5'
              : 'border-white/[0.09]'
          }`}
        >
          <div
            title={`Extra Deck: ${stats.extraTotal}/15 · Fusion ${stats.fusion} · Xyz ${stats.xyz} · Synchro ${stats.synchro} · Link ${stats.link}`}
            className="flex sm:flex-col items-center justify-between sm:justify-center gap-1 sm:w-12 shrink-0 border-b sm:border-b-0 sm:border-r border-white/[0.08] bg-[#121318] px-2 py-1 sm:px-1 select-none"
          >
            <span className="text-[9px] font-black uppercase tracking-wider text-purple-300/90">
              EXTRA
            </span>
            <span className="font-mono-num rounded bg-purple-500/15 border border-purple-400/30 px-1 py-0.5 text-[10px] font-bold leading-none text-purple-200">
              {stats.extraTotal}/15
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center p-1">
            {deckA.extra.length === 0 ? (
              <div className="w-full rounded border border-dashed border-white/[0.10] py-2 text-center text-[10px] text-zinc-500">
                {t.emptyExtra}
              </div>
            ) : (
              <div
                className="grid gap-[3px] w-full sm:w-auto grid-cols-5 sm:grid-cols-[repeat(15,minmax(0,1fr))]"
                style={
                  adaptiveGridWidth
                    ? {
                        width: `${adaptiveGridWidth}px`,
                        gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
                      }
                    : undefined
                }
              >
                {deckA.extra.map((cardId, idx) => (
                  <div
                    key={`e-${idx}-${cardId}`}
                    data-slot-section="extra"
                    data-slot-index={idx}
                    style={{ WebkitTouchCallout: 'none' }}
                    onTouchStart={(e) => handleSlotTouchStart(e, 'extra', idx, cardId)}
                    className={`select-none transition-opacity ${
                      touchDrag?.section === 'extra' && touchDrag.index === idx
                        ? 'opacity-35'
                        : ''
                    }`}
                  >
                    <CardArtwork
                      card={cardCache[cardId]}
                      cardId={cardId}
                      banlist={deckA.banlist}
                      selected={selectedCardId === cardId}
                      banViolation={validation.violatingCardIds.has(cardId)}
                      draggableCard
                      isDropTarget={
                        dropTargetSlot?.section === 'extra' && dropTargetSlot.index === idx
                      }
                      onMouseEnter={() => hoverCardId(cardId)}
                      onClick={() => handleTileClick(cardId, 'extra')}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (touchDragActiveRef.current || suppressNextClickRef.current) return;
                        removeCardAtIndex('extra', idx);
                      }}
                      onDragStart={(e) => handleDragStart(e, 'extra', idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDropTargetSlot({ section: 'extra', index: idx });
                      }}
                      onDragLeave={() => setDropTargetSlot(null)}
                      onDrop={(e) => handleSlotDrop(e, 'extra', idx)}
                      onDragEnd={clearDragState}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* SIDE DECK */}
        <div
          data-zone-section="side"
          onDragOver={(e) => {
            e.preventDefault();
            setDropTargetZone('side');
          }}
          onDragLeave={() => setDropTargetZone(null)}
          onDrop={(e) => handleZoneDrop(e, 'side')}
          style={
            activeBrushCat && dropTargetZone !== 'side'
              ? {
                  borderColor: `${activeBrushCat.color}80`,
                  boxShadow: `inset 0 0 0 1px ${activeBrushCat.color}30`,
                }
              : undefined
          }
          className={`flex flex-col sm:flex-row items-stretch rounded-xl border bg-[#0E0F14] overflow-hidden transition-colors shrink-0 ${
            dropTargetZone === 'side' &&
            ((dragging && dragging.section !== 'side') ||
              (touchDrag && touchDrag.section !== 'side'))
              ? 'border-sky-400 bg-sky-500/5'
              : 'border-white/[0.09]'
          }`}
        >
          <div
            title={`Side Deck: ${stats.sideTotal}/15 · Monster ${stats.sideMonster} · Spell ${stats.sideSpell} · Trap ${stats.sideTrap}`}
            className="flex sm:flex-col items-center justify-between sm:justify-center gap-1 sm:w-12 shrink-0 border-b sm:border-b-0 sm:border-r border-white/[0.08] bg-[#121318] px-2 py-1 sm:px-1 select-none"
          >
            <span className="text-[9px] font-black uppercase tracking-wider text-sky-300/90">
              SIDE
            </span>
            <span className="font-mono-num rounded bg-sky-400/15 border border-sky-400/30 px-1 py-0.5 text-[10px] font-bold leading-none text-sky-200">
              {stats.sideTotal}/15
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center p-1">
            {deckA.side.length === 0 ? (
              <div className="w-full rounded border border-dashed border-white/[0.10] py-2 text-center text-[10px] text-zinc-500">
                {t.emptySide}
              </div>
            ) : (
              <div
                className="grid gap-[3px] w-full sm:w-auto grid-cols-5 sm:grid-cols-[repeat(15,minmax(0,1fr))]"
                style={
                  adaptiveGridWidth
                    ? {
                        width: `${adaptiveGridWidth}px`,
                        gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
                      }
                    : undefined
                }
              >
                {deckA.side.map((cardId, idx) => (
                  <div
                    key={`s-${idx}-${cardId}`}
                    data-slot-section="side"
                    data-slot-index={idx}
                    style={{ WebkitTouchCallout: 'none' }}
                    onTouchStart={(e) => handleSlotTouchStart(e, 'side', idx, cardId)}
                    className={`select-none transition-opacity ${
                      touchDrag?.section === 'side' && touchDrag.index === idx
                        ? 'opacity-35'
                        : ''
                    }`}
                  >
                    <CardArtwork
                      card={cardCache[cardId]}
                      cardId={cardId}
                      banlist={deckA.banlist}
                      categories={deckA.categories}
                      assignedCategoryIds={deckA.cardCategories[cardId] ?? []}
                      selected={selectedCardId === cardId}
                      brushActive={Boolean(activeBrushCategoryId)}
                      banViolation={validation.violatingCardIds.has(cardId)}
                      draggableCard
                      isDropTarget={
                        dropTargetSlot?.section === 'side' && dropTargetSlot.index === idx
                      }
                      onMouseEnter={() => hoverCardId(cardId)}
                      onClick={() => handleTileClick(cardId, 'side')}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (touchDragActiveRef.current || suppressNextClickRef.current) return;
                        removeCardAtIndex('side', idx);
                      }}
                      onDragStart={(e) => handleDragStart(e, 'side', idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDropTargetSlot({ section: 'side', index: idx });
                      }}
                      onDragLeave={() => setDropTargetSlot(null)}
                      onDrop={(e) => handleSlotDrop(e, 'side', idx)}
                      onDragEnd={clearDragState}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Touch Drag Ghost */}
      {touchDrag && (
        <div
          className="pointer-events-none fixed z-50 w-16 -translate-x-1/2 -translate-y-1/2 scale-105 opacity-95 drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)] ring-2 ring-amber-400 rounded overflow-hidden"
          style={{ left: touchDrag.x, top: touchDrag.y }}
        >
          <CardArtwork
            card={cardCache[touchDrag.cardId]}
            cardId={touchDrag.cardId}
            showTooltipName={false}
          />
        </div>
      )}
    </section>
  );
};
