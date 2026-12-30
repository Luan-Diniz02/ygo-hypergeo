import { DeckList, SidePlan, applySidePlanToDeck, deckToCardEntries, getCategoryPolarity } from '../types/ygo';
import { calculateCombinedScenario, calculateSingleCategory } from './hypergeometric';
import { getCategoryEffectiveCount, getEffectiveDeckSize } from './deckMetrics';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Generates a clean 1200x630 Obsidian Tactical Studio summary PNG card
 * ready to share on Discord, X/Twitter, or team chats.
 */
export function exportDeckSummaryPng(
  baseDeck: DeckList,
  activeSidePlan: SidePlan | null,
  locale: 'pt' | 'en'
): void {
  const deck = activeSidePlan ? applySidePlanToDeck(baseDeck, activeSidePlan) : baseDeck;
  const isEn = locale === 'en';

  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background (Obsidian #09090B)
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, W, H);

  // Subtle top glow
  const glow = ctx.createRadialGradient(260, 40, 20, 260, 40, 520);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.12)');
  glow.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outer card frame
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 20);
  ctx.fillStyle = '#121318';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brand header
  ctx.fillStyle = '#F59E0B';
  ctx.font = '800 18px Inter, system-ui, sans-serif';
  ctx.fillText('YGO', 64, 78);
  ctx.fillStyle = '#F4F4F5';
  ctx.font = '700 18px Inter, system-ui, sans-serif';
  ctx.fillText('HyperGeo Studio', 110, 78);

  ctx.fillStyle = '#71717A';
  ctx.font = '600 14px Inter, system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('ygo-hypergeo.vercel.app', W - 64, 78);
  ctx.textAlign = 'left';

  // Deck Title + Meta pill
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 36px Inter, system-ui, sans-serif';
  const titleText = activeSidePlan ? `${baseDeck.name} · ${activeSidePlan.name}` : baseDeck.name;
  ctx.fillText(titleText.slice(0, 42), 64, 134);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  const metaLine = `${deck.banlist.toUpperCase()}  ·  Main ${deck.main.length}  ·  Extra ${deck.extra.length}  ·  Side ${deck.side.length}`;
  ctx.fillText(metaLine, 64, 166);

  // Divider
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.moveTo(64, 190);
  ctx.lineTo(W - 64, 190);
  ctx.stroke();

  // Column headers: Going 1st (5) vs Going 2nd (6)
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  ctx.fillText(isEn ? 'CATEGORY' : 'CATEGORIA', 64, 224);

  ctx.fillStyle = '#FBBF24';
  ctx.fillText(isEn ? 'GOING 1ST' : 'INDO 1º', 420, 224);

  ctx.fillStyle = '#38BDF8';
  ctx.fillText(isEn ? 'GOING 2ND' : 'INDO 2º', 780, 224);

  const size1 = getEffectiveDeckSize(deck, 'first');
  const size2 = getEffectiveDeckSize(deck, 'second');
  // Category rows (up to 6)
  const visibleCats = deck.categories.slice(0, 6);
  let y = 260;
  for (const cat of visibleCats) {
    const k1 = getCategoryEffectiveCount(deck, cat, 'first');
    const k2 = getCategoryEffectiveCount(deck, cat, 'second');
    const p1 = calculateSingleCategory(size1, k1, 5, cat.target).atLeastTarget * 100;
    const p2 = calculateSingleCategory(size2, k2, 6, cat.target).atLeastTarget * 100;
    const isBrick = getCategoryPolarity(cat) === 'negative';

    // Dot + Name
    ctx.beginPath();
    ctx.arc(72, y - 5, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = cat.color;
    ctx.fill();

    ctx.fillStyle = '#F4F4F5';
    ctx.font = '700 17px Inter, system-ui, sans-serif';
    ctx.fillText(cat.name.slice(0, 22), 88, y);

    ctx.fillStyle = '#71717A';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(`≥${cat.target}${isBrick ? ' ↓' : ''}`, 310, y);

    // Going 1st bar + %
    drawRoundedRect(ctx, 420, y - 13, 210, 12, 6);
    ctx.fillStyle = '#1E2028';
    ctx.fill();
    drawRoundedRect(ctx, 420, y - 13, Math.max(4, (210 * Math.min(100, p1)) / 100), 12, 6);
    ctx.fillStyle = isBrick ? '#A855F7' : '#F59E0B';
    ctx.fill();

    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.fillText(`${p1.toFixed(1)}%`, 645, y);

    // Going 2nd bar + %
    drawRoundedRect(ctx, 780, y - 13, 210, 12, 6);
    ctx.fillStyle = '#1E2028';
    ctx.fill();
    drawRoundedRect(ctx, 780, y - 13, Math.max(4, (210 * Math.min(100, p2)) / 100), 12, 6);
    ctx.fillStyle = isBrick ? '#A855F7' : '#38BDF8';
    ctx.fill();

    ctx.fillStyle = '#BAE6FD';
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.fillText(`${p2.toFixed(1)}%`, 1005, y);

    y += 46;
  }

  // Bottom strip: Top Combined Scenarios (up to 3)
  if (deck.scenarios.length > 0) {
    const stripY = H - 118;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(64, stripY - 14);
    ctx.lineTo(W - 64, stripY - 14);
    ctx.stroke();

    const entries1 = deckToCardEntries(deck, 'first');
    const entries2 = deckToCardEntries(deck, 'second');
    const topScenarios = deck.scenarios.slice(0, 3);
    const cardW = (W - 128 - (topScenarios.length - 1) * 16) / topScenarios.length;

    topScenarios.forEach((sc, idx) => {
      const cx = 64 + idx * (cardW + 16);
      const r1 = calculateCombinedScenario(entries1, 5, sc).probability * 100;
      const r2 = calculateCombinedScenario(entries2, 6, sc).probability * 100;

      drawRoundedRect(ctx, cx, stripY, cardW, 64, 12);
      ctx.fillStyle = '#0A0B0E';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.stroke();

      ctx.fillStyle = '#E4E4E7';
      ctx.font = '700 14px Inter, system-ui, sans-serif';
      ctx.fillText(sc.name.slice(0, 28), cx + 14, stripY + 24);

      ctx.fillStyle = '#FBBF24';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(`${isEn ? '1st' : '1º'} ${r1.toFixed(1)}%`, cx + 14, stripY + 48);

      ctx.fillStyle = '#38BDF8';
      ctx.fillText(`${isEn ? '2nd' : '2º'} ${r2.toFixed(1)}%`, cx + 120, stripY + 48);
    });
  }

  const safeSlug = baseDeck.name.replace(/[^a-z0-9-_]/gi, '_').replace(/^_+|_+$/g, '') || 'deck';
  const link = document.createElement('a');
  link.download = `${safeSlug}-hypergeo.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
