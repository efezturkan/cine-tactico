import fs from "node:fs";
import path from "node:path";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("MAĞAZA EKRAN GÖRÜNTÜLERİ: 1206x2622, opak, EN + TR (5'er)");

const DIR = path.join(process.cwd(), "assets", "store", "screenshots");
for (const lang of ["en", "tr"]) {
  for (let i = 1; i <= 5; i++) {
    const f = path.join(DIR, lang, `0${i}.png`);
    const name = `${lang}/0${i}.png`;
    if (!fs.existsSync(f)) { assert(false, `${name} var`); continue; }
    const b = fs.readFileSync(f);
    const sig = b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    const w = b.readUInt32BE(16), h = b.readUInt32BE(20), colorType = b[25], depth = b[24];
    const hasTrns = b.includes(Buffer.from("tRNS"));
    assert(sig && w === 1206 && h === 2622, `${name} tam 1206x2622 (${w}x${h})`);
    assert(colorType === 2 && depth === 8 && !hasTrns, `${name} opak RGB, alfa yok (colorType ${colorType})`);
    assert(b.length > 50 * 1024, `${name} > 50 KB (${Math.round(b.length / 1024)} KB)`);
  }
}
console.log(`\nSTORE SCREENSHOTS RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
