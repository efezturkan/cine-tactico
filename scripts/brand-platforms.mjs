#!/usr/bin/env node
// Platform stage of the brand system: OG cards, X / Instagram / TikTok / LinkedIn / YouTube / pitch
// bases, Play feature graphic, iOS rich-push cards and press-kit WebP. Run through
// `npm run assets:brand-system` (scripts/build-brand-system.mjs). The matrix (sizes, polarities,
// safe areas) comes from brand-tokens.json; marks come from the locked vector files; text is SF Pro.
import fs from "node:fs";
import path from "node:path";
import { ROOT, FONT_STACK, launch, renderPage, toWebp, report } from "./brand-render.mjs";

const T = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/brand/brand-tokens.json"), "utf8"));
const POL = T.polarities;
const G = T.typographyGuards;
const LH = 1.16; // >= trInkEm (1.13): İ Ş Ğ Ü Ö Ç never touch the next line
const TOP = G.trTopSafeEm;
const SHORT = { signatureDark: "dark", editorialLight: "light", amberImpact: "impact" };
const LANGS = ["tr", "en"];

const uri = (rel) => "data:image/svg+xml;base64," + fs.readFileSync(path.join(ROOT, rel)).toString("base64");
const vb = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").match(/viewBox="0 0 (\d+) (\d+)"/).slice(1).map(Number);
const LB = "assets/brand/lockups/";
const CLEAR = T.geometry.clearspaceUnit;
const MARK = 656;

const COPY = {
  tr: {
    hero: ["İki ipucu.", "Tek film.", "12 saniye."], tag: "İki ipucu. Tek film. 12 saniye.", sub: "1v1 sinema düellosu",
    room: ["1v1 Sinema", "Düellosuna", "Davet Edildin"], roomSub: "Bağlantıya dokun, odaya gir.",
    daily: ["Günün", "Kadrajı"], dailySub: "Herkese aynı dokuz kare. Sıfır spoiler.",
    rematch: ["1v1", "Rövanş"], rematchSub: "Rövanşı kabul et.", dailyPush: ["Günün", "Kadrajı"], dailyPushSub: "Bugünün dokuz karesi hazır.",
    coverSub: "Ürün tanıtımı", section: ["Oyun"], sectionSub: "Tek tahta, tek kural: iki ipucunun kesiştiği film.",
    product: ["3×3 tahta.", "12 saniye."], productSub: "Her karede iki ipucu.", thanks: ["Teşekkürler."],
  },
  en: {
    hero: ["Two clues.", "One film.", "12 seconds."], tag: "Two clues. One film. 12 seconds.", sub: "1v1 movie duel",
    room: ["You're invited", "to a 1v1", "movie duel"], roomSub: "Tap the link, join the room.",
    daily: ["Frame", "of the Day"], dailySub: "The same nine squares for everyone. Zero spoilers.",
    rematch: ["1v1", "Rematch"], rematchSub: "Accept the rematch.", dailyPush: ["Frame", "of the Day"], dailyPushSub: "Today's nine squares are ready.",
    coverSub: "Product overview", section: ["The Game"], sectionSub: "One board, one rule: the film where two clues cross.",
    product: ["3×3 board.", "12 seconds."], productSub: "Two clues on every square.", thanks: ["Thank you."],
  },
};
const HOST = "crosscutgame.vercel.app";

// ---------- polarity context ----------
function ctx(key) {
  const p = POL[key];
  const tone = { signatureDark: "dark", editorialLight: "light", amberImpact: "ink" }[key];
  const bg = p.bg.length === 1 ? p.bg[0] : `linear-gradient(180deg, ${p.bg[1]}, ${p.bg[0]})`;
  return {
    key, bg, fg: p.fg, muted: p.muted, accent: p.accent, impact: key === "amberImpact", light: key === "editorialLight",
    mark: uri(`assets/brand/logo-mark-${tone === "ink" ? "ink" : tone}.svg`),
    L: (fam) => `${LB}${fam}-${tone}.svg`,
    cell: key === "signatureDark" ? "#1C1C1E" : key === "editorialLight" ? "#E4E4E8" : "#E58E00",
    hit: key === "amberImpact" ? "#08080A" : T.color.amber,
    duelA: key === "amberImpact" ? "#08080A" : T.color.amber, duelAInk: key === "amberImpact" ? "#FF9F0A" : "#08080A",
    duelB: key === "signatureDark" ? "#F5F5F7" : key === "editorialLight" ? "#08080A" : "#F5F5F7",
    duelBInk: key === "editorialLight" ? "#F5F5F7" : "#08080A",
    axis: key === "editorialLight" ? "#A85800" : key === "amberImpact" ? "#08080A" : T.color.amber,
  };
}

// ---------- html building blocks ----------
const page = (W, H, c, inner) => `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${c.bg};font-family:${FONT_STACK},system-ui;-webkit-font-smoothing:antialiased}
.a{position:absolute}
.t{position:absolute;width:max-content;letter-spacing:-0.03em;font-variant-numeric:tabular-nums}
.t span{display:block}
</style>${inner}`;

const num = (v) => Math.round(v * 100) / 100;

function text(lines, { x, y, fs, color, weight = 700, ls = -0.03, maxw, accentLast = null, center = false, fit = null }) {
  const arr = Array.isArray(lines) ? lines : [lines];
  const spans = arr.map((l, i) => `<span style="color:${accentLast && i === arr.length - 1 ? accentLast : color}">${l}</span>`).join("");
  return `<div class="t" data-c data-fit="${fit || arr.length}" style="left:${num(x)}px;top:${num(y)}px;${center ? "transform:translateX(-50%);text-align:center;" : ""}font-size:${num(fs)}px;line-height:${LH};padding-top:${TOP}em;font-weight:${weight};letter-spacing:${ls}em;color:${color};${maxw ? `max-width:${maxw}px;` : ""}">${spans}</div>`;
}

// Lockup placed so that its visible symbol starts at (x, y) with symbol height mh.
function lockup(c, fam, x, y, mh) {
  const f = c.L(fam);
  const [w, h] = vb(f);
  const s = mh / MARK;
  const padX = CLEAR * s;
  const hasMark = fam !== "wordmark";
  const top = hasMark ? y - padX : y;
  return { html: `<img data-c src="${uri(f)}" style="position:absolute;left:${num(x - padX)}px;top:${num(top)}px;width:${num(w * s)}px;height:${num(h * s)}px">`, w: (w - 2 * CLEAR) * s, h: (h - 2 * CLEAR) * s };
}
const markImg = (c, x, y, size) => `<img data-c src="${c.mark}" style="position:absolute;left:${num(x)}px;top:${num(y)}px;width:${num(size)}px;height:${num(size)}px">`;

function axis(c, { cx, cy, len, clip, clipX, W, H, th = 3 }) {
  const [y0, y1] = clip || [0, H];
  const [x0, x1] = clipX || [0, W];
  return `<div class="a" data-d style="left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px;overflow:hidden"><div class="a" style="left:${num(cx - x0 - len / 2)}px;top:${num(cy - y0 - th / 2)}px;width:${len}px;height:${th}px;transform:rotate(-45deg);background:linear-gradient(90deg,transparent,${c.axis} 28%,${c.axis} 72%,transparent)"></div></div>`;
}

// 3x3 mosaic, spoiler-free: the 45-degree diagonal is lit.
function board(c, x, y, size) {
  const g = size * 0.04, cs = (size - 2 * g) / 3, r = cs * 0.14;
  let h = `<div class="a" data-c style="left:${num(x)}px;top:${num(y)}px;width:${num(size)}px;height:${num(size)}px">`;
  for (let i = 0; i < 9; i++) {
    const col = i % 3, row = (i / 3) | 0;
    const lit = col + row === 2;
    h += `<div class="a" style="left:${num(col * (cs + g))}px;top:${num(row * (cs + g))}px;width:${num(cs)}px;height:${num(cs)}px;border-radius:${num(r)}px;background:${lit ? c.hit : c.cell}"></div>`;
  }
  return h + "</div>";
}

// Duel card: a square split by one 45-degree cut; both halves read "1".
function duel(c, x, y, s) {
  const g = s * 0.035, r = s * 0.1, fs = s * 0.42;
  const num1 = (l, t, col) => `<div class="t" style="left:${num(l)}px;top:${num(t)}px;font-size:${num(fs)}px;line-height:1;color:${col};letter-spacing:-0.03em">1</div>`;
  return `<div class="a" data-c style="left:${num(x)}px;top:${num(y)}px;width:${num(s)}px;height:${num(s)}px;border-radius:${num(r)}px;overflow:hidden">
    <div class="a" style="inset:0;background:${c.duelA};clip-path:polygon(0 0,${num(s - g * 1.4)}px 0,0 ${num(s - g * 1.4)}px)"></div>
    <div class="a" style="inset:0;background:${c.duelB};clip-path:polygon(${num(s)}px ${num(g * 1.4)}px,${num(s)}px ${num(s)}px,${num(g * 1.4)}px ${num(s)}px)"></div>
    ${num1(s * 0.12, s * 0.06, c.duelAInk)}${num1(s * 0.55, s * 0.5, c.duelBInk)}</div>`;
}

// ---------- scenes ----------
function avatar(c, W, safe) {
  const circ = 447, size = 1024 * ((safe * W) / 2 / circ);
  return page(W, W, c, markImg(c, (W - size) / 2, (W - size) / 2, size));
}

function post(c, L, W, H) {
  const k = COPY[L], land = W > H, p = Math.round(Math.min(W, H) * 0.085), acc = c.accent;
  let h = "";
  if (land) {
    const bs = Math.round(H * 0.6), fs = H * 0.135;
    h += axis(c, { cx: W - p - (H * 0.6) / 2, cy: H * 0.5, len: H * 1.3, clipX: [Math.round(W * 0.5), W], W, H });
    h += lockup(c, "lockup-horizontal", p, p, Math.round(H * 0.11)).html;
    h += text(k.hero, { x: p, y: H * 0.3, fs, color: c.fg, accentLast: acc });
    h += board(c, W - p - bs, (H - bs) / 2, bs);
    h += text(k.sub, { x: p, y: H - p - H * 0.06, fs: H * 0.04, color: c.muted, weight: 500, ls: -0.01 });
  } else {
    const bs = Math.round(W * 0.42), fs = W * 0.125, hy = H * 0.17;
    h += axis(c, { cx: W - p - bs / 2, cy: H - p - bs / 2, len: bs * 1.9, clip: [Math.round(H - p - bs - 80), H], clipX: [Math.round(W * 0.35), W], W, H });
    h += lockup(c, "lockup-horizontal", p, p, Math.round(W * 0.075)).html;
    h += text(k.hero, { x: p, y: hy, fs, color: c.fg, accentLast: acc });
    h += text(k.sub, { x: p, y: hy + 3 * fs * LH + fs * 0.15, fs: W * 0.036, color: c.muted, weight: 500, ls: -0.01 });
    h += board(c, W - p - bs, H - p - bs, bs);
  }
  return page(W, H, c, h);
}

function story(c, L, W, H, topSafe, bottomSafe) {
  const k = COPY[L], p = 92, y0 = topSafe + 40, bs = Math.round(W * 0.46), fs = W * 0.13, by = H - bottomSafe - 40 - bs;
  let h = axis(c, { cx: W - p - bs / 2, cy: by + bs / 2, len: bs * 1.9, clip: [by - 60, H - bottomSafe], clipX: [Math.round(W * 0.35), W], W, H });
  h += lockup(c, "lockup-horizontal", p, y0, 92).html;
  h += text(k.hero, { x: p, y: y0 + 190, fs, color: c.fg, accentLast: c.accent });
  h += text(k.sub, { x: p, y: y0 + 190 + 3 * fs * LH + 20, fs: 38, color: c.muted, weight: 500, ls: -0.01 });
  h += board(c, W - p - bs, by, bs);
  return page(W, H, c, h);
}

function banner(c, L, W, H, { safe, avoid }) {
  const k = COPY[L];
  if (safe) {
    const mh = Math.round(safe.h * 0.44), fs = safe.h * 0.16;
    const lk = lockup(c, "lockup-horizontal", 0, 0, mh);
    const sx = (W - lk.w) / 2, sy = safe.y0 + (safe.h - (mh + 36 + fs * LH)) / 2;
    let h = axis(c, { cx: W * 0.9, cy: H * 0.5, len: H * 1.3, clipX: [Math.round(W * 0.8), W], W, H });
    h += lockup(c, "lockup-horizontal", sx, sy, mh).html;
    h += text(k.tag, { x: W / 2, y: sy + mh + 30, fs, color: c.fg, weight: 600, ls: -0.02, center: true });
    return page(W, H, c, h);
  }
  const x = Math.round(W * (avoid.x1 / W + 0.06)), mh = Math.round(H * 0.3), fs = H * 0.1;
  let h = axis(c, { cx: W * 0.9, cy: H * 0.5, len: H * 1.8, clipX: [Math.round(W * 0.62), W], W, H });
  h += lockup(c, "lockup-horizontal", x, H * 0.16, mh).html;
  h += text(k.tag, { x, y: H * 0.16 + mh + H * 0.08, fs, color: c.fg, weight: 600, ls: -0.02 });
  return page(W, H, c, h);
}

function pitch(c, L, W, H, slide) {
  const k = COPY[L], p = 120;
  let h = "";
  if (slide === "cover") {
    const bs = 560;
    h += axis(c, { cx: W - p - bs / 2, cy: H * 0.5, len: 1100, clipX: [Math.round(W * 0.45), W], W, H });
    h += lockup(c, "lockup-horizontal", p, p, 110).html;
    h += text(k.hero, { x: p, y: 330, fs: 128, color: c.fg, accentLast: c.accent });
    h += board(c, W - p - bs, (H - bs) / 2, bs);
    h += text(k.coverSub, { x: p, y: H - p - 46, fs: 36, color: c.muted, weight: 500, ls: -0.01 });
  } else if (slide === "section") {
    h += axis(c, { cx: W * 0.82, cy: H * 0.5, len: 1500, clipX: [Math.round(W * 0.62), W], W, H });
    h += text("01", { x: p, y: 150, fs: 380, color: c.accent, weight: 700 });
    h += text(k.section, { x: p, y: 640, fs: 150, color: c.fg });
    h += text(k.sectionSub, { x: p, y: 840, fs: 40, color: c.muted, weight: 500, ls: -0.01, maxw: 1000 });
    h += lockup(c, "lockup-horizontal", W - p - 560, p, 60).html;
  } else if (slide === "product") {
    const dw = 520, s = dw / 1040, file = path.join(ROOT, `assets/store/screenshots/${L}/01.png`);
    const shot = "data:image/png;base64," + fs.readFileSync(file).toString("base64");
    h += axis(c, { cx: W - p - dw / 2 - 80, cy: H * 0.5, len: 1500, clipX: [Math.round(W * 0.5), W], W, H });
    h += text(k.product, { x: p, y: 330, fs: 120, color: c.fg, accentLast: c.accent });
    h += text(k.productSub, { x: p, y: 330 + 2 * 120 * LH + 70, fs: 40, color: c.muted, weight: 500, ls: -0.01 });
    h += lockup(c, "lockup-horizontal", p, p, 60).html;
    h += `<div class="a" data-c style="left:${W - p - dw - 80}px;top:90px;width:${dw}px;height:${H - 90}px;overflow:hidden;border-radius:${Math.round(dw * 0.11)}px ${Math.round(dw * 0.11)}px 0 0;box-shadow:0 0 0 3px ${c.light ? "#D1D1D6" : "#2C2C2E"}"><img src="${shot}" style="position:absolute;width:${num(1206 * s)}px;left:${num(-83 * s)}px;top:${num(-440 * s)}px"></div>`;
  } else {
    const lk = lockup(c, "lockup-stacked", 0, 0, 260);
    h += axis(c, { cx: W * 0.86, cy: H * 0.5, len: 1300, clipX: [Math.round(W * 0.72), W], W, H });
    h += lockup(c, "lockup-stacked", (W - lk.w) / 2, 150, 260).html;
    h += text(k.thanks, { x: W / 2, y: 760, fs: 120, color: c.fg, center: true });
    h += text(HOST, { x: W / 2, y: 940, fs: 40, color: c.muted, weight: 500, ls: -0.01, center: true });
  }
  return page(W, H, c, h);
}

// Card: visual on the left, title + sub on the right. Used by OG, rich push and the Play feature graphic.
function card(c, W, H, { visual, title, sub, fs, kicker = true, accent = false }) {
  const s = Math.round(H * (visual === "mark" ? 0.56 : 0.52)), x = Math.round(W * 0.092), y = Math.round((H - s) / 2);
  const tx = x + s + Math.round(W * 0.075);
  let h = axis(c, { cx: x + s / 2, cy: H / 2, len: s * 1.9, clipX: [0, tx - 28], W, H, th: 2 });
  if (visual === "mark") {
    const img = (s * 1024) / MARK; // symbol svg is a 1024 canvas around a 656 artwork box
    h += markImg(c, x + s / 2 - img / 2, y + s / 2 - img / 2, img);
  } else h += visual === "duel" ? duel(c, x, y, s) : board(c, x, y, s);
  const lines = Array.isArray(title) ? title.length : 1;
  const blockH = lines * fs * LH + (sub ? fs * 0.3 + fs * 0.4 * LH * 2 : 0);
  const kick = kicker ? Math.round(H * 0.09) : 0;
  const ty = Math.round((H - blockH - kick) / 2) + kick;
  if (kicker) {
    const f = c.L("wordmark"), [vw, vh] = vb(f), ih = H * 0.075, sc = ih / vh;
    h += `<img data-c src="${uri(f)}" style="position:absolute;left:${num(tx - CLEAR * sc)}px;top:${num(ty - kick - CLEAR * sc + H * 0.01)}px;width:${num(vw * sc)}px;height:${num(ih)}px">`;
  }
  h += text(title, { x: tx, y: ty, fs, color: c.fg, accentLast: accent ? c.accent : null });
  if (sub) h += text(sub, { x: tx, y: ty + lines * fs * LH + fs * 0.3, fs: Math.round(fs * 0.4), color: c.muted, weight: 500, ls: -0.01, maxw: W - tx - x, fit: 2 });
  return page(W, H, c, h);
}

// ---------- output ----------
const out = [];
const put = (rel, buf, meta) => {
  const abs = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, buf);
  out.push({ rel, ...meta });
};

const browser = await launch();
try {
  const R = (html, W, H, o) => renderPage(browser, html, W, H, o);
  const P = T.platforms;
  const dark = ctx("signatureDark");

  // 1. Platform matrix from tokens
  for (const [key, d] of Object.entries(P)) {
    if (!d.group) continue;
    const dir = `assets/brand/platforms/${d.group}/`;
    const { width: W, height: H } = d;
    if (d.kind === "avatar") {
      put(`${dir}${key}.png`, await R(avatar(dark, W, d.safe), W, H, { name: key }), { W, H });
      continue;
    }
    for (const pk of d.polarities) {
      const c = ctx(pk);
      for (const L of LANGS) {
        const tag = `${SHORT[pk]}-${L}`;
        if (d.kind === "post") put(`${dir}${key}-${tag}.png`, await R(post(c, L, W, H), W, H, { name: `${key}-${tag}` }), { W, H });
        else if (d.kind === "story") {
          const avoid = [{ x0: 0, y0: 0, x1: W, y1: d.topSafe }, { x0: 0, y0: H - d.bottomSafe, x1: W, y1: H }];
          put(`${dir}${key}-${tag}.png`, await R(story(c, L, W, H, d.topSafe, d.bottomSafe), W, H, { avoid, name: `${key}-${tag}` }), { W, H });
        } else if (d.kind === "banner") {
          let o;
          if (d.centerSafe) {
            const x0 = (W - d.centerSafe.width) / 2, y0 = (H - d.centerSafe.height) / 2;
            o = { safe: { y0, h: d.centerSafe.height }, check: { inside: { x0, y0, x1: x0 + d.centerSafe.width, y1: y0 + d.centerSafe.height } } };
          } else {
            const a = d.leftBottomAvoid, rect = { x0: 0, y0: H - a.height, x1: a.width, y1: H };
            o = { avoid: rect, check: { avoid: [rect] } };
          }
          put(`${dir}${key}-${tag}.png`, await R(banner(c, L, W, H, o), W, H, { ...o.check, name: `${key}-${tag}` }), { W, H });
        } else if (d.kind === "slides") {
          for (const s of d.slides) put(`${dir}${key}-${s}-${L}.png`, await R(pitch(c, L, W, H, s), W, H, { name: `${key}-${s}-${L}` }), { W, H });
        }
      }
    }
  }

  // 2. OG cards (1200x630, opaque), wired in src/config/og.ts
  const { width: OW, height: OH } = T.og;
  for (const L of LANGS) {
    const k = COPY[L];
    const cards = {
      home: card(dark, OW, OH, { visual: "mark", title: k.hero, fs: 84, accent: true }),
      room: card(dark, OW, OH, { visual: "duel", title: k.room, sub: k.roomSub, fs: 66 }),
      daily: card(dark, OW, OH, { visual: "board", title: k.daily, sub: k.dailySub, fs: 96 }),
    };
    for (const [name, html] of Object.entries(cards)) put(`public/og/og-${name}-${L}.png`, await R(html, OW, OH, { name: `og-${name}-${L}` }), { W: OW, H: OH });
  }
  fs.copyFileSync(path.join(ROOT, "public/og/og-home-en.png"), path.join(ROOT, "public/og-image.png"));

  // 3. Play feature graphic + iOS rich push
  for (const L of LANGS) {
    const k = COPY[L];
    put(`assets/store/android/feature-graphic-${L}.png`, await R(card(dark, 1024, 500, { visual: "mark", title: k.hero, sub: k.sub, fs: 62, accent: true }), 1024, 500, { name: `feature-${L}` }), { W: 1024, H: 500 });
    put(`assets/store/ios/rich-push-daily-${L}.png`, await R(card(dark, 1038, 520, { visual: "board", title: k.dailyPush, sub: k.dailyPushSub, fs: 78, kicker: false }), 1038, 520, { name: `push-daily-${L}` }), { W: 1038, H: 520 });
    put(`assets/store/ios/rich-push-rematch-${L}.png`, await R(card(dark, 1038, 520, { visual: "duel", title: k.rematch, sub: k.rematchSub, fs: 92, kicker: false }), 1038, 520, { name: `push-rematch-${L}` }), { W: 1038, H: 520 });
  }

  // 4. Press kit WebP (q = pressKit.webpQuality), alpha preserved
  const pngDir = path.join(ROOT, "assets/brand/press-kit/png");
  for (const f of fs.readdirSync(pngDir).sort()) {
    const buf = await toWebp(browser, fs.readFileSync(path.join(pngDir, f)), T.pressKit.webpQuality / 100);
    put(`assets/brand/press-kit/webp/${f.replace(".png", ".webp")}`, buf, { W: 0, H: 0 });
  }
} finally {
  await browser.close();
}
console.log(`platform stage: ${out.length} files, ${report.renders} renders, ${report.textNodes} text nodes, fonts: ${Array.from(report.fonts).join(", ")}`);
for (const o of out) console.log(`  ${o.rel}${o.W ? ` ${o.W}x${o.H}` : ""}`);
