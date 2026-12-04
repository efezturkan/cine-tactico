import { applyDailyResultToProfile } from "../utils/dailyProfile";
import type { CellAnswer } from "../core";
import type { UserProfile } from "../types/profile";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
const x = (i: number): CellAnswer => ({ movie: { id: "m" + i }, answeredBy: "X", timestamp: 0 } as unknown as CellAnswer);
const base = { totalMatches: 2, wins: 1, losses: 1, dailyStreak: 3, lastStreakDateUtc: "2026-11-23" } as UserProfile;
console.log("GÜNLÜK SONUCUNUN PROFİLE ETKİSİ");
const win = applyDailyResultToProfile(base, "X", Array.from({ length: 9 }, (_, i) => x(i)), "2026-11-24");
assert(win.totalMatches === 3 && win.wins === 2 && win.losses === 1, "9/9: galibiyet");
assert(win.dailyStreak === 4 && win.lastStreakDateUtc === "2026-11-24", "dün oynandıysa seri artar");
const lossZero = applyDailyResultToProfile(base, "O", Array(9).fill(null), "2026-11-24");
assert(lossZero.losses === 2 && lossZero.wins === 1, "0/9: mağlubiyet");
assert(lossZero.dailyStreak === 3 && lossZero.lastStreakDateUtc === "2026-11-23", "0/9 terk: seri ilerlemez ve son tarih degismez");
const oneFrame = [x(0), ...Array(8).fill(null)];
const lossOne = applyDailyResultToProfile(base, "O", oneFrame, "2026-11-24");
assert(lossOne.dailyStreak === 4 && lossOne.lastStreakDateUtc === "2026-11-24", ">=1 dogru kare: seri artar");
assert(applyDailyResultToProfile(base, "O", oneFrame, "2026-11-26").dailyStreak === 1, "gün atlanınca >=1 karede seri 1");
assert(base.totalMatches === 2, "girdi profil değiştirilmez");
console.log(`\nDAILY PROFILE RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
