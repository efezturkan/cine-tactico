// Shared building blocks for brand raster templates (platform matrix, OG cards, growth formats).
// Everything is token-driven: palettes from brand-tokens.json polarities, marks from the locked vector files.
import fs from "node:fs";
import path from "node:path";
import { ROOT, FONT_STACK } from "./brand-render.mjs";

export const T = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/brand/brand-tokens.json"), "utf8"));
export const POL = T.polarities;
export const G = T.typographyGuards;
export const LH = 1.16; // >= trInkEm (1.13): İ Ş Ğ Ü Ö Ç never touch the next line
export const TOP = G.trTopSafeEm;
export const BOT = G.trBottomSafeEm; // cedilla / descender room below the line box
export const SHORT = { signatureDark: "dark", editorialLight: "light", amberImpact: "impact" };
export const LANGS = ["tr", "en"];

export const uri = (rel) => "data:image/svg+xml;base64," + fs.readFileSync(path.join(ROOT, rel)).toString("base64");
export const vb = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").match(/viewBox="0 0 (\d+) (\d+)"/).slice(1).map(Number);
export const LB = "assets/brand/lockups/";
export const CLEAR = T.geometry.clearspaceUnit;
export const MARK = 656;
// ---------- polarity context ----------
export function ctx(key) {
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
export const page = (W, H, c, inner) => `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${c.bg};font-family:${FONT_STACK},system-ui;-webkit-font-smoothing:antialiased}
.a{position:absolute}
.t{position:absolute;width:max-content;letter-spacing:-0.03em;font-variant-numeric:tabular-nums}
.t span{display:block}
</style>${inner}<script>for(const el of document.querySelectorAll('[data-shrink]')){const m=+el.dataset.shrink;let f=parseFloat(getComputedStyle(el).fontSize);const f0=f;while(el.getBoundingClientRect().width>m&&f>f0*0.5){f-=1;el.style.fontSize=f+'px'}el.dataset.scale=(f/f0).toFixed(3)}</script>`;

export const num = (v) => Math.round(v * 100) / 100;

export function text(lines, { x, y, fs, color, weight = 700, ls = -0.03, maxw, accentLast = null, center = false, fit = null, shrink = null }) {
  const arr = Array.isArray(lines) ? lines : [lines];
  const spans = arr.map((l, i) => `<span style="color:${accentLast && i === arr.length - 1 ? accentLast : color}">${l}</span>`).join("");
  return `<div class="t" data-c data-fit="${fit || arr.length}"${shrink ? ` data-shrink="${shrink}"` : ""} style="left:${num(x)}px;top:${num(y)}px;${center ? "transform:translateX(-50%);text-align:center;" : ""}font-size:${num(fs)}px;line-height:${LH};padding-top:${TOP}em;padding-bottom:${BOT}em;font-weight:${weight};letter-spacing:${ls}em;color:${color};${maxw ? `max-width:${maxw}px;` : ""}">${spans}</div>`;
}

// Lockup placed so that its visible symbol starts at (x, y) with symbol height mh.
export function lockup(c, fam, x, y, mh) {
  const f = c.L(fam);
  const [w, h] = vb(f);
  const s = mh / MARK;
  const padX = CLEAR * s;
  const hasMark = fam !== "wordmark";
  const top = hasMark ? y - padX : y;
  return { html: `<img data-c src="${uri(f)}" style="position:absolute;left:${num(x - padX)}px;top:${num(top)}px;width:${num(w * s)}px;height:${num(h * s)}px">`, w: (w - 2 * CLEAR) * s, h: (h - 2 * CLEAR) * s };
}
export const markImg = (c, x, y, size) => `<img data-c src="${c.mark}" style="position:absolute;left:${num(x)}px;top:${num(y)}px;width:${num(size)}px;height:${num(size)}px">`;

export function axis(c, { cx, cy, len, clip, clipX, W, H, th = 3 }) {
  const [y0, y1] = clip || [0, H];
  const [x0, x1] = clipX || [0, W];
  return `<div class="a" data-d style="left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px;overflow:hidden"><div class="a" style="left:${num(cx - x0 - len / 2)}px;top:${num(cy - y0 - th / 2)}px;width:${len}px;height:${th}px;transform:rotate(-45deg);background:linear-gradient(90deg,transparent,${c.axis} 28%,${c.axis} 72%,transparent)"></div></div>`;
}

// 3x3 mosaic, spoiler-free: the 45-degree diagonal is lit.
export function board(c, x, y, size) {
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
export function duel(c, x, y, s) {
  const g = s * 0.035, r = s * 0.1, fs = s * 0.42;
  const num1 = (l, t, col) => `<div class="t" style="left:${num(l)}px;top:${num(t)}px;font-size:${num(fs)}px;line-height:1;color:${col};letter-spacing:-0.03em">1</div>`;
  return `<div class="a" data-c style="left:${num(x)}px;top:${num(y)}px;width:${num(s)}px;height:${num(s)}px;border-radius:${num(r)}px;overflow:hidden">
    <div class="a" style="inset:0;background:${c.duelA};clip-path:polygon(0 0,${num(s - g * 1.4)}px 0,0 ${num(s - g * 1.4)}px)"></div>
    <div class="a" style="inset:0;background:${c.duelB};clip-path:polygon(${num(s)}px ${num(g * 1.4)}px,${num(s)}px ${num(s)}px,${num(g * 1.4)}px ${num(s)}px)"></div>
    ${num1(s * 0.12, s * 0.06, c.duelAInk)}${num1(s * 0.55, s * 0.5, c.duelBInk)}</div>`;
}
