#!/usr/bin/env node
/**
 * App Store 6.9" ekran görüntüleri (1206x2622, sRGB, opak PNG), EN + TR, 5'er adet.
 *
 *   npm run build:web            # önce statik web derlemesi (out/)
 *   npm run assets:store         # tsx ile çalışır (oyun verisinden doğru cevapları hesaplar)
 *
 * Kaynak: gerçek uygulama (out/), yerel e2e sunucusu + Playwright Chromium, 402x874 görünüm, deviceScaleFactor 3.
 * Saat Playwright page.clock ile sabitlenir (sayaç 04 sn gibi kesin değerlerde durur). Başlık ve çerçeve yalnızca
 * assets/brand/brand-tokens.json renkleriyle bir HTML şablonunda kompozitlenir. Yalnızca macOS (SF yazı tipi).
 * Kanonik tokenlar dışında renk yok; neon, 3B çerçeve, rozet kalabalığı yok (Apple 2.3.7).
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "e2e", "package.json"));
const { chromium } = require("playwright");

const PORT = 3118;
const BASE = `http://localhost:${PORT}`;
const OUT = path.join(ROOT, "assets", "store", "screenshots");
const OUT67 = path.join(ROOT, "assets", "store", "screenshots-67");
const W = 1206, H = 2622;
const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/brand/brand-tokens.json"), "utf8")).color;
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const FIXED_NOW = new Date("2026-12-09T12:00:00Z");

// Başlıklar: [satır1, vurgu (kehribar), alt satır]
const COPY = {
  en: [
    ["Two clues.", "One film.", "12 seconds."],
    ["8 Dynamic Collections.", "Never repeats.", ""],
    ["Challenge friends", "1v1 in seconds.", ""],
    ["Reverse Cut:", "Find the shared actor.", ""],
    ["One shot every day.", "Keep the streak.", ""],
    ["Cinema lighting.", "Zero ads.", ""],
  ],
  tr: [
    ["İki ipucu.", "Tek film.", "12 saniye."],
    ["8 Dinamik Seçki.", "Sıfır ezber.", ""],
    ["Arkadaşına tek kodla", "1v1 meydan oku.", ""],
    ["Ters Kadraj:", "İki filmin ortak oyuncusu.", ""],
    ["Her gün tek hak.", "Serini koru.", ""],
    ["Sinema salonu atmosferi.", "Sıfır reklam.", ""],
  ],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- sunucu ----------
async function startServer() {
  const child = spawn("node", ["--import", "data:text/javascript,let s=20261209;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}", path.join(ROOT, "e2e/serve.mjs"), path.join(ROOT, "out"), String(PORT)], { stdio: "ignore" });
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`${BASE}/manifest.json`); if (r.ok) return child; } catch { /* bekle */ }
    await sleep(250);
  }
  child.kill();
  throw new Error("yerel sunucu açılmadı (önce npm run build:web)");
}

// ---------- doğru cevaplar (oyun verisinden) ----------
async function dailyAnswers(edition) {
  const { getDailyBoardForDate } = await import(path.join(ROOT, "src/data/boards.ts"));
  const { findMatchingMovies } = await import(path.join(ROOT, "src/core/engine/validator.ts"));
  const key = new Date(Date.UTC(2026, 10, 5) + (edition - 1) * 864e5).toISOString().slice(0, 10);
  const { board } = getDailyBoardForDate(key);
  const used = new Set();
  const grid = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const list = findMatchingMovies(board.rows[r], board.cols[c]).sort((a, b) => (b.canonLists ?? 0) - (a.canonLists ?? 0));
    const pick = list.find((m) => !used.has(m.id));
    if (pick) used.add(pick.id);
    grid.push(pick?.title ?? null);
  }
  return grid; // 9 hücre, satır öncelikli
}

// Odadaki tahtanın ipucu etiketlerinden (EN ya da TR) gerçek kriterleri bulur, her kare için geçerli film hesaplar.
let criteriaPool = null;
async function roomAnswers(aria) {
  const { getDailyBoardForDate } = await import(path.join(ROOT, "src/data/boards.ts"));
  const { findMatchingMovies } = await import(path.join(ROOT, "src/core/engine/validator.ts"));
  const { CRITERIA_LABELS_EN } = await import(path.join(ROOT, "src/i18n/criteria.ts"));
  if (!criteriaPool) {
    criteriaPool = new Map();
    for (let n = 0; n < 500; n++) {
      const key = new Date(Date.UTC(2026, 10, 5) + n * 864e5).toISOString().slice(0, 10);
      const { board } = getDailyBoardForDate(key);
      for (const c of [...board.rows, ...board.cols]) criteriaPool.set(c.label, c);
    }
  }
  const crit = (l) => criteriaPool.get(l) ?? [...criteriaPool].find(([k]) => k.replace(/\s*\(.*\)$/, "") === l)?.[1] ?? Object.entries(CRITERIA_LABELS_EN).filter(([, en]) => en === l).map(([tr]) => criteriaPool.get(tr)).find(Boolean);
  const pairs = aria.map((a) => a.split(": ")[0].split(" × "));
  const rows = [pairs[0][0], pairs[3][0], pairs[6][0]].map(crit);
  const cols = [pairs[0][1], pairs[1][1], pairs[2][1]].map(crit);
  if ([...rows, ...cols].some((c) => !c)) throw new Error("kriter bulunamadı: " + JSON.stringify(pairs));
  const used = new Set(), grid = [];
  for (let i = 0; i < 9; i++) {
    const list = findMatchingMovies(rows[Math.floor(i / 3)], cols[i % 3]).sort((a, b) => (b.canonLists ?? 0) - (a.canonLists ?? 0));
    const pick = list.find((m) => !used.has(m.id));
    if (pick) used.add(pick.id);
    grid.push(pick?.title ?? null);
  }
  return grid;
}

// ---------- tarayıcı yardımcıları ----------
async function newCtx(browser, lang, extra = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    locale: lang === "tr" ? "tr-TR" : "en-US", userAgent: UA, ...extra,
  });
  await ctx.addInitScript((l) => {
    try { sessionStorage.setItem("crosscut_splash_seen", "1"); localStorage.setItem("crosscut_ios_launch_seen_v1", "1"); localStorage.setItem("crosscut_locale", l); } catch { /* */ }
  }, lang);
  return ctx;
}
const tick = async (page, ms) => { for (let t = 0; t < ms; t += 250) { await page.clock.runFor(Math.min(250, ms - t)); await sleep(40); } };
const cellBtn = (page, i) => page.locator('button[aria-label*=" × "]').nth(i);

async function seedProfile(ctx, name) {
  await ctx.addInitScript((n) => {
    try {
      localStorage.setItem("crosscut_player_profile", JSON.stringify({
        username: n, guestName: n, avatarId: "avatar_director", rankTitle: "Bilet Kontrolörü", rankLevel: 1,
        totalMatches: 64, wins: 38, losses: 21, draws: 5, highestCombo: 5, dailyStreak: 9,
        favoriteGenre: "Sci-Fi", favoriteDirector: "Christopher Nolan", favoriteMode: "Klasik 3x3", lastFiveMatches: [],
        tasteDna: { topDirector: "Christopher Nolan", topGenre: "Bilim Kurgu", topDecade: "2010 Sonrası", cinemaAesthetic: "Karanlık Zihinler & Bilim Kurgu Tutkunu",
          genreBreakdown: [{ genre: "Bilim Kurgu", percentage: 45 }, { genre: "Suç & Gerilim", percentage: 35 }, { genre: "Dram", percentage: 20 }] },
        playerTag: "CC-MR7K2Q", schemaVersion: 2,
      }));
      localStorage.setItem("crosscut.milestones.v1", JSON.stringify(["matches_1", "matches_10", "matches_50", "wins_1", "wins_10", "wins_25", "streak_3", "streak_7", "combo_3", "combo_5"]));
      localStorage.setItem("crosscut.milestones.extra.v1", JSON.stringify({ level: 12, owned: 6 }));
    } catch { /* */ }
  }, name);
}
const NAME = { en: "Mara", tr: "Defne" };

async function openDaily(browser, lang, edition) {
  const ctx = await newCtx(browser, lang);
  await seedProfile(ctx, NAME[lang]);
  const page = await ctx.newPage();
  await page.clock.install({ time: FIXED_NOW });
  await page.goto(`${BASE}/daily/${edition}`);
  await tick(page, 6500); // klaket girişi biter, ilk sıra başlar
  await page.locator('button[aria-label*=" × "]').first().waitFor();
  return { ctx, page };
}

async function pickMovie(page, title) {
  const input = page.locator('input[type="text"]').first();
  await input.fill("");
  await input.pressSequentially(title, { delay: 8 });
  await tick(page, 500);
  const key = title.toLowerCase().slice(0, 12);
  const clicked = await page.evaluate((k) => {
    const btns = [...document.querySelectorAll("button")].filter((b) => !b.getAttribute("aria-label") && (b.textContent || "").toLowerCase().includes(k));
    if (!btns[0]) return false; btns[0].click(); return true;
  }, key);
  if (!clicked) throw new Error(`sonuç bulunamadı: ${title}`);
  await tick(page, 700);
}
async function playCell(page, idx, title) {
  await cellBtn(page, idx).click();
  await tick(page, 400);
  await pickMovie(page, title);
}

// ---------- ham ekranlar ----------
async function shot(page, file) { await page.screenshot({ path: file }); }

async function captureFrame1(browser, lang, raw) {
  const ans = await dailyAnswers(22); // Nolan | Ruffalo | Hardy  x  Thriller | Oscar | Sci-Fi
  const { ctx, page } = await openDaily(browser, lang, 22);
  await playCell(page, 0, ans[0]); // Nolan x Gerilim
  await playCell(page, 4, ans[4]); // Ruffalo x Oscar
  await cellBtn(page, 8).click();  // Hardy x Bilim Kurgu: son kare
  await tick(page, 900);
  await page.locator('input[type="text"]').first().pressSequentially("Incep", { delay: 20 });
  await tick(page, 6500); // 12 sn turdan 04 sn kalana dek
  // Arama sayfasını gizle: tahta, mühürlü çapraz ve seçili kesişim (ipucu başlıkları) açıkta kalsın
  await page.addStyleTag({ content: "div.fixed.inset-0.z-50{background:transparent!important;pointer-events:none}div.fixed.inset-0.z-50>*{visibility:hidden}" });
  await sleep(150);
  await shot(page, raw); await ctx.close();
}
async function captureFrame2(browser, lang, raw) {
  const { ctx, page } = await openDaily(browser, lang, 28); // Saldana | Chalamet | Nolan x 2010 Sonrası | Bilim Kurgu | Oscar Kazanmadı
  await cellBtn(page, 4).click(); // Chalamet x Bilim Kurgu
  await tick(page, 500);
  await page.locator('input[type="text"]').first().pressSequentially("Inter", { delay: 12 });
  await tick(page, 800);
  await shot(page, raw); await ctx.close();
}

async function joinRoomPlayers(browser, lang, hostHandle, guestHandle, ipBase) {
  const mk = async (handle, ip) => {
    const ctx = await newCtx(browser, lang, { extraHTTPHeaders: { "x-forwarded-for": ip } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/room`);
    await page.getByTestId("online-choose").waitFor({ timeout: 15000 });
    const card = page.getByTestId("quick-identity-card");
    await card.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
    if (await card.isVisible().catch(() => false)) {
      await page.getByTestId("quick-identity-input").fill(handle);
      await page.waitForFunction(() => { const b = document.querySelector("[data-testid=quick-identity-continue]"); return b && !b.disabled; }, null, { timeout: 10000 });
      await page.getByTestId("quick-identity-continue").click();
      await card.waitFor({ state: "hidden" });
    }
    return { ctx, page };
  };
  const a = await mk(hostHandle, `${ipBase}.11`);
  const b = await mk(guestHandle, `${ipBase}.12`);
  return { a, b };
}

const _unused = ["Inception", "The Dark Knight", "Pulp Fiction", "Fight Club", "The Departed", "Interstellar", "Se7en", "Gladiator", "Heat", "Goodfellas", "The Prestige", "Django Unchained", "The Matrix", "Casino Royale", "Joker", "Parasite"];

async function captureFrame3(browser, lang, raw, ctl) {
  await ctl.restart(); // temiz sunucu: oda tahtası her dilde aynı tohumdan gelir
  const host = lang === "tr" ? "DefneReels" : "MaraReels";
  const guest = lang === "tr" ? "KubrickKaan" : "KubrickJr";
  const { a, b } = await joinRoomPlayers(browser, lang, host, guest, lang === "tr" ? "10.31.7" : "10.31.8");
  await a.page.getByTestId("online-create-room").click();
  await a.page.getByTestId("online-room-create-go").click();
  const code = (await a.page.getByTestId("online-room-code").innerText()).trim();
  await b.page.goto(`${BASE}/room/${code}`);
  const ready = async (p) => { const btn = p.getByRole("button", { name: /i'm ready|hazırım/i }); await btn.waitFor({ timeout: 12000 }); await btn.click(); };
  await ready(a.page); await ready(b.page);
  await a.page.locator(".game-root").waitFor({ timeout: 20000 });
  await b.page.locator(".game-root").waitFor({ timeout: 20000 });
  await sleep(6000); // giriş klaketi
  // Gerçek hamleler: tahtanın kriterlerinden doğru filmler hesaplanır, sırası gelen taraf oynar.
  const aria = await a.page.locator('button[aria-label*=" × "]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  const grid = await roomAnswers(aria);
  if (process.env.DEBUG_ROOM) console.log(JSON.stringify({ aria: aria.slice(0, 3), grid }));
  const yourTurn = /your turn|sıra sende/i;
  let sealed = 0;
  const order = [0, 4, 1, 8, 2, 5];
  for (const idx of order) {
    if (sealed >= 4 || !grid[idx]) continue;
    let actor = null;
    for (let t = 0; t < 30 && !actor; t++) {
      for (const side of [a, b]) if (yourTurn.test(await side.page.locator(".game-root").innerText())) actor = side;
      if (!actor) await sleep(300);
    }
    if (!actor) break;
    const p = actor.page;
    await p.locator('button[aria-label*=" × "]').nth(idx).click();
    await sleep(500);
    const input = p.locator('input[type="text"]').first();
    await input.fill(grid[idx]); await sleep(600);
    await p.evaluate((k) => { const bt = [...document.querySelectorAll("button")].filter((x) => !x.getAttribute("aria-label") && (x.textContent || "").toLowerCase().includes(k)); bt[0]?.click(); }, grid[idx].toLowerCase().slice(0, 10));
    await sleep(1500);
    sealed++;
  }
  const filled = await a.page.locator('button[aria-label*=" × "]').evaluateAll((els) => els.filter((e) => /\((X|O)\)$/.test(e.getAttribute("aria-label") || "")).length);
  if (filled < 3) throw new Error(`oda karesi: yalnızca ${filled} kare mühürlendi`);
  await sleep(500);
  await shot(a.page, raw);
  await a.ctx.close(); await b.ctx.close();
}

async function captureFrame4(browser, lang, raw) {
  const ans = await dailyAnswers(28);
  const { ctx, page } = await openDaily(browser, lang, 28);
  const order = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => ans[i]);
  const seen = new Set();
  for (const i of order) {
    if (seen.has(ans[i])) continue;
    seen.add(ans[i]);
    await playCell(page, i, ans[i]).catch(() => {});
  }
  await tick(page, 3000);
  await shot(page, raw); await ctx.close();
}

async function captureFrame5(browser, lang, raw) {
  const ctx = await newCtx(browser, lang);
  const name = NAME[lang];
  await seedProfile(ctx, name);
  const page = await ctx.newPage();
  await page.clock.install({ time: FIXED_NOW });
  await page.goto(`${BASE}/profile`);
  await tick(page, 2500);
  const web = page.getByRole("button", { name: /continue on web|web ile devam|web'de devam/i });
  if (await web.count()) { await web.first().click(); await tick(page, 600); }
  await shot(page, raw); await ctx.close();
}

async function homePage(browser, lang) {
  const ctx = await newCtx(browser, lang);
  await seedProfile(ctx, NAME[lang]);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`);
  // Geçici ilerleme bildirimleri (toast) mağaza karesine girmesin
  await page.evaluate(() => {
    const kill = () => document.querySelectorAll("div,p,span").forEach((e) => { if (/^(Sinefil kart[ıi]|Cinephile Card):/i.test((e.textContent || "").trim()) && (e.textContent || "").length < 60) { let t = e; while (t.parentElement && t.parentElement !== document.body && !/fixed|absolute/.test(getComputedStyle(t).position)) t = t.parentElement; t.style.display = "none"; } });
    new MutationObserver(kill).observe(document.body, { childList: true, subtree: true, characterData: true }); kill();
  });
  await sleep(3000);
  return { ctx, page };
}
async function captureCollections(browser, lang, raw) {
  const { ctx, page } = await homePage(browser, lang);
  await page.getByTestId("bottom-nav-boards").click();
  await sleep(1500);
  await shot(page, raw); await ctx.close();
}
async function captureRooms(browser, lang, raw, ctl) {
  await ctl.restart();
  const host = lang === "tr" ? "DefneReels" : "MaraReels";
  const guest = lang === "tr" ? "KubrickKaan" : "KubrickJr";
  const { a, b } = await joinRoomPlayers(browser, lang, host, guest, lang === "tr" ? "10.32.7" : "10.32.8");
  await a.page.getByTestId("online-create-room").click();
  await a.page.getByTestId("online-room-create-go").click();
  await a.page.getByTestId("online-room-code").waitFor();
  await sleep(1200);
  // Yerel adres mağaza görselinde görünmesin: gerçek alan adıyla göster
  await a.page.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (/localhost:\d+\/room\//.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/https?:\/\/localhost:\d+/, "https://crosscutgame.vercel.app");
  });
  await shot(a.page, raw);
  await a.ctx.close(); await b.ctx.close();
}
async function captureReverse(browser, lang, raw) {
  const { ctx, page } = await homePage(browser, lang);
  await page.getByTestId("mode-card-REVERSE_CAST").click(); await sleep(400);
  await page.getByTestId("mobile-play-mode-offline").click(); await sleep(400);
  await page.getByTestId("hero-start-duel-btn").click();
  await sleep(5200);
  await shot(page, raw); await ctx.close();
}
async function captureHome(browser, lang, raw) {
  const { ctx, page } = await homePage(browser, lang);
  await shot(page, raw); await ctx.close();
}
async function captureSalonLight(browser, lang, raw) {
  const { ctx, page } = await homePage(browser, lang);
  await page.getByTestId("salon-lens-btn").click();
  await sleep(1200);
  await shot(page, raw); await ctx.close();
}

// ---------- kompozit ----------
const ICONS = ["icon-light", "icon-noir", "icon-gold", "icon-tech"].map((n) => path.join(ROOT, "public/shop-icons", `${n}.png`));
const b64 = (f) => fs.readFileSync(f).toString("base64");

function frameHtml({ rawFile, l1, l2, sub, icons, hh = H }) {
  const c = tokens;
  const top = icons ? 590 : 440;
  const fs = Math.max(l1.length, l2.length) > 22 ? 70 : 88;
  return `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:${W}px;height:${hh}px;overflow:hidden;background:${c.obsidianBottom}}
  .bg{position:absolute;inset:0;background:linear-gradient(180deg,${c.obsidianTop} 0%,${c.obsidianBottom} 100%)}
  .h{position:absolute;left:0;right:0;top:128px;text-align:center;font:700 ${fs}px/1.04 -apple-system,"SF Pro Display",system-ui;letter-spacing:-0.03em;color:${c.ceramicWhite}}
  .h b{display:block;color:${c.amber};font-weight:700}
  .s{position:absolute;left:0;right:0;top:${128 + 88 * 2.08 + 22}px;text-align:center;font:400 40px/1.2 -apple-system,"SF Pro Text",system-ui;letter-spacing:-0.01em;color:${c.ceramicWhite};opacity:.62}
  .ic{position:absolute;left:0;right:0;top:${128 + 88 * 2.08 + 30}px;display:flex;justify-content:center;gap:34px}
  .ic img{width:150px;height:150px;border-radius:34px;display:block}
  .d{position:absolute;left:103px;top:${top}px;width:1000px;height:${hh - top}px;background:#000;border-radius:120px 120px 0 0;overflow:hidden;box-shadow:0 0 0 3px #2c2c2e}
  .d img{display:block;width:1000px;height:auto}
  </style><div class="bg"></div>
  <div class="h">${l1}<b>${l2}</b></div>
  ${sub ? `<div class="s">${sub}</div>` : ""}
  ${icons ? `<div class="ic">${ICONS.map((f) => `<img src="data:image/png;base64,${b64(f)}">`).join("")}</div>` : ""}
  <div class="d"><img src="data:image/png;base64,${b64(rawFile)}"></div>`;
}

// PNG: RGBA ise alfayı atıp RGB (colorType 2) olarak yeniden kodla (opak olduğu doğrulanır).
function ensureOpaqueRgb(buf) {
  if (buf[25] === 2) return buf;
  if (buf[25] !== 6 || buf[24] !== 8) throw new Error("beklenmeyen PNG biçimi");
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  let off = 8; const idat = [];
  while (off < buf.length) { const len = buf.readUInt32BE(off), type = buf.toString("ascii", off + 4, off + 8); if (type === "IDAT") idat.push(buf.subarray(off + 8, off + 8 + len)); off += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = 4, stride = w * bpp; const px = Buffer.alloc(h * stride); let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let add = 0;
      if (f === 1) add = a; else if (f === 2) add = b; else if (f === 3) add = (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      line[i] = (line[i] + add) & 255;
    }
    line.copy(px, y * stride); prev = line;
  }
  const out = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) {
    out[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      if (px[y * stride + x * 4 + 3] !== 255) throw new Error(`saydam piksel (${x},${y})`);
      px.copy(out, y * (w * 3 + 1) + 1 + x * 3, y * stride + x * 4, y * stride + x * 4 + 3);
    }
  }
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([buf.subarray(0, 8), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(out, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

async function main() {
  const rawDir = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "store-raw-"));
  let server = await startServer();
  const browser = await chromium.launch();
  try {
    const captures = [captureFrame1, captureCollections, captureRooms, captureReverse, captureHome, captureSalonLight];
    for (const lang of ["en", "tr"]) {
      fs.mkdirSync(path.join(OUT, lang), { recursive: true });
      for (let i = 0; i < 6; i++) {
        if (process.env.ONLY && !process.env.ONLY.split(",").includes(`${lang}${i + 1}`)) continue;
        const raw = path.join(rawDir, `${lang}-${i + 1}.png`);
        await captures[i](browser, lang, raw, { restart: async () => { server.kill(); await sleep(600); server = await startServer(); } });
        const [l1, l2, sub] = COPY[lang][i];
        const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
        await page.setContent(frameHtml({ rawFile: raw, l1, l2, sub, icons: false }));
        await page.waitForTimeout(250);
        const png = ensureOpaqueRgb(await page.screenshot({ type: "png" }));
        fs.writeFileSync(path.join(OUT, lang, `0${i + 1}.png`), png);
        await page.context().close();
        // 6,7" yuvası (1290x2796): aynı kare, ölçeklenip alt kenardan kırpılır (cihaz zaten alttan taşar)
        const k = 1290 / W;
        const p67 = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: k })).newPage();
        await p67.setContent(frameHtml({ rawFile: raw, l1, l2, sub, icons: false, hh: Math.ceil(2796 / k) }));
        await p67.waitForTimeout(250);
        const png67 = ensureOpaqueRgb(await p67.screenshot({ type: "png", clip: { x: 0, y: 0, width: W, height: Math.ceil(2796 / k) } }));
        fs.mkdirSync(path.join(OUT67, lang), { recursive: true });
        fs.writeFileSync(path.join(OUT67, lang, `0${i + 1}.png`), png67);
        await p67.context().close();
        console.log(`${lang}/0${i + 1}.png  ${(png.length / 1024).toFixed(0)} KB`);
      }
    }
    if (process.env.KEEP_RAW) console.log("ham ekranlar:", rawDir);
  } finally {
    await browser.close(); server.kill();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
