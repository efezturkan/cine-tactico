/* F6: görev değiştirme (günde bir, başlanmamış, sabit sonuç) ve başlangıç rehberi (görünümden türetilir). */
import { rollover, newProgress, swapQuest, buildGuide, guideComplete, toProgressView, applyMatch, QUEST_BY_ID, type PlayerProgress } from "../core/progression";
import { memoryIdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { memoryStore } from "../web/online/server/store";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const DAY2 = NOW + 86_400_000;

const base = rollover(newProgress(), "p1", NOW);
const target = base.quests[0].id;
const r = swapQuest(base, "p1", target, NOW);
ok("değiştirme başarılı: yeni görev farklı, listede tekrar yok", r.ok && r.newId !== target && new Set(r.state.quests.map((q) => q.id)).size === 3);
if (r.ok) {
  ok("yeni görev sıfır ilerlemeli ve alınmamış", r.state.quests.find((q) => q.id === r.newId)!.progress === 0);
  ok("tür çakışması yok (mümkünse)", new Set(r.state.quests.map((q) => QUEST_BY_ID.get(q.id)!.kind)).size === 3);
  const again = swapQuest(r.state, "p1", r.state.quests[1].id, NOW);
  ok("günde ikinci değiştirme reddedilir", !again.ok && again.code === "used");
  ok("ertesi gün hak yenilenir", swapQuest(r.state, "p1", rollover(r.state, "p1", DAY2).quests[0].id, DAY2).ok);
  ok("girdi değişmez", base.quests[0].id === target && base.swapDay === undefined);
  const same = swapQuest(base, "p1", target, NOW);
  ok("aynı gün aynı görev için sonuç sabit (yeniden denemeyle başka görev çekilemez)", same.ok && same.newId === r.newId);
}
const started: PlayerProgress = { ...base, quests: base.quests.map((q, i) => (i === 0 ? { ...q, progress: 1 } : q)) };
const s1 = swapQuest(started, "p1", target, NOW);
ok("ilerleme başlamış görev değiştirilemez (kolay göreve kaçış yok)", !s1.ok && s1.code === "started");
ok("alınmış görev değiştirilemez", (() => { const c = swapQuest({ ...base, quests: base.quests.map((q, i) => (i === 0 ? { ...q, claimed: true } : q)) }, "p1", target, NOW); return !c.ok && c.code === "started"; })());
ok("haftalık veya bilinmeyen görev değiştirilemez", (() => { const c = swapQuest(base, "p1", base.weekly!.id, NOW); return !c.ok && c.code === "not_found"; })());
ok("görünüm canSwap: kullanılmadan true, sonra false", toProgressView(base).canSwap === true && (r.ok ? toProgressView(r.state).canSwap === false : false));

// Rehber
const g0 = buildGuide(toProgressView(base));
ok("yeni oyuncuda rehberin hiçbir adımı tamam değil", g0.every((s) => !s.done) && !guideComplete(g0));
const played = applyMatch(base, { playerId: "p1", nowMs: NOW, outcome: "win", oppMmr: 1200, ranked: true, validMoves: 7, reverse: false, room: false, matchId: "g1", oppId: "o" });
const g1 = buildGuide(toProgressView(played.state));
ok("ilk maçtan sonra 'ilk maç' ve 'ilk başarım' tamam", g1.find((s) => s.id === "first")!.done && g1.find((s) => s.id === "ach")!.done === (played.summary.achievements.length > 0));
ok("rehber 5 adım, tamamı tamam olunca guideComplete", g1.length === 5 && guideComplete(g1.map((s) => ({ ...s, done: true }))));

async function server() {
  const db = memoryIdentityDb(() => NOW);
  const store = memoryStore();
  const mk = (op: string, body: unknown, cookie = "") => handleIdentity(
    new Request(`https://crosscut.test/api/identity?op=${op}`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.6.6.6", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }),
    { db, store, secret: "test-session-secret-0123456789abcdef", now: NOW },
  );
  const s = await mk("session", { client_nonce: "nonce_swap_00000001" });
  const cookie = (s.headers.get("set-cookie") || "").match(/(cc_sid=[^;]+)/)![1];
  ok("quest-swap: oturumsuz 401", (await mk("quest-swap", { id: "d_play2" })).status === 401);
  const pr = await (await handleIdentity(new Request("https://crosscut.test/api/identity?op=progress", { headers: { cookie, "x-forwarded-for": "10.6.6.6" } }), { db, store, secret: "test-session-secret-0123456789abcdef", now: NOW })).json() as any;
  const qid = pr.progress.quests[0].id as string;
  const a = await mk("quest-swap", { id: qid }, cookie);
  const ab = (await a.json()) as any;
  ok("quest-swap: 200, görev değişti, hak kapandı", a.status === 200 && !ab.progress.quests.some((q: any) => q.id === qid) && ab.progress.canSwap === false);
  const b = await mk("quest-swap", { id: ab.progress.quests[1].id }, cookie);
  ok("quest-swap: ikinci istek 409", b.status === 409);
  ok("quest-swap: bozuk kimlik 400", (await mk("quest-swap", { id: "A B" }, cookie)).status === 400);
}
server().then(() => { console.log(fail ? `\n${fail} kaldı` : "\nHEPSİ GEÇTİ"); if (fail) process.exit(1); });
