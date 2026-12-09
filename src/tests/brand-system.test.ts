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
const pathsOf = (rel: string) => Array.from(read(rel).matchAll(/<path fill="[^"]+" fill-rule="evenodd" d="([^"]+)"/g)).map((m) => m[1]);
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

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
