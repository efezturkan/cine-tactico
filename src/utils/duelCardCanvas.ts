import type { CellAnswer } from "@/core";
import type { DailyCardAspect, RenderedDailyCard } from "./dailyCardCanvas";
import { duelOutcomeLabel } from "./dailyShare";

export interface DuelCardRenderOptions {
  aspect: DailyCardAspect;
  cells: readonly (CellAnswer | null)[];
  winner: "X" | "O" | "DRAW" | null;
  boardTitle: string;
  opponentName?: string;
  shareUrl: string;
  locale: "tr" | "en";
}

/**
 * Düello sonuç kartı (PNG). Günlük kartla aynı sade dil: düz siyah zemin, tek vurgu, ızgara kahraman.
 * Film ve oyuncu adı yok; yalnız tahta başlığı, skor, sonuç cümlesi ve bağlantı. Çevrimdışı çalışır.
 */
export async function renderDuelCard(opts: DuelCardRenderOptions): Promise<RenderedDailyCard> {
  const width = 1080;
  const height = opts.aspect === "story" ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const SANS = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif";
  const isStory = opts.aspect === "story";
  const isEn = opts.locale === "en";
  const margin = 96;
  const maxTextW = width - margin * 2;

  let mine = 0;
  let theirs = 0;
  opts.cells.forEach((c) => {
    if (c && !c.isLockedNeutral) {
      if (c.answeredBy === "X") mine++;
      else if (c.answeredBy === "O") theirs++;
    }
  });

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);

  const tile = isStory ? 280 : 200;
  const gap = isStory ? 24 : 16;
  const gridSize = tile * 3 + gap * 2;
  const headBlock = isStory ? 210 : 150;
  const scoreBlock = isStory ? 260 : 0;
  const footBlock = isStory ? 90 : 70;
  const top = Math.round((height - (headBlock + gridSize + scoreBlock + footBlock)) / 2);

  ctx.textAlign = "left";
  ctx.fillStyle = "#98989D";
  ctx.font = `600 ${isStory ? 30 : 26}px ${SANS}`;
  ctx.fillText(`Crosscut  ·  ${opts.boardTitle}`, margin, top + 30, maxTextW);
  ctx.fillStyle = "#F5F5F7";
  ctx.font = `700 ${isStory ? 64 : 52}px ${SANS}`;
  ctx.fillText(duelOutcomeLabel(opts.winner, isEn), margin, top + (isStory ? 118 : 96), maxTextW);

  const gx = margin;
  const gy = top + headBlock;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const cell = opts.cells[r * 3 + c] ?? null;
      const owned = cell && !cell.isLockedNeutral ? cell.answeredBy : null;
      ctx.fillStyle = owned === "X" ? "#FF9F0A" : owned === "O" ? "#38BDF8" : "#1C1C1E";
      ctx.beginPath();
      ctx.roundRect(gx + c * (tile + gap), gy + r * (tile + gap), tile, tile, Math.round(tile * 0.14));
      ctx.fill();
    }
  }

  const score = `${mine}–${theirs}`;
  const vs = opts.opponentName ? `vs ${opts.opponentName}` : "";
  if (isStory) {
    const baseline = gy + gridSize + 190;
    ctx.fillStyle = "#F5F5F7";
    ctx.font = `700 150px ${SANS}`;
    ctx.fillText(score, margin, baseline, maxTextW);
    if (vs) {
      ctx.fillStyle = "#98989D";
      ctx.font = `600 34px ${SANS}`;
      ctx.textAlign = "right";
      ctx.fillText(vs, width - margin, baseline, maxTextW / 2);
    }
  } else {
    const colX = gx + gridSize + 48;
    const midY = gy + gridSize / 2;
    ctx.fillStyle = "#F5F5F7";
    ctx.font = `700 100px ${SANS}`;
    ctx.fillText(score, colX, midY, width - margin - colX);
    if (vs) {
      ctx.fillStyle = "#98989D";
      ctx.font = `600 28px ${SANS}`;
      ctx.fillText(vs, colX, midY + 44, width - margin - colX);
    }
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#98989D";
  ctx.font = `600 ${isStory ? 28 : 24}px ${SANS}`;
  ctx.fillText(opts.shareUrl.replace(/^https?:\/\//, ""), margin, gy + gridSize + scoreBlock + (isStory ? 60 : 56), maxTextW);

  const dataUrl = canvas.toDataURL("image/png");
  const base64 = dataUrl.split(",")[1] || "";
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG blob failed"))), "image/png");
  });
  return { blob, base64, dataUrl, filename: `crosscut-duel-${opts.aspect}.png`, width, height };
}
