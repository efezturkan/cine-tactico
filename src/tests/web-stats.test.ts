import { buildArchive, longestWinStreak, computeWebStats, dailyOwnedDistribution } from "../web/stats";
import { saveDailyResult, listDailyResults } from "../utils/dailyResult";
import { editionToDateKey, currentEdition } from "../lib/webRoutes";
import type { UserProfile } from "../types/profile";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const cell = (tier: string, by = "X") => ({ answeredBy: by, rarityTier: tier, movie: { title: "t" } }) as any;
const board = (tier: string) => Array.from({ length: 9 }, (_, i) => (i < 3 ? cell(tier) : null));
const prof = (o: Partial<UserProfile> = {}) => ({ totalMatches: 10, wins: 6, losses: 3, draws: 1, dailyStreak: 2, matchHistory: [], ...o }) as unknown as UserProfile;

console.log("WEB İSTATİSTİK VE ARŞİV");
const now = new Date(Date.UTC(2026, 10, 12)); // NO.8
assert(currentEdition(now) === 8, "referans gün NO.8");

const s = store();
saveDailyResult(s, editionToDateKey(8), "X", board("LEGENDARY"));
saveDailyResult(s, editionToDateKey(7), "X", board("COMMON"));
saveDailyResult(s, editionToDateKey(5), "O", board("RARE"));
const res = listDailyResults(s);
assert(res.length === 3 && res[0].dateKey < res[2].dateKey, "kayıtlar tarihe göre artan listelenir");

const arch = buildArchive(res, editionToDateKey(6), now, 60);
assert(arch.length === 8 && arch[0].edition === 8 && arch[7].edition === 1, "arşiv bugünden NO.1'e iner");
assert(arch[0].status === "completed" && arch[0].won === true && arch[0].cult === 100, "tamamlanan gün: kazanç ve Cult");
assert(arch[1].status === "completed" && arch[1].cult === 0, "yaygın filmler Cult 0");
assert(arch[2].status === "partial", "yarım kalan gün işaretlenir");
assert(arch[3].status === "completed" && arch[3].won === false, "kaybedilen gün");
assert(arch[4].status === "unplayed", "oynanmamış gün");
assert(buildArchive(res, null, now, 3).length === 3, "sayı sınırı uygulanır");

assert(longestWinStreak(res) === 2, "en uzun seri 2 (NO.7-8)");
assert(longestWinStreak([]) === 0, "boşta seri 0");

const st = computeWebStats(prof(), res, now);
assert(st.matches === 10 && st.winRate === 60, "kazanma oranı 60");
assert(st.avgCult === 50, "ortalama Cult (100,0,50) = 50");
assert(st.longestStreak === 2 && st.currentStreak === 2, "seri değerleri");
assert(st.completionRate === 38, "tamamlama oranı 3/8 = 38");
assert(computeWebStats(prof({ totalMatches: 0, wins: 0 }), [], now).winRate === null, "maç yokken oran null");
assert(computeWebStats(prof({ dailyStreak: 9 }), res, now).longestStreak === 9, "profil serisi daha uzunsa o gösterilir");

const archT = buildArchive(res, null);
const done = archT.filter((d) => d.status === "completed");
assert(done.length > 0 && done.every((d) => typeof d.trace === "string" && /^[XONx.]{9}$/i.test(d.trace!)), "arşiv: tamamlanan günlerde 9 karakterlik iz");
assert(archT.filter((d) => d.status !== "completed").every((d) => d.trace === undefined), "arşiv: oynanmamış günde iz yok");
const dist = dailyOwnedDistribution(res);
assert(dist.length === 10 && dist.reduce((a, b) => a + b, 0) === res.length, "dağılım: her gün tek kovaya girer");
assert(dailyOwnedDistribution([]).every((n) => n === 0), "boş dağılım sıfır");

console.log(`\n${passed} geçti, ${failed} kaldı`);
if (failed > 0) process.exit(1);
