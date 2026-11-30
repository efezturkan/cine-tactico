import { generateSolvableBoard, LANE_RULES, ANCHOR_FAME, type DifficultyLane } from "../data/generatedBoards";
import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";
import { findMatchingMovies, movieFame } from "../core";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("ZORLUK ŞERİTLERİ: ÇAYLAK / SEYİRCİ / SİNEFİL GERÇEKTEN FARKLI TAHTA ÜRETİR");

const FILMS = MOVIES_DATABASE.filter(m => m.mediaType !== "SERIES");
const N = 120;
const stats: Record<string, { boards: number; zeroCells: number; cells: number; anchorSum: number; deepCells: number; minAnswers: number; seriesAnswers: number; time: number }> = {};

for (const lane of ["CAYLAK", "SEYIRCI", "SINEFIL"] as DifficultyLane[]) {
  const st = { boards: 0, zeroCells: 0, cells: 0, anchorSum: 0, deepCells: 0, minAnswers: 99, seriesAnswers: 0, time: 0 };
  const t0 = Date.now();
  for (let seed = 1; seed <= N; seed++) {
    const b = generateSolvableBoard(seed, { lane });
    if (!b) continue;
    st.boards++;
    let deep = 0;
    for (const r of b.rows) for (const c of b.cols) {
      const answers = findMatchingMovies(r, c, FILMS);
      const anchors = answers.filter(m => movieFame(m) >= ANCHOR_FAME).length;
      st.cells++; st.anchorSum += anchors; st.minAnswers = Math.min(st.minAnswers, answers.length);
      if (anchors === 0) st.zeroCells++;
      if (anchors <= 1) deep++;
    }
    st.deepCells += deep >= LANE_RULES[lane].deepCellsMin ? 1 : 0;
  }
  st.time = Date.now() - t0;
  stats[lane] = st;
  console.log(`  [${lane}] tahta ${st.boards}/${N} · hücre başına çapa ${(st.anchorSum / st.cells).toFixed(2)} · çapasız hücre ${st.zeroCells} · min cevap ${st.minAnswers} · ${st.time} ms`);
}

assert(stats.CAYLAK.boards >= 100 && stats.SEYIRCI.boards >= 100 && stats.SINEFIL.boards >= 100, "her şeritte yeterli tahta üretilir (>=100/120)");
assert(stats.CAYLAK.zeroCells === 0, "Çaylak: hiçbir hücre çapasız değil");
assert(stats.SEYIRCI.zeroCells === 0, "Seyirci: hiçbir hücre çapasız değil");
assert(stats.SINEFIL.deepCells === stats.SINEFIL.boards, "Sinefil: her tahtada en az 3 derin hücre");
assert(stats.SINEFIL.zeroCells <= 2 * stats.SINEFIL.boards, `Sinefil: tahtada en çok 2 çapasız hücre (toplam ${stats.SINEFIL.zeroCells}/${stats.SINEFIL.boards} tahta)`);
const avg = (l: string) => stats[l].anchorSum / stats[l].cells;
assert(avg("CAYLAK") > avg("SEYIRCI") + 0.5, `Çaylak tahtası Seyirci'den belirgin kolay (çapa ${avg("CAYLAK").toFixed(2)} > ${avg("SEYIRCI").toFixed(2)})`);
assert(avg("SEYIRCI") > avg("SINEFIL") + 0.3, `Seyirci tahtası Sinefil'den belirgin kolay (çapa ${avg("SEYIRCI").toFixed(2)} > ${avg("SINEFIL").toFixed(2)})`);
assert(Math.min(stats.CAYLAK.minAnswers, stats.SEYIRCI.minAnswers, stats.SINEFIL.minAnswers) >= 3, "her şeritte her hücrenin >= 3 film cevabı var");
assert(stats.SINEFIL.time < 20000, "üretim hızlı (Sinefil 120 tahta < 20 sn)");

console.log(`\nDIFFICULTY LANES RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
