import { buildLeaderboard, type LeaderboardCandidate } from "../core/progression/leaderboard";
import { newProgress } from "../core/progression/state";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };

const mk = (id: string, mmr: number, matches: number, xp = 0): LeaderboardCandidate => ({
  playerId: id, handle: `h_${id}`, publicCode: `CC-${id}`, avatarId: "avatar_director",
  progress: { ...newProgress(), mmr, mmrMatches: matches, peakTier: 3, xp, equipped: id === "a" ? { frame: "frame_gold" } : {} },
});

const cands = [mk("c", 1300, 10), mk("a", 1500, 12, 500), mk("b", 1500, 12, 900), mk("new", 1800, 1), mk("d", 1100, 4)];
const v = buildLeaderboard(cands, 50, "d");
ok("yerleştirmesi bitmeyen girmez", !v.entries.some((e) => e.handle === "h_new"));
ok("puana göre sıralı, eşitte çok XP önce", v.entries.map((e) => e.handle).join() === "h_b,h_a,h_c,h_d");
ok("pozisyonlar 1..n", v.entries.map((e) => e.position).join() === "1,2,3,4");
ok("toplam doğru", v.total === 4);
ok("çağıranın satırı işaretli", v.me?.handle === "h_d" && v.me.position === 4 && v.entries[3].you === true);
ok("ham puan sızmaz", !JSON.stringify(v).includes("mmr") && !JSON.stringify(v).includes("1500"));
ok("kozmetik görünür", v.entries.find((e) => e.handle === "h_a")?.equipped.frame === "frame_gold");
const cut = buildLeaderboard(cands, 2, "d");
ok("limit uygulanır ama me limit dışında da döner", cut.entries.length === 2 && cut.me?.position === 4);
ok("görüntüleyen yoksa me null", buildLeaderboard(cands, 50).me === null);
ok("boş liste", buildLeaderboard([], 50).entries.length === 0);
const many = Array.from({ length: 30 }, (_, i) => mk(`p${String(i).padStart(2, "0")}`, 1300 - i, 8));
const top = buildLeaderboard(many, 500, "p25");
ok("en çok 10 satır görünür", top.entries.length === 10 && top.entries[9].position === 10);
ok("10 dışındaki oyuncu kendi sırasını ve toplamı alır", top.me?.position === 26 && top.total === 30 && !top.entries.some((e) => e.you));
if (fail) { console.log(`${fail} kaldı`); process.exit(1); }
console.log("hepsi geçti");
