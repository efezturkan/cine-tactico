#!/usr/bin/env node
// Growth stage of the brand system: three repeatable organic social formats, TR + EN.
//   hook-3x3    interactive 3x3 hook (row/column clue headers, one open cell)
//   craft-log   calm build-in-public notes about real product decisions
//   ritual-1v1  Frame of the Day result mosaic (score x/9 = exactly x lit cells) and 1v1 challenge / rematch
// Sizes, polarities, safe areas and forbidden phrases live in brand-tokens.json (growth); copy lives in
// brand-copy.json (TR and EN written natively, not translated). Run through `npm run assets:brand-system`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, launch, renderPage, report } from "./brand-render.mjs";
import { T, LH, LANGS, SHORT, TOP, BOT, CLEAR, ctx, page, num, text, lockup, axis, duel, uri, vb } from "./brand-templates.mjs";

export const GROWTH = T.growth;
export const COPY = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/brand/brand-copy.json"), "utf8"));
// Spoiler-free lit order for the result mosaic: the first `score` cells in this order are lit.
// craft-log notes are about the real product; each carries a quiet mosaic with its own composition.
export const CRAFT = { catalog: { score: 3, align: "center" }, sound: { score: 1, align: "right" }, offline: { score: 5, align: "left" } };
export const LIT_ORDER = [4, 0, 8, 2, 6, 1, 7, 3, 5];

const unit = (fs_) => LH * fs_ + (TOP + BOT) * fs_; // height of one text line incl. the TR top safe margin

// ---------- text pieces ----------
function label(c, txt, { x, y, w, fs, align = "left", color = c.muted, weight = 600 }) {
  const tf = align === "center" ? "translateX(-50%)" : align === "right" ? "translateX(-100%)" : "none";
  return `<div class="t" data-c data-fit="1" data-shrink="${num(w)}" style="left:${num(x)}px;top:${num(y)}px;transform:${tf};text-align:${align};font-size:${num(fs)}px;line-height:${LH};padding-top:${TOP}em;padding-bottom:${BOT}em;font-weight:${weight};letter-spacing:-0.01em;color:${color}"><span>${txt}</span></div>`;
}

function block(c, { x, y, w, label: lab, head, sub, fsH, fsB = fsH, accent = true }) {
  const fsL = fsB * 0.32, fsS = fsB * 0.42;
  let h = "", yy = y;
  if (lab) { h += text(lab, { x, y: yy, fs: fsL, color: c.muted, weight: 600, ls: -0.01, shrink: w }); yy += unit(fsL) + fsB * 0.16; }
  if (head) { h += text(head, { x, y: yy, fs: fsH, color: c.fg, accentLast: accent ? c.accent : null, shrink: w }); yy += head.length * LH * fsH + (TOP + BOT) * fsH + fsB * 0.2; }
  if (sub) {
    const lines = Math.min(3, Math.max(1, Math.ceil((sub.length * 0.5 * fsS) / w)));
    h += text(sub, { x, y: yy, fs: fsS, color: c.muted, weight: 500, ls: -0.01, maxw: w, fit: 3 });
    yy += lines * LH * fsS + (TOP + BOT) * fsS;
  }
  return { html: h, h: yy - y };
}

// ---------- visuals ----------
function mosaic(c, x, y, size, score) {
  const g = size * 0.04, cs = (size - 2 * g) / 3, r = cs * 0.14, cells = [];
  let h = `<div class="a" data-c style="left:${num(x)}px;top:${num(y)}px;width:${num(size)}px;height:${num(size)}px">`;
  for (let i = 0; i < 9; i++) {
    const col = i % 3, row = (i / 3) | 0, lit = LIT_ORDER.indexOf(i) < score;
    const cx = col * (cs + g), cy = row * (cs + g);
    cells.push({ x: Math.round(x + cx + cs / 2), y: Math.round(y + cy + cs / 2), lit });
    h += `<div class="a"${lit ? " data-lit" : ""} style="left:${num(cx)}px;top:${num(cy)}px;width:${num(cs)}px;height:${num(cs)}px;border-radius:${num(r)}px;background:${lit ? c.hit : c.cell}"></div>`;
  }
  return { html: h + "</div>", cells };
}

const GRID = { hw: 0.27, g: 0.02, head: 0.36 };
const gridCs = (w) => (w - w * GRID.hw - 3 * w * GRID.g) / 3;
const gridAspect = () => { const w = 1000, cs = gridCs(w), g = w * GRID.g; return (cs * GRID.head + g + 3 * cs + 2 * g) / w; };

// Row and column clue headers with one open cell: the cross of "Nolan" and "DiCaprio".
function clueGrid(c, k, x, y, w) {
  const g = w * GRID.g, hw = w * GRID.hw, cs = gridCs(w), hh = cs * GRID.head, r = cs * 0.14, fs = cs * 0.2;
  const hy = (cy, ch) => cy + (ch - unit(fs)) / 2;
  let h = "";
  k.cols.forEach((t, i) => { h += label(c, t, { x: x + hw + g + i * (cs + g) + cs / 2, y: hy(y, hh), w: cs - 8, fs, align: "center" }); });
  k.rows.forEach((t, j) => { h += label(c, t, { x: x + hw - 6, y: hy(y + hh + g + j * (cs + g), cs), w: hw - 14, fs, align: "right" }); });
  h += `<div class="a" data-c style="left:${num(x + hw + g)}px;top:${num(y + hh + g)}px;width:${num(3 * cs + 2 * g)}px;height:${num(3 * cs + 2 * g)}px">`;
  for (let i = 0; i < 9; i++) {
    const col = i % 3, row = (i / 3) | 0, open = i === 0;
    h += `<div class="a" style="left:${num(col * (cs + g))}px;top:${num(row * (cs + g))}px;width:${num(cs)}px;height:${num(cs)}px;border-radius:${num(r)}px;background:${open ? c.hit : c.cell}">${open ? `<div class="t" style="left:50%;top:50%;transform:translate(-50%,-52%);font-size:${num(cs * 0.55)}px;line-height:1;font-weight:700;color:${c.duelAInk}">?</div>` : ""}</div>`;
  }
  return { html: h + "</div>", box: { x: x + hw + g, y: y + hh + g, w: 3 * cs + 2 * g, h: 3 * cs + 2 * g } };
}

// ---------- scene ----------
// One engine for all formats: portrait stacks lockup / text / visual, wide puts text left and visual right.
function scene(c, L, S, fmt, item) {
  const { W, H, kind } = S, wide = W > H, p = kind === "x" ? 76 : 92;
  const R = { x0: p, x1: W - p, y0: kind === "story" ? S.topSafe + 24 : p, y1: kind === "story" ? H - S.bottomSafe - 24 : H - p };
  const k = COPY[fmt][item][L];
  const fsH = wide ? H * 0.084 : W * 0.095;
  const isDaily = item.startsWith("daily");
  const score = isDaily ? Number(item.split("-")[1]) : 0;
  const head = isDaily ? [`${score}/9`] : k.head;
  const fsHead = isDaily ? fsH * 1.6 : fsH;
  const accentFmt = fmt !== "craft-log";
  const out = { html: "", cells: null, score: isDaily ? score : null };
  const lock = (x, y, mh) => lockup(c, "lockup-horizontal", x, y, mh);
  const mh = wide ? H * 0.075 : W * 0.058;
  const textW = wide ? (R.x1 - R.x0) * 0.51 : R.x1 - R.x0;

  // visual factory: (x, y, w) -> {html, h}; aspect = h / w
  let vis, aspect;
  if (fmt === "hook-3x3") { aspect = gridAspect(); vis = (x, y, w) => { const g = clueGrid(c, k, x, y, w); return { html: g.html, h: w * aspect, box: g.box }; }; }
  else if (isDaily || fmt === "craft-log") { aspect = 1; vis = (x, y, w) => { const m = mosaic(c, x, y, w, isDaily ? score : CRAFT[item].score); if (isDaily) out.cells = m.cells; return { html: m.html, h: w }; }; }
  else { aspect = 1; vis = (x, y, w) => ({ html: duel(c, x, y, w), h: w }); }

  const useAxis = fmt !== "craft-log";
  const showLock = true;
  const lockAtRight = fmt === "craft-log" && item === "sound";
  const lockBottom = fmt === "craft-log" && item === "offline";
  const align = fmt === "craft-log" ? CRAFT[item].align : "center";
  const cap = fmt === "craft-log" ? 0.62 : 1;
  const axisFor = (V, vx, vy, vw, vh) => { const b = V.box || { x: vx, y: vy, w: vw, h: vh }; return axis(c, { cx: b.x + b.w / 2, cy: b.y + b.h / 2, len: b.w * 1.7, clip: [Math.max(b.y - 30, R.y0), Math.min(b.y + b.h + 30, R.y1)], clipX: [Math.max(b.x - 30, 0), Math.min(b.x + b.w + 30, W)], W, H, th: 2 }); };
  let h = "";
  if (wide) {
    const tb = block(c, { x: R.x0, y: 0, w: textW, label: k.label, head, sub: k.sub, fsH: fsHead, fsB: fsH, accent: accentFmt });
    const colX = R.x0 + (R.x1 - R.x0) * 0.58, colW = (R.x1 - R.x0) * 0.42;
    const vw = Math.min(colW * cap, ((R.y1 - R.y0) * (isDaily || fmt === "ritual-1v1" ? 0.9 : 0.86)) / aspect);
    const vh = vw * aspect, vx = colX + (colW - vw) / 2, vy = R.y0 + (R.y1 - R.y0 - vh) / 2;
    const ty = R.y0 + (R.y1 - R.y0 - tb.h) / 2 + (showLock ? mh * 0.5 : 0);
    const V = vis(vx, vy, vw);
    if (useAxis) h += axisFor(V, vx, vy, vw, vh);
    if (showLock) h += lock(lockAtRight ? R.x1 - lock(0, 0, mh).w : R.x0, lockBottom ? R.y1 - mh : R.y0, mh).html;
    h += block(c, { x: R.x0, y: ty, w: textW, label: k.label, head, sub: k.sub, fsH: fsHead, fsB: fsH, accent: accentFmt }).html;
    h += V.html;
  } else {
    let y = R.y0;
    const lw = lock(0, 0, mh).w;
    if (showLock && !lockBottom) { h += lock(lockAtRight ? R.x1 - lw : R.x0, y, mh).html; y += mh + (wide ? 0 : W * 0.07); }
    else y += 0;
    const tb = block(c, { x: R.x0, y, w: textW, label: k.label, head, sub: k.sub, fsH: fsHead, fsB: fsH, accent: accentFmt });
    const gap = H * 0.035, y2 = y + tb.h + gap;
    const bottom = R.y1 - (lockBottom ? mh + gap : 0);
    const availH = bottom - y2, vw = Math.min((R.x1 - R.x0) * cap, availH / aspect), vh = vw * aspect;
    const vx = align === "right" ? R.x1 - vw : align === "left" ? R.x0 : R.x0 + (R.x1 - R.x0 - vw) / 2, vy = y2 + (availH - vh) / 2;
    const V = vis(vx, vy, vw);
    if (useAxis) h += axisFor(V, vx, vy, vw, vh);
    h += tb.html + V.html;
    if (lockBottom) h += lock(R.x0, R.y1 - mh, mh).html;
  }
  out.html = page(W, H, c, h);
  out.R = R;
  return out;
}

// Render one growth image. Exported so tests can stress the layout with longer copy.
export async function renderGrowth(browser, { fmt, item, pol, size, lang, copy }) {
  const S = { ...GROWTH.sizes[size], kind: size };
  const c = ctx(pol);
  if (copy) COPY[fmt][item][lang] = copy;
  const sc = scene(c, lang, S, fmt, item);
  const avoid = size === "story" ? [{ x0: 0, y0: 0, x1: S.width, y1: S.topSafe }, { x0: 0, y0: S.height - S.bottomSafe, x1: S.width, y1: S.height }] : [];
  const buf = await renderPage(browser, sc.html.replace(/^/, ""), S.width, S.height, { avoid, inside: { x0: 0, y0: 0, x1: S.width, y1: S.height }, overlap: true, minShrink: GROWTH.minShrink, name: `${fmt}/${item}-${SHORT[pol]}-${size}-${lang}` });
  return { buf, cells: sc.cells, score: sc.score };
}
// Allow tests to render with the sizes as W/H keys.
for (const s of Object.values(GROWTH.sizes)) { s.W = s.width; s.H = s.height; }

// ---------- stage ----------
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const out = [];
  fs.rmSync(path.join(ROOT, GROWTH.dir), { recursive: true, force: true }); // no stale formats survive a rename
  const browser = await launch();
  try {
    for (const [fmt, def] of Object.entries(GROWTH.formats)) for (const [item, pols] of Object.entries(def.items)) for (const pol of pols) for (const size of Object.keys(GROWTH.sizes)) for (const lang of LANGS) {
      const S = GROWTH.sizes[size], rel = `${GROWTH.dir}/${fmt}/${item}-${SHORT[pol]}-${size}-${lang}.png`;
      const r = await renderGrowth(browser, { fmt, item, pol, size, lang });
      fs.mkdirSync(path.dirname(path.join(ROOT, rel)), { recursive: true });
      fs.writeFileSync(path.join(ROOT, rel), r.buf);
      out.push({ file: rel, format: fmt, item, polarity: pol, size, lang, width: S.width, height: S.height, ...(r.score != null ? { score: r.score, cells: r.cells, hitColor: ctx(pol).hit, cellColor: ctx(pol).cell } : {}) });
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(ROOT, GROWTH.dir, "manifest.json"), JSON.stringify({ files: out }, null, 1) + "\n");
  console.log(`growth stage: ${out.length} files, ${report.renders} renders, ${report.textNodes} text nodes, fonts: ${Array.from(report.fonts).join(", ")}`);
  for (const o of out) console.log(`  ${o.file} ${o.width}x${o.height}`);
}
