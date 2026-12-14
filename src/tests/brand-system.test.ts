import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("MARKA SİSTEMİ v1.0: TOKEN v2, WCAG KONTRASTI, LOCKUP AİLESİ, ANAYASA");

const root = path.resolve(__dirname, "../..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const exists = (rel: string) => fs.existsSync(path.join(root, rel));
const T = JSON.parse(read("assets/brand/brand-tokens.json"));

// ---------- WCAG 2.x göreli parlaklık ----------
const lin = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// ---------- 1. Token v2 ----------
assert(T.version === 2, "brand-tokens.json version = 2");
assert(T.color.amber === "#FF9F0A" && T.logo.canvas === 1024 && Object.keys(T.variants).length === 4, "v1 renk/logo/variants alanları geriye dönük korunur");

const S = T.semantic ?? {};
const hex = /^#[0-9A-F]{6}$/i;
const roles = ["bgPrimary", "bgElevated", "textPrimary", "textSecondary", "accentPrimary", "borderSubtle", "danger", "success"];
assert(roles.every((r) => hex.test(S.color?.[r] ?? "")), "semantic.color: 8 rolün hepsi 6 haneli hex");
assert(S.color?.bgPrimary === "#08080A" && S.color?.bgElevated === "#121216" && S.color?.textPrimary === "#F5F5F7" && S.color?.accentPrimary === "#FF9F0A", "semantic çekirdek renkler talimatla birebir");

const pairs: Array<{ fg: string; bg: string; min: number; kind: string; decorative?: boolean }> = S.pairs ?? [];
assert(pairs.length >= 9, `semantic.pairs en az 9 metin/zemin çifti (${pairs.length})`);
console.log("\n  Metin/zemin çifti                          oran    eşik   sonuç");
for (const p of pairs) {
  const fg = S.color[p.fg] ?? T.color[p.fg], bg = S.color[p.bg] ?? T.color[p.bg];
  const r = ratio(fg, bg);
  const ok = p.decorative ? true : r >= p.min;
  console.log(`  ${(p.fg + " / " + p.bg).padEnd(40)} ${r.toFixed(2).padStart(6)}  ${String(p.min).padStart(4)}   ${p.decorative ? "dekoratif (kapsam dışı)" : ok ? "AA geçer" : "KALIR"}`);
  assert(ok, `${p.fg} / ${p.bg} (${p.kind}) >= ${p.min}:1`);
  assert(p.decorative || (p.kind === "text" ? p.min >= 4.5 : p.min >= 3), `${p.fg} / ${p.bg}: eşik türüne uygun (metin 4.5, büyük/UI 3)`);
}
assert(S.color.textSecondary.toLowerCase() === "#98989d", "textSecondary uygulama temasıyla (--c-muted) aynı");

const Ty = T.typography ?? {};
assert(/SF Pro Display/.test(Ty.display?.family) && /Inter/.test(Ty.display?.family) && /Inter/.test(Ty.body?.family) && /JetBrains Mono/.test(Ty.mono?.family) && /SF Mono/.test(Ty.mono?.family), "typography: Display/Body/Mono yığınları");
assert(Ty.mono?.fontVariantNumeric === "tabular-nums" && Ty.display?.tracking === "-0.03em", "mono tabular-nums, display tracking -0.03em");
assert(["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "display"].every((k) => Number.isFinite(Ty.scale?.[k])) , "tipografik ölçek xs → display");
const sc = Object.values(Ty.scale ?? {}) as number[];
assert(sc.every((v, i) => i === 0 || v > sc[i - 1]), "ölçek kesin artan");

const Ge = T.geometry ?? {};
assert(Ge.cutAngleDeg === 45 && Ge.clearspaceUnit === T.logo.full.along, "geometry: 45° imza kesim, clearspaceUnit = 1× film deliği (full.along)");
assert(["sm", "md", "lg", "card", "pill"].every((k) => Number.isFinite(Ge.radius?.[k])), "geometry.radius sm/md/lg/card/pill");

const M = T.motion ?? {};
assert(M.fast === 120 && M.base === 220 && M.emphasis === 360 && M.reducedMotion === true, "motion: 120/220/360 ms + reducedMotion");
assert(M.easingStandard === "cubic-bezier(0.2, 0.8, 0.2, 1)" && /^cubic-bezier\(/.test(M.easingSnap ?? ""), "motion: easingStandard + easingSnap");
assert(M.blockingMaxMs <= 250, "motion: hamleyi bloke eden geçiş üst sınırı 250 ms (02 §5 bütçesi)");

const So = T.sound ?? {};
const events = ["tap", "cellLock", "correct", "wrong", "timerTick", "duelWin", "duelLose", "unlock"];
const haptics = ["light", "medium", "heavy", "success", "error"];
assert(So.session === "ambient" && So.interruptsOtherAudio === false && So.mixWithOthers === true, "sound: ambient, arka plan müziğini kesmez");
assert(events.every((e) => So.events?.[e]), "sound.events: 8 olayın hepsi tanımlı");
assert(events.every((e) => haptics.includes(So.events?.[e]?.haptic) || So.events?.[e]?.haptic === null), "sound.events: haptik seviyeleri izinli kümeden");
assert(So.events?.correct?.haptic === "success" && So.events?.wrong?.haptic === "error" && So.events?.tap?.haptic === "light", "haptik eşlemesi 02 §6 ile uyumlu (tap=light, correct=success, wrong=error)");

const P = T.platforms ?? {};
const want: Record<string, [number, number]> = {
  xAvatar: [1080, 1080], xBanner: [1500, 500], xPost: [1600, 900],
  igAvatar: [1080, 1080], igFeed: [1080, 1350], igStoryTikTok: [1080, 1920],
  linkedinLogo: [1080, 1080], linkedinBanner: [1584, 396], linkedinCard: [1200, 1500],
  youtubeBanner: [2560, 1440], pitchSlide: [1920, 1080], ogImage: [1200, 630],
};
for (const [k, [w, h]] of Object.entries(want)) assert(P[k]?.width === w && P[k]?.height === h, `platforms.${k} ${w}×${h}`);
assert(P.xAvatar?.circleSafe === 0.66 && P.xBanner?.leftBottomAvoid && P.igStoryTikTok?.topSafe === 250 && P.igStoryTikTok?.bottomSafe === 320, "güvenli bölgeler: xAvatar %66, xBanner sol-alt, story 250/320");
assert(P.youtubeBanner?.centerSafe?.width === 1546 && P.youtubeBanner?.centerSafe?.height === 423 && P.igFeed?.ratio === "4:5", "youtube centerSafe 1546×423, igFeed 4:5");

// ---------- 2. Lockup ailesi ----------
const L = "assets/brand/lockups/";
const families = ["lockup-horizontal", "lockup-stacked", "wordmark"];
const tones = ["dark", "light", "mono"];
const files = families.flatMap((f) => tones.map((t) => `${L}${f}-${t}.svg`));
assert(files.every(exists), "12 lockup SVG dosyası mevcut");
const clear = T.geometry?.clearspaceUnit ?? 0;
const bbox = (d: string) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const m of Array.from(d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g))) { const x = +m[1], y = +m[2]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 };
};
for (const f of files.filter(exists)) {
  const s = read(f);
  const vb = s.match(/viewBox="0 0 (\d+) (\d+)"/);
  const wh = s.match(/<svg [^>]*width="(\d+)" height="(\d+)"/);
  assert(s.startsWith("<?xml") && s.trimEnd().endsWith("</svg>") && (s.match(/<svg /g) ?? []).length === 1, `${f} geçerli tek kök SVG`);
  assert(!!vb && !!wh && vb[1] === wh[1] && vb[2] === wh[2], `${f} viewBox = width/height`);
  assert((s.match(/<rect/g) ?? []).length === 0, `${f} zemin <rect> sayısı 0 (şeffaf)`);
  assert(!/<text|font-family|<tspan|<image|filter|blur|opacity|stroke/i.test(s), `${f} yazı tipine/rastere/efekte güvenmez (saf vektör path)`);
  const fills = Array.from(s.matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)).map((m) => m[1].toUpperCase());
  const allowed = tones.find((t) => f.includes(`-${t}.svg`)) === "mono" ? ["#FFFFFF"]
    : f.includes("-dark.svg") ? [T.color.amber, T.color.ceramicWhite] : [T.color.amber, T.color.graphite];
  assert(fills.length > 0 && fills.every((c) => allowed.map((a) => a.toUpperCase()).includes(c)), `${f} yalnızca token renkleri (${Array.from(new Set(fills)).join(",")})`);
  if (vb) {
    // taşma testi: tüm path koordinatları (dönüşüm uygulanmış) viewBox içinde ve 1× clearspace kenar boşluğu bırakır
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const g of Array.from(s.matchAll(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)">([\s\S]*?)<\/g>/g))) {
      for (const pm of Array.from(g[3].matchAll(/ d="([^"]+)"/g))) { const b = bbox(pm[1]); x0 = Math.min(x0, b.x0 + +g[1]); y0 = Math.min(y0, b.y0 + +g[2]); x1 = Math.max(x1, b.x1 + +g[1]); y1 = Math.max(y1, b.y1 + +g[2]); }
    }
    assert(x0 >= clear - 0.5 && y0 >= clear - 0.5 && x1 <= +vb[1] - clear + 0.5 && y1 <= +vb[2] - clear + 0.5, `${f} içerik viewBox içinde, her kenarda >= 1× clearspace (${clear})`);
  }
}
// Symbol tek kaynağı: lockup'taki amblem yolları logo-mark-* ile aynı bayt dizisidir
const pathsOf = (rel: string) => Array.from(read(rel).matchAll(/<path fill="[^"]+" fill-rule="[a-z]+" d="([^"]+)"/g)).map((m) => m[1]);
const [mA, mW] = pathsOf("assets/brand/logo-mark-dark.svg");
for (const f of files.filter((x) => /lockup-.*-(dark|light)\.svg$/.test(x) && exists(x))) {
  const ps = pathsOf(f);
  assert(ps.includes(mA) && ps.includes(mW), `${f} amblem = logo-mark master geometrisi (yeniden çizilmedi)`);
}
const [monoD] = pathsOf("assets/brand/logo-mark-monochrome.svg");
for (const f of files.filter((x) => /lockup-.*-mono\.svg$/.test(x) && exists(x))) assert(pathsOf(f).includes(monoD), `${f} mono amblem = logo-mark-monochrome geometrisi`);
const wm = exists(`${L}wordmark-dark.svg`) ? pathsOf(`${L}wordmark-dark.svg`) : [];
assert(wm.length === 1 && (wm[0].match(/M/g) ?? []).length >= 8, "wordmark: 8 harf (CROSSCUT) tek path'te");
const wmCount = (wm[0]?.match(/M/g) ?? []).length;
for (const f of files.filter((x) => /lockup-.*\.svg$/.test(x) && exists(x))) {
  const extra = pathsOf(f).filter((d) => d !== mA && d !== mW && d !== monoD);
  assert(extra.length === 1 && (extra[0].match(/M/g) ?? []).length === wmCount, `${f} wordmark ile aynı ${wmCount} alt-yol (harf) geometrisini taşır`);
}

// Deterministik: hat yeniden çalışınca lockup'lar bayt-bayt aynı
const hash = () => files.filter(exists).map((f) => crypto.createHash("sha256").update(fs.readFileSync(path.join(root, f))).digest("hex")).join();
const before = hash();
execFileSync("node", ["scripts/build-brand-assets.mjs"], { cwd: root, stdio: "ignore" });
assert(before.length > 0 && hash() === before, "lockup üretimi deterministik");

// ---------- 3. Anayasa ----------
const doc = exists("docs/brand/BRAND_SYSTEM.md") ? read("docs/brand/BRAND_SYSTEM.md") : "";
const lines = doc.split("\n").length;
assert(doc.length > 0 && lines <= 150, `BRAND_SYSTEM.md var ve tek sayfa (<=150 satır, ${lines})`);
const h2 = (doc.match(/^## /gm) ?? []).length;
assert(h2 === 6, `tam 6 bölüm (## başlık sayısı ${h2})`);
assert(/Cinematic, not cliché/.test(doc) && /Editorial, not generic gaming/.test(doc) && /Playful, not childish/.test(doc) && /Consistent, not repetitive/.test(doc), "4 tasarım ilkesi");
assert(/ÜCRETSİZ!/.test(doc) && /EN İYİ!/.test(doc) && /HEMEN İNDİR!/.test(doc), "yasaklı klişe listesi");
assert(/Symbol/.test(doc) && /Horizontal/.test(doc) && /Stacked/.test(doc) && /Wordmark/.test(doc) && /full > 40px/.test(doc) && /micro <= 24px/.test(doc), "4 resmi kilit + piksel eşikleri");
assert(/320/.test(doc) && /WCAG 2\.2 AA/.test(doc) && /4\.5:1/.test(doc), "Apple kalite kabul kriterleri");
assert(exists("docs/brand") && fs.readdirSync(path.join(root, "docs/brand")).join() === "BRAND_SYSTEM.md", "docs/brand yalnızca tek dosya içerir");


// =====================================================================
// PAKET 2: polariteler, platform matrisi, web/PWA, OG, mobil kabuk, basın kiti, sızıntılar, font
// =====================================================================
const pngc = require("../../scripts/brand-png.cjs");
const buf = (rel: string) => fs.readFileSync(path.join(root, rel));
const info = (rel: string) => pngc.pngInfo(buf(rel));
const dims = (rel: string, w: number, h: number, alpha: boolean, label = rel) => {
  if (!exists(rel)) { assert(false, `${label} var`); return; }
  const i = info(rel);
  assert(i.w === w && i.h === h && i.hasAlpha === alpha, `${label} ${w}x${h} ${alpha ? "RGBA (şeffaf)" : "RGB (alfa yok)"}`);
};

// ---- Polarite tokenları ----
const PL = T.polarities ?? {};
assert(["signatureDark", "editorialLight", "amberImpact", "pureMonochrome"].every((k) => PL[k]), "4 resmi polarite tokenda");
assert(PL.signatureDark?.bg.join() === "#08080A,#121216" && PL.signatureDark?.accent === "#FF9F0A", "Signature Dark değerleri");
assert(PL.editorialLight?.bg.join() === "#F5F5F7,#FFFFFF" && PL.editorialLight?.fg === "#08080A" && PL.editorialLight?.accent === "#A85800", "Editorial Light: vurgu #A85800 (asla #FF9F0A metin değil)");
assert(PL.amberImpact?.bg.join() === "#FF9F0A" && PL.amberImpact?.fg === "#08080A", "Amber Impact: #FF9F0A zemin, #08080A ana");
assert(PL.pureMonochrome?.bg === null && PL.pureMonochrome?.fg.join() === "#FFFFFF,#08080A", "Pure Monochrome: şeffaf zemin, #FFFFFF veya #08080A");
console.log("\n  Polarite metin çifti                        oran");
for (const k of ["signatureDark", "editorialLight", "amberImpact"]) {
  const p = PL[k];
  for (const bg of p.bg) for (const role of ["fg", "muted", "accent"]) {
    const r = ratio(p[role], bg);
    console.log(`  ${(k + " " + role + " / " + bg).padEnd(42)} ${r.toFixed(2).padStart(6)}`);
    assert(r >= 4.5, `${k}: ${role} ${p[role]} / ${bg} >= 4.5:1 (${r.toFixed(2)})`);
  }
}
assert(PL.editorialLight.rule && !Object.values(PL.editorialLight).some((v) => v === "#FF9F0A"), "Editorial Light hiçbir rolde #FF9F0A kullanmaz");
assert(T.print?.amberCmyk === "0 / 42 / 100 / 0", "baskı CMYK referansı 0 / 42 / 100 / 0");
const TG = T.typographyGuards ?? {};
assert(TG.trLineHeightMin >= 1.12 && TG.trGlyphs === "İŞĞÜÖÇ" && TG.trTopSafeEm > 0 && TG.tabularNums?.includes("score") && TG.tabularNums?.includes("timer"), "tipografi koruması: line-height >= 1.12, TR aksan seti, üst güvenli boşluk, tabular-nums alanları");
const plat = read("scripts/brand-templates.mjs");
const lh = Number(plat.match(/const LH = ([\d.]+)/)?.[1]);
assert(lh >= TG.trInkEm && lh >= TG.trLineHeightMin, `şablon line-height ${lh} >= ölçülen TR mürekkep yüksekliği ${TG.trInkEm}`);
assert(/font-variant-numeric:tabular-nums/.test(plat), "şablonlar tabular-nums kullanır");

// ---- Platform matrisi (tokenlardan türetilir) ----
const SHORT: Record<string, string> = { signatureDark: "dark", editorialLight: "light", amberImpact: "impact" };
let matrix = 0;
const expected: Array<{ rel: string; w: number; h: number; key: string; kind: string; pol?: string; d: any }> = [];
for (const [key, d] of Object.entries<any>(T.platforms)) {
  if (!d.group) continue;
  const dir = `assets/brand/platforms/${d.group}/`;
  if (d.kind === "avatar") { expected.push({ rel: `${dir}${key}.png`, w: d.width, h: d.height, key, kind: d.kind, d }); continue; }
  for (const pk of d.polarities) for (const L of ["tr", "en"]) {
    if (d.kind === "slides") for (const sl of d.slides) expected.push({ rel: `${dir}${key}-${sl}-${L}.png`, w: d.width, h: d.height, key, kind: d.kind, pol: pk, d });
    else expected.push({ rel: `${dir}${key}-${SHORT[pk]}-${L}.png`, w: d.width, h: d.height, key, kind: d.kind, pol: pk, d });
  }
}
for (const e of expected) { dims(e.rel, e.w, e.h, false); matrix++; }
assert(matrix === 43, `platform matrisi tam ${matrix} dosya (token türevi)`);

// Güvenli bölgeler: satır başına piksel eşitliği (zemin dikey gradyan; içerik girerse satır bozulur)
const near = (a: Uint8Array | Buffer, p: number, q: number) => Math.abs(a[p] - a[q]) <= 2 && Math.abs(a[p + 1] - a[q + 1]) <= 2 && Math.abs(a[p + 2] - a[q + 2]) <= 2; // Chromium gradient dithering is +-1
const rowsUniform = (rel: string, x0: number, x1: number, y0: number, y1: number) => {
  const d = pngc.decodePng(buf(rel));
  for (let y = y0; y < y1; y++) {
    const o = (y * d.w + x0) * 4;
    for (let x = x0 + 1; x < x1; x++) { const q = (y * d.w + x) * 4; if (!near(d.pixels, o, q)) return false; }
  }
  return true;
};
for (const e of expected.filter((x) => x.kind === "story")) {
  assert(rowsUniform(e.rel, 0, e.w, 0, e.d.topSafe) && rowsUniform(e.rel, 0, e.w, e.h - e.d.bottomSafe, e.h), `${e.rel}: üst ${e.d.topSafe}px ve alt ${e.d.bottomSafe}px güvenli bölge tamamen boş`);
}
for (const e of expected.filter((x) => x.kind === "banner" && x.d.leftBottomAvoid)) {
  const a = e.d.leftBottomAvoid;
  assert(rowsUniform(e.rel, 0, a.width, e.h - a.height, e.h), `${e.rel}: sol alt ${a.width}x${a.height} profil çakışma alanı boş`);
}
for (const e of expected.filter((x) => x.kind === "avatar")) {
  const d = pngc.decodePng(buf(e.rel)), r = (e.d.safe * d.w) / 2;
  let ok = true;
  for (let y = 0; y < d.h && ok; y++) for (let x = 0; x < d.w; x++) {
    if (Math.hypot(x + 0.5 - d.w / 2, y + 0.5 - d.h / 2) <= r) continue;
    const q = (y * d.w + x) * 4, o = y * d.w * 4;
    if (!near(d.pixels, o, q)) { ok = false; break; }
  }
  assert(ok, `${e.rel}: amblem %${Math.round(e.d.safe * 100)} dairesel güvenli merkezde kalır`);
}
{
  const yb = T.platforms.youtubeBanner, ok = yb.centerSafe.width === 1546 && yb.centerSafe.height === 423;
  assert(ok, "YouTube banner merkez güvenli alanı 1546x423 (üretici içerik dışarı taşarsa durur)");
}

// ---- OG kartları ----
for (const c of T.og.cards) for (const L of T.og.langs) dims(`public/og/og-${c}-${L}.png`, 1200, 630, false);
assert(buf("public/og-image.png").equals(buf("public/og/og-home-en.png")), "public/og-image.png = og-home-en (eski bağlantılar için)");
const og = read("src/config/og.ts"), lay = read("src/app/layout.tsx"), pg = read("src/app/[[...slug]]/page.tsx");
assert(/ogImages\("home"\)/.test(lay) && (lay.match(/ogImages\("home"\)/g) ?? []).length >= 2, "layout.tsx openGraph + twitter og-home'a bağlı");
assert(/ogImages\(ogCardForRoute\(route\.name\)\)/.test(pg) && /summary_large_image/.test(lay) && /card: "summary_large_image"/.test(pg), "rota metadata'sı oda/günlük kartlarına bağlı, twitter summary_large_image");
assert(/ROOM" \? "room" : name === "DAILY" \? "daily" : "home"/.test(og), "ROOM -> og-room, DAILY -> og-daily");

// ---- Web / PWA ----
{
  const ico = buf("public/favicon.ico"), n = ico.readUInt16LE(4);
  const sizes = Array.from({ length: n }, (_, i) => ico[6 + i * 16] || 256);
  assert(sizes.join() === "16,32,48", "favicon.ico tek dosyada 16/32/48");
}
dims("public/apple-touch-icon.png", 180, 180, false);
dims("public/icon-192.png", 192, 192, false); dims("public/icon-512.png", 512, 512, false);
dims("public/icon-maskable-192.png", 192, 192, false); dims("public/icon-maskable-512.png", 512, 512, false);
{
  const svg = read("public/icon.svg");
  assert(svg.startsWith("<?xml") && /viewBox="0 0 1024 1024"/.test(svg) && !exists("public/favicon.svg"), "public/icon.svg geçerli, eski favicon.svg yok");
  for (const m of [192, 512]) {
    const d = pngc.decodePng(buf(`public/icon-maskable-${m}.png`)); const r = (0.8 * m) / 2 + 1; let ok = true; // +1px: antialiased edge
    for (let y = 0; y < m && ok; y++) for (let x = 0; x < m; x++) if (Math.hypot(x + 0.5 - m / 2, y + 0.5 - m / 2) > r) { const q = (y * m + x) * 4, o = y * m * 4; if (!near(d.pixels, o, q)) { ok = false; break; } }
    assert(ok, `icon-maskable-${m}: amblem merkez %80 daire içinde (maskable güvenli alan)`);
  }
  const man = JSON.parse(read("public/manifest.json"));
  assert(man.background_color === "#08080A" && man.theme_color === "#08080A", "manifest renkleri #08080A");
  const need = ["192x192:any", "512x512:any", "192x192:maskable", "512x512:maskable"];
  assert(need.every((n) => man.icons.some((i: any) => `${i.sizes}:${i.purpose ?? "any"}` === n && exists("public" + i.src))), "manifest: any + maskable 192/512 ikonları ve dosyaları var");
  assert(/themeColor: "#08080A"/.test(lay) && /\{ url: "\/icon\.svg"/.test(lay) && /sizes: "16x16 32x32 48x48"/.test(lay) && /apple: "\/apple-touch-icon\.png"/.test(lay), "layout.tsx: theme-color #08080A, icon.svg, çok boyutlu ico, apple-touch");
  assert(/::selection\s*\{[^}]*#FF9F0A[^}]*#08080A/.test(read("src/app/globals.css")), "::selection kehribar zemin + obsidyen metin");
  assert(ratio("#08080A", "#FF9F0A") >= 4.5, "::selection kontrastı AA");
  const nf = read("src/lib/notFoundCopy.ts"), nfp = read("src/app/not-found.tsx");
  assert(/Bu sahne kurguda kesildi\./.test(nf) && /This scene was cut in editing\./.test(nf) && /logo-mark\.svg/.test(nfp) && /href="\/"/.test(nfp), "404: kilitli amblem + TR/EN sahne metni + ana sayfa dönüşü");
  assert(exists("public/logo-mark.svg") && read("public/logo-mark.svg") === read("assets/brand/logo-mark-dark.svg"), "public/logo-mark.svg = kilitli amblem");
}

// ---- Eski logo / renk sızıntı taraması ----
{
  const gone = ["public/favicon.svg", "scripts/assets/make-icon.py", "scripts/assets/app-icon.html", "scripts/assets/splash.html", "docs/updates/v1.0.1/app-icon/apply-icon.mjs", "docs/updates/v1.0.1/asset-pack/brand/favicon-3A.ico", "docs/updates/v1.0.1/asset-pack/brand/og-image-1200x630.png", "android/app/src/main/res/drawable/ic_launcher_foreground.xml", "android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml", "android/app/src/main/res/drawable/ic_launcher_background.xml", "android/app/src/main/res/values/ic_launcher_background.xml"];
  assert(gone.every((f) => !exists(f)), `eski logo kalıntıları silinmiş (${gone.length} yol)`);
  const old = /#8B151B|#0B0D12|#07080B/i;
  const scan = ["public/manifest.json", "src/app/layout.tsx", "capacitor.config.ts", "ios/App/App/Base.lproj/LaunchScreen.storyboard", "docs/release/web/index.html", "docs/release/web/support.html", "docs/release/web/privacy.html", ...fs.readdirSync(path.join(root, "android/app/src/main/res/values")).map((f) => `android/app/src/main/res/values/${f}`), "android/app/src/main/res/drawable/splash.xml"];
  assert(scan.every((f) => !old.test(read(f))), "eski #8B151B / #0B0D12 / #07080B hiçbir kabuk dosyasında yok");
  assert(!/red="0\.043"/.test(read("ios/App/App/Base.lproj/LaunchScreen.storyboard")) && /red="0\.031" green="0\.031" blue="0\.039"/.test(read("ios/App/App/Base.lproj/LaunchScreen.storyboard")), "iOS LaunchScreen zemini #08080A (beyaz flaş yok)");
  assert(/backgroundColor: "#08080A"/.test(read("capacitor.config.ts")) && !/#000000/.test(read("capacitor.config.ts")), "Capacitor WebView zemini #08080A");
  const px = (rel: string) => { const d = pngc.decodePng(buf(rel)); return [d.pixels[0], d.pixels[1], d.pixels[2]].join(); };
  assert(["ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png", "android/app/src/main/res/drawable/splash.png", "android/app/src/main/res/drawable-port-xxxhdpi/splash.png", "android/app/src/main/res/drawable-land-mdpi/splash.png"].every((f) => px(f) === "8,8,10"), "splash PNG köşe pikseli #08080A (iOS + Android)");
}

// ---- Android kabuğu ----
{
  const R = "android/app/src/main/res/";
  const D: Record<string, number> = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(D)) {
    dims(`${R}mipmap-${d}/ic_launcher.png`, 48 * k, 48 * k, true); dims(`${R}mipmap-${d}/ic_launcher_round.png`, 48 * k, 48 * k, true);
    dims(`${R}mipmap-${d}/ic_launcher_foreground.png`, 108 * k, 108 * k, true); dims(`${R}mipmap-${d}/ic_launcher_monochrome.png`, 108 * k, 108 * k, true);
    dims(`${R}drawable-${d}/ic_stat_crosscut.png`, 24 * k, 24 * k, true);
  }
  const colors = read(`${R}values/crosscut_colors.xml`);
  assert(/name="ic_launcher_background">#08080A</.test(colors) && /name="notification_accent">#FF9F0A</.test(colors) && /name="splash_background">#08080A</.test(colors) && /name="colorPrimary"/.test(colors), "Android renkleri: arka plan #08080A, bildirim vurgusu #FF9F0A, tema renkleri tanımlı");
  const ad = read(`${R}mipmap-anydpi-v26/ic_launcher.xml`);
  assert(/@color\/ic_launcher_background/.test(ad) && /@mipmap\/ic_launcher_foreground/.test(ad) && /monochrome/.test(ad) && read(`${R}mipmap-anydpi-v26/ic_launcher_round.xml`) === ad, "adaptive icon: #08080A arka plan + mipmap foreground + tema monochrome");
  const fg = pngc.decodePng(buf(`${R}mipmap-xxxhdpi/ic_launcher_foreground.png`)), lim = (66 / 108) * 432 / 2 + 1; let far = 0, opaque = 0;
  for (let y = 0; y < 432; y++) for (let x = 0; x < 432; x++) if (fg.pixels[(y * 432 + x) * 4 + 3] > 0) { opaque++; if (Math.hypot(x + 0.5 - 216, y + 0.5 - 216) > lim) far++; }
  assert(opaque > 1000 && far === 0 && fg.pixels[3] === 0, "adaptive foreground: şeffaf zemin, tüm amblem 66dp güvenli dairede");
  const sp = pngc.decodePng(buf(`${R}drawable-nodpi/ic_splash_icon.png`)); let sfar = 0;
  for (let y = 0; y < 1152; y++) for (let x = 0; x < 1152; x++) if (sp.pixels[(y * 1152 + x) * 4 + 3] > 0 && Math.hypot(x + 0.5 - 576, y + 0.5 - 576) > (192 / 288) * 576 + 1) sfar++;
  assert(sfar === 0, "Android 12 splash ikonu 192dp dairesel maskenin içinde");
  const st = read(`${R}values/styles.xml`);
  assert(/windowSplashScreenBackground">@color\/splash_background/.test(st) && /windowSplashScreenAnimatedIcon">@drawable\/ic_splash_icon/.test(st), "Android 12+ splash: koyu zemin + ikon bağlı");
  // 24dp bildirim silueti: yalnızca saf beyaz, şeffaf zemin
  let stat = true;
  for (const d of Object.keys(D)) { const p = pngc.decodePng(buf(`${R}drawable-${d}/ic_stat_crosscut.png`)); let lit = 0; for (let i = 0; i < p.pixels.length; i += 4) if (p.pixels[i + 3] > 0) { lit++; if (p.pixels[i] !== 255 || p.pixels[i + 1] !== 255 || p.pixels[i + 2] !== 255) stat = false; } if (lit < 20 || p.pixels[3] !== 0) stat = false; }
  assert(stat, "ic_stat_crosscut PNG'leri: şeffaf zemin, boyalı her piksel saf #FFFFFF (düz kareye dönmez)");
  const vd = read(`${R}drawable/ic_stat_crosscut.xml`), ss = read("assets/store/android/ic_stat_crosscut.svg");
  assert(/android:width="24dp"/.test(vd) && /android:fillColor="#FFFFFF"/.test(vd) && !/#[0-9A-F]{6}/i.test(vd.replace(/#FFFFFF/g, "")) && /fill="#FFFFFF"/.test(ss) && !/<rect/.test(ss), "ic_stat vektörü (VectorDrawable + SVG): 24dp, yalnızca #FFFFFF");
  assert(/default_notification_icon" android:resource="@drawable\/ic_stat_crosscut"/.test(read("android/app/src/main/AndroidManifest.xml")), "AndroidManifest bildirim ikonu + rengi bağlı");
}

// ---- iOS Rich Push, Google Play ----
for (const L of ["tr", "en"]) {
  dims(`assets/store/ios/rich-push-daily-${L}.png`, 1038, 520, false); dims(`assets/store/ios/rich-push-rematch-${L}.png`, 1038, 520, false);
  dims(`assets/store/android/feature-graphic-${L}.png`, 1024, 500, false);
}
dims("assets/store/android/play-store-512.png", 512, 512, false);
assert(1038 / 520 > 1.99 && 1038 / 520 < 2.01, "Rich Push 1038x520 = 2:1");

// ---- Basın kiti ----
{
  const fams = ["lockup-horizontal", "lockup-stacked", "wordmark"], tn = ["dark", "light", "mono", "ink"], logical: Record<string, number> = T.pressKit.logicalWidth;
  const names = [...fams.flatMap((f) => tn.map((t) => `${f}-${t}`)), ...tn.map((t) => `symbol-${t}`)];
  assert(names.length === 16 && names.every((n) => exists(`assets/brand/press-kit/svg/${n}.svg`)), "basın kiti: 16 outlined SVG");
  assert(names.every((n) => !/<text|font-family|<image|@font-face/i.test(read(`assets/brand/press-kit/svg/${n}.svg`))), "basın kiti SVG'leri fontsuz, saf path");
  for (const n of names) {
    const fam = n.startsWith("symbol") ? "symbol" : n.startsWith("wordmark") ? "wordmark" : n.includes("horizontal") ? "horizontal" : "stacked";
    const i = info(`assets/brand/press-kit/png/${n}@3x.png`);
    assert(i.w === logical[fam] * 3 && i.hasAlpha, `${n}@3x.png ${i.w}px geniş, hasAlpha: true`);
    const w = buf(`assets/brand/press-kit/webp/${n}@3x.webp`);
    assert(w.toString("ascii", 0, 4) === "RIFF" && w.toString("ascii", 8, 12) === "WEBP" && w.length > 200, `${n}@3x.webp geçerli WebP`);
  }
}

// ---- Betik bağlantıları ----
{
  const pj = JSON.parse(read("package.json"));
  assert(pj.scripts["assets:brand-system"] === "node scripts/build-brand-system.mjs" && /build-brand-system\.mjs --only=social/.test(pj.scripts["assets:social"]), "assets:brand-system orkestratörü + assets:social geriye dönük alias");
  assert(pj.scripts["assets:brand"] === "node scripts/build-brand-assets.mjs" && /brand-system\.test/.test(pj.scripts.test), "assets:brand korunur, test zincirinde");
}

// ---- Render fontu: gerçek SF Pro mu, yedek font mu? (Chromium CDP) ----
(async () => {
  const rp = "../../scripts/brand-render.mjs";
  const R = await import(rp);
  if (process.platform !== "darwin") { console.log("  SKIP: render checks need macOS system fonts (SF Pro); skipped on " + process.platform); return; }
  const b = await R.launch();
  try {
    const sample = (family: string) => `<!doctype html><meta charset="utf-8"><style>body{font-size:64px;font-weight:700}h1{margin:0;font-family:${family}}</style><h1>İŞĞÜÖÇ ığüşöç CROSSCUT 12:00</h1>`;
    // olumlu: üretim yığını
    const ctx = await b.newContext(); const pg = await ctx.newPage();
    await pg.setContent(sample(`${R.FONT_STACK},system-ui`));
    R.report.fonts.clear();
    await R.assertSystemFont(pg);
    const used = Array.from(R.report.fonts) as string[];
    assert(used.length > 0 && used.every((f) => R.SYSTEM_FONT.test(f)), `üretim yığını İ Ş Ğ Ü Ö Ç dahil yalnız Apple sistem fontuyla çizilir (${used.join(", ")})`);
    // negatif kontrol: olmayan font, gerçek yedek font yakalanır
    const pg2 = await ctx.newPage();
    await pg2.setContent(sample("'Nonexistent Zzz Sans'"));
    let caught = false;
    try { await R.assertSystemFont(pg2); } catch (e: any) { caught = /font fallback/.test(String(e.message)); }
    assert(caught, "negatif kontrol: yedek font (Times) tespit edilir ve üretimi durdurur");
    // TR aksan mürekkep yüksekliği
    const ink = await pg.evaluate(() => { const x = document.createElement("canvas").getContext("2d")!; x.font = "700 100px -apple-system"; const m = x.measureText("İŞĞÜÖÇ"); return (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 100; });
    assert(ink <= lh + 0.001 && ink <= T.typographyGuards.trInkEm + 0.005, `TR aksan mürekkebi ${ink.toFixed(3)}em <= şablon line-height ${lh}`);
    await ctx.close();
    // taşma ve yasak alan korumaları gerçekten durdurur mu?
    const over = `<!doctype html><body style="margin:0;font-family:${R.FONT_STACK},system-ui"><div data-c data-fit="1" style="position:absolute;left:0;top:0;width:100px;overflow:visible;font-size:40px;line-height:1.16">ŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞ</div>`;
    let stop1 = false, stop2 = false;
    try { await R.renderPage(b, over, 400, 200, { name: "overflow" }); } catch (e: any) { stop1 = /overflows|lines >/.test(String(e.message)); }
    const area = `<!doctype html><body style="margin:0;font-family:${R.FONT_STACK},system-ui"><div data-c style="position:absolute;left:10px;top:10px;font-size:20px;line-height:1.2;width:max-content">x</div>`;
    try { await R.renderPage(b, area, 400, 200, { avoid: [{ x0: 0, y0: 0, x1: 100, y1: 100 }], name: "avoid" }); } catch (e: any) { stop2 = /forbidden area/.test(String(e.message)); }
    assert(stop1 && stop2, "taşan metin ve yasak alana giren içerik üretimi durdurur (TR/EN taşma koruması canlı)");
  } finally {
    await b.close();
  }
})().then(() => {
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}).catch((e) => { console.error(e); process.exit(1); });
