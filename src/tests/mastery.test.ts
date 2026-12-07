import { computeMastery, masteryDirection, MASTERY_MIN_SAMPLES } from "../utils/mastery";

let passed = 0, failed = 0;
const assert = (c: boolean, m: string) => { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } };

const cell = (by: "X" | "O", sec?: number, neutral = false) => ({ answeredBy: by, answerSeconds: sec, isLockedNeutral: neutral }) as any;
const rec = (...cells: any[]) => ({ id: "r", timestamp: 0, outcome: "VICTORY", cells }) as any;

console.log("USTALIK GÖSTERGESİ");
assert(computeMastery(undefined) === null && computeMastery([]) === null, "geçmiş yoksa gösterge yok");
assert(computeMastery([rec(cell("X", 5), cell("X", 6))]) === null, "tek maç / az cevap: gösterge yok");
assert(MASTERY_MIN_SAMPLES === 5, "en az 5 cevap");

const two = computeMastery([rec(cell("X", 4), cell("X", 6), cell("O", 1)), rec(cell("X", 8), cell("X", 10), cell("X", 7))])!;
assert(two.avgSeconds === 7 && two.samples === 5 && two.matches === 2, "yalnız kendi cevapların ortalaması (rakip sayılmaz)");
assert(two.trend === null, "az maçta eğilim yok");

// 7 cevaptan 2'si eksik/bozuk: 5 geçerli (4,6,8,10,12) ortalama 8; eksikler sıfır sayılsaydı 5,7 çıkardı
const missing = computeMastery([rec(cell("X", undefined), cell("X", 4), cell("X", 6)), rec(cell("X", 8), cell("X", 10), cell("X", NaN), cell("X", 12))])!;
assert(missing.samples === 5 && missing.avgSeconds === 8, "eksik ve bozuk süre sıfır sayılmaz, ortalamaya girmez");
assert(computeMastery([rec(cell("X", 4), cell("X", 6), cell("X", 5)), rec(cell("X", 500), cell("X", -3, false), cell("X", 7))]) === null, "uçuk ve negatif süreler elenir (4 geçerli cevap: yetersiz)");
assert(computeMastery([rec(cell("X", 5, true), cell("X", 5, true), cell("X", 5, true)), rec(cell("X", 5, true), cell("X", 5, true), cell("X", 5, true))]) === null, "kilitli nötr kare sayılmaz");

// 20 maç: son 5 maç 6 sn, önceki 15 maç 8 sn: 2 sn hızlanma
const hist = [...Array(5).fill(0).map(() => rec(cell("X", 6), cell("X", 6))), ...Array(15).fill(0).map(() => rec(cell("X", 8), cell("X", 8)))];
const m = computeMastery(hist)!;
assert(m.trend !== null && m.trend.deltaSeconds === -2 && m.trend.recentMatches === 5 && masteryDirection(m) === "faster", "son 5 maç önceki 15'ten 2 sn hızlı");
const slow = computeMastery([...Array(5).fill(0).map(() => rec(cell("X", 9), cell("X", 9))), ...Array(6).fill(0).map(() => rec(cell("X", 6), cell("X", 6)))])!;
assert(masteryDirection(slow) === "slower" && slow.trend!.deltaSeconds === 3, "yavaşlama da dürüstçe söylenir");
const steady = computeMastery([...Array(5).fill(0).map(() => rec(cell("X", 7.1), cell("X", 7))), ...Array(5).fill(0).map(() => rec(cell("X", 7), cell("X", 7)))])!;
assert(masteryDirection(steady) === "steady", "0,3 sn altı fark sabit sayılır");
assert(masteryDirection(two) === null, "eğilim yoksa yön de yok");

console.log(`\nMASTERY RESULT: ${passed}/${passed + failed} PASSED`);
if (failed) process.exit(1);
