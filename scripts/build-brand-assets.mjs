#!/usr/bin/env node
// Brand asset pipeline: single source of truth = assets/brand/brand-tokens.json.
// Everything is generated from parametric vector geometry; rasters are rendered
// directly from the SVG at each target size (never resized from another raster).
// Usage: npm run assets:brand   (deterministic: same tokens -> same bytes)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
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
  ink: compose({ w: N, h: N, bg: null, scale: 1, fillA: C.obsidianBottom, fillW: C.obsidianBottom, mono: true, title: "Crosscut mark (ink, for amber and light surfaces)" }),
  mono: compose({ w: N, h: N, bg: null, scale: 1, fillA: C.monochrome, fillW: C.monochrome, mono: true, title: "Crosscut mark (monochrome)" }),
  favicon: compose({ w: N, h: N, bg: [C.obsidianTop, C.obsidianBottom], scale: 1.12, fillA: C.amber, fillW: C.ceramicWhite, compact: "compact", radius: 229, title: "Crosscut" }),
};

// ---------- png / ico encoders (shared, deterministic: scripts/brand-png.cjs) ----------
const { encodePng, encodeIco } = createRequire(import.meta.url)("./brand-png.cjs");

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
put("assets/brand/logo-mark-ink.svg", SVG.ink);
put("public/icon.svg", SVG.favicon);
put("public/logo-mark.svg", SVG.dark);

// 1b. lockup family (Horizontal, Stacked, Wordmark x dark/light/mono), transparent, pure vector
const lockups = buildLockups(T, markPaths, n);
for (const [name, svg] of Object.entries(lockups)) put("assets/brand/lockups/" + name, svg);
// App UI (iOS ana ekran + Web üst çubuk) kilitli yatay lockup'ı bu dosyadan çizer: amblem + noktasız CROSSCUT
put("public/brand-lockup.svg", lockups["lockup-horizontal-dark.svg"]);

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
const splashSvg = compose({ w: 2732, h: 2732, bg: C.obsidianBottom, scale: 1.25, fillA: C.amber, fillW: C.ceramicWhite, title: "Crosscut splash" });
const splash = opaquePng(splashSvg, 2732, 2732);
for (const f of ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]) put("ios/App/App/Assets.xcassets/Splash.imageset/" + f, splash);

// 4. web / PWA / SEO
put("public/apple-touch-icon.png", opaquePng(square(180, 1), 180, 180));
put("public/icon-192.png", opaquePng(square(192, 1), 192, 192));
put("public/icon-512.png", opaquePng(square(512, 1), 512, 512));
put("public/icon-1024.png", opaquePng(square(1024, 1), 1024, 1024));
const safe = (0.8 * 512) / 2 / circumradius(); // maskable: inside the central 80% circle
put("public/icon-maskable-512.png", opaquePng(compose({ w: 512, h: 512, bg: bgGrad, scale: safe, fillA: C.amber, fillW: C.ceramicWhite }), 512, 512));
const safe192 = (0.8 * 192) / 2 / circumradius();
put("public/icon-maskable-192.png", opaquePng(compose({ w: 192, h: 192, bg: bgGrad, scale: safe192, fillA: C.amber, fillW: C.ceramicWhite, compact: "compact" }), 192, 192));
put("docs/release/web/icon.png", opaquePng(square(512, 1), 512, 512));
const faviconAt = (s) => {
  const v = s <= G.microMaxPx ? "micro" : "compact";
  return compose({ w: N, h: N, bg: bgGrad, scale: 1.12, fillA: C.amber, fillW: C.ceramicWhite, compact: v, radius: 229 }).replace('width="1024" height="1024"', `width="${s}" height="${s}"`);
};
put("public/favicon.ico", encodeIco([16, 32, 48].map((s) => ({ size: s, png: alphaPng(faviconAt(s), s, s) }))));
// public/og-image.png and public/og/* are written by the platform stage (scripts/brand-platforms.mjs)

// 5. Android prep: 108dp adaptive layers at 432px (xxxhdpi), mark inside the 66dp safe circle
const adaptive = (66 / 108) * 432 / 2 / circumradius();
put("assets/store/android/play-store-512.png", opaquePng(square(512, 1), 512, 512));
put("assets/store/android/ic_launcher_background.png", opaquePng(compose({ w: 432, h: 432, bg: bgGrad, scale: 1, fillA: C.amber, fillW: C.ceramicWhite }).replace(/<g .*<\/g>/, ""), 432, 432));
put("assets/store/android/ic_launcher_foreground.png", alphaPng(compose({ w: 432, h: 432, bg: null, scale: adaptive, fillA: C.amber, fillW: C.ceramicWhite }), 432, 432));
put("assets/store/android/ic_launcher_monochrome.png", alphaPng(compose({ w: 432, h: 432, bg: null, scale: adaptive, fillA: C.monochrome, fillW: C.monochrome, mono: true }), 432, 432));

// 6. social / press
put("assets/store/social/avatar-1080.png", opaquePng(compose({ w: 1080, h: 1080, bg: bgGrad, scale: (0.84 * 540) / circumradius(), fillA: C.amber, fillW: C.ceramicWhite }), 1080, 1080));
put("assets/store/social/mark-transparent-2048.png", alphaPng(compose({ w: 2048, h: 2048, bg: null, scale: 2, fillA: C.amber, fillW: C.ceramicWhite }), 2048, 2048));


// 7. Android shell: adaptive icon (foreground inside the 66dp safe circle, #08080A background), legacy + round
// launchers, themed monochrome layer, density splashes, Android 12 splash icon, 24dp notification silhouette.
const RES = "android/app/src/main/res/";
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const adaptiveScale = (px) => ((66 / 108) * px) / 2 / circumradius();
for (const [d, k] of Object.entries(DENS)) {
  const legacy = Math.round(48 * k);
  const layer = Math.round(108 * k);
  const rounded = (rx) => compose({ w: N, h: N, bg: bgGrad, scale: 1, fillA: C.amber, fillW: C.ceramicWhite, radius: rx, compact: legacy <= G.compactMaxPx ? "compact" : "full" });
  put(`${RES}mipmap-${d}/ic_launcher.png`, alphaPng(rounded(229).replace('width="1024" height="1024"', `width="${legacy}" height="${legacy}"`), legacy, legacy));
  put(`${RES}mipmap-${d}/ic_launcher_round.png`, alphaPng(rounded(512).replace('width="1024" height="1024"', `width="${legacy}" height="${legacy}"`), legacy, legacy));
  put(`${RES}mipmap-${d}/ic_launcher_foreground.png`, alphaPng(compose({ w: layer, h: layer, bg: null, scale: adaptiveScale(layer), fillA: C.amber, fillW: C.ceramicWhite }), layer, layer));
  put(`${RES}mipmap-${d}/ic_launcher_monochrome.png`, alphaPng(compose({ w: layer, h: layer, bg: null, scale: adaptiveScale(layer), fillA: C.monochrome, fillW: C.monochrome, mono: true }), layer, layer));
  const stat = Math.round(24 * k);
  put(`${RES}drawable-${d}/ic_stat_crosscut.png`, alphaPng(compose({ w: stat, h: stat, bg: null, scale: (stat / N) * 1.4, fillA: C.monochrome, fillW: C.monochrome, mono: true, compact: "micro" }), stat, stat));
}
// splash per existing bucket size (dark #08080A, mark = 30% of the short side)
const splashSizes = { "drawable": [480, 320], "drawable-land-mdpi": [480, 320], "drawable-land-hdpi": [800, 480], "drawable-land-xhdpi": [1280, 720], "drawable-land-xxhdpi": [1600, 960], "drawable-land-xxxhdpi": [1920, 1280], "drawable-port-mdpi": [320, 480], "drawable-port-hdpi": [480, 800], "drawable-port-xhdpi": [720, 1280], "drawable-port-xxhdpi": [960, 1600], "drawable-port-xxxhdpi": [1280, 1920] };
for (const [dir, [w, h]] of Object.entries(splashSizes)) {
  put(`${RES}${dir}/splash.png`, opaquePng(compose({ w, h, bg: C.obsidianBottom, scale: (0.3 * Math.min(w, h)) / 656, fillA: C.amber, fillW: C.ceramicWhite }), w, h));
}
// Android 12+ splash: 288dp canvas at xxxhdpi, icon inside the 192dp circle the system mask keeps
put(`${RES}drawable-nodpi/ic_splash_icon.png`, alphaPng(compose({ w: 1152, h: 1152, bg: null, scale: (0.5 * (192 / 288) * 1152) / circumradius(), fillA: C.amber, fillW: C.ceramicWhite }), 1152, 1152));
// 24dp notification silhouette: pure white, single path, no holes (Android tints it; a holed mark turns to mush)
const sil = markPaths("micro");
const silD = sil.amber + sil.white;
const silS = 1.4;
const silT = (N - N * silS) / 2;
put("assets/store/android/ic_stat_crosscut.svg", `${XML}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><title>Crosscut notification silhouette</title><g transform="translate(${n(silT * 24 / N)} ${n(silT * 24 / N)}) scale(${n((24 / N) * silS)})"><path fill="${C.monochrome}" fill-rule="evenodd" d="${silD}"/></g></svg>\n`);
const vd = `<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android"\n    android:width="24dp"\n    android:height="24dp"\n    android:viewportWidth="1024"\n    android:viewportHeight="1024">\n    <group android:translateX="${n(silT)}" android:translateY="${n(silT)}" android:scaleX="${silS}" android:scaleY="${silS}">\n        <path\n            android:fillColor="${C.monochrome}"\n            android:fillType="evenOdd"\n            android:pathData="${silD}" />\n    </group>\n</vector>\n`;
put(`${RES}drawable/ic_stat_crosscut.xml`, vd);
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>\n</adaptive-icon>\n`;
put(`${RES}mipmap-anydpi-v26/ic_launcher.xml`, adaptiveXml);
put(`${RES}mipmap-anydpi-v26/ic_launcher_round.xml`, adaptiveXml);
put(`${RES}values/crosscut_colors.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${C.obsidianBottom}</color>\n    <color name="splash_background">${C.obsidianBottom}</color>\n    <color name="notification_accent">${C.amber}</color>\n    <color name="colorPrimary">${C.obsidianBottom}</color>\n    <color name="colorPrimaryDark">${C.obsidianBottom}</color>\n    <color name="colorAccent">${C.amber}</color>\n</resources>\n`);
put(`${RES}drawable/splash.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n    <item android:drawable="@color/splash_background" />\n    <item\n        android:gravity="center"\n        android:width="120dp"\n        android:height="120dp"\n        android:drawable="@drawable/ic_splash_icon" />\n</layer-list>\n`);

// 8. Press kit: outlined SVG lockups + symbols, transparent @3x PNG (WebP is written by the platform stage)
const KIT = "assets/brand/press-kit/";
const lockSvgs = buildLockups(T, markPaths, n);
const kitSvgs = { ...lockSvgs, "symbol-dark.svg": SVG.dark, "symbol-light.svg": SVG.light, "symbol-mono.svg": SVG.mono, "symbol-ink.svg": SVG.ink };
for (const [name, svg] of Object.entries(kitSvgs)) {
  put(KIT + "svg/" + name, svg);
  const fam = name.startsWith("lockup-horizontal") ? "horizontal" : name.startsWith("lockup-stacked") ? "stacked" : name.startsWith("wordmark") ? "wordmark" : "symbol";
  const r = new Resvg(svg, { fitTo: { mode: "width", value: T.pressKit.logicalWidth[fam] * T.pressKit.pngScale }, font: { loadSystemFonts: false } }).render();
  put(KIT + "png/" + name.replace(".svg", "@3x.png"), Buffer.from(r.asPng()));
}

console.log(`brand assets: ${out.length} files`);
for (const f of out) console.log("  " + f);
