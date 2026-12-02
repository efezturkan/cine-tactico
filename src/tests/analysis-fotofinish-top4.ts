/**
 * FOTO-FİNİŞ ALTERNATİFİ ANALİZİ (analiz aracı): npx tsx src/tests/analysis-fotofinish-top4.ts
 * Kural E: her oyuncunun EN YÜKSEK PUANLI 4 karesinin toplamı kıyaslanır (ilk oynayanın yapısal 5. karesi sayılmaz).
 * Kural C (kare→toplam), TOPLAM ve ORTALAMA ile aynı maç verisinde karşılaştırılır.
 */
import { generateSolvableBoard } from "../data/generatedBoards";
import { simulateMatch, makeRng, type Agent } from "./sim-helpers";

function wilson(k: number, n: number, z = 1.96): [number, number] {
  const p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n);
  const m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [(c - m) / d, (c + m) / d];
}
const pct = (x: number) => `${(x * 100).toFixed(0)}%`;
const med: Agent = { kind: "BOT", difficulty: "MEDIUM" };
const hard: Agent = { kind: "BOT", difficulty: "HARD" };
const easy: Agent = { kind: "BOT", difficulty: "EASY" };
interface S { xs: number[]; os: number[]; strongIsX: boolean | null }
type R = "X" | "O" | "T";
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const top = (a: number[], k: number) => sum([...a].sort((x, y) => y - x).slice(0, k));
const cmp = (a: number, b: number): R => (a > b ? "X" : b > a ? "O" : "T");
const RULES: Record<string, (s: S) => R> = {
  "TOPLAM": s => cmp(sum(s.xs), sum(s.os)),
  "ORTALAMA": s => (s.xs.length === 0 ? "O" : s.os.length === 0 ? "X" : cmp(sum(s.xs) / s.xs.length, sum(s.os) / s.os.length)),
  "C: KARE→TOPLAM": s => (s.xs.length !== s.os.length ? (s.xs.length > s.os.length ? "X" : "O") : cmp(sum(s.xs), sum(s.os))),
  "E: EN İYİ 4 KARE": s => cmp(top(s.xs, 4), top(s.os, 4)),
  "E2: EN İYİ 4, eşitse kare sayısı": s => { const r = cmp(top(s.xs, 4), top(s.os, 4)); return r !== "T" ? r : cmp(s.xs.length, s.os.length); },
};
function collect(x: Agent, o: Agent, strongSide: "X" | "O" | null, N: number, swap: boolean): S[] {
  const out: S[] = [];
  for (let i = 0; i < N; i++) {
    const seed = 4000000 + i * 61;
    const b = generateSolvableBoard(seed, { lane: "SEYIRCI" });
    if (!b) continue;
    const flip = swap && i % 2 === 1;
    const res = simulateMatch(b, flip ? o : x, flip ? x : o, makeRng(seed ^ 11), "X");
    if (res.decidedBy !== "FOTO_FINISH") continue;
    const pts = (who: "X" | "O") => res.cells.filter(c => c?.answeredBy === who).map(c => c?.rarityScore ?? 0);
    out.push({ xs: pts("X"), os: pts("O"), strongIsX: strongSide ? (strongSide === "X") !== flip : null });
  }
  return out;
}
const N = Number(process.env.N ?? 3000);
function show(title: string, S: S[]) {
  console.log(`  ${title} (n=${S.length})`);
  for (const [name, f] of Object.entries(RULES)) {
    const x = S.reduce((a, s) => a + (f(s) === "X" ? 1 : f(s) === "T" ? 0.5 : 0), 0);
    const ties = S.filter(s => f(s) === "T").length;
    const [lo, hi] = wilson(x, S.length);
    const sg = S.filter(s => s.strongIsX !== null);
    const sw = sg.length ? sg.reduce((a, s) => a + (f(s) === "T" ? 0.5 : (f(s) === "X") === s.strongIsX ? 1 : 0), 0) / sg.length : NaN;
    console.log(`    ${name.padEnd(34)} ilk oynayan ${pct(x / S.length)} [${pct(lo)}–${pct(hi)}] | güçlü bot ${isNaN(sw) ? "—" : pct(sw)} | beraberlik ${pct(ties / S.length)}`);
  }
}
show("Orta × Orta", collect(med, med, null, N * 2, true));
show("Zor × Zor", collect(hard, hard, null, N * 3, true));
show("Zor İKİNCİ × Orta ilk (güçlü=O)", collect(med, hard, "O", N * 2, false));
show("Zor İLK × Orta ikinci (güçlü=X)", collect(hard, med, "X", N * 2, false));
show("Orta × Kolay (dönüşümlü, güçlü=Orta)", collect(med, easy, "X", N * 2, true));
