import { computeMilestones, freshMilestones, nextMilestone, MILESTONES } from "../core/progression/milestones";

let passed = 0, failed = 0;
const assert = (c: boolean, m: string) => { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } };
const base = { matches: 0, wins: 0, streak: 0, combo: 0 };

console.log("KİLOMETRE TAŞLARI");
assert(new Set(MILESTONES.map((m) => m.id)).size === MILESTONES.length, "kimlikler benzersiz");
assert(MILESTONES.every((m) => m.tr && m.en && m.target > 0), "her taşın iki dilde adı ve hedefi var");

const off = computeMilestones(base);
assert(!off.some((s) => s.family === "level" || s.family === "collection"), "çevrimdışı: seviye ve koleksiyon taşları listelenmez (ulaşılamaz hedef yok)");
const on = computeMilestones({ ...base, level: 3, owned: 0 });
assert(on.some((s) => s.family === "level") && on.some((s) => s.family === "collection"), "çevrimiçi: seviye ve koleksiyon listelenir");

const s1 = computeMilestones({ ...base, matches: 12, wins: 1 });
assert(s1.find((s) => s.id === "matches_10")!.done && !s1.find((s) => s.id === "matches_50")!.done, "eşik üstü tamam, altı değil");
assert(s1.find((s) => s.id === "wins_1")!.done, "ilk galibiyet");

// Kalıcılık: seri bozulsa da kazanılan geri alınmaz
const kept = computeMilestones({ ...base, streak: 0 }, new Set(["streak_7"]));
assert(kept.find((s) => s.id === "streak_7")!.done, "kazanılan taş, değer düşse de kalır");

// Yeni kazanılanlar
const states = computeMilestones({ ...base, matches: 10 });
assert(freshMilestones(null, states).length === 0, "ilk açılışta duyuru yok (sessiz tohum)");
assert(freshMilestones(new Set(["matches_1"]), states).join() === "matches_10", "yalnız yeni kazanılan duyurulur");
assert(freshMilestones(new Set(["matches_1", "matches_10"]), states).length === 0, "bir kez duyurulan tekrar duyurulmaz");

// Sıradaki hedef: ailesinde ilk bitmemiş, oranı en yüksek
const n = nextMilestone(computeMilestones({ ...base, matches: 9, wins: 2 }))!;
assert(n.id === "matches_10", "en yakın hedef: 9/10 düello");
assert(nextMilestone(computeMilestones({ ...base, matches: 1000, wins: 1000, streak: 100, combo: 9 })) === null, "hepsi bitince sıradaki yok");

console.log(`\nMILESTONES RESULT: ${passed}/${passed + failed} PASSED`);
if (failed) process.exit(1);
