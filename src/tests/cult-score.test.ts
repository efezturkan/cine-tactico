import { computeCultScore, cultBand, cellTier } from "../web/cultScore";
import { cultCopy } from "../web/webCopy";
import type { CellAnswer } from "../core";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

const cell = (tier: string | undefined, by: "X" | "O" = "X", extra: Record<string, unknown> = {}): CellAnswer =>
  ({ movieId: "m", movieTitle: "t", answeredBy: by, rarityTier: tier, ...extra }) as unknown as CellAnswer;

console.log("CULT SKORU");

assert(computeCultScore([]).score === 0 && computeCultScore([null, null]).owned === 0, "boş tahta 0 ve kare yok");
assert(computeCultScore([cell("COMMON")]).score === 0, "tek yaygın kare 0");
assert(computeCultScore([cell("LEGENDARY")]).score === 100, "tek efsanevi kare 100");
assert(computeCultScore([cell("COMMON"), cell("LEGENDARY")]).score === 50, "ortalama: yaygın + efsanevi = 50");
assert(computeCultScore([cell("RARE"), cell("RARE"), cell("RARE")]).score === 50, "üç nadir = 50");
assert(computeCultScore([cell("COMMON", "O"), cell("LEGENDARY")]).owned === 1, "rakip kareleri sayılmaz");
assert(cellTier(cell("EPIC", "X", { isLockedNeutral: true })) === null, "kilitli sahipsiz kare sayılmaz");
assert(cellTier(cell(undefined, "X", { rarityScore: 22 })) === "LEGENDARY", "kademe yoksa puandan çıkarılır (22)");
assert(cellTier(cell(undefined, "X", { rarityScore: 10 })) === "COMMON", "puan 10 yaygın");
assert(computeCultScore([cell("COMMON"), cell("EPIC")]).rarest === "EPIC", "en nadir kare bulunur");

for (const [s, b] of [[0, "MAINSTREAM"], [19, "MAINSTREAM"], [20, "REGULAR"], [39, "REGULAR"], [40, "DEEP_CUT"], [59, "DEEP_CUT"], [60, "CULT"], [79, "CULT"], [80, "LEGEND"], [100, "LEGEND"]] as const) {
  assert(cultBand(s) === b, `bant ${s} → ${b}`);
}

// Her skor 0..100 arasında kalır, tüm kademe kombinasyonlarında
const tiers = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY"];
let inRange = true;
for (const a of tiers) for (const b of tiers) for (const c of tiers) {
  const s = computeCultScore([cell(a), cell(b), cell(c)]).score;
  if (!(Number.isInteger(s) && s >= 0 && s <= 100)) inRange = false;
}
assert(inRange, "125 kombinasyonda skor 0-100 tam sayı");

for (const loc of ["tr", "en"] as const) {
  const c = cultCopy(loc);
  assert(c.shareLine(72, c.band("CULT")).includes("72") && !/\d{4}/.test(c.shareLine(72, c.band("CULT"))), `${loc}: paylaşım satırı skor taşır, film adı yok`);
}

console.log(`\n${passed} geçti, ${failed} kaldı`);
if (failed > 0) process.exit(1);
