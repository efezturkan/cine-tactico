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

  // 1. Zemin + sıcak projektör konisi
  ctx.fillStyle = "#0B0D12";
  ctx.fillRect(0, 0, width, height);
  const beam = ctx.createRadialGradient(width / 2, 0, 40, width / 2, 0, height * 0.65);
  beam.addColorStop(0, "rgba(217, 164, 65, 0.22)");
  beam.addColorStop(0.55, "rgba(38, 48, 70, 0.28)");
  beam.addColorStop(1, "rgba(11, 13, 18, 0)");
  ctx.fillStyle = beam;
  ctx.fillRect(0, 0, width, height);

  // 2. Sağ ve sol 35mm film şeridi delikleri
  ctx.fillStyle = "#07090D";
  ctx.fillRect(0, 0, 44, height);
  ctx.fillRect(width - 44, 0, 44, height);
  ctx.fillStyle = "#1E2433";
  for (let py = 36; py < height - 36; py += 76) {
    drawRoundedRect(ctx, 12, py, 20, 38, 5);
    ctx.fill();
    drawRoundedRect(ctx, width - 32, py, 20, 38, 5);
    ctx.fill();
  }

  // 3. Orta Bilet Kartı (perforasyon çentikli)
  const isStory = opts.aspect === "story";
  const cardX = 96;
  const cardW = width - 192;
  const cardY = isStory ? 180 : 72;
  const cardH = height - cardY * 2;

  ctx.fillStyle = "#14171D";
  ctx.strokeStyle = "rgba(217, 164, 65, 0.35)";
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.fill();
  ctx.stroke();

  // Sol & sağ bilet çentikleri
  const notchY = cardY + cardH * (isStory ? 0.74 : 0.78);
  ctx.fillStyle = "#0B0D12";
  ctx.beginPath();
  ctx.arc(cardX, notchY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, notchY, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.setLineDash([12, 12]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, notchY);
  ctx.lineTo(cardX + cardW - 36, notchY);
  ctx.stroke();
  ctx.restore();

  const isEn = opts.locale === "en";
  const cx = width / 2;
  const maxTextW = cardW - 80;
  let y = cardY + (isStory ? 116 : 64);

  // 4. Bilet rozeti + CROSS·CUT başlık
  ctx.fillStyle = "#D9A441";
  ctx.font = `700 ${isStory ? 24 : 22}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = "center";
  ctx.fillText(
    `${isEn ? "DAILY REEL" : "GÜNÜN KADRAJI"} · NO.${opts.edition}`,
    cx,
    y,
    maxTextW
  );

  y += isStory ? 78 : 56;
  ctx.fillStyle = "#F1EEE7";
  ctx.font = `700 ${isStory ? 62 : 54}px Georgia, 'Times New Roman', serif`;
  ctx.fillText("CROSS · CUT", cx, y, maxTextW);

  y += isStory ? 66 : 48;
  ctx.fillStyle = "#D9A441";
  ctx.font = `700 ${isStory ? 42 : 34}px Georgia, 'Times New Roman', serif`;
  ctx.fillText(opts.headline, cx, y, maxTextW);

  // 5. 3x3 Spoiler-free ızgara
  const tile = isStory ? 172 : 108;
  const gap = isStory ? 22 : 14;
  const gridSize = tile * 3 + gap * 2;
  const gx = cx - gridSize / 2;
  const gy = y + (isStory ? 88 : 38);

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const cell = opts.cells[idx] ?? null;
      const tx = gx + c * (tile + gap);
      const ty = gy + r * (tile + gap);
      const isMine = Boolean(cell && !cell.isLockedNeutral && cell.answeredBy === "X");
      const isTheirs = Boolean(cell && !cell.isLockedNeutral && cell.answeredBy === "O");

      if (isMine) {
        const g = ctx.createLinearGradient(tx, ty, tx, ty + tile);
        g.addColorStop(0, "#F7D074");
        g.addColorStop(1, "#C99028");
        ctx.fillStyle = g;
        ctx.strokeStyle = "rgba(255, 240, 190, 0.6)";
      } else if (isTheirs) {
        ctx.fillStyle = "#4FA3C7";
        ctx.strokeStyle = "rgba(180, 235, 255, 0.5)";
      } else {
        ctx.fillStyle = "#191E2A";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      }
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, tx, ty, tile, tile, Math.round(tile * 0.16));
      ctx.fill();
      ctx.stroke();

      if (isMine) {
        const pad = tile * 0.3;
        ctx.strokeStyle = "#10141E";
        ctx.lineWidth = Math.max(8, tile * 0.11);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx + pad, ty + pad);
        ctx.lineTo(tx + tile - pad, ty + tile - pad);
        ctx.moveTo(tx + tile - pad, ty + pad);
        ctx.lineTo(tx + pad, ty + tile - pad);
        ctx.stroke();
      }
    }
  }

  // 6. Skor & Seri satırı (ızgara altı ile çentik çizgisi arasında ortalı)
  const gridBottom = gy + gridSize;
  const scoreY = Math.round((gridBottom + notchY) / 2) + 12;
  ctx.fillStyle = "#E8E6E1";
  ctx.font = `700 ${isStory ? 40 : 34}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(
    `${opts.mine}/9 ${isEn ? "FRAMES" : "KARE"}   ·   ${isEn ? "STREAK" : "SERİ"} ${opts.streak}`,
    cx,
    scoreY,
    maxTextW
  );

  // 7. Alt bilgi & kanonik bağlantı
  const footY = notchY + (isStory ? 118 : 66);
  ctx.fillStyle = "#8A8F9A";
  ctx.font = `600 ${isStory ? 24 : 22}px -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.fillText(
    isEn ? "Spoiler-free 35mm cinema reel" : "Spoiler içermeyen 35mm sinema bileti",
    cx,
    footY,
    maxTextW
  );
  ctx.fillStyle = "#D9A441";
  ctx.font = `700 ${isStory ? 22 : 20}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(opts.shareUrl.replace(/^https?:\/\//, ""), cx, footY + (isStory ? 46 : 40), maxTextW);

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
