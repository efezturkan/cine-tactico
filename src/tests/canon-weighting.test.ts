import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";
import { canonListCount, isCanonDirector } from "../content/canon";
import { generateSolvableBoard } from "../data/generatedBoards";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("KANON AĞIRLIĞI (NYT/BBC listeleri)");

const films = MOVIES_DATABASE.filter(m => m.mediaType !== "SERIES");
const byTitle = (t: string, y: number) => films.find(m => m.title === t && m.year === y);

// Bilinen eşleşmeler
const parasite = byTitle("Parasite", 2019);
assert(!!parasite && (parasite.canonLists ?? 0) >= 1, "Parasite kanon listesinde");
const mulholland = byTitle("Mulholland Drive", 2001);
assert(!!mulholland && (mulholland.canonLists ?? 0) >= 3, "Mulholland Drive üç listede (NYT21, BBC21, NYT1000)");
const social = byTitle("The Social Network", 2010);
assert(!!social && (social.canonLists ?? 0) >= 2, "The Social Network en az iki listede");

// Yanlış pozitif koruması: aynı yönetmenin komşu yıldaki filmi listeye girmemeli (BBC21 eşleşmesi tam yıl ister)
for (const [t, y] of [["Minority Report", 2002], ["Catch Me If You Can", 2002], ["Vanilla Sky", 2001], ["The Curious Case of Benjamin Button", 2008]] as const) {
  const m = byTitle(t, y);
  assert(!m || (m.canonLists ?? 0) === 0, `${t} (${y}) yanlışlıkla kanon sayılmaz`);
}

// Yönetmen kanonu
assert(isCanonDirector("Christopher Nolan"), "Christopher Nolan kanon yönetmeni");
assert(isCanonDirector("Agnès Varda") && isCanonDirector("Alfonso Cuarón"), "aksan duyarsız yönetmen eşleşmesi");
assert(!isCanonDirector("Michael Bay"), "Michael Bay kanon yönetmeni sayılmaz");

// Kapsam: katalogda yeterli kanon film var
const canonFilms = films.filter(m => (m.canonLists ?? 0) > 0);
assert(canonFilms.length >= 90, `katalogda ≥ 90 kanon film var (${canonFilms.length})`);
assert(canonListCount({ title: "Bilinmeyen Film", year: 1990, director: "Kimse" }) === 0, "listede olmayan film 0 döner");

// Tahta etkisi: kanon ağırlığı açıkken kanon yönetmeni satırları belirgin artar; aynı tohum aynı tahtayı verir
const share = (canon: boolean) => {
  let rows = 0, dir = 0;
  for (let s = 1; s <= 200; s++) {
    const b = generateSolvableBoard(s, { lane: "SEYIRCI", canon });
    if (!b) continue;
    for (const r of b.rows) { rows++; if (r.type === "DIRECTOR" && isCanonDirector(String(r.value))) dir++; }
  }
  return dir / rows;
};
const off = share(false), on = share(true);
assert(on >= off + 0.03, `kanon yönetmeni satır payı artar (${(off * 100).toFixed(1)}% → ${(on * 100).toFixed(1)}%)`);
const a = generateSolvableBoard(7, { lane: "SEYIRCI" }), b = generateSolvableBoard(7, { lane: "SEYIRCI" });
assert(!!a && !!b && a.rows.map(r => r.label).join() === b.rows.map(r => r.label).join(), "aynı tohum aynı tahtayı verir (kanon ağırlığıyla da)");

console.log(`\nCANON WEIGHTING RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
