import { criterionInfo } from "../web/criterionInfo";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

console.log("KRİTER BİLGİ KARTI");
const types = ["DIRECTOR", "ACTOR", "GENRE", "DECADE", "AWARD", "FRANCHISE", "THEME", "MOVIE_INTERSECTION"] as const;
for (const loc of ["en", "tr"] as const) {
  for (const t of types) {
    const i = criterionInfo({ type: t }, "Etiket", loc);
    assert(i.kind.length > 0 && i.rule.includes("Etiket") && i.tip.length > 10, `${loc}/${t}: tür, kural ve ipucu dolu`);
  }
}
assert(criterionInfo({ type: "BOGUS" as any }, "X", "en").kind === "Genre", "bilinmeyen tür Genre'a düşer");
assert(criterionInfo({ type: "MOVIE_INTERSECTION" }, "X", "en").tip.includes("both films"), "ters kadro ipucu farklı");
console.log(`\n${passed} geçti, ${failed} kaldı`);
if (failed > 0) process.exit(1);
