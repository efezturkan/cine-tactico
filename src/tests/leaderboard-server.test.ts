import { memoryIdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { memoryStore, type Store } from "../web/online/server/store";
import { newProgress } from "../core/progression";

let failed = 0;
const assert = (c: boolean, m: string) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${m}`); if (!c) failed++; };

const SECRET = "test-session-secret-0123456789abcdef";
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);

async function call(db: ReturnType<typeof memoryIdentityDb>, store: Store, qs: string, o: { cookie?: string; ip?: string } = {}) {
  const headers: Record<string, string> = { "x-forwarded-for": o.ip ?? "10.4.0.1" };
  if (o.cookie) headers.cookie = o.cookie;
  const res = await handleIdentity(new Request(`https://crosscut.test/api/identity?${qs}`, { method: "GET", headers }), { db, store, secret: SECRET, now: NOW });
  return { status: res.status, body: (await res.json()) as any };
}
async function mkPlayer(db: ReturnType<typeof memoryIdentityDb>, store: Store, n: number) {
  const res = await handleIdentity(
    new Request("https://crosscut.test/api/identity?op=session", {
      method: "POST", headers: { "x-forwarded-for": `10.5.${n}.1`, "content-type": "application/json" },
      body: JSON.stringify({ client_nonce: `nonce_lb_test_${String(n).padStart(8, "0")}` }),
    }),
    { db, store, secret: SECRET, now: NOW }
  );
  const cookie = (res.headers.get("set-cookie") || "").match(/(cc_sid=[^;]+)/)?.[1] ?? "";
  const body = (await res.json()) as any;
  return { id: body.player.id as string, cookie };
}

async function main() {
  console.log("SIRALAMA: SUNUCU KATMANI");
  const db = memoryIdentityDb(() => NOW);
  const store = memoryStore();
  const ps = [] as { id: string; cookie: string }[];
  for (let i = 1; i <= 5; i++) ps.push(await mkPlayer(db, store, i));
  const setP = (i: number, mmr: number, matches: number, opts: { tier?: "verified" | "guest"; vis?: "public" | "private" } = {}) => {
    const pl = db._debug.players.get(ps[i].id)!;
    pl.accountTier = opts.tier ?? "verified";
    pl.profileVisibility = opts.vis ?? "public";
    db._debug.progress.set(ps[i].id, { ...newProgress(), mmr, mmrMatches: matches, peakTier: 3, xp: 100 * i });
  };
  setP(0, 1400, 10);                       // görünür, 1.
  setP(1, 1300, 10);                       // görünür, 2.
  setP(2, 1900, 10, { tier: "guest" });    // hesap bağlamamış: girmez
  setP(3, 1700, 10, { vis: "private" });   // gizli profil: girmez
  setP(4, 1800, 1);                        // yerleştirme bitmedi: girmez

  const anon = await call(db, store, "op=leaderboard");
  assert(anon.status === 200 && anon.body.ok === true, "oturumsuz da 200 (herkes görür)");
  assert(anon.body.entries.length === 2 && anon.body.total === 2, "yalnız hesap bağlamış + açık profil + yerleştirmesi bitmiş");
  assert(anon.body.entries[0].position === 1 && anon.body.entries[1].position === 2, "pozisyonlar 1,2");
  assert(anon.body.me === null, "oturumsuzda me yok");
  const raw = JSON.stringify(anon.body);
  assert(!/mmr|1400|1300|1900|playerId/i.test(raw), "yanıtta ham puan ve oyuncu kimliği yok");
  assert(anon.body.entries.every((e: any) => e.rank && typeof e.level === "number" && e.handle && e.publicCode), "satırlarda rütbe, seviye, ad ve kod var");

  const mine = await call(db, store, "op=leaderboard", { cookie: ps[1].cookie });
  assert(mine.body.me?.position === 2 && mine.body.entries[1].you === true, "oturumlu oyuncu kendi satırını görür");

  const lim = await call(db, store, "op=leaderboard&limit=1", { cookie: ps[1].cookie });
  assert(lim.body.entries.length === 1 && lim.body.me?.position === 2 && lim.body.total === 2, "limit uygulanır, me ve toplam limit dışında da döner");

  // Önbellek: 30 sn içinde DB değişse de aynı liste; ayrı store ile taze liste
  setP(1, 1450, 10);
  const cached = await call(db, store, "op=leaderboard");
  assert(cached.body.entries[0].handle === anon.body.entries[0].handle, "30 sn önbellek DB'yi korur");
  const fresh = await call(db, memoryStore(), "op=leaderboard");
  assert(fresh.body.entries[0].position === 1 && fresh.body.entries[0].handle !== anon.body.entries[0].handle, "önbellek dışında yeni sıra");

  // Silinen oyuncu girmez
  db._debug.players.get(ps[0].id)!.deletedAt = NOW;
  const del = await call(db, memoryStore(), "op=leaderboard");
  assert(del.body.total === 1, "silinen hesap listeden düşer");

  // Hız sınırı
  const rl = memoryStore();
  let last = 200;
  for (let i = 0; i < 70; i++) last = (await call(db, rl, "op=leaderboard", { ip: "10.8.8.8" })).status;
  assert(last === 429, "dakikada 60 isteği aşınca 429");

  console.log(failed ? `${failed} kaldı` : "hepsi geçti");
  process.exit(failed ? 1 : 0);
}
main();
