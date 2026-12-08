/**
 * Başarımların sunucuya bağlanması (F4): maç olguları motordan türetilir, applyMatch'e bağlanır,
 * ve değişmezler korunur: aynı maç iki kez sayılmaz, gizli ad sızmaz, kozmetik/rekabet avantajı yok.
 */
import { memoryIdentityDb, type IdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { memoryStore, type Store } from "../web/online/server/store";
import { createMatch, applyMove, applyGoldenReelAnswer, applyTimeouts, forfeit, toPublic, type MatchState } from "../web/online/server/engine";
import { deriveMatchFacts } from "../web/online/server/matchFacts";
import { PRESET_BOARDS } from "../data/boards";
import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";
import { findMatchingMovies } from "../core";
import {
  applyMatch, claimQuest, buyItem, rollover, newProgress, toProgressView, achievementView, QUEST_BY_ID, CATALOG,
  LEVEL_UP_MAKARA, ACHIEVEMENTS, xpToReach, type PlayerProgress,
} from "../core/progression";

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); }
  else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}

const SECRET = "test-session-secret-0123456789abcdef";
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const DAY = "2026-12-08";
const HIDDEN_NAMES = ACHIEVEMENTS.filter((a) => a.hidden).flatMap((a) => [a.tr, a.en, a.descTr, a.descEn]);

async function guest(db: IdentityDb, store: Store, n: number) {
  const res = await handleIdentity(
    new Request("https://crosscut.test/api/identity?op=session", {
      method: "POST",
      headers: { "x-forwarded-for": `10.8.${n}.1`, "content-type": "application/json" },
      body: JSON.stringify({ client_nonce: `nonce_ach_test_${String(n).padStart(8, "0")}` }),
    }),
    { db, store, secret: SECRET, now: NOW },
  );
  return ((await res.json()) as any).player.id as string;
}

const rec = (id: string, x: string, o: string, winner: "X" | "O" | "DRAW", extra: Record<string, unknown> = {}) => ({
  matchId: id, queueType: "quick" as const, utcDay: DAY, xId: x, oId: o, winner,
  validMoves: 7, durationMs: 90_000, endedBy: "line", mode: "CLASSIC", now: NOW, ...extra,
});

// ── Motor: maç olguları sunucu durumundan türetilir ─────────────────────────────────
const board = PRESET_BOARDS[0];
const wrongFor = (cell: number, used: Set<string>) => {
  const ok = new Set(findMatchingMovies(board.rows[Math.floor(cell / 3)], board.cols[cell % 3], undefined, "FILM").map((m) => m.id));
  return MOVIES_DATABASE.find((m) => !ok.has(m.id) && !used.has(m.id))!.id;
};
type Step = ["X" | "O", number] | ["X" | "O", "miss", number];
function play(steps: Step[], opts: { lastAt?: number; h2h?: MatchState["h2h"] } = {}): MatchState {
  let m = createMatch({ id: "0123456789abcdef", mode: "CLASSIC", board, x: { name: "Ada", authHash: "xh" }, o: { name: "Bora", authHash: "oh" }, now: 1_000_000, clockMs: 12_000, ...(opts.h2h ? { h2h: opts.h2h } : {}) });
  const used = new Set<string>();
  let t = 1_001_000;
  steps.forEach((s, i) => {
    const isLast = i === steps.length - 1;
    if (s[1] === "miss") {
      t += 500;
      m = applyMove(m, s[0], s[2] as number, wrongFor(s[2] as number, used), t).state;
      return;
    }
    const cell = s[1] as number;
    const mv = findMatchingMovies(board.rows[Math.floor(cell / 3)], board.cols[cell % 3], undefined, "FILM").find((x) => !used.has(x.id))!;
    used.add(mv.id);
    t = isLast && opts.lastAt !== undefined ? m.turnStartedAt + opts.lastAt : t + 500;
    const r = applyMove(m, s[0], cell, mv.id, t);
    m = r.state;
  });
  return m;
}

function engineTests() {
  console.log("MOTOR: MAÇ OLGULARI");
  const clean = play([["X", 0], ["O", 3], ["X", 1], ["O", 4], ["X", 2]]);
  assert(clean.winner === "X" && clean.endedBy === "line", "temiz maç: X hat ile kazanır");
  const fx = deriveMatchFacts(clean, "X");
  assert(fx.flawless === true && !fx.comeback && !fx.lastSecond && !fx.foto, "ıska yok: flawless, ama geri dönüş/son saniye yok");
  assert(Object.keys(deriveMatchFacts(clean, "O")).length === 0, "kaybeden hiçbir olgu almaz");

  const missed = play([["X", "miss", 0], ["O", 3], ["X", 0], ["O", 4], ["X", 1], ["O", 8], ["X", 2]]);
  assert(missed.winner === "X" && deriveMatchFacts(missed, "X").flawless === undefined, "tek ıska flawless'ı kaldırır");

  const comeback = play([["X", "miss", 0], ["O", 3], ["X", "miss", 0], ["O", 4], ["X", 0], ["O", 8], ["X", 1], ["O", 6], ["X", 2]]);
  assert(comeback.winner === "X" && comeback.stats!.deficit.X >= 2, "X iki hücre geride kalmış");
  const cf = deriveMatchFacts(comeback, "X");
  assert(cf.comeback === true && cf.flawless === undefined, "geriden gelip kazanmak comeback verir, ıskalı maç flawless vermez");
  assert(deriveMatchFacts(clean, "X").comeback === undefined, "hiç geride kalmayan comeback almaz");

  const late = play([["X", 0], ["O", 3], ["X", 1], ["O", 4], ["X", 2]], { lastAt: 11_500 });
  assert(deriveMatchFacts(late, "X").lastSecond === true, "hamle süresinin son saniyesinde kazandıran hamle lastSecond verir");
  const early = play([["X", 0], ["O", 3], ["X", 1], ["O", 4], ["X", 2]], { lastAt: 5_000 });
  assert(deriveMatchFacts(early, "X").lastSecond === undefined, "erken kazanan lastSecond almaz");

  const f = forfeit(play([["X", 0], ["O", 3]]), "O");
  assert(f.winner === "X" && Object.keys(deriveMatchFacts(f, "X")).length === 0, "terk ile kazanılan maç flawless/comeback/foto vermez");

  const { winner: _w, ...rest } = clean;
  const legacy: MatchState = { ...rest, winner: "X" };
  delete (legacy as { stats?: unknown }).stats;
  assert(deriveMatchFacts(legacy, "X").flawless === undefined, "sayacı olmayan eski maçta olgu uydurulmaz");

  const leak = JSON.stringify(toPublic(comeback, "X", 2_000_000));
  assert(!/deficit|lastSecondBy|"stats"/.test(leak), "sunucu sayaçları istemciye giden maç görünümüne sızmaz");

  const seq: ["X" | "O", number][] = [["X", 0], ["O", 1], ["X", 2], ["O", 3], ["X", 5], ["O", 4], ["X", 6], ["O", 8], ["X", 7]];
  const g = play(seq);
  assert(g.goldenReel?.active === true, "dolu tahta Altın Makara açar");
  const used = new Set(g.usedMovieIds);
  const oscar = MOVIES_DATABASE.find((m) => m.hasOscar && !used.has(m.id))!;
  const gw = applyGoldenReelAnswer(g, "O", oscar.id, g.goldenReel!.startedAt + 500).state;
  assert(deriveMatchFacts(gw, "O").goldenCells === 1 && !deriveMatchFacts(gw, "O").flawless, "Altın Makara galibiyeti goldenCells=1 verir");
  const ft = applyTimeouts(g, g.goldenReel!.deadline + 1000);
  assert(ft.endedBy === "foto" && ft.winner !== null && deriveMatchFacts(ft, ft.winner as "X" | "O").foto === true, "Foto Finiş galibiyeti foto verir");

  const series1 = play([["X", 0], ["O", 3], ["X", 1], ["O", 4], ["X", 2]], { h2h: { wins: { xh: 1 }, draws: 0 } });
  assert(deriveMatchFacts(series1, "X").rematchSeriesWonBy2 === true, "seri 1-0'dan 2-0'a çıkınca rövanş serisi bir kez sayılır");
  const series2 = play([["X", 0], ["O", 3], ["X", 1], ["O", 4], ["X", 2]], { h2h: { wins: { xh: 2 }, draws: 0 } });
  assert(deriveMatchFacts(series2, "X").rematchSeriesWonBy2 === undefined, "fark 3'e çıkınca tekrar sayılmaz");
  const series3 = play([["X", 0], ["O", 3], ["X", 1], ["O", 4], ["X", 2]], { h2h: { wins: { xh: 1, oh: 1 }, draws: 0 } });
  assert(deriveMatchFacts(series3, "X").rematchSeriesWonBy2 === undefined, "seri 2-1 ise fark 1: sayılmaz");
  const seriesReCross = play([["X", 0], ["O", 3], ["X", 1], ["O", 4], ["X", 2]], { h2h: { wins: { xh: 2, oh: 1 }, draws: 0, awardedBy: { xh: true } } });
  assert(deriveMatchFacts(seriesReCross, "X").rematchSeriesWonBy2 === undefined, "aynı seride fark 2'nin altına inip tekrar 3-1'e çıkarsa yeniden tetiklenmez");
}

// ── Sunucu: applyMatch sonrası başarım bağlantısı ───────────────────────────────────
async function serverTests() {
  console.log("SUNUCU: BAŞARIM BAĞLANTISI");
  const db = memoryIdentityDb(() => NOW);
  const store = memoryStore();
  const a = await guest(db, store, 1);
  const b = await guest(db, store, 2);

  const r1 = await db.recordMatchProgression(rec("m-ach-1", a, b, "X", { facts: { X: { flawless: true }, O: {} } }));
  const sa = r1.summaries[a];
  assert(r1.recorded && sa.achievements.some((u) => u.id === "a_flawless" && u.step === 1), "kazanan temiz maçta a_flawless basamak 1 açılır");
  assert(r1.summaries[b].achievements.length === 0, "kaybeden başarım almaz");
  const pa = await db.getProgress({ playerId: a, now: NOW });
  const gained = sa.achievements.reduce((n, u) => n + u.makara, 0);
  assert(pa.makara === sa.makara + sa.levelsGained.length * LEVEL_UP_MAKARA + gained, "Makara = maç ödülü + seviye + başarım (başka kaynak yok)");
  assert(pa.ach?.counters.matches === 1 && pa.ach?.counters.wins === 1 && pa.ach?.counters.flawless === 1, "sayaçlar sunucu durumunda: maç, galibiyet, flawless");

  const dup = await db.recordMatchProgression(rec("m-ach-1", a, b, "X", { facts: { X: { flawless: true }, O: {} } }));
  const pa2 = await db.getProgress({ playerId: a, now: NOW });
  assert(dup.alreadyRecorded && !dup.recorded && JSON.stringify(pa2) === JSON.stringify(pa), "aynı maç ikinci kez gönderilince durum birebir aynı kalır");

  // Ödül tavanı: aynı çift günde 6 ödüllü maç; 7. maç başarım saymaz
  for (let i = 2; i <= 7; i++) await db.recordMatchProgression(rec(`m-ach-${i}`, a, b, "X"));
  const pc = await db.getProgress({ playerId: a, now: NOW });
  assert(pc.ach?.counters.matches === 6, "çift günlük ödül tavanından sonraki maç başarım saymaz (7 maçtan 6'sı)");

  // Çok kısa maç ödül vermez, başarım da saymaz
  const c = await guest(db, store, 3);
  const d = await guest(db, store, 4);
  await db.recordMatchProgression(rec("m-ach-short", c, d, "X", { validMoves: 1 }));
  assert((await db.getProgress({ playerId: c, now: NOW })).ach === undefined, "ödül eşiğinin altındaki maç başarım durumunu hiç oluşturmaz");

  // Gizli ad sızmaz
  const raw = JSON.stringify(r1.summaries) + JSON.stringify(toProgressView(pa));
  assert(HIDDEN_NAMES.every((n) => !raw.includes(n)), "maç özeti ve ilerleme görünümü gizli başarım adı/açıklaması taşımaz");
  assert(!/"ach"|counters|lastMatchId/.test(JSON.stringify(toProgressView(pa))), "ilerleme görünümü ham başarım durumunu (sayaçlar, rakip kimliği) taşımaz");
  const view = achievementView(pa.ach);
  assert(view.filter((v) => v.hidden).every((v) => v.tr === null && v.descEn === null), "kilitli gizli başarımın görünümü adsızdır");
}

// ── Çekirdek: avantaj yok, kapılar, görev ve satın alma ─────────────────────────────
function coreTests() {
  console.log("ÇEKİRDEK: DEĞİŞMEZLER");
  const base = rollover(newProgress(), "p1", NOW);
  const ctx = { playerId: "p1", nowMs: NOW, outcome: "win" as const, oppMmr: 1200, ranked: true, validMoves: 7, reverse: false, room: false };
  const plain = applyMatch(base, ctx);
  const rich = applyMatch(base, { ...ctx, matchId: "m1", oppId: "p2", facts: { flawless: true, comeback: true, lastSecond: true } });
  const strip = (s: PlayerProgress) => { const { makara: _m, ach: _a, ...r } = s; return JSON.stringify(r); };
  assert(strip(plain.state) === strip(rich.state), "başarım XP, Elo, görev, kozmetik ve seviyeyi değiştirmez (rekabet avantajı yok)");
  assert(rich.summary.xp === plain.summary.xp && plain.summary.achievements.length === 0, "matchId yoksa başarım işlenmez, XP aynıdır");
  assert(rich.state.makara > plain.state.makara, "yalnız Makara farklıdır (tek seferlik başarım ödülü)");
  assert(rich.state.ach?.counters.tier === undefined, "yerleştirme bitmeden rütbe basamağı işlenmez (gizli Elo sızmaz)");

  const placed = { ...base, mmrMatches: 3, peakTier: 3 };
  const tiered = applyMatch(placed, { ...ctx, matchId: "m2", oppId: "p2" });
  const ids = tiered.summary.achievements.filter((u) => u.id === "a_rank").map((u) => u.step);
  assert(ids.join() === "1,2", "yerleştirme bitince en yüksek rütbeye kadar a_rank basamakları açılır (kademe 2 ve 3)");

  const twice = applyMatch(rich.state, { ...ctx, matchId: "m1", oppId: "p2" });
  assert(twice.summary.achievements.length === 0 && twice.state.ach?.counters.matches === rich.state.ach?.counters.matches, "aynı maç kimliği başarımı ikinci kez saydırmaz");

  // Aynı rakip serisi
  let st = rollover(newProgress(), "p1", NOW);
  const unlockedRival: string[] = [];
  for (const id of ["r1", "r2", "r3"]) {
    const r = applyMatch(st, { ...ctx, ranked: false, outcome: "loss", matchId: id, oppId: "same" });
    st = r.state;
    unlockedRival.push(...r.summary.achievements.map((u) => u.id));
  }
  assert(unlockedRival.includes("h_rival"), "aynı rakiple üst üste 3 maç gizli başarımı açar");
  const other = applyMatch(rollover(newProgress(), "p1", NOW), { ...ctx, ranked: false, matchId: "x1", oppId: "a" });
  const other2 = applyMatch(other.state, { ...ctx, ranked: false, matchId: "x2", oppId: "b" });
  assert(other2.state.ach?.opp?.run === 1, "rakip değişince seri 1'e döner");

  // Görev tamamlama
  const q = base.quests[0];
  const def = QUEST_BY_ID.get(q.id)!;
  const done: PlayerProgress = { ...base, quests: base.quests.map((x, i) => (i === 0 ? { ...x, progress: def.target } : x)) };
  const c1 = claimQuest(done, "p1", q.id, NOW);
  assert(c1.ok && c1.state.ach?.counters.quests === 1, "görev ödülü alınınca quests sayacı artar");
  if (c1.ok) {
    const c2 = claimQuest(c1.state, "p1", q.id, NOW);
    assert(!c2.ok && c2.code === "claimed", "aynı görev ikinci kez alınamaz, sayaç artmaz");
  }

  // Satın alma
  const item = CATALOG.filter((i) => !i.earned).sort((x, y) => x.minLevel - y.minLevel || x.price - y.price)[0];
  const rich2: PlayerProgress = { ...base, makara: item.price + 10, xp: xpToReach(item.minLevel) };
  const bought = buyItem(rich2, item.id, NOW);
  assert(bought.ok && bought.achievements.some((u) => u.id === "a_collection"), "ilk kozmetik satın alma a_collection basamağını açar");
  if (bought.ok) assert(bought.state.makara === 10 + bought.achievements.reduce((n, u) => n + u.makara, 0), "satın alma: fiyat düşer, yalnız başarım Makara'sı eklenir");
  assert(!buyItem({ ...base, makara: 0 }, item.id, NOW).ok, "yetersiz bakiye satın almayı yine reddeder");
}

async function main() {
  engineTests();
  await serverTests();
  coreTests();
  console.log(`\nSONUÇ: ${passed} geçti, ${failed} kaldı`);
  if (failed) process.exit(1);
}
main();
