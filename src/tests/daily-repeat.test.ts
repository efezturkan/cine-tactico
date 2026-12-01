import { getDailyBoardForDate } from "../data/boards";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("GÜNLÜK TAHTA: TEKRAR ENGELİ");

const sig = (d: string) => {
  const b = getDailyBoardForDate(d).board;
  return b.rows.map(r => r.label).sort().join("|") + "#" + b.cols.map(c => c.label).sort().join("|");
};
const day = (i: number) => new Date(Date.parse("2027-03-01T00:00:00Z") + i * 864e5).toISOString().slice(0, 10);

const sigs: string[] = [];
for (let i = 0; i < 120; i++) sigs.push(sig(day(i)));
let nearDup = 0;
for (let i = 0; i < sigs.length; i++) for (let j = Math.max(0, i - 20); j < i; j++) if (sigs[i] === sigs[j]) nearDup++;
assert(nearDup === 0, `120 günde, 20 gün içinde aynı tahta yok (${nearDup} tekrar)`);
assert(sig(day(7)) === sig(day(7)), "aynı gün her çağrıda aynı tahtayı verir (deterministik)");
const a = sig(day(30));
Math.random = () => 0.42;
assert(sig(day(30)) === a, "Math.random'dan bağımsız");
const board = getDailyBoardForDate(day(10)).board;
assert(board.id === `daily_${day(10)}` && board.rows.length === 3 && board.cols.length === 3, "tahta kimliği ve 3×3 yapı korunur");

console.log(`\nDAILY REPEAT RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
