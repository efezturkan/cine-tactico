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
 * Criterion / MUBI / NYT Games editorial print language 35mm ticket PNG (`9:16` Story or `1:1` Square).
 * Zero self-explanatory fluff text, zero URL on canvas, zero glowing gradients or cartoon X boxes.
 */
export async function renderDailyTicketCard(opts: DailyCardRenderOptions): Promise<RenderedDailyCard> {
  const width = 1080;
  const isStory = opts.aspect === "story";
  const height = isStory ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const INK = "#0B0C10";
  const PAPER = "#F2ECE0";
  const OCHRE = "#D49B2A";
  const VERMILION = "#D93829";
  const COBALT = "#2E6F95";

  // 1. Flat matte outer canvas (no muddy gradient)
  ctx.fillStyle = "#090A0D";
  ctx.fillRect(0, 0, width, height);

  // 2. Centered vertical Archival Paper physical cinema ticket (sharp 4px corners)
  const cardX = isStory ? 116 : 124;
  const cardW = width - cardX * 2;
  const cardY = isStory ? 240 : 76;
  const cardH = height - cardY * 2;

  ctx.fillStyle = PAPER;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 4);
  ctx.fill();

  // Inner sharp hairline frame border (6px inset)
  ctx.strokeStyle = "rgba(11, 12, 16, 0.14)";
  ctx.lineWidth = 2;
  ctx.strokeRect(cardX + 10, cardY + 10, cardW - 20, cardH - 20);

  const padX = isStory ? 64 : 64;
  const innerLeft = cardX + padX;
  const innerRight = cardX + cardW - padX;
  const innerW = innerRight - innerLeft;

  // 3. Top Strip (`CROSS·CUT` left | `NO. 31` right) + 1px hairline divider
  const topY = cardY + (isStory ? 92 : 66);
  ctx.fillStyle = INK;
  ctx.font = `700 ${isStory ? 28 : 24}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText("CROSS·CUT", innerLeft, topY);

  ctx.textAlign = "right";
  ctx.fillText(`NO. ${opts.edition}`, innerRight, topY);

  const ruleY = topY + (isStory ? 34 : 24);
  ctx.strokeStyle = "rgba(11, 12, 16, 0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerLeft, ruleY);
  ctx.lineTo(innerRight, ruleY);
  ctx.stroke();

  // 4. Physical tear perforation + left/right semicircle notches
  const notchY = cardY + cardH * (isStory ? 0.775 : 0.77);
  ctx.fillStyle = "#090A0D";
  ctx.beginPath();
  ctx.arc(cardX, notchY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, notchY, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.setLineDash([12, 12]);
  ctx.strokeStyle = "rgba(11, 12, 16, 0.24)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 38, notchY);
  ctx.lineTo(cardX + cardW - 38, notchY);
  ctx.stroke();
  ctx.restore();

  // 5. Architectural 3x3 Cinema Frame Grid (centered cleanly between ruleY and notchY)
  const zoneTop = ruleY + (isStory ? 64 : 28);
  const zoneBot = notchY - (isStory ? 64 : 28);
  const availH = Math.max(240, zoneBot - zoneTop);
  const gridMax = Math.min(innerW, availH);
  const gap = isStory ? 20 : 14;
  const tile = Math.floor((gridMax - gap * 2) / 3);
  const gridSize = tile * 3 + gap * 2;
  const gx = cardX + (cardW - gridSize) / 2;
  const gy = zoneTop + (availH - gridSize) / 2;

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const cell = opts.cells[idx] ?? null;
      const tx = gx + c * (tile + gap);
      const ty = gy + r * (tile + gap);
      const isMine = Boolean(cell && !cell.isLockedNeutral && cell.answeredBy === "X");
      const isTheirs = Boolean(cell && !cell.isLockedNeutral && cell.answeredBy === "O");

      if (isMine) {
        // Ink Black square with sharp 4px corners + Projector Ochre viewfinder brackets & center crosshair
        ctx.fillStyle = INK;
        drawRoundedRect(ctx, tx, ty, tile, tile, 4);
        ctx.fill();

        const bInset = Math.round(tile * 0.14);
        const bLen = Math.round(tile * 0.16);
        ctx.strokeStyle = OCHRE;
        ctx.lineWidth = Math.max(3, Math.round(tile * 0.032));
        ctx.lineCap = "square";

        // 4 crisp corner viewfinder ticks
        ctx.beginPath();
        // TL
        ctx.moveTo(tx + bInset, ty + bInset + bLen);
        ctx.lineTo(tx + bInset, ty + bInset);
        ctx.lineTo(tx + bInset + bLen, ty + bInset);
        // TR
        ctx.moveTo(tx + tile - bInset - bLen, ty + bInset);
        ctx.lineTo(tx + tile - bInset, ty + bInset);
        ctx.lineTo(tx + tile - bInset, ty + bInset + bLen);
        // BL
        ctx.moveTo(tx + bInset, ty + tile - bInset - bLen);
        ctx.lineTo(tx + bInset, ty + tile - bInset);
        ctx.lineTo(tx + bInset + bLen, ty + tile - bInset);
        // BR
        ctx.moveTo(tx + tile - bInset - bLen, ty + tile - bInset);
        ctx.lineTo(tx + tile - bInset, ty + tile - bInset);
        ctx.lineTo(tx + tile - bInset, ty + tile - bInset - bLen);
        ctx.stroke();

        // Crisp centered ochre frame mark
        const dotSize = Math.max(12, Math.round(tile * 0.14));
        ctx.fillStyle = OCHRE;
        ctx.fillRect(
          tx + (tile - dotSize) / 2,
          ty + (tile - dotSize) / 2,
          dotSize,
          dotSize
        );
      } else if (isTheirs) {
        ctx.fillStyle = COBALT;
        drawRoundedRect(ctx, tx, ty, tile, tile, 4);
        ctx.fill();
      } else {
        // Empty frame: hairline ink outline + tiny centered '+'
        ctx.strokeStyle = "rgba(11, 12, 16, 0.22)";
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, tx, ty, tile, tile, 4);
        ctx.stroke();

        const cross = Math.round(tile * 0.09);
        const mcx = tx + tile / 2;
        const mcy = ty + tile / 2;
        ctx.strokeStyle = "rgba(11, 12, 16, 0.25)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mcx - cross, mcy);
        ctx.lineTo(mcx + cross, mcy);
        ctx.moveTo(mcx, mcy - cross);
        ctx.lineTo(mcx, mcy + cross);
        ctx.stroke();
      }
    }
  }

  // 6. Bottom Tear Stub (below perforation): Left giant Newsreader/Georgia score | Right mono streak with vermilion mark
  const stubCenterY = notchY + (cardY + cardH - notchY) / 2;
  const isEn = opts.locale === "en";

  ctx.fillStyle = INK;
  ctx.font = `700 ${isStory ? 116 : 80}px "Newsreader", Georgia, "Times New Roman", serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(`${opts.mine}/9`, innerLeft, stubCenterY + (isStory ? 4 : 2));

  const streakText = isEn ? `${opts.streak} DAY STREAK` : `${opts.streak} GÜN SERİ`;
  ctx.font = `700 ${isStory ? 26 : 22}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
  const textW = ctx.measureText(streakText).width;
  const dotR = isStory ? 6 : 5;
  const dotX = innerRight - textW - dotR * 3.2;

  ctx.fillStyle = VERMILION;
  ctx.beginPath();
  ctx.arc(dotX, stubCenterY, dotR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.textAlign = "right";
  ctx.fillText(streakText, innerRight, stubCenterY + 1);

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
