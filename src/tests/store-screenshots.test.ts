import fs from "node:fs";
import path from "node:path";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("MAĞAZA EKRAN GÖRÜNTÜLERİ: 1206x2622, opak, EN + TR (6'şar)");

for (const [dirName, EW, EH] of [["screenshots", 1206, 2622], ["screenshots-67", 1290, 2796]] as const) {
const DIR = path.join(process.cwd(), "assets", "store", dirName);
for (const lang of ["en", "tr"]) {
  for (let i = 1; i <= 6; i++) {
    const f = path.join(DIR, lang, `0${i}.png`);
    const name = `${dirName}/${lang}/0${i}.png`;
    if (!fs.existsSync(f)) { assert(false, `${name} var`); continue; }
    const b = fs.readFileSync(f);
    const sig = b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    const w = b.readUInt32BE(16), h = b.readUInt32BE(20), colorType = b[25], depth = b[24];
    const hasTrns = b.includes(Buffer.from("tRNS"));
    assert(sig && w === EW && h === EH, `${name} tam ${EW}x${EH} (${w}x${h})`);
    assert(colorType === 2 && depth === 8 && !hasTrns, `${name} opak RGB, alfa yok (colorType ${colorType})`);
    assert(b.length > 50 * 1024, `${name} > 50 KB (${Math.round(b.length / 1024)} KB)`);
  }
}
}
console.log(`\nSTORE SCREENSHOTS RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
