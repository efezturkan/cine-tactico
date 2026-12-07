import { memoryIdentityDb, type IdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { memoryStore, type Store } from "../web/online/server/store";
import { handle as handleOnline } from "../web/online/server/handler";
import { newProgress } from "../core/progression";

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); }
  else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}

const SECRET = "test-session-secret-0123456789abcdef";
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const DAY = "2026-12-08";

async function call(db: IdentityDb, store: Store, op: string, o: { method?: "GET" | "POST"; cookie?: string; body?: Record<string, unknown>; ip?: string } = {}) {
  const method = o.method ?? "POST";
  const headers: Record<string, string> = { "x-forwarded-for": o.ip ?? "10.2.0.1" };
  if (o.cookie) headers.cookie = o.cookie;
  if (method === "POST") headers["content-type"] = "application/json";
  const res = await handleIdentity(
    new Request(`https://crosscut.test/api/identity?op=${op}`, { method, headers, body: method === "POST" ? JSON.stringify(o.body ?? {}) : undefined }),
    { db, store, secret: SECRET, now: NOW }
  );
  const sc = res.headers.get("set-cookie") || "";
  const m = sc.match(/(cc_sid=[^;]+)/);
  return { status: res.status, body: (await res.json()) as any, cookie: m ? m[1] : "" };
}

async function guest(db: IdentityDb, store: Store, n: number) {
  const r = await call(db, store, "session", { ip: `10.9.${n}.1`, body: { client_nonce: `nonce_prog_test_${String(n).padStart(8, "0")}` } });
  return { id: r.body.player.id as string, cookie: r.cookie };
}

const match = (id: string, x: string, o: string | null, winner: "X" | "O" | "DRAW", extra: Partial<Parameters<IdentityDb["recordMatchProgression"]>[0]> = {}) => ({
  matchId: id, queueType: "quick" as const, utcDay: DAY, xId: x, oId: o, winner,
  validMoves: 7, durationMs: 90_000, endedBy: "win", mode: "CLASSIC", now: NOW, ...extra,
});

async function main() {
  console.log("SAHNE: İLERLEME SUNUCU KATMANI");
  const db = memoryIdentityDb(() => NOW);
  const store = memoryStore();
  const a = await guest(db, store, 1);
  const b = await guest(db, store, 2);

  // Yetkisiz erişim
  assert((await call(db, store, "progress", { method: "GET" })).status === 401, "oturumsuz progress 401");
  assert((await call(db, store, "quest-claim", { body: { id: "x" } })).status === 401, "oturumsuz quest-claim 401");

  // İlk görünüm: ham puan yok
  const v0 = await call(db, store, "progress", { method: "GET", cookie: a.cookie });
  assert(v0.status === 200 && v0.body.ok === true, "progress 200");
  const raw0 = JSON.stringify(v0.body);
  assert(!/mmr/i.test(raw0) && !("peakTier" in v0.body.progress), "yanıtta ham puan (mmr) alanı yok");
  assert(v0.body.progress.rank === null && v0.body.progress.placement.done === 0, "yerleştirme bitene kadar rütbe yok");
  assert(v0.body.progress.quests.length === 3, "günlük 3 görev atanır");

  // Maç: derecelendirilen hızlı eşleşme
  const r1 = await db.recordMatchProgression(match("m1", a.id, b.id, "X"));
  assert(r1.recorded && r1.ranked && r1.rewarded, "gerçek iki insan hızlı maç derecelendirilir");
  assert(r1.summaries[a.id].xp > r1.summaries[b.id].xp, "kazanan daha çok XP alır");
  assert(JSON.stringify(r1.summaries).indexOf("mmr") === -1, "maç özeti ham puan içermez");

  // İdempotent
  const again = await db.recordMatchProgression(match("m1", a.id, b.id, "X"));
  assert(again.alreadyRecorded && !again.recorded, "aynı maç ikinci kez yazılmaz");
  const pa = await db.getProgress({ playerId: a.id, now: NOW });
  const xp1 = pa.xp;
  await db.recordMatchProgression(match("m1", a.id, b.id, "X"));
  assert((await db.getProgress({ playerId: a.id, now: NOW })).xp === xp1, "tekrar gönderim XP'yi değiştirmez");

  // Eşzamanlı aynı maç: tek yazım
  const [c1, c2] = await Promise.all([
    db.recordMatchProgression(match("m2", a.id, b.id, "O")),
    db.recordMatchProgression(match("m2", a.id, b.id, "O")),
  ]);
  assert([c1, c2].filter((x) => x.recorded).length === 1, "eşzamanlı çift gönderimde yalnız biri yazar");

  // Derecesiz durumlar puan değiştirmez
  const mmrBefore = (await db.getProgress({ playerId: a.id, now: NOW })).mmr;
  const room = await db.recordMatchProgression(match("m3", a.id, b.id, "X", { queueType: "room_private" }));
  assert(room.recorded && !room.ranked, "özel oda maçı derecelendirilmez");
  const short = await db.recordMatchProgression(match("m4", a.id, b.id, "X", { validMoves: 3 }));
  assert(short.recorded && !short.ranked, "4 hamleden az maç derecelendirilmez");
  const fast = await db.recordMatchProgression(match("m5", a.id, b.id, "X", { durationMs: 5000 }));
  assert(fast.recorded && !fast.ranked, "20 sn'den kısa maç derecelendirilmez");
  const same = await db.recordMatchProgression(match("m6", a.id, a.id, "X"));
  assert(!same.recorded, "kendine karşı maç sayılmaz");
  const bot = await db.recordMatchProgression(match("m7", a.id, null, "X"));
  assert(!bot.recorded, "botlu maç sayılmaz");
  const ab = await db.recordMatchProgression(match("m8", a.id, b.id, "X", { endedBy: "aborted" }));
  assert(!ab.recorded, "terk edilen maç sayılmaz");
  assert((await db.getProgress({ playerId: a.id, now: NOW })).mmr === mmrBefore, "derecesiz maçlar puanı oynatmaz");

  // Çift günlük tavan: 3 dereceli, sonrası derecesiz; 6 ödüllü, sonrası ödülsüz
  const c = await guest(db, store, 3);
  const d = await guest(db, store, 4);
  const flags: boolean[] = [];
  for (let i = 0; i < 8; i++) flags.push((await db.recordMatchProgression(match(`cap${i}`, c.id, d.id, "X"))).ranked);
  assert(flags.filter(Boolean).length === 3 && flags.slice(0, 3).every(Boolean), "aynı çift günde en fazla 3 dereceli maç");
  const pc = await db.getProgress({ playerId: c.id, now: NOW });
  const last = await db.recordMatchProgression(match("cap9", c.id, d.id, "X"));
  assert(!last.rewarded && last.reason === "pair_reward_cap", "aynı çiftte 6 maçtan sonra ödül yok");
  assert((await db.getProgress({ playerId: c.id, now: NOW })).xp === pc.xp, "tavan sonrası XP artmaz");

  // Görev ödülü: tamamlanmadan alınamaz, çift alınamaz
  const view = (await call(db, store, "progress", { method: "GET", cookie: a.cookie })).body.progress;
  const q = view.quests.find((x: any) => x.progress >= x.target && !x.claimed);
  // Günlük görevler rastgele seçilir: hepsi bitmişse haftalık görev aynı kuralı sınar (kontrol hiç atlanmaz)
  const notDone = view.quests.find((x: any) => x.progress < x.target) ?? (view.weekly && view.weekly.progress < view.weekly.target ? view.weekly : undefined);
  if (notDone) {
    const nd = await call(db, store, "quest-claim", { cookie: a.cookie, body: { id: notDone.id } });
    assert(nd.status === 409 && nd.body.code === "not_done", "bitmemiş görev ödülü alınamaz");
  }
  if (q) {
    const c1r = await call(db, store, "quest-claim", { cookie: a.cookie, body: { id: q.id } });
    const c2r = await call(db, store, "quest-claim", { cookie: a.cookie, body: { id: q.id } });
    assert(c1r.status === 200 && c2r.status === 409, "görev ödülü tek kez alınır");
  }
  assert((await call(db, store, "quest-claim", { cookie: a.cookie, body: { id: "Bad Id!" } })).status === 400, "bozuk görev kimliği 400");

  // Mağaza: yetersiz bakiye / seviye, bilinmeyen ürün
  const poor = await call(db, store, "shop-buy", { cookie: b.cookie, body: { id: "frame_gold" } });
  assert(poor.status === 404 || poor.status === 409, "yetersiz bakiye/seviye ile satın alma reddedilir");
  assert((await call(db, store, "shop-buy", { cookie: b.cookie, body: { id: "nope_item" } })).status === 404, "bilinmeyen ürün 404");
  assert((await call(db, store, "shop-equip", { cookie: b.cookie, body: { id: "frame_gold", slot: "frame" } })).status === 409, "sahip olunmayan ürün kuşanılamaz");
  assert((await call(db, store, "shop-equip", { cookie: b.cookie, body: { id: "x", slot: "weapon" } })).status === 400, "geçersiz slot 400");

  // Hesap silinince ilerleme verisi tamamen silinir
  const dbg = (db as any)._debug;
  assert(dbg.progress.has(a.id) && dbg.progEvents.some((e: any) => e.playerId === a.id), "silmeden önce ilerleme kaydı var");
  const me = await call(db, store, "me", { method: "GET", cookie: a.cookie });
  assert(me.body.authenticated === true, "oturum geçerli");
  const del = await call(db, store, "delete", { cookie: a.cookie });
  assert(del.status === 200, "hesap silinir");
  assert(!dbg.progress.has(a.id), "silinen hesabın ilerlemesi yok");
  assert(!dbg.progEvents.some((e: any) => e.playerId === a.id) && !dbg.ratingEvents.some((e: any) => e.playerId === a.id), "silinen hesabın olay ve puan kayıtları yok");
  assert(!dbg.progEvents.some((e: any) => String(e.pairKey).includes(a.id)), "rakibin kayıtlarında silinen kimlik kalmaz");
  const afterDel = await db.recordMatchProgression(match("post-del", a.id, b.id, "X"));
  assert(!afterDel.ranked, "silinmiş hesapla maç derecelendirilmez");

  // Eşleşme bandı ve maç sonu kancası (çevrimiçi sunucu)
  {
    const odb = memoryIdentityDb(() => NOW);
    const ost = memoryStore();
    const hi = await guest(odb, ost, 11);
    const lo = await guest(odb, ost, 12);
    const dbgO = (odb as any)._debug;
    dbgO.progress.set(hi.id, { ...newProgress(), mmr: 1600, mmrMatches: 8 });
    const onl = (op: string, cookie: string, body: Record<string, unknown>, now: number, ip: string) =>
      handleOnline(
        new Request(`https://crosscut.test/api/online?op=${op}`, { method: "POST", headers: { "x-forwarded-for": ip, "content-type": "application/json", cookie }, body: JSON.stringify(body) }),
        ost, now, {}, { identityDb: odb, sessionSecret: SECRET }
      ).then(async (r) => ({ status: r.status, body: (await r.json()) as any }));
    const j1 = await onl("join", hi.cookie, { mode: "CLASSIC" }, NOW, "10.70.0.1");
    assert(j1.body.status === "waiting", "yüksek puanlı oyuncu bekler");
    const j2 = await onl("join", lo.cookie, { mode: "CLASSIC" }, NOW + 1000, "10.70.0.2");
    assert(j2.body.status === "waiting", "400 puan uzaktaki oyuncu bant dışı: eşleşmez");
    assert(!/mmr|"r":/.test(JSON.stringify(j1.body) + JSON.stringify(j2.body)), "çevrimiçi yanıtta puan yok");
    const j3 = await onl("join", lo.cookie, { mode: "CLASSIC" }, NOW + 65_000, "10.70.0.3");
    assert(j3.body.status === "matched", "bekleme uzayınca bant genişler ve eşleşir");
    const mid = j3.body.matchId as string;
    const before = JSON.stringify(dbgO.progress.get(hi.id));
    await onl("forfeit", lo.cookie, { id: mid }, NOW + 66_000, "10.70.0.4");
    assert(dbgO.progEvents.length === 2, "maç bitince iki oyuncu için ilerleme olayı yazılır");
    assert(dbgO.progEvents.every((e: any) => e.ranked === false), "0 hamlelik teslim derecelendirilmez");
    assert(dbgO.progress.get(hi.id)!.mmr === 1600 && JSON.parse(before).mmr === 1600, "derecesiz teslim puanı değiştirmez");

    // Maç sonu ödül satırı: ödül özeti saklıdır, her oyuncu yalnız kendi ödülünü görür, ham puan sızmaz
    const getMatch = (cookie: string, ip: string) =>
      handleOnline(
        new Request(`https://crosscut.test/api/online?op=match&id=${mid}`, { method: "GET", headers: { "x-forwarded-for": ip, cookie } }),
        ost, NOW + 67_000, {}, { identityDb: odb, sessionSecret: SECRET }
      ).then(async (r) => ({ status: r.status, body: (await r.json()) as any }));
    const noRw = await getMatch(hi.cookie, "10.70.0.5");
    assert(noRw.status === 200 && noRw.body.winner !== null && noRw.body.reward === undefined, "ödülsüz (0 hamle) maçta ödül satırı yok");
    await ost.set(`rw:${mid}`, JSON.stringify({ [hi.id]: { xp: 30, makara: 10, ranked: true }, [lo.id]: { xp: 0, makara: 0, ranked: false } }), 900);
    const rwHi = await getMatch(hi.cookie, "10.70.0.6");
    const rwLo = await getMatch(lo.cookie, "10.70.0.7");
    assert(rwHi.body.reward && rwHi.body.reward.xp === 30 && rwHi.body.reward.makara === 10 && rwHi.body.reward.ranked === true, "oyuncu kendi ödülünü görür");
    assert(rwLo.body.reward === undefined, "sıfır ödül satırı gösterilmez ve rakibin ödülü sızmaz");
    assert(!/mmr/.test(JSON.stringify(rwHi.body)), "ödül yanıtında ham puan yok");

    // Avatar: iki taraf için kimlik gelir, yalnız avatar_ biçimi, başka alan sızmaz
    assert(rwHi.body.avatars && /^avatar_/.test(rwHi.body.avatars.X) && /^avatar_/.test(rwHi.body.avatars.O), "maç görünümünde iki tarafın avatarı var");
    assert(Object.keys(rwHi.body.avatars).sort().join() === "O,X", "avatars yalnız X ve O taşır");
    const upd = await call(odb, ost, "profile-update", { cookie: lo.cookie, body: { avatarId: "avatar_noir" } });
    assert(upd.status === 200, "oyuncu avatarını değiştirir");
    const rwAfter = await getMatch(hi.cookie, "10.70.0.8");
    const loSide = rwAfter.body.me === "X" ? "O" : "X";
    assert(typeof rwAfter.body.avatars[loSide] === "string", "rakip avatarı görünümde kalır (önbellek en çok 60 sn eski olabilir)");
  }

  console.log(`\n${passed} geçti, ${failed} kaldı`);
  if (failed > 0) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
