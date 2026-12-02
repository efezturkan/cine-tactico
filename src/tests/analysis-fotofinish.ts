/**
 * FOTO-FİNİŞ ADALET ANALİZİ (analiz aracı; gate'e bağlı değil, kural/spec DEĞİŞTİRMEZ):
 *   npx tsx src/tests/analysis-fotofinish.ts
 *
 * Soru: hat çıkmadı ve Altın Makara'da kimse bilemedi. Kazananı belirlemek için
 *   (T) TOPLAM rarity puanı (MASTER_SPECIFICATION)  mi,  (A) HÜCRE BAŞINA ORTALAMA (şu anki kod)  mi adil?
 * Aynı maç verisi iki kurala da verilir. İki kısım:
 *   1. Gerçek motor: bot-bot maçlarından foto-finişe düşenler. İlk oynayan, güç farkı, hücre sayısı etkisi.
 *   2. Sentetik ızgara: hücre sayısı ve puan dağılımı değişince hangi kural kime avantaj verir.
 * SINIRLAR: oyuncular botlardır (insan değil); rarity dağılımı gerçek katalogdan gelir; "adil" ölçüsü olarak
 * (a) eşit beceride ilk oynayanın ~%50 kazanması, (b) güçlü oyuncunun daha çok kazanması, (c) kuralın
 * kazanana göre tahmin edilebilir/anlatılabilir olması kullanılır. Ürün kararı bu sayılarla tek başına verilmez.
 */
import { generateSolvableBoard, generateReverseBoard } from "../data/generatedBoards";
import { simulateMatch, makeRng, type Agent } from "./sim-helpers";
import type { GameBoard } from "../core";

function wilson(k: number, n: number, z = 1.96): [number, number] {
  if (n === 0) return [0, 0];
  const p = k / n;
  const d = 1 + (z * z) / n;
  const c = p + (z * z) / (2 * n);
  const m = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [(c - m) / d, (c + m) / d];
}
const pct = (x: number) => `${(x * 100).toFixed(0)}%`;
const ci = (k: number, n: number) => {
  const [lo, hi] = wilson(k, n);
  return `${pct(k / n)} [${pct(lo)}–${pct(hi)}] n=${n}`;
};

type Pair = { name: string; x: Agent; o: Agent; strongSide?: "X" | "O" };
const med: Agent = { kind: "BOT", difficulty: "MEDIUM" };
const hard: Agent = { kind: "BOT", difficulty: "HARD" };
const easy: Agent = { kind: "BOT", difficulty: "EASY" };

interface Sample { cx: number; co: number; rx: number; ro: number; firstIsX: boolean; strongIsX: boolean | null }

function collect(pair: Pair, mode: "CLASSIC", N: number, swapStart: boolean): Sample[] {
  const out: Sample[] = [];
  for (let i = 0; i < N; i++) {
    const seed = 500000 + i * 131;
    const board: GameBoard | null = generateSolvableBoard(seed, { lane: "SEYIRCI" });
    if (!board) continue;
    // İlk oynayan dönüşümlü: x ajanı çift maçlarda, o ajanı tek maçlarda başlar (swapStart ile koltuklar da değişir)
    const flip = swapStart && i % 2 === 1;
    const xa = flip ? pair.o : pair.x;
    const oa = flip ? pair.x : pair.o;
    const res = simulateMatch(board, xa, oa, makeRng(i * 17 + 3), "X");
    if (res.decidedBy !== "FOTO_FINISH") continue;
    const cx = res.cells.filter(c => c?.answeredBy === "X").length;
    const co = res.cells.filter(c => c?.answeredBy === "O").length;
    const strongIsX = pair.strongSide ? (pair.strongSide === "X") !== flip : null;
    out.push({ cx, co, rx: res.rarityX, ro: res.rarityO, firstIsX: true, strongIsX });
  }
  return out;
}

// C: önce kare sayısı, eşitse toplam puan; ikisi de eşitse beraberlik ("T"). Süre dalı simülasyonda ölçülemez (aşağıda tie oranı raporlanır).
type R = "X" | "O" | "T";
const ruleCells = (s: Sample): R => (s.cx !== s.co ? (s.cx > s.co ? "X" : "O") : s.rx > s.ro ? "X" : s.ro > s.rx ? "O" : "T");
// D (alternatif): kare farkı >= 2 ise çok kare kazanır; fark 1 (ilk oynayanın yapısal fazladan karesi) ise toplam puan karar verir.
const ruleHybrid = (s: Sample): R => {
  const d = s.cx - s.co;
  if (Math.abs(d) >= 2) return d > 0 ? "X" : "O";
  return s.rx > s.ro ? "X" : s.ro > s.rx ? "O" : "T";
};
const ruleTotal = (s: Sample): "X" | "O" => (s.rx > s.ro ? "X" : s.ro > s.rx ? "O" : "X");
const ruleAvg = (s: Sample): "X" | "O" => {
  if (s.cx === 0) return "O";
  if (s.co === 0) return "X";
  const a = s.rx / s.cx, b = s.ro / s.co;
  return a > b ? "X" : b > a ? "O" : "O";
};

function report(title: string, samples: Sample[]) {
  const n = samples.length;
  if (n === 0) { console.log(`  ${title}: foto-finişe düşen maç yok`); return; }
  const tX = samples.filter(s => ruleTotal(s) === "X").length;
  const aX = samples.filter(s => ruleAvg(s) === "X").length;
  const disagree = samples.filter(s => ruleTotal(s) !== ruleAvg(s));
  const moreCellsWinsT = samples.filter(s => s.cx !== s.co && (s.cx > s.co ? ruleTotal(s) === "X" : ruleTotal(s) === "O")).length;
  const moreCellsWinsA = samples.filter(s => s.cx !== s.co && (s.cx > s.co ? ruleAvg(s) === "X" : ruleAvg(s) === "O")).length;
  const unequal = samples.filter(s => s.cx !== s.co).length;
  console.log(`  ${title}`);
  console.log(`    foto-finişe düşen: ${n} maç | kurallar ayrışan: ${disagree.length} (${pct(disagree.length / n)})`);
  console.log(`    İLK OYNAYAN (X) kazanır — TOPLAM: ${ci(tX, n)} | ORTALAMA: ${ci(aX, n)}`);
  if (unequal > 0) console.log(`    Daha çok kare alan kazanır — TOPLAM: ${ci(moreCellsWinsT, unequal)} | ORTALAMA: ${ci(moreCellsWinsA, unequal)}`);
  const sg = samples.filter(s => s.strongIsX !== null);
  if (sg.length > 0) {
    const sT = sg.filter(s => (ruleTotal(s) === "X") === s.strongIsX).length;
    const sA = sg.filter(s => (ruleAvg(s) === "X") === s.strongIsX).length;
    console.log(`    GÜÇLÜ bot kazanır — TOPLAM: ${ci(sT, sg.length)} | ORTALAMA: ${ci(sA, sg.length)}`);
  }
}

const N = Number(process.env.N ?? 2500);
console.log(`\n== 1. GERÇEK MOTOR (SEYİRCİ şeridi, ${N} maç/eşleşme) ==`);
const pairs: Pair[] = [
  { name: "Orta × Orta (eşit; ilk oynayan hep X)", x: med, o: med },
  { name: "Zor × Zor (eşit; ilk oynayan hep X)", x: hard, o: hard },
  { name: "Zor (X, ilk) × Orta (O)", x: hard, o: med, strongSide: "X" },
  { name: "Orta (X, ilk) × Zor (O)", x: med, o: hard, strongSide: "O" },
  { name: "Orta × Kolay, koltuk dönüşümlü", x: med, o: easy, strongSide: "X" },
];
for (const p of pairs) report(p.name, collect(p, "CLASSIC", N, p.name.includes("dönüşümlü")));

// ── 2. Sentetik ızgara: hücre sayısı × puan dağılımı ──
console.log(`\n== 2. SENTETİK IZGARA (hücre sayısı değişince kural kime avantaj verir) ==`);
// Gerçek rarity dağılımı: motorun kare başına 10/12/15/18/22 puanı. Ağırlık: çoğu kare 10-12.
const POINTS = [10, 10, 10, 10, 12, 12, 12, 15, 15, 18, 22];
const rng = makeRng(99);
const draw = () => POINTS[Math.floor(rng() * POINTS.length)];
const M = 20000;
console.log("  (hat yok, tahta kapandı; X, O kare sayıları; kalanı sahipsiz) — her satır 20 000 rastgele puan çekimi");
console.log("  cx-co | daha çok kare alan: TOPLAM kazanır | ORTALAMA kazanır");
for (const [cx, co] of [[5, 4], [5, 3], [4, 3], [4, 2], [3, 2], [4, 1], [3, 1], [2, 1], [5, 2]] as const) {
  let moreT = 0, moreA = 0;
  for (let i = 0; i < M; i++) {
    let rx = 0, ro = 0;
    for (let k = 0; k < cx; k++) rx += draw();
    for (let k = 0; k < co; k++) ro += draw();
    const s: Sample = { cx, co, rx, ro, firstIsX: true, strongIsX: null };
    if (ruleTotal(s) === "X") moreT++;
    if (ruleAvg(s) === "X") moreA++;
  }
  console.log(`  ${cx}-${co}   | ${pct(moreT / M).padStart(5)} (${ci(moreT, M).split(" ")[1]})        | ${pct(moreA / M).padStart(5)} (${ci(moreA, M).split(" ")[1]})`);
}
console.log("\n  Yorum: eşit sayıda kare (ör. 4-4) olsa iki kural zaten özdeştir; fark yalnızca kare sayısı farklıyken doğar.");

// ── 3. Ters Kadraj eşit-sonuç dalı ──
console.log(`\n== 3. TERS KADRAJ: kare sayısı eşit ve puan da eşitken ne olur? ==`);
let tie = 0, total = 0;
for (let i = 0; i < 1500; i++) {
  const board = generateReverseBoard(700000 + i * 17);
  if (!board) continue;
  const res = simulateMatch(board, med, med, makeRng(i * 5 + 1), "X");
  total++;
  const cx = res.cells.filter(c => c?.answeredBy === "X").length;
  const co = res.cells.filter(c => c?.answeredBy === "O").length;
  if (cx === co && res.rarityX === res.rarityO) tie++;
}
console.log(`  Orta × Orta, ${total} Ters Kadraj maçı: kare VE puan eşit = ${tie} (${ci(tie, total)})`);

// ── 4. KURAL KARŞILAŞTIRMASI: TOPLAM · ORTALAMA · KARE→TOPLAM (C) · KARE FARKI 2+ → KARE, 1 → TOPLAM (D) ──
// Her kural aynı maç verisine uygulanır. Beraberlik (T) yarım galibiyet sayılır ve ayrıca raporlanır.
type Rule = { name: string; f: (s: Sample) => R };
const RULES: Rule[] = [
  { name: "TOPLAM (spec)", f: ruleTotal },
  { name: "ORTALAMA (kod)", f: ruleAvg },
  { name: "C: KARE→TOPLAM", f: ruleCells },
  { name: "D: fark>=2 KARE, fark 1 TOPLAM", f: ruleHybrid },
];
const xScore = (r: R) => (r === "X" ? 1 : r === "T" ? 0.5 : 0);

function compare(title: string, samples: Sample[]) {
  const n = samples.length;
  if (n === 0) return;
  console.log(`  ${title}  (n=${n})`);
  const dist = new Map<string, number>();
  samples.forEach(s => dist.set(`${s.cx}-${s.co}`, (dist.get(`${s.cx}-${s.co}`) ?? 0) + 1));
  console.log(`    kare dağılımı (X-O): ${Array.from(dist.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k}:${v}`).join(", ")}`);
  for (const r of RULES) {
    const x = samples.reduce((a, s) => a + xScore(r.f(s)), 0);
    const ties = samples.filter(s => r.f(s) === "T").length;
    const [lo, hi] = wilson(x, n);
    const sg = samples.filter(s => s.strongIsX !== null);
    const strongWin = sg.length ? sg.reduce((a, s) => a + (r.f(s) === "T" ? 0.5 : (r.f(s) === "X") === s.strongIsX ? 1 : 0), 0) / sg.length : NaN;
    const uneq = samples.filter(s => s.cx !== s.co);
    const more = uneq.length ? uneq.reduce((a, s) => a + (r.f(s) === "T" ? 0.5 : (r.f(s) === "X") === (s.cx > s.co) ? 1 : 0), 0) / uneq.length : NaN;
    console.log(`    ${r.name.padEnd(32)} ilk oynayan ${pct(x / n)} [${pct(lo)}–${pct(hi)}] | çok kare alan ${isNaN(more) ? "—" : pct(more)} | güçlü bot ${isNaN(strongWin) ? "—" : pct(strongWin)} | beraberlik ${pct(ties / n)}`);
  }
}
console.log(`\n== 4. KURAL KARŞILAŞTIRMASI (Klasik foto-finiş, aynı maç verisi) ==`);
const NN = Number(process.env.N ?? 2500);
compare("Orta × Orta (eşit)", collect({ name: "", x: med, o: med }, "CLASSIC", NN * 2, true));
compare("Zor × Zor (eşit)", collect({ name: "", x: hard, o: hard }, "CLASSIC", NN * 3, true));
compare("Güçlü Zor İKİNCİ oynar × Orta ilk", collect({ name: "", x: med, o: hard, strongSide: "O" }, "CLASSIC", NN * 2, false));
compare("Güçlü Zor İLK oynar × Orta ikinci", collect({ name: "", x: hard, o: med, strongSide: "X" }, "CLASSIC", NN * 2, false));
compare("Orta × Kolay (koltuk dönüşümlü)", collect({ name: "", x: med, o: easy, strongSide: "X" }, "CLASSIC", NN * 2, true));

// ── 5. TERS KADRAJ: bütün maçlar kare sayısıyla biter; kurallar yalnızca eşit-kare dalını ve yapısal yanlılığı etkiler ──
console.log(`\n== 5. TERS KADRAJ (çoğunluk: kare→toplam→...) ==`);
const rev: Sample[] = [];
for (const [xa, oa, strongSide] of [[med, med, undefined], [hard, med, "X" as const], [med, hard, "O" as const]] as const) {
  for (let i = 0; i < Math.floor(NN / 2); i++) {
    const seed = 800000 + i * 53;
    const b = generateReverseBoard(seed);
    if (!b) continue;
    const res = simulateMatch(b, xa, oa, makeRng(seed ^ 7), "X");
    rev.push({
      cx: res.cells.filter(c => c?.answeredBy === "X").length,
      co: res.cells.filter(c => c?.answeredBy === "O").length,
      rx: res.rarityX, ro: res.rarityO, firstIsX: true,
      strongIsX: strongSide ? strongSide === "X" : null,
    });
  }
}
compare("Ters Kadraj (Orta×Orta + Zor/Orta iki yönde)", rev);
