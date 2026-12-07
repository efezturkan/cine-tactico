import type { CellAnswer } from "@/core";

export type DailyCardAspect = "story" | "square";

export interface DailyCardRenderOptions {
  aspect: DailyCardAspect;
  edition: string;
  headline: string;
  mine: number;
  streak: number;
  cells: readonly (CellAnswer | null)[];
  shareUrl: string;
  locale: "tr" | "en";
}

export interface RenderedDailyCard {
  blob: Blob;
  base64: string;
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Spoiler içermeyen 35mm sinema bileti PNG kartı üretir (9:16 Story 1080×1920 veya 1:1 Kare 1080×1080).
 * Hiçbir film/oyuncu adını ifşa etmez; saf Canvas API ile çevrimdışı çalışır.
 */
export async function renderDailyTicketCard(opts: DailyCardRenderOptions): Promise<RenderedDailyCard> {
  const width = 1080;
  const height = opts.aspect === "story" ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  // Sade kart: düz siyah zemin, tek vurgu rengi, ızgara kahraman. Süs, ışın, bilet çentiği yok.
  const SANS = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif";
  const isStory = opts.aspect === "story";
  const isEn = opts.locale === "en";
  const cx = width / 2;
  const margin = 96;
  const maxTextW = width - margin * 2;

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);

  const tile = isStory ? 280 : 200;
  const gap = isStory ? 24 : 16;
  const gridSize = tile * 3 + gap * 2;
  const headBlock = isStory ? 210 : 150;
  const scoreBlock = isStory ? 260 : 0;
  const footBlock = isStory ? 90 : 70;
  const total = headBlock + gridSize + scoreBlock + footBlock;
  const top = Math.round((height - total) / 2);

  // 1. Başlık: küçük etiket + manşet (sol hizalı, ızgarayla aynı kenar)
  ctx.textAlign = "left";
  ctx.fillStyle = "#98989D";
  ctx.font = `600 ${isStory ? 30 : 26}px ${SANS}`;
  ctx.fillText(`Crosscut  ·  ${isEn ? "Daily Reel" : "Günün Kadrajı"} No.${opts.edition}`, margin, top + 30, maxTextW);
  ctx.fillStyle = "#F5F5F7";
  ctx.font = `700 ${isStory ? 64 : 52}px ${SANS}`;
  ctx.fillText(opts.headline, margin, top + (isStory ? 118 : 96), maxTextW);

  // 2. 3x3 ızgara: düz renkler, spoiler yok
  const gx = margin;
  const gy = top + headBlock;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const cell = opts.cells[r * 3 + c] ?? null;
      const owned = cell && !cell.isLockedNeutral ? cell.answeredBy : null;
      ctx.fillStyle = owned === "X" ? "#FF9F0A" : owned === "O" ? "#38BDF8" : "#1C1C1E";
      drawRoundedRect(ctx, gx + c * (tile + gap), gy + r * (tile + gap), tile, tile, Math.round(tile * 0.14));
      ctx.fill();
    }
  }

  // 3. Skor: büyük rakam + sakin açıklama (hikâyede altta, karede sağ sütunda)
  const frames = isEn ? "frames" : "kare";
  const streak = `${isEn ? "streak" : "seri"} ${opts.streak}`;
  if (isStory) {
    const baseline = gy + gridSize + 190;
    ctx.fillStyle = "#F5F5F7";
    ctx.font = `700 150px ${SANS}`;
    ctx.fillText(`${opts.mine}/9`, margin, baseline, maxTextW);
    ctx.fillStyle = "#98989D";
    ctx.font = `600 34px ${SANS}`;
    ctx.textAlign = "right";
    ctx.fillText(`${frames}  ·  ${streak}`, width - margin, baseline, maxTextW / 2);
  } else {
    const colX = gx + gridSize + 48;
    const midY = gy + gridSize / 2;
    ctx.fillStyle = "#F5F5F7";
    ctx.font = `700 100px ${SANS}`;
    ctx.fillText(`${opts.mine}/9`, colX, midY, width - margin - colX);
    ctx.fillStyle = "#98989D";
    ctx.font = `600 28px ${SANS}`;
    ctx.fillText(frames, colX, midY + 44, width - margin - colX);
    ctx.fillText(streak, colX, midY + 84, width - margin - colX);
  }

  // 4. Alt bilgi: yalnızca bağlantı
  ctx.textAlign = "left";
  ctx.fillStyle = "#98989D";
  ctx.font = `600 ${isStory ? 28 : 24}px ${SANS}`;
  ctx.fillText(opts.shareUrl.replace(/^https?:\/\//, ""), margin, gy + gridSize + scoreBlock + (isStory ? 60 : 56), maxTextW);

  const dataUrl = canvas.toDataURL("image/png");
  const base64 = dataUrl.split(",")[1] || "";
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG blob failed"))), "image/png");
  });
  return {
    blob,
    base64,
    dataUrl,
    filename: `crosscut-daily-${opts.edition}-${opts.aspect}.png`,
    width,
    height,
  };
}
