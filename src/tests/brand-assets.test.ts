import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("MARKA VARLIK HATTI: BOYUT, ALPHA, SVG, TOKEN, TEKRAR ÜRETİLEBİLİRLİK");

const root = path.resolve(__dirname, "../..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel));
const tokens = JSON.parse(read("assets/brand/brand-tokens.json").toString());
const C = tokens.color as Record<string, string>;

function png(rel: string) {
  const b = read(rel);
  const sig = b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return { sig, w: b.readUInt32BE(16), h: b.readUInt32BE(20), colorType: b[25], hasSRGB: b.includes(Buffer.from("sRGB")) };
}

const ios = "ios/App/App/Assets.xcassets/";
const sizes: Array<[string, number, number, boolean]> = [
  [ios + "AppIcon.appiconset/AppIcon-512@2x.png", 1024, 1024, false],
  [ios + "AppIcon.appiconset/AppIcon-Dark-512@2x.png", 1024, 1024, false],
  [ios + "AppIcon.appiconset/AppIcon-Tinted-512@2x.png", 1024, 1024, false],
  [ios + "Splash.imageset/splash-2732x2732.png", 2732, 2732, false],
  [ios + "Splash.imageset/splash-2732x2732-1.png", 2732, 2732, false],
  [ios + "Splash.imageset/splash-2732x2732-2.png", 2732, 2732, false],
  ...["Light", "Noir", "Gold", "Tech"].map((n): [string, number, number, boolean] => [`${ios}AppIcon-${n}.appiconset/AppIcon-${n}-1024.png`, 1024, 1024, false]),
  ...["light", "noir", "gold", "tech"].map((n): [string, number, number, boolean] => [`public/shop-icons/icon-${n}.png`, 192, 192, false]),
  ["public/apple-touch-icon.png", 180, 180, false],
  ["public/icon-192.png", 192, 192, false],
  ["public/icon-512.png", 512, 512, false],
  ["public/icon-1024.png", 1024, 1024, false],
  ["public/icon-maskable-512.png", 512, 512, false],
  ["public/og-image.png", 1200, 630, false],
  ["assets/store/android/play-store-512.png", 512, 512, false],
  ["assets/store/android/ic_launcher_background.png", 432, 432, false],
  ["assets/store/android/ic_launcher_foreground.png", 432, 432, true],
  ["assets/store/android/ic_launcher_monochrome.png", 432, 432, true],
  ["assets/store/social/avatar-1080.png", 1080, 1080, false],
  ["assets/store/social/mark-transparent-2048.png", 2048, 2048, true],
];
for (const [rel, w, h, alpha] of sizes) {
  const p = png(rel);
  assert(p.sig && p.w === w && p.h === h, `${rel} tam ${w}x${h} PNG`);
  assert(alpha ? p.colorType === 6 : p.colorType === 2, `${rel} ${alpha ? "alfa kanallı (RGBA)" : "alfa kanalı YOK (RGB, opak)"}`);
}
assert(["AppIcon-512@2x", "AppIcon-Dark-512@2x", "AppIcon-Tinted-512@2x"].every((n) => png(`${ios}AppIcon.appiconset/${n}.png`).colorType === 2), "iOS 1024 ikonları alpha içermez (App Store şartı)");
assert(png("public/apple-touch-icon.png").colorType === 2, "apple-touch-icon alpha içermez");
assert(png("public/icon-512.png").hasSRGB, "PNG'ler sRGB etiketli");

// ICO: 16/32/48 katmanları, her biri geçerli PNG
const ico = read("public/favicon.ico");
const count = ico.readUInt16LE(4);
const layers: number[] = [];
for (let i = 0; i < count; i++) {
  const sz = ico[6 + i * 16] || 256;
  const off = ico.readUInt32LE(6 + i * 16 + 12);
  const w = ico.readUInt32BE(off + 16);
  layers.push(w === sz ? sz : -1);
}
assert(ico.readUInt16LE(2) === 1 && layers.join() === "16,32,48", "favicon.ico 16/32/48 çok katmanlı ve boyutları doğru");

// SVG'ler: geçerli XML, token renkleri, 1024 viewBox
const svgs: Array<[string, string[]]> = [
  ["assets/brand/logo-icon-master.svg", [C.amber, C.ceramicWhite, C.obsidianTop, C.obsidianBottom]],
  ["assets/brand/logo-mark-dark.svg", [C.amber, C.ceramicWhite]],
  ["assets/brand/logo-mark-light.svg", [C.amber, C.graphite]],
  ["assets/brand/logo-mark-monochrome.svg", [C.monochrome]],
  ["public/icon.svg", [C.amber, C.ceramicWhite, C.obsidianTop]],
];
for (const [rel, colors] of svgs) {
  const s = read(rel).toString();
  assert(s.startsWith("<?xml") && /<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(s) && s.trimEnd().endsWith("</svg>"), `${rel} geçerli SVG kökü`);
  assert(/viewBox="0 0 1024 1024"/.test(s), `${rel} viewBox 1024`);
  assert(colors.every((c) => s.toLowerCase().includes(c.toLowerCase())), `${rel} token renklerini içerir`);
  assert(!/filter|blur|<image|feDrop|stroke-linejoin|opacity/i.test(s), `${rel} efekt/raster içermez`);
}

// Token <-> uygulama teması senkronu
const css = read("src/app/globals.css").toString();
const hexToRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(" ");
assert(css.includes(`--c-xo-x: ${hexToRgb(C.amber)};`), "amber token = globals.css --c-xo-x");
assert(css.includes(`--c-gilt: ${hexToRgb(C.gilt)};`) && css.includes(`--c-paper: ${hexToRgb(C.paper)};`), "gilt/paper token = globals.css");
assert(css.includes(`--c-tcolor-c: ${hexToRgb(C.technicolorCyan)};`) && css.includes(`--c-tcolor-m: ${hexToRgb(C.technicolorMagenta)};`), "teknikolor token = globals.css");
const variants = Object.values(tokens.variants) as Array<{ asset: string; shop: string; bg: string[]; a: string; w: string }>;
assert(variants.length === 4 && variants.every((v) => [...v.bg, v.a, v.w].every((k) => C[k])), "4 alternatif ikonun tüm renkleri tokenda tanımlı");
assert(variants.every((v) => fs.existsSync(path.join(root, `ios/App/App/Assets.xcassets/${v.asset}.appiconset/${v.asset}-1024.png`)) && fs.existsSync(path.join(root, `public/shop-icons/${v.shop}.png`))), "alternatif ikonlar iOS ve web için var");

// Geometri: kesim tam 45° (x+y sabit) ve beyaz yarı = amber'in 180° dönmüşü
const master = read("assets/brand/logo-icon-master.svg").toString();
const paths = Array.from(master.matchAll(/<path fill="([^"]+)" fill-rule="evenodd" d="([^"]+)"/g));
assert(paths.length === 2, "master iki parça içerir (amber + beyaz)");
const outer = (d: string) => d.split("Z")[0].slice(1).split("L").map((p) => p.split(" ").map(Number));
const [a, w] = [outer(paths[0][2]), outer(paths[1][2])];
assert(a[2][0] + a[2][1] === 1000 && a[3][0] + a[3][1] === 1000, "amber kesim hattı tam 45° (x+y=1000)");
assert(w[2][0] + w[2][1] === 1048 && w[3][0] + w[3][1] === 1048, "beyaz kesim hattı tam 45° (x+y=1048)");
assert(a.every(([x, y], i) => w[i][0] === 1024 - x && w[i][1] === 1024 - y), "beyaz yarı = amber'in 180° dönüşü (simetrik uç noktalar)");

// Deterministik: hattı yeniden çalıştırınca her çıktı bayt-bayt aynı
const files = sizes.map((s) => s[0]).concat(["public/favicon.ico", "public/icon.svg", "assets/brand/logo-icon-master.svg"]);
const hashes = (list: string[]) => list.map((f) => crypto.createHash("sha256").update(read(f)).digest("hex"));
const run = () => execFileSync("node", ["scripts/build-brand-assets.mjs"], { cwd: root, stdio: "ignore" });
// SVG çıktıları metindir ve platformdan bağımsızdır: depodaki dosya ile birebir aynı olmalı.
const textFiles = files.filter((f) => f.endsWith(".svg"));
const svgBefore = hashes(textFiles);
// PNG/ICO baytları zlib sürümüne göre değişir (Node 22 ve 26 farklı sıkıştırır). Bu yüzden depodaki
// dosya ile değil, aynı ortamda iki ardışık üretimi karşılaştırırız.
run();
const first = hashes(files);
const svgAfter = hashes(textFiles);
run();
const second = hashes(files);
const changed = files.filter((_, i) => first[i] !== second[i]).concat(textFiles.filter((_, i) => svgBefore[i] !== svgAfter[i]));
if (changed.length) console.log(`  node ${process.version} ${process.platform}: değişen dosyalar → ${changed.join(", ")}`);
assert(changed.length === 0, "assets:brand deterministik (ardışık iki çalıştırma bayt-bayt aynı, SVG'ler depodakiyle aynı)");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
