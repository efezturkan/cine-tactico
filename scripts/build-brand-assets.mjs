#!/usr/bin/env node
// Brand asset pipeline: single source of truth = assets/brand/brand-tokens.json.
// Everything is generated from parametric vector geometry; rasters are rendered
// directly from the SVG at each target size (never resized from another raster).
// Usage: npm run assets:brand   (deterministic: same tokens -> same bytes)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { Resvg } from "@resvg/resvg-js";
import { buildLockups } from "./brand-lockups.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const T = JSON.parse(readFileSync(join(ROOT, "assets/brand/brand-tokens.json"), "utf8"));
const C = T.color;
const G = T.logo;
const N = G.canvas;

// ---------- geometry ----------
const n = (v) => String(Math.round(v * 1000) / 1000);
const rot = (pts) => pts.map(([x, y]) => [N - x, N - y]);

// Sutherland-Hodgman against the half-plane x + y <= d.
function clipDiag(poly, d) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ia = a[0] + a[1] <= d;
    const ib = b[0] + b[1] <= d;
    if (ia) out.push(a);
    if (ia !== ib) {
      const t = (d - a[0] - a[1]) / (b[0] - a[0] + b[1] - a[1]);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  return out;
}

// Amber half as polygons: [outline, window, ...holes]; evenodd fill.
function amberPolys(p) {
  const o = G.outer;
  const inner = o + G.bar;
  const D = G.innerDiagonal;
  const outline = [
    [o, o],
    [G.topEdgeEnd, o],
    G.tip,
    [G.tip[1], G.tip[0]],
    [o, G.topEdgeEnd],
  ];
  const win = [
    [inner, inner],
    [inner, D - inner],
    [D - inner, inner],
  ];
  const holes = [];
  const lo = o + p.margin;
  const hi = lo + p.across;
  holes.push([[lo, lo], [hi, lo], [hi, hi], [lo, hi]]);
  for (let s = p.start; s + 0 < D - lo; s += p.pitch) {
    const top = clipDiag([[s, lo], [s + p.along, lo], [s + p.along, hi], [s, hi]], D);
    if (top.length >= 3) holes.push(top);
    const left = clipDiag([[lo, s], [hi, s], [hi, s + p.along], [lo, s + p.along]], D);
    if (left.length >= 3) holes.push(left);
  }
  return [outline, win, ...holes];
}

const pathOf = (polys) =>
  polys.map((poly) => "M" + poly.map(([x, y]) => `${n(x)} ${n(y)}`).join("L") + "Z").join("");

// variant: "full" (>40px), "compact" (<=40px, fewer larger holes),
// "micro" (<=24px: no holes, wider gap so both halves stay separate at 16px).
export function markPaths(variant = "full") {
  if (variant === true) variant = "compact";
  const polys = amberPolys(variant === "full" ? G.full : G.compact);
  const shift = variant === "micro" ? G.micro.gapShift : 0;
  const a = (variant === "micro" ? polys.slice(0, 2) : polys).map((poly) => poly.map(([x, y]) => [x - shift, y - shift]));
  const w = (variant === "micro" ? polys.slice(0, 2) : polys).map((poly) => rot(poly).map(([x, y]) => [x + shift, y + shift]));
  return { amber: pathOf(a), white: pathOf(w) };
}

// ---------- svg builders ----------
const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
const markGroup = (fillA, fillW, compact) => {
  const m = markPaths(compact);
  return `<path fill="${fillA}" fill-rule="evenodd" d="${m.amber}"/><path fill="${fillW}" fill-rule="evenodd" d="${m.white}"/>`;
};
const gradient = (id, a, b) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

// A canvas of W x H; background (solid colour, gradient pair or none);
// the 1024-unit mark centred and scaled by `scale` (px per logo unit).
function compose({ w, h, bg, scale, fillA, fillW, compact = "full", mono = false, radius = 0, title = "Crosscut" }) {
  let defs = "";
  let bgEl = "";
  if (Array.isArray(bg)) {
    defs = `<defs>${gradient("bg", bg[0], bg[1])}</defs>`;
    bgEl = `<rect width="${w}" height="${h}" rx="${radius}" fill="url(#bg)"/>`;
  } else if (bg) {
    bgEl = `<rect width="${w}" height="${h}" rx="${radius}" fill="${bg}"/>`;
  }
  const tx = (w - N * scale) / 2;
  const ty = (h - N * scale) / 2;
  let body;
  if (mono) {
    const m = markPaths(compact);
    body = `<path fill="${fillA}" fill-rule="evenodd" d="${m.amber}${m.white}"/>`;
  } else {
    body = markGroup(fillA, fillW, compact);
  }
  return `${XML}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>${title}</title>${defs}${bgEl}<g transform="translate(${n(tx)} ${n(ty)}) scale(${n(scale)})">${body}</g></svg>\n`;
}

// Mark circumradius from the canvas centre, used for safe-zone maths.
const CIRC = Math.hypot(G.tip[0] - N / 2, G.tip[1] - N / 2) + 0; // 447 for the tip
const circumradius = () => {
  const m = [G.tip, [G.tip[1], G.tip[0]], ...rot([G.tip, [G.tip[1], G.tip[0]]])];
  return Math.max(...m.map(([x, y]) => Math.hypot(x - N / 2, y - N / 2)), CIRC);
};

const SVG = {
  master: compose({ w: N, h: N, bg: [C.obsidianTop, C.obsidianBottom], scale: 1, fillA: C.amber, fillW: C.ceramicWhite, title: "Crosscut app icon" }),
  dark: compose({ w: N, h: N, bg: null, scale: 1, fillA: C.amber, fillW: C.ceramicWhite, title: "Crosscut mark (dark surfaces)" }),
  light: compose({ w: N, h: N, bg: null, scale: 1, fillA: C.amber, fillW: C.graphite, title: "Crosscut mark (light surfaces)" }),
  mono: compose({ w: N, h: N, bg: null, scale: 1, fillA: C.monochrome, fillW: C.monochrome, mono: true, title: "Crosscut mark (monochrome)" }),
  favicon: compose({ w: N, h: N, bg: [C.obsidianTop, C.obsidianBottom], scale: 1.12, fillA: C.amber, fillW: C.ceramicWhite, compact: "compact", radius: 229, title: "Crosscut" }),
};

// ---------- png / ico encoders (deterministic) ----------
const CRC = new Uint32Array(256).map((_, i) => {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
// colorType 2 = RGB (no alpha channel), 6 = RGBA. Always tagged sRGB.
function encodePng(w, h, rgba, withAlpha) {
  const bpp = withAlpha ? 4 : 3;
  const raw = Buffer.alloc((w * bpp + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * bpp + 1);
    raw[row] = 0;
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4;
      const d = row + 1 + x * bpp;
      raw[d] = rgba[s];
      raw[d + 1] = rgba[s + 1];
      raw[d + 2] = rgba[s + 2];
      if (withAlpha) raw[d + 3] = rgba[s + 3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = withAlpha ? 6 : 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("sRGB", Buffer.from([0])),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const render = (svg, w) => new Resvg(svg, { fitTo: { mode: "width", value: w }, font: { loadSystemFonts: false } }).render();

function opaquePng(svg, w, h) {
  const r = render(svg, w);
  if (r.width !== w || r.height !== h) throw new Error(`size mismatch ${r.width}x${r.height} != ${w}x${h}`);
  const px = r.pixels;
  for (let i = 3; i < px.length; i += 4) if (px[i] !== 255) throw new Error("opaque output has transparent pixel");
  return encodePng(w, h, px, false);
}
function alphaPng(svg, w, h) {
  const r = render(svg, w);
  if (r.width !== w || r.height !== h) throw new Error(`size mismatch ${r.width}x${r.height} != ${w}x${h}`);
  return Buffer.from(r.asPng());
}

function encodeIco(entries) {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(entries.length, 4);
  let offset = 6 + 16 * entries.length;
  const dir = entries.map(({ size, png }) => {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size;
    e[1] = size >= 256 ? 0 : size;
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(png.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += png.length;
    return e;
  });
  return Buffer.concat([head, ...dir, ...entries.map((e) => e.png)]);
}

// ---------- outputs ----------
const out = [];
const put = (rel, data) => {
  const abs = join(ROOT, rel);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, data);
  out.push(rel);
};

const bgGrad = [C.obsidianTop, C.obsidianBottom];
const square = (px, scale, opts = {}) => compose({ w: px, h: px, bg: bgGrad, scale: (px / N) * scale, fillA: C.amber, fillW: C.ceramicWhite, compact: px <= G.microMaxPx ? "micro" : px <= G.compactMaxPx ? "compact" : "full", ...opts });

// 1. vector masters
put("assets/brand/logo-icon-master.svg", SVG.master);
put("assets/brand/logo-mark-dark.svg", SVG.dark);
put("assets/brand/logo-mark-light.svg", SVG.light);
put("assets/brand/logo-mark-monochrome.svg", SVG.mono);
put("public/favicon.svg", SVG.favicon);

// 1b. lockup family (Horizontal, Stacked, Wordmark x dark/light/mono), transparent, pure vector
for (const [name, svg] of Object.entries(buildLockups(T, markPaths, n))) put("assets/brand/lockups/" + name, svg);

// 2. iOS AppIcon: full square, no rounded corners, no alpha (RGB colour type 2)
const ios = "ios/App/App/Assets.xcassets/AppIcon.appiconset/";
put(ios + "AppIcon-512@2x.png", opaquePng(square(1024, 1), 1024, 1024));
put(ios + "AppIcon-Dark-512@2x.png", opaquePng(square(1024, 1, { bg: [C.obsidianBottom, C.pureBlack] }), 1024, 1024));
put(ios + "AppIcon-Tinted-512@2x.png", opaquePng(square(1024, 1, { bg: C.pureBlack, fillA: C.monochrome, fillW: C.monochrome, mono: true }), 1024, 1024));

// 2b. Store alternate icons (Light/Noir/Gold/Tech): same geometry, token colourways, full square, no alpha
for (const v of Object.values(T.variants)) {
  const col = (k) => C[k];
  const bg = v.bg.length === 2 ? [col(v.bg[0]), col(v.bg[1])] : col(v.bg[0]);
  const alt = (px) => compose({ w: px, h: px, bg, scale: px / N, fillA: col(v.a), fillW: col(v.w), compact: px <= G.microMaxPx ? "micro" : px <= G.compactMaxPx ? "compact" : "full" });
  put(`${ios}../${v.asset}.appiconset/${v.asset}-1024.png`.replace(`${ios}../`, "ios/App/App/Assets.xcassets/"), opaquePng(alt(1024), 1024, 1024));
  put(`public/shop-icons/${v.shop}.png`, opaquePng(alt(192), 192, 192));
}

// 3. iOS splash: OLED black, three scales (Capacitor 2732 convention)
const splashSvg = compose({ w: 2732, h: 2732, bg: C.pureBlack, scale: 1.25, fillA: C.amber, fillW: C.ceramicWhite, title: "Crosscut splash" });
const splash = opaquePng(splashSvg, 2732, 2732);
for (const f of ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]) put("ios/App/App/Assets.xcassets/Splash.imageset/" + f, splash);

// 4. web / PWA / SEO
put("public/apple-touch-icon.png", opaquePng(square(180, 1), 180, 180));
put("public/icon-192.png", opaquePng(square(192, 1), 192, 192));
put("public/icon-512.png", opaquePng(square(512, 1), 512, 512));
put("public/icon-1024.png", opaquePng(square(1024, 1), 1024, 1024));
const safe = (0.8 * 512) / 2 / circumradius(); // maskable: inside the central 80% circle
put("public/icon-maskable-512.png", opaquePng(compose({ w: 512, h: 512, bg: bgGrad, scale: safe, fillA: C.amber, fillW: C.ceramicWhite }), 512, 512));
const faviconAt = (s) => {
  const v = s <= G.microMaxPx ? "micro" : "compact";
  return compose({ w: N, h: N, bg: bgGrad, scale: 1.12, fillA: C.amber, fillW: C.ceramicWhite, compact: v, radius: 229 }).replace('width="1024" height="1024"', `width="${s}" height="${s}"`);
};
put("public/favicon.ico", encodeIco([16, 32, 48].map((s) => ({ size: s, png: alphaPng(faviconAt(s), s, s) }))));
put("public/og-image.png", opaquePng(compose({ w: 1200, h: 630, bg: bgGrad, scale: 400 / 656, fillA: C.amber, fillW: C.ceramicWhite, title: "Crosscut" }), 1200, 630));

// 5. Android prep: 108dp adaptive layers at 432px (xxxhdpi), mark inside the 66dp safe circle
const adaptive = (66 / 108) * 432 / 2 / circumradius();
put("assets/store/android/play-store-512.png", opaquePng(square(512, 1), 512, 512));
put("assets/store/android/ic_launcher_background.png", opaquePng(compose({ w: 432, h: 432, bg: bgGrad, scale: 1, fillA: C.amber, fillW: C.ceramicWhite }).replace(/<g .*<\/g>/, ""), 432, 432));
put("assets/store/android/ic_launcher_foreground.png", alphaPng(compose({ w: 432, h: 432, bg: null, scale: adaptive, fillA: C.amber, fillW: C.ceramicWhite }), 432, 432));
put("assets/store/android/ic_launcher_monochrome.png", alphaPng(compose({ w: 432, h: 432, bg: null, scale: adaptive, fillA: C.monochrome, fillW: C.monochrome, mono: true }), 432, 432));

// 6. social / press
put("assets/store/social/avatar-1080.png", opaquePng(compose({ w: 1080, h: 1080, bg: bgGrad, scale: (0.84 * 540) / circumradius(), fillA: C.amber, fillW: C.ceramicWhite }), 1080, 1080));
put("assets/store/social/mark-transparent-2048.png", alphaPng(compose({ w: 2048, h: 2048, bg: null, scale: 2, fillA: C.amber, fillW: C.ceramicWhite }), 2048, 2048));

console.log(`brand assets: ${out.length} files`);
for (const f of out) console.log("  " + f);
