/* F12: başarım nadirliği. Eşik altı sessiz, gizli başarım yok, tam sayı yüzde, en az %1, kişi verisi yok, uç önbellekli. */
import { buildAchStats, ACH_STATS_MIN_PLAYERS, ACHIEVEMENTS } from "../core/progression";
import { memoryIdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { memoryStore } from "../web/online/server/store";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const vis = ACHIEVEMENTS.find((d) => !d.hidden)!;
const hid = ACHIEVEMENTS.find((d) => d.hidden)!;

ok("eşik altı null", buildAchStats(ACH_STATS_MIN_PLAYERS - 1, [{ id: vis.id, tier: 1, n: 50 }]) === null);
const s = buildAchStats(1000, [{ id: vis.id, tier: 1, n: 300 }, { id: vis.id, tier: 2, n: 100 }, { id: hid.id, tier: 1, n: 500 }])!;
ok("basamak ≥ k toplanır: 1. %40, 2. %10", s.pct[vis.id][0] === 40 && s.pct[vis.id][1] === 10);
ok("ulaşılmayan basamak 0", (s.pct[vis.id][2] ?? 0) === 0);
ok("gizli başarım çıktıda yok", !(hid.id in s.pct));
ok("en az %1 (1/1000 → 1)", buildAchStats(1000, [{ id: vis.id, tier: 1, n: 1 }])!.pct[vis.id][0] === 1);
ok("üst sınır 100", buildAchStats(200, [{ id: vis.id, tier: 1, n: 999 }])!.pct[vis.id][0] === 100);

async function server() {
  const mem = memoryIdentityDb(() => NOW);
  ok("mem sayım: boş veritabanı 0 oyuncu", (await mem.achievementCounts()).players === 0);
  let calls = 0;
  const db = { ...mem, achievementCounts: async () => { calls++; return { players: 1000, tierCounts: [{ id: vis.id, tier: 1, n: 250 }] }; } } as typeof mem;
  const store = memoryStore();
  const get = (ip = "10.7.7.7") => handleIdentity(new Request("https://crosscut.test/api/identity?op=ach-stats", { headers: { "x-forwarded-for": ip } }), { db, store, secret: "test-session-secret-0123456789abcdef", now: NOW });
  const r = await get();
  const b = (await r.json()) as any;
  ok("uç: 200 ve yüzde", r.status === 200 && b.ok === true && b.stats.pct[vis.id][0] === 25);
  ok("uç: gövdede gizli kimlik ve kişi alanı yok", !JSON.stringify(b).includes(hid.id) && Object.keys(b.stats).sort().join() === "pct,players" && typeof b.stats.players === "number");
  await get(); await get();
  ok("uç: önbellek, 3 çağrıda tek sayım", calls === 1);
  let limited = false;
  for (let i = 0; i < 40; i++) if ((await get("10.8.8.8")).status === 429) limited = true;
  ok("uç: IP hız sınırı 429", limited);
  const empty = await handleIdentity(new Request("https://crosscut.test/api/identity?op=ach-stats", { headers: { "x-forwarded-for": "10.9.9.9" } }), { db: mem, store: memoryStore(), secret: "test-session-secret-0123456789abcdef", now: NOW });
  ok("uç: yetersiz oyuncuda stats null", ((await empty.json()) as any).stats === null);
}
server().then(() => { console.log(fail ? `\n${fail} kaldı` : "\nHEPSİ GEÇTİ"); if (fail) process.exit(1); });
