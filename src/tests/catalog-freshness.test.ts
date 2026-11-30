import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";
import { movieMatchesTitleQuery } from "../content/search/movieTitle";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("KATALOG GÜNCELLİĞİ (2022-2026)");

const recent = MOVIES_DATABASE.filter(m => m.year >= 2023);
assert(recent.length >= 150, `2023 ve sonrası en az 150 yapım (şimdi ${recent.length}; eskiden 10)`);

// Bir sinefilin ilk yazacağı güncel filmler bulunabilmeli (Sportrix'in ölüm nedeni: "doğru cevap yok")
const MUST = ["Past Lives", "Poor Things", "The Substance", "Challengers", "Anatomy of a Fall", "Oppenheimer", "Barbie", "Dune: Part Two"];
for (const title of MUST) {
  const found = MOVIES_DATABASE.find(m => (m.originalTitle || m.title).toLowerCase() === title.toLowerCase() || m.title.toLowerCase() === title.toLowerCase());
  assert(Boolean(found), `"${title}" katalogda`);
  if (found) assert(movieMatchesTitleQuery(found, title.toLowerCase().slice(0, Math.max(3, Math.min(8, title.length)))), `"${title}" adının başı yazılınca aramada çıkar`);
}

// Katalog doğruluk ve dil tutarlılığı regresyonları
const avengers = MOVIES_DATABASE.find(m => m.title === "The Avengers" && m.mediaType !== "SERIES");
assert(avengers?.year === 2012, `The Avengers yılı 2012 (şimdi ${avengers?.year})`);

const MUST_OSCAR = [
  "Dune: Part Two",
  "Forrest Gump",
  "The Big Short",
  "Top Gun: Maverick",
  "Finding Nemo",
  "Shrek",
  "Frozen",
  "Barbie",
  "Ford v Ferrari",
  "Little Women",
];
for (const title of MUST_OSCAR) {
  const film = MOVIES_DATABASE.find(m => m.title === title && m.mediaType !== "SERIES");
  assert(Boolean(film?.hasOscar), `"${title}" runtime katalogda Oscar kazananı olarak işaretli`);
}

const inception = MOVIES_DATABASE.find(m => m.title === "Inception");
assert(!inception?.themes?.includes("AI"), "Inception yanlış AI temasını taşımaz");

const leakedTrTitles = MOVIES_DATABASE.filter(
  m =>
    m.mediaType !== "SERIES" &&
    /[ğüşöçıİĞÜŞÖÇ]/.test(m.title) &&
    Boolean(m.originalTitle) &&
    !/[ğüşöçıİĞÜŞÖÇ]/.test(m.originalTitle!)
);
assert(leakedTrTitles.length === 0, `İngilizce özgün adlı filmlerin kanonik başlığında Türkçe sızıntı yok (şimdi ${leakedTrTitles.length})`);

console.log(`\nCATALOG FRESHNESS RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
