import { readFileSync, existsSync } from "node:fs";
let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }
const dims = (f: string) => { const b = readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
console.log("SOSYAL KİT: BOYUT ve MARKA KİLİDİ");
const spec: [string, number, number][] = [
  ...["01-hook", "02-clock", "03-duel", "04-daily", "05-silent"].map((n): [string, number, number] => [`posts/${n}.png`, 1080, 1350]),
  ...["story-daily", "story-duel"].map((n): [string, number, number] => [`stories/${n}.png`, 1080, 1920]),
  ...["1-play", "2-daily", "3-rooms", "4-about"].map((n): [string, number, number] => [`highlights/${n}.png`, 1080, 1920]),
  ["x-header.png", 1500, 500],
];
for (const lang of ["tr", "en"]) for (const [f, w, h] of spec) {
  const p = `assets/social/${lang}/${f}`;
  const ok = existsSync(p) && dims(p).join("x") === `${w}x${h}`;
  assert(ok, `${lang}/${f} ${w}x${h}`);
}
const src = readFileSync("scripts/build-social-kit.mjs", "utf8");
assert(!/[\uD83C-\uDBFF][\uDC00-\uDFFF]|[☀-➿]/.test(src), "kit metinlerinde emoji yok (Anti-AI-Slop)");
assert(/mark-transparent-2048\.png/.test(src) && !/<svg|<path/i.test(src), "yalnızca kilitli logo kullanılır; kitte yeni SVG/çizim yok (02 §3)");
assert(/brand-tokens\.json/.test(src), "renkler brand-tokens.json'dan gelir");
console.log(`\n${passed} geçti, ${failed} kaldı`);
if (failed > 0) process.exit(1);
