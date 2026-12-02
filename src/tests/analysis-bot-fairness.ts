/**
 * BOT ADALET/KALİBRASYON ANALİZİ (analiz aracı, gate'e bağlı değil): npx tsx src/tests/analysis-bot-fairness.ts
 *  A. Güçlü bot ilk/ikinci oynarken kazanma oranları, 3 BAĞIMSIZ tohum bloğu + toplu %95 Wilson aralığı.
 *  B. Taktik doğruluk (kazanan hamleyi görme / rakibin hattını kesme), maç sonucundan AYRI ölçülür.
 * SINIRLAR: botlar insan değildir; tahtalar katalogdan üretilir (Seyirci şeridi); Ters Kadraj'da şerit yoktur.
 */
import { generateSolvableBoard, generateReverseBoard } from "../data/generatedBoards";
import { calculateBotMove, WINNING_LINES, type CellAnswer, type GameBoard } from "../core";
import { simulateMatch, makeRng, type Agent } from "./sim-helpers";

function wilson(k: number, n: number, z = 1.96): [number, number] {
  const p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n);
  const m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [(c - m) / d, (c + m) / d];
}
const pc = (x: number) => `${(x * 100).toFixed(0)}%`;
const D = (d: "EASY" | "MEDIUM" | "HARD"): Agent => ({ kind: "BOT", difficulty: d });
const N = Number(process.env.N ?? 300);
const BLOCKS = [111, 222, 333];

function matchSet(mode: "CLASSIC" | "REVERSE", strong: Agent, weak: Agent, strongFirst: boolean, block: number) {
  let wins = 0, n = 0;
  for (let i = 0; i < N; i++) {
    const seed = block * 10000 + i * 37;
    const b: GameBoard | null = mode === "REVERSE" ? generateReverseBoard(seed) : generateSolvableBoard(seed, { lane: "SEYIRCI" });
    if (!b) continue;
    const rng = makeRng(seed ^ 0x9e37);
    const res = strongFirst ? simulateMatch(b, strong, weak, rng, "X") : simulateMatch(b, weak, strong, rng, "X");
    n++;
    if (res.winner === (strongFirst ? "X" : "O")) wins++;
  }
  return { wins, n };
}

console.log(`== A. KAZANMA ORANLARI (güçlü bot, ilk/ikinci; ${BLOCKS.length} blok × ${N} maç) ==`);
for (const mode of ["CLASSIC", "REVERSE"] as const) {
  for (const [sn, wn] of [["HARD", "MEDIUM"], ["MEDIUM", "EASY"], ["HARD", "EASY"]] as const) {
    for (const first of [true, false]) {
      const per = BLOCKS.map(b => matchSet(mode, D(sn), D(wn), first, b));
      const k = per.reduce((s, x) => s + x.wins, 0), n = per.reduce((s, x) => s + x.n, 0);
      const [lo, hi] = wilson(k, n);
      console.log(`  ${mode.padEnd(7)} ${sn}>${wn} (${first ? "güçlü İLK" : "güçlü İKİNCİ"}): ${pc(k / n)} [${pc(lo)}–${pc(hi)}] n=${n} | bloklar: ${per.map(x => pc(x.wins / x.n)).join(" / ")}`);
    }
  }
}

console.log(`\n== B. TAKTİK DOĞRULUK (maç sonucundan ayrı) ==`);
function position(seed: number, kind: "WIN" | "BLOCK"): { board: GameBoard; cells: (CellAnswer | null)[]; target: number } | null {
  const board = generateSolvableBoard(seed, { lane: "SEYIRCI" });
  if (!board) return null;
  const rng = makeRng(seed);
  const line = WINNING_LINES[Math.floor(rng() * WINNING_LINES.length)];
  const target = line[Math.floor(rng() * 3)];
  const mk = (who: "X" | "O", idx: number): CellAnswer => ({
    movie: { id: `fake_${idx}`, title: `T${idx}`, year: 2000, director: "", cast: [], genres: [], hasOscar: false } as never,
    answeredBy: who, timestamp: idx,
  } as CellAnswer);
  const cells: (CellAnswer | null)[] = Array(9).fill(null);
  const owner = kind === "WIN" ? "O" : "X";
  for (const i of line) if (i !== target) cells[i] = mk(owner, i);
  return { board, cells, target };
}
for (const d of ["EASY", "MEDIUM", "HARD"] as const) {
  for (const kind of ["WIN", "BLOCK"] as const) {
    let chosen = 0, executed = 0, n = 0;
    for (let i = 0; i < 600; i++) {
      const p = position(2000000 + i * 41, kind);
      if (!p) continue;
      n++;
      const dec = calculateBotMove(p.board, p.cells, [], d, "O", {}, undefined, makeRng(i * 7 + 1));
      if (dec && dec.cellIndex === p.target) { chosen++; if (!dec.miss) executed++; }
    }
    const [lo, hi] = wilson(chosen, n);
    console.log(`  ${d.padEnd(6)} ${kind === "WIN" ? "kazanan hamleyi görür" : "rakibin hattını keser"}: doğru kareyi seçti ${pc(chosen / n)} [${pc(lo)}–${pc(hi)}], cevabı da hatırladı ${pc(executed / n)} (n=${n})`);
  }
}
