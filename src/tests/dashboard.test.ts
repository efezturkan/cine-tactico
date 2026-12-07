import { memoryIdentityDb, type IdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { memoryStore, type Store } from "../web/online/server/store";
import { buildDashboard, parseResult, newProgress } from "../core/progression";

let failed = 0;
const assert = (c: boolean, m: string) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${m}`); if (!c) failed++; };

const SECRET = "test-session-secret-0123456789abcdef";
let NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const DAY = "2026-12-08";

async function get(db: IdentityDb, store: Store, qs: string, cookie?: string) {
  const headers: Record<string, string> = { "x-forwarded-for": "10.6.0.1" };
  if (cookie) headers.cookie = cookie;
  const res = await handleIdentity(new Request(`https://crosscut.test/api/identity?${qs}`, { method: "GET", headers }), { db, store, secret: SECRET, now: NOW });
  return { status: res.status, body: (await res.json()) as any };
}
async function guest(db: IdentityDb, store: Store, n: number) {
  const res = await handleIdentity(
    new Request("https://crosscut.test/api/identity?op=session", {
      method: "POST", headers: { "x-forwarded-for": `10.7.${n}.1`, "content-type": "application/json" },
      body: JSON.stringify({ client_nonce: `nonce_dash_test_${String(n).padStart(8, "0")}` }),
    }),
    { db, store, secret: SECRET, now: NOW }
  );
  const cookie = (res.headers.get("set-cookie") || "").match(/(cc_sid=[^;]+)/)?.[1] ?? "";
  return { id: ((await res.json()) as any).player.id as string, cookie };
}

async function main() {
  console.log("GÖSTERGE PANELİ");
  // Saf kurucu
  assert(parseResult("ranked:win") === "win" && parseResult("ranked:draw") === "draw" && parseResult("ranked") === null, "sonuç ayrıştırma");
  const p0 = newProgress();
  const d0 = buildDashboard(p0, { matches: 0, wins: 0, dailyStreak: 0 }, []);
  assert(d0.rank === null && d0.peak === null && d0.career.winRate === null && d0.nextRank === null, "yeni oyuncu: rütbe yok, kazanma oranı yok");
  const p1 = { ...newProgress(), mmr: 1210, mmrMatches: 5, peakTier: 3, xp: 400 };
  const d1 = buildDashboard(p1, { matches: 10, wins: 7, dailyStreak: 3 }, ["win", "loss", "win", "win", "draw", "win", "loss", "win", "win", "win", "win", "win"]);
  assert(d1.rank?.tier === 3 && d1.nextRank?.nameEn === "Festival Juror" && d1.peak?.tier === 3, "rütbe, sıradaki rütbe ve zirve");
  assert(d1.recent.length === 10, "son sonuçlar en çok 10");
  assert(d1.career.winRate === 70 && d1.career.dailyStreak === 3, "kazanma oranı yüzde");
  assert(!/mmr|1210/i.test(JSON.stringify(d1)), "ham puan sızmaz");
  assert(buildDashboard({ ...p1, mmr: 1600, peakTier: 6 }, { matches: 1, wins: 1, dailyStreak: 0 }, []).nextRank === null, "son kademede sıradaki yok");

  // Sunucu ucu
  const db = memoryIdentityDb(() => NOW);
  const store = memoryStore();
  const a = await guest(db, store, 1);
  const b = await guest(db, store, 2);
  assert((await get(db, store, "op=dashboard")).status === 401, "oturumsuz 401");
  const first = await get(db, store, "op=dashboard", a.cookie);
  assert(first.status === 200 && first.body.dashboard.recent.length === 0 && first.body.dashboard.rank === null, "ilk görünüm boş");

  const outcomes: ("X" | "O" | "DRAW")[] = ["X", "O", "DRAW", "X"];
  for (let i = 0; i < outcomes.length; i++) {
    NOW += 3_600_000;
    await db.recordMatchProgression({
      matchId: `dm${i}`, queueType: "quick", utcDay: DAY, xId: a.id, oId: b.id, winner: outcomes[i],
      validMoves: 7, durationMs: 90_000, endedBy: "win", mode: "CLASSIC", now: NOW,
    });
  }
  const after = await get(db, store, "op=dashboard", a.cookie);
  const rec = after.body.dashboard.recent as string[];
  assert(rec.join() === "draw,loss,win", "aynı çift günde en çok 3 dereceli maç sayılır; en yeni önce (X,O,Beraberlik)");
  assert(rec.every((r) => ["win", "loss", "draw"].includes(r)), "yalnız galibiyet/mağlubiyet/beraberlik");
  assert(!/mmr/i.test(JSON.stringify(after.body)), "yanıtta ham puan alanı yok");
  console.log(failed ? `${failed} kaldı` : "hepsi geçti");
  process.exit(failed ? 1 : 0);
}
main();
