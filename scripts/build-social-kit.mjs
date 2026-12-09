#!/usr/bin/env node
/**
 * Sosyal medya kiti (Instagram + X), TR ve EN. Tek kaynak: assets/brand/brand-tokens.json renkleri,
 * assets/store/screenshots (gerçek uygulama kareleri), kilitli logo (assets/store/social, ios alternatif ikonları).
 * Yeni logo, maskot, rozet veya çizim ÜRETMEZ; yalnızca mevcut varlıkları kompozitler (02 §3 Logo Kilidi).
 *
 *   npm run assets:social
 *
 * Çıktı: assets/social/{tr,en}/  (posts 1080x1350, stories 1080x1920, highlights 1080x1920, x-header 1500x500)
 * Önkoşul: assets/store/screenshots/{tr,en}/01,03,04.png (npm run assets:store). Yalnızca macOS (SF yazı tipi).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
import { assertSystemFont, report } from "./brand-render.mjs";
const { chromium } = createRequire(path.join(ROOT, "e2e", "package.json"))("playwright");
const c = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/brand/brand-tokens.json"), "utf8")).color;
const b64 = (f) => fs.readFileSync(f).toString("base64");
const MARK = path.join(ROOT, "assets/store/social/mark-transparent-2048.png");
const ALT = ["Light", "Noir", "Gold", "Tech"].map((n) => path.join(ROOT, `ios/App/App/Assets.xcassets/AppIcon-${n}.appiconset/AppIcon-${n}-1024.png`));

const COPY = {
  tr: {
    hook: ["İki ipucu.", "Tek film.", "On iki saniyede kareyi kilitle."],
    clock: ["Quiz değil, düello.", "Dokuz kare. On iki saniye."],
    duel: ["Sinefil arkadaşınla", "canlı kapış.", "Özel oda. Tek bağlantı."],
    daily: ["Her gün tek kadraj.", "Sıfır spoiler.", "Aynı dokuz kare, herkese."],
    silent: ["Sıfır reklam.", "Saf sinema.", "Dört ikon, hepsi oynayarak açılır."],
    storyDaily: ["Bugünün kadrajı", "hazır."],
    storyDuel: ["Meydan oku.", "Bir bağlantı, bir oda."],
    highlights: ["Oyna", "Günlük", "Odalar", "Hakkında"],
    header: "Quiz değil, düello.",
  },
  en: {
    hook: ["Two clues.", "One film.", "Twelve seconds to claim the square."],
    clock: ["Not a quiz. A duel.", "Nine squares. Twelve seconds."],
    duel: ["Challenge your", "cinephile friends.", "Private rooms. One link."],
    daily: ["One frame a day.", "Zero spoilers.", "The same nine squares for everyone."],
    silent: ["Zero ads.", "Pure cinema.", "Four icons, all earned by playing."],
    storyDaily: ["Today's frame", "is ready."],
    storyDuel: ["Challenge a friend.", "One link, one room."],
    highlights: ["Play", "Daily", "Rooms", "About"],
    header: "Not a quiz. A duel.",
  },
};

const FONT = `-apple-system,'SF Pro Display',system-ui`;
const base = (W, H, inner) => `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${c.obsidianBottom};font-family:${FONT}}
.bg{position:absolute;inset:0;background:linear-gradient(180deg,${c.obsidianTop} 0%,${c.obsidianBottom} 100%)}
.h{position:absolute;left:0;right:0;text-align:center;font-weight:700;letter-spacing:-0.03em;color:${c.ceramicWhite}}
.h b{display:block;color:${c.amber};font-weight:700}
.s{position:absolute;left:0;right:0;text-align:center;letter-spacing:-0.01em;color:${c.ceramicWhite};opacity:.62}
.wm{position:absolute;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:18px;font-weight:600;letter-spacing:.34em;color:${c.ceramicWhite};opacity:.9}
.wm img{display:block}
.d{position:absolute;overflow:hidden;border-radius:96px 96px 0 0;box-shadow:0 0 0 3px #2c2c2e}
.d img{display:block;position:absolute}
</style><div class="bg"></div>${inner}`;

const wordmark = (top, size) => `<div class="wm" style="top:${top}px;font-size:${size}px"><img src="data:image/png;base64,${b64(MARK)}" style="width:${size * 1.9}px;height:${size * 1.9}px">CROSS·CUT</div>`;

function device(lang, n, W, top, dw) {
  const s = dw / 1040;
  const file = path.join(ROOT, `assets/store/screenshots/${lang}/0${n}.png`);
  return `<div class="d" style="left:${(W - dw) / 2}px;top:${top}px;width:${dw}px;height:5000px"><img src="data:image/png;base64,${b64(file)}" style="width:${1206 * s}px;left:${-83 * s}px;top:${-440 * s}px"></div>`;
}

const post = (lang, key, n) => {
  const [l1, l2, sub] = COPY[lang][key];
  return base(1080, 1350, `<div class="h" style="top:96px;font-size:92px;line-height:1.04">${l1}<b>${l2}</b></div>
  <div class="s" style="top:${96 + 92 * 2.08 + 14}px;font-size:36px">${sub}</div>${device(lang, n, 1080, 500, 860)}`);
};

const SHEETS = {
  "01-hook": (l) => post(l, "hook", 1),
  "02-clock": (l) => {
    const [l1, sub] = COPY[l].clock;
    return base(1080, 1350, `<div style="position:absolute;left:0;right:0;top:250px;text-align:center;font:700 340px/1 ${FONT};letter-spacing:-0.03em;color:${c.amber};font-variant-numeric:tabular-nums">00:12</div>
    <div class="h" style="top:760px;font-size:96px;line-height:1.05">${l1}</div><div class="s" style="top:900px;font-size:44px">${sub}</div>${wordmark(1180, 30)}`);
  },
  "03-duel": (l) => post(l, "duel", 3),
  "04-daily": (l) => post(l, "daily", 4),
  "05-silent": (l) => {
    const [l1, l2, sub] = COPY[l].silent;
    const icons = ALT.map((f) => `<img src="data:image/png;base64,${b64(f)}" style="width:210px;height:210px;border-radius:47px;display:block">`).join("");
    return base(1080, 1350, `<div class="h" style="top:150px;font-size:112px;line-height:1.04">${l1}<b>${l2}</b></div>
    <div style="position:absolute;left:0;right:0;top:640px;display:flex;justify-content:center;gap:34px">${icons}</div>
    <div class="s" style="top:920px;font-size:38px">${sub}</div>${wordmark(1180, 30)}`);
  },
};

const STORIES = {
  "story-daily": (l) => {
    const [a, b] = COPY[l].storyDaily;
    return base(1080, 1920, `<div class="h" style="top:260px;font-size:104px;line-height:1.04">${a}<b>${b}</b></div>${device(l, 4, 1080, 720, 900)}`);
  },
  "story-duel": (l) => {
    const [a, b] = COPY[l].storyDuel;
    return base(1080, 1920, `<div class="h" style="top:260px;font-size:104px;line-height:1.04">${a}</div><div class="s" style="top:400px;font-size:44px">${b}</div>${device(l, 3, 1080, 720, 900)}`);
  },
};

const highlight = (l, i) => base(1080, 1920, `<img src="data:image/png;base64,${b64(ALT[i])}" style="position:absolute;left:300px;top:700px;width:480px;height:480px;border-radius:107px">
  <div class="h" style="top:1230px;font-size:76px">${COPY[l].highlights[i]}</div>`);

const header = (l) => base(1500, 500, `<img src="data:image/png;base64,${b64(MARK)}" style="position:absolute;left:150px;top:90px;width:320px;height:320px">
  <div style="position:absolute;left:520px;top:150px;font:600 54px ${FONT};letter-spacing:.34em;color:${c.ceramicWhite}">CROSS·CUT</div>
  <div style="position:absolute;left:520px;top:240px;font:700 84px/1.05 ${FONT};letter-spacing:-0.03em;color:${c.amber}">${COPY[l].header}</div>`);

async function shot(browser, html, W, H, out) {
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
  await page.setContent(html);
  await page.waitForTimeout(200);
  await assertSystemFont(page); // SF Pro or fail: no silent fallback font
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, await page.screenshot({ type: "png" }));
  await page.context().close();
  console.log(path.relative(ROOT, out));
}

const browser = await chromium.launch();
try {
  for (const l of ["tr", "en"]) {
    const dir = path.join(ROOT, "assets/social", l);
    for (const [name, f] of Object.entries(SHEETS)) await shot(browser, f(l), 1080, 1350, path.join(dir, "posts", `${name}.png`));
    for (const [name, f] of Object.entries(STORIES)) await shot(browser, f(l), 1080, 1920, path.join(dir, "stories", `${name}.png`));
    for (let i = 0; i < 4; i++) await shot(browser, highlight(l, i), 1080, 1920, path.join(dir, "highlights", `${i + 1}-${COPY.en.highlights[i].toLowerCase()}.png`));
    await shot(browser, header(l), 1500, 500, path.join(dir, "x-header.png"));
  }
} finally {
  await browser.close();
}
console.log(`social kit: ${report.textNodes} text nodes, fonts: ${Array.from(report.fonts).join(", ")}`);
