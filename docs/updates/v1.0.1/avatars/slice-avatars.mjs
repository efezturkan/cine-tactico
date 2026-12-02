#!/usr/bin/env node
/**
 * Crosscut v1.0.1 — 12'li Sinema Karakter Avatar Dilimleyici (Piksel-Temiz Kenardan Kenara)
 *
 * `masters/sheet-1-approved.jpg` ve `masters/sheet-2-approved.jpg` kaynak paftalarındaki
 * siyah ızgara boşluklarını (gutter) her hücrenin 4 kenarından otomatik algılayıp kırparak
 * sıfır siyah çerçeveli, %100 kenardan kenara (full-bleed) 256×256 WebP dosyaları üretir.
 */

import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../../..");
const SHEET_1 = path.join(__dirname, "masters/sheet-1-approved.jpg");
const SHEET_2 = path.join(__dirname, "masters/sheet-2-approved.jpg");
const PUBLIC_AVATARS = path.join(ROOT, "public/avatars");
const PREVIEW_OUT = path.join(__dirname, "previews/12-avatars-sheet.jpg");

export const AVATAR_MANIFEST = [
  { id: "avatar_director",  sheet: 2, col: 1, row: 1, labelTr: "Klaketçi",   labelEn: "Archivist",     bot: "ScorseseAilesi",    bg: "#4A2B21" },
  { id: "avatar_actor",     sheet: 2, col: 0, row: 1, labelTr: "Jüri",       labelEn: "Juror",         bot: "BesYildizEfsanesi", bg: "#5B2C3C" },
  { id: "avatar_lens",      sheet: 1, col: 2, row: 1, labelTr: "Auteur",     labelEn: "Auteur",        bot: "KubrickBakisli",    bg: "#282038" },
  { id: "avatar_scifi",     sheet: 1, col: 0, row: 1, labelTr: "Seyyah",     labelEn: "Wanderer",      bot: "DuneSeyyahi",       bg: "#7E3D24" },
  { id: "avatar_noir",      sheet: 1, col: 2, row: 0, labelTr: "Dedektif",   labelEn: "Detective",     bot: "FincherDedektif",   bg: "#1C3B43" },
  { id: "avatar_popcorn",   sheet: 1, col: 0, row: 0, labelTr: "Biletçi",    labelEn: "Usher",         bot: "PatlamisMisirci",   bg: "#8F6328" },
  { id: "avatar_camera",    sheet: 2, col: 2, row: 1, labelTr: "Makinist",   labelEn: "Projectionist", bot: "(Oyuncu Özel)",     bg: "#203245" },
  { id: "avatar_oscar",     sheet: 2, col: 2, row: 0, labelTr: "Tahminci",   labelEn: "Pundit",        bot: "AltinMakaraAvcisi", bg: "#6A5129" },
  { id: "avatar_ticket",    sheet: 2, col: 0, row: 0, labelTr: "Gezgin",     labelEn: "Regular",       bot: "SeansGezgini",      bg: "#284637" },
  { id: "avatar_3dglasses", sheet: 1, col: 1, row: 0, labelTr: "Matineci",   labelEn: "Matinee",       bot: "PopcornCanavari",   bg: "#5E1D28" },
  { id: "avatar_totem",     sheet: 2, col: 1, row: 0, labelTr: "Stratejist", labelEn: "Strategist",    bot: "NolanZihni",        bg: "#243244" },
  { id: "avatar_vhs",       sheet: 1, col: 1, row: 1, labelTr: "Kasetçi",    labelEn: "Clerk",         bot: "TarantinoKult",     bg: "#524B22" },
];

function launchChromium() {
  const require = createRequire(import.meta.url);
  const npxPw = "/Users/efe/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core";
  const cachedBin =
    "/Users/efe/.cache/hyperframes/chrome/chrome-headless-shell/mac_arm-158.0.8127.88/chrome-headless-shell-mac-arm64/chrome-headless-shell";
  if (fs.existsSync(npxPw) && fs.existsSync(cachedBin)) {
    const { chromium } = require(npxPw);
    return chromium.launch({
      executablePath: cachedBin,
      headless: true,
      args: ["--no-sandbox", "--disable-gpu-sandbox", "--font-render-hinting=none"],
    });
  }
  return import("playwright").then(({ chromium }) => chromium.launch({ headless: true }));
}

async function main() {
  fs.mkdirSync(PUBLIC_AVATARS, { recursive: true });
  fs.mkdirSync(path.dirname(PREVIEW_OUT), { recursive: true });

  const browser = await launchChromium();
  const page = await browser.newPage();

  const s1 = `data:image/jpeg;base64,${fs.readFileSync(SHEET_1).toString("base64")}`;
  const s2 = `data:image/jpeg;base64,${fs.readFileSync(SHEET_2).toString("base64")}`;

  const encoded = await page.evaluate(
    async ({ s1, s2, AVATAR_MANIFEST }) => {
      const load = (src) =>
        new Promise((res, rej) => {
          const img = new Image();
          img.onload = () => res(img);
          img.onerror = rej;
          img.src = src;
        });

      const prepSheet = async (src) => {
        const img = await load(src);
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d", { alpha: false });
        ctx.drawImage(img, 0, 0);
        const px = ctx.getImageData(0, 0, img.width, img.height).data;
        return { img, px, w: img.width, h: img.height };
      };

      const sh1 = await prepSheet(s1);
      const sh2 = await prepSheet(s2);
      const out = {};

      // Scan multiple sample lines along each side to skip the pure black grid gutter (lum < 18) + 4px safety inset
      function detectBounds(sh, col, row) {
        const cellW = sh.w / 3;
        const cellH = sh.h / 2;
        const x0 = Math.floor(col * cellW);
        const y0 = Math.floor(row * cellH);
        const x1 = Math.floor((col + 1) * cellW) - 1;
        const y1 = Math.floor((row + 1) * cellH) - 1;

        const maxLumRow = (y) => {
          let m = 0;
          for (let x = x0 + 36; x <= x1 - 36; x += 4) {
            const idx = (y * sh.w + x) * 4;
            const lum = 0.299 * sh.px[idx] + 0.587 * sh.px[idx + 1] + 0.114 * sh.px[idx + 2];
            if (lum > m) m = lum;
          }
          return m;
        };
        const maxLumCol = (x) => {
          let m = 0;
          for (let y = y0 + 36; y <= y1 - 36; y += 4) {
            const idx = (y * sh.w + x) * 4;
            const lum = 0.299 * sh.px[idx] + 0.587 * sh.px[idx + 1] + 0.114 * sh.px[idx + 2];
            if (lum > m) m = lum;
          }
          return m;
        };

        let left = x0;
        while (left < x0 + 48 && maxLumCol(left) < 22) left++;
        let right = x1;
        while (right > x1 - 48 && maxLumCol(right) < 22) right--;
        let top = y0;
        while (top < y0 + 48 && maxLumRow(top) < 22) top++;
        let bottom = y1;
        while (bottom > y1 - 48 && maxLumRow(bottom) < 22) bottom--;

        // Extra 5px safety inset past anti-aliased gutter transition so 0% dark frame leaks
        left += 5;
        right -= 5;
        top += 5;
        bottom -= 5;

        const sw = right - left + 1;
        const shh = bottom - top + 1;
        const side = Math.min(sw, shh);
        const cx = left + (sw - side) / 2;
        const cy = top + (shh - side) / 2;
        return { cx, cy, side };
      }

      for (const item of AVATAR_MANIFEST) {
        const sh = item.sheet === 1 ? sh1 : sh2;
        const { cx, cy, side } = detectBounds(sh, item.col, item.row);

        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext("2d", { alpha: false });
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(sh.img, cx, cy, side, side, 0, 0, 256, 256);
        out[item.id] = {
          webp: c.toDataURL("image/webp", 0.85),
          crop: [Math.round(cx), Math.round(cy), Math.round(side)],
        };
      }
      return out;
    },
    { s1, s2, AVATAR_MANIFEST }
  );

  let total = 0;
  for (const item of AVATAR_MANIFEST) {
    const buf = Buffer.from(encoded[item.id].webp.replace(/^data:image\/webp;base64,/, ""), "base64");
    fs.writeFileSync(path.join(PUBLIC_AVATARS, `${item.id}.webp`), buf);
    total += buf.length;
    console.log(`✓ ${item.id}.webp (${(buf.length / 1024).toFixed(1)} KB, crop=${encoded[item.id].crop.join(",")})`);
  }
  console.log(`Toplam 12 avatar boyutu: ${(total / 1024).toFixed(1)} KB`);

  // Re-render 12-Character Contact Sheet Preview
  const sheetPage = await browser.newPage({ viewport: { width: 1280, height: 1020 }, deviceScaleFactor: 2 });
  await sheetPage.setContent(
    `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    body { background: #0B0D12; color: #ECEAE4; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; }
    .serif { font-family: "Newsreader", "Iowan Old Style", Georgia, serif; }
    .mono { font-family: ui-monospace, "SF Mono", Menlo, monospace; }
  </style>
</head>
<body class="p-6">
  <div class="max-w-[1240px] mx-auto space-y-5">
    <div class="flex items-baseline justify-between border-b border-white/10 pb-3">
      <div>
        <h1 class="serif text-xl font-bold text-[#F1EEE7]">Crosscut v1.0.1 — 12'li Sinema Karakter Seti (Piksel-Temiz Tam-Taşma Kontrolü)</h1>
        <p class="text-xs text-[#8A8F9A] mt-0.5">Tüm 12 karakter sıfır siyah çerçeveyle 256×256 WebP olarak optimize edildi (Toplam ${(total / 1024).toFixed(1)} KB). Her kartta 108px detay, 74px Rakip Seçimi (B) ve 36px Gişe üst bar ölçeği gösterilmiştir.</p>
      </div>
      <span class="mono text-xs text-[#D9A441]">12 / 12 WebP · 256×256 · Full-Bleed</span>
    </div>
    <div class="grid grid-cols-4 gap-4">
      ${AVATAR_MANIFEST.map(
        (m, i) => `
        <div class="rounded-2xl bg-[#14171D] border border-white/10 p-3.5 space-y-3">
          <div class="flex items-baseline justify-between gap-2">
            <div>
              <div class="serif font-bold text-[15px] text-[#F1EEE7]">${m.labelTr} <span class="text-xs font-normal text-[#8A8F9A]">/ ${m.labelEn}</span></div>
              <div class="mono text-[10.5px] text-[#D9A441] mt-0.5">${m.id}</div>
            </div>
            <span class="mono text-[10px] text-[#8A8F9A]">#${String(i + 1).padStart(2, "0")}</span>
          </div>
          <div class="rounded-xl bg-[#0B0D12] border border-white/[0.06] p-3 flex items-end justify-between gap-2">
            <div class="flex flex-col items-center gap-1">
              <img src="${encoded[m.id].webp}" width="108" height="108" style="width:108px;height:108px" class="rounded-2xl object-cover ring-1 ring-white/15" />
              <span class="mono text-[10px] text-[#8A8F9A]">Detay</span>
            </div>
            <div class="flex flex-col items-center gap-1">
              <img src="${encoded[m.id].webp}" width="74" height="74" style="width:74px;height:74px" class="rounded-xl object-cover ring-1 ring-[#D9A441]/60" />
              <span class="mono text-[10px] text-[#E8E6E1]">74px (B)</span>
            </div>
            <div class="flex flex-col items-center gap-1">
              <img src="${encoded[m.id].webp}" width="36" height="36" style="width:36px;height:36px" class="rounded-xl object-cover ring-1 ring-white/20" />
              <span class="mono text-[10px] text-[#D9A441]">36px</span>
            </div>
          </div>
          <div class="flex items-center justify-between text-[11px] text-[#8A8F9A]">
            <span>Bot: <strong class="text-[#E8E6E1] font-medium">${m.bot}</strong></span>
            <span class="mono">${m.bg}</span>
          </div>
        </div>
      `
      ).join("")}
    </div>
  </div>
</body>
</html>`,
    { waitUntil: "networkidle" }
  );
  await sheetPage.waitForTimeout(200);
  await sheetPage.screenshot({ path: PREVIEW_OUT, type: "jpeg", quality: 92, fullPage: true });
  await browser.close();
  console.log(`✓ Önizleme güncellendi: ${path.relative(ROOT, PREVIEW_OUT)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
