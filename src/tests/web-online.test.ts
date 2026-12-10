import { handle } from "../web/online/server/handler";
import { memoryStore } from "../web/online/server/store";
import { memoryIdentityDb } from "../web/identity/server/db";
import { findMatchingMovies, getSharedActors } from "../core";
import { SHOT_CLOCK_MS, cleanRoomTitle } from "../web/online/shared/protocol";
import { normalizeClientIp } from "../web/online/shared/ip";
import type { PublicMatch } from "../web/online/shared/protocol";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

const pidA = "a".repeat(32), pidB = "b".repeat(32), pidC = "c".repeat(32);
const store = memoryStore();
let T = 1_000_000;
let ipSeq = 0;
async function call(op: string, method: "GET" | "POST", payload: Record<string, unknown>) {
  const ip = `10.0.0.${(ipSeq++ % 200) + 1}`; // hız sınırını bu testte aşmamak için dağıt
  const { pid, ...rest } = payload;
  const q = method === "GET" ? "&" + new URLSearchParams(rest as Record<string, string>).toString() : "";
  const headers: Record<string, string> = { "x-forwarded-for": ip, "content-type": "application/json" };
  if (method === "GET" && typeof pid === "string") headers["x-player-id"] = pid;
  const req = new Request(`http://x/api/online?op=${op}${q}`, { method, headers, body: method === "POST" ? JSON.stringify(payload) : undefined });
  const res = await handle(req, store, T);
  return { status: res.status, body: (await res.json()) as any };
}

async function main() {
  console.log("MİSAFİR ONLINE EŞLEŞME (sunucu hakemi)");

  let r = await call("join", "POST", { pid: pidA, name: "Ada", mode: "CLASSIC" });
  assert(r.body.status === "waiting", "ilk oyuncu bekler");
  r = await call("join", "POST", { pid: pidB, name: "Bora", mode: "CLASSIC" });
  assert(r.body.status === "matched" && typeof r.body.matchId === "string", "ikinci oyuncu gelince eşleşir");
  const id = r.body.matchId as string;
  let s = await call("status", "GET", { pid: pidA });
  assert(s.body.status === "matched" && s.body.matchId === id, "bekleyen oyuncu da aynı maçı görür");

  const mA = (await call("match", "GET", { id, pid: pidA })).body as PublicMatch;
  const mB = (await call("match", "GET", { id, pid: pidB })).body as PublicMatch;
  assert(mA.me === "X" && mB.me === "O", "ilk bekleyen X, sonra gelen O");
  assert(mA.names.X === "Ada" && mA.names.O === "Bora", "isimler doğru");
  assert(!JSON.stringify(mA).includes("auth"), "kimlik özeti istemciye gitmez");

  const outsider = await call("match", "GET", { id, pid: pidC });
  assert(outsider.status === 403, "maça ait olmayan kimlik reddedilir");
  const bad = await call("match", "GET", { id: "0000000000000000", pid: pidA });
  assert(bad.status === 404, "olmayan maç 404");

  // Sırası olmayan hamle
  const wrongTurn = await call("move", "POST", { id, pid: pidB, cell: 0, movieId: "x" });
  assert(wrongTurn.body.ok === false && wrongTurn.body.code === "turn", "sırası olmayan oyuncu oynayamaz");

  // Yanlış cevap hak yakar ve sırayı geçirir
  const board = mA.board;
  // Tahta rastgele gelir. Her hücreye FARKLI bir film düşecek biçimde (iki parçalı eşleştirme) cevap atanır;
  // ilk uyan filmi seçmek başka hücrenin tek filmini tüketip oyunu tıkayabilirdi (3000 tahtada ~3 kez, aralıklı kırmızının kök nedeni).
  const cellFilms = Array.from({ length: 9 }, (_, c) =>
    findMatchingMovies(board.rows[Math.floor(c / 3)], board.cols[c % 3], undefined, "FILM").map((m) => m.id)
  );
  const owner = new Map<string, number>();
  const assign = (cell: number, seen: Set<string>): boolean => {
    for (const mid of cellFilms[cell]) {
      if (seen.has(mid)) continue;
      seen.add(mid);
      if (!owner.has(mid) || assign(owner.get(mid)!, seen)) { owner.set(mid, cell); return true; }
    }
    return false;
  };
  const assigned: string[] = [];
  for (let c = 0; c < 9; c++) assert(assign(c, new Set()), `tahta kare ${c} için ayrı film atanabilir`);
  owner.forEach((cell, mid) => { assigned[cell] = mid; });
  const answerFor = (cell: number, skip: Set<string>) => {
    const id = assigned[cell];
    return id && !skip.has(id) ? { id } : undefined;
  };
  const bogus = await call("move", "POST", { id, pid: pidA, cell: 0, movieId: "olmayan-film" });
  assert(bogus.body.ok === false, "bilinmeyen film kabul edilmez");
  const turnAfterBogus = (await call("match", "GET", { id, pid: pidA })).body as PublicMatch;
  assert(turnAfterBogus.turn === "X", "geçersiz kimlikli film sırayı yakmaz (kural dışı istek)");

  const used = new Set<string>();
  let state = turnAfterBogus;
  let steps = 0;
  const order = [0, 4, 8, 1, 2, 3, 5, 6, 7];
  // Oyun: her oyuncu doğru film oynar. Rakip kareleri engellemeden ilerleyip biri hat kurana ya da tahta dolana kadar.
  while (state.winner === null && steps++ < 30) {
    const side = state.turn;
    const pid = side === "X" ? pidA : pidB;
    const free = order.filter((i) => state.cells[i] === null && !state.attempts[i]?.[side]);
    let played = false;
    for (const cell of free) {
      const m = answerFor(cell, used);
      if (!m) continue;
      T += 1500;
      const res = await call("move", "POST", { id, pid, cell, movieId: m.id });
      assert(res.body.ok === true, `${side} kare ${cell} doğru cevap kabul`);
      used.add(m.id);
      state = res.body.match;
      played = true;
      break;
    }
    if (!played) break;
  }
  assert(state.winner === "X" || state.winner === "O" || state.winner === "DRAW", "maç sonuçlanır");
  assert(state.scoreX + state.scoreO <= 1, "skor tek galibiyetle sınırlı");

  const after = await call("move", "POST", { id, pid: pidA, cell: 0, movieId: "x" });
  assert(after.body.ok === false && after.body.code === "over", "biten maçta hamle yok");

  // İkinci maç: Option A — yanlış cevap ve süre aşımı kareyi kilitlemeden sırayı devreder
  await call("join", "POST", { pid: pidA, name: "Ada", mode: "CINE_CONCEPT" });
  const j2 = await call("join", "POST", { pid: pidC, name: "Can", mode: "CINE_CONCEPT" });
  const id2 = j2.body.matchId as string;
  let m2 = (await call("match", "GET", { id: id2, pid: pidA })).body as PublicMatch;
  const row = m2.board.rows[0], col = m2.board.cols[0];
  const wrongMovie = (await import("../content/adapters/gameCatalog")).MOVIES_DATABASE.find((mv) => !findMatchingMovies(row, col, undefined, "FILM").some((x) => x.id === mv.id))!;
  const w = await call("move", "POST", { id: id2, pid: pidA, cell: 0, movieId: wrongMovie.id });
  assert(w.body.ok === false && w.body.code === "wrong", "yanlış film reddedilir");
  assert(
    w.body.match.turn === "O" &&
      !w.body.match.attempts[0]?.X &&
      w.body.match.cells[0] === null &&
      w.body.match.consecutiveMisses === 1,
    "Option A: yanlış cevapta kare açık kalır, hak yanmaz, ardışık boş sayaç 1 olur ve sıra geçer"
  );

  // O oynamaz: süre dolunca kare kilitlenmeden sıra X'e döner
  T += SHOT_CLOCK_MS + 2000;
  m2 = (await call("match", "GET", { id: id2, pid: pidA })).body as PublicMatch;
  assert(
    m2.turn === "X" && m2.consecutiveMisses === 2 && m2.cells.every((c) => c === null),
    "Option A: süre aşımı kare kilitlemez, ardışık sayaç artar ve sıra döner"
  );

  // Kopuş: rakip hiç görünmezse maç düşer
  T += 50_000;
  const g = (await call("match", "GET", { id: id2, pid: pidA })).body as PublicMatch;
  assert(g.winner !== null, "rakip kopunca maç sonuçlanır");

  // Özel oda: kodla davet
  const pidH = "d".repeat(32), pidG = "e".repeat(32), pidZ = "f".repeat(32);
  const rc = await call("room-create", "POST", { pid: pidH, name: "Hale", mode: "CLASSIC" });
  const code = rc.body.code as string;
  assert(rc.body.status === "waiting" && /^[A-Z2-9]{6}$/.test(code), "oda kodu 6 karakter, karışan harf yok");
  const selfJoin = await call("room-join", "POST", { pid: pidH, name: "Hale", code });
  assert(selfJoin.status === 409, "kurucu kendi odasına katılamaz");
  const badRoom = await call("room-join", "POST", { pid: pidG, name: "Gül", code: "ZZZZZZ" });
  assert(badRoom.status === 404, "olmayan oda 404");
  const rj = await call("room-join", "POST", { pid: pidG, name: "Gül", code: code.toLowerCase() });
  assert(rj.body.status === "matched", "kodla katılan eşleşir (küçük harf de olur)");
  const hs = await call("status", "GET", { pid: pidH });
  assert(hs.body.status === "matched" && hs.body.matchId === rj.body.matchId, "kurucu aynı maçı görür");
  const rm = (await call("match", "GET", { id: rj.body.matchId, pid: pidH })).body as PublicMatch;
  assert(rm.me === "X" && rm.names.X === "Hale" && rm.names.O === "Gül", "kurucu X, katılan O");
  const again = await call("room-join", "POST", { pid: pidZ, name: "Zeki", code });
  assert(again.status === 410 && again.body.error === "room-full", "dolu oda ikinci kişiye 410 room-full");
  const rc2 = await call("room-create", "POST", { pid: pidZ, name: "Zeki", mode: "CLASSIC" });
  await call("leave", "POST", { pid: pidZ });
  const gone = await call("room-join", "POST", { pid: pidG, name: "Gül", code: rc2.body.code });
  assert(gone.status === 404 && gone.body.error === "room-gone", "kurucu vazgeçince oda kapanır");

  // Oda ayarları: 3 seçenek, beyaz liste, açık oda listesi, süresiz oda, Ters Kadraj
  const pidP = "1".repeat(32), pidQ = "2".repeat(32), pidR = "3".repeat(32), pidS = "4".repeat(32);
  const pub = await call("room-create", "POST", { pid: pidP, name: "Pınar", mode: "CLASSIC", lane: "CAYLAK", clock: 30, public: true });
  const priv = await call("room-create", "POST", { pid: pidR, name: "Rıza", mode: "REVERSE_CAST", lane: "SINEFIL", clock: 0, public: false });
  const list = await call("rooms-list", "GET", { pid: pidQ });
  const rooms = list.body.rooms as { code: string; clock: number; lane: string; mode: string }[];
  assert(rooms.some((r) => r.code === pub.body.code && r.clock === 30 && r.lane === "CAYLAK"), "açık oda listede ayarlarıyla görünür");
  assert(!rooms.some((r) => r.code === priv.body.code), "özel oda listede görünmez");
  const own = await call("rooms-list", "GET", { pid: pidP });
  assert(!(own.body.rooms as { code: string }[]).some((r) => r.code === pub.body.code), "kurucu kendi odasını listede görmez");
  const jp = await call("room-join", "POST", { pid: pidQ, name: "Kaan", code: pub.body.code });
  const mp = (await call("match", "GET", { id: jp.body.matchId, pid: pidQ })).body as PublicMatch;
  assert(mp.clockMs === 30_000 && mp.board.boardMode !== "REVERSE_CAST", "30 sn'lik klasik oda");
  const listAfter = await call("rooms-list", "GET", { pid: pidS });
  assert(!(listAfter.body.rooms as { code: string }[]).some((r) => r.code === pub.body.code), "dolan oda listeden düşer");
  const junk = await call("room-create", "POST", { pid: pidS, name: "Sel", mode: "HACK", lane: "X", clock: 5, public: "yes" });
  const jj = await call("room-join", "POST", { pid: pidP, name: "Pınar", code: junk.body.code });
  const mj = (await call("match", "GET", { id: jj.body.matchId, pid: pidP })).body as PublicMatch;
  assert(mj.clockMs === 12_000 && mj.board.boardMode !== "REVERSE_CAST", "geçersiz ayar varsayılana düşer (12 sn, klasik)");
  const legacyClock = await call("room-create", "POST", { pid: pidS, name: "Sel", mode: "CLASSIC", lane: "SEYIRCI", clock: 60, public: false });
  const lj = await call("room-join", "POST", { pid: pidP, name: "Pınar", code: legacyClock.body.code });
  const lm = (await call("match", "GET", { id: lj.body.matchId, pid: pidP })).body as PublicMatch;
  assert(lm.clockMs === 12_000, "eski 60 sn değeri 12 sn varsayılana düşer");
  const jr = await call("room-join", "POST", { pid: pidQ, name: "Kaan", code: priv.body.code });
  const mr = (await call("match", "GET", { id: jr.body.matchId, pid: pidR })).body as PublicMatch;
  assert(mr.clockMs === 0 && mr.deadline === 0 && mr.board.boardMode === "REVERSE_CAST", "süresiz Ters Kadraj odası");
  T += 600_000;
  const still = (await call("match", "GET", { id: jr.body.matchId, pid: pidR })).body as PublicMatch;
  assert(still.winner === null || still.endedBy === "abandoned", "süresiz odada süre aşımı hak yakmaz (yalnızca kopuşla biter)");
  // Ters Kadraj: oyuncu adı sunucuda doğrulanır
  const r0 = mr.board.rows[0], c0 = mr.board.cols[0];
  const shared = getSharedActors(r0.value, c0.value);
  const fresh = await call("room-create", "POST", { pid: pidS, name: "Sel", mode: "REVERSE_CAST", lane: "SEYIRCI", clock: 12, public: false });
  const fj = await call("room-join", "POST", { pid: pidR, name: "Rıza", code: fresh.body.code });
  const fm = (await call("match", "GET", { id: fj.body.matchId, pid: pidS })).body as PublicMatch;
  const sh = getSharedActors(fm.board.rows[0].value, fm.board.cols[0].value);
  const badActor = await call("move", "POST", { id: fj.body.matchId, pid: pidS, cell: 0, answer: "Olmayan Oyuncu Adi" });
  assert(badActor.body.ok === false && badActor.body.code === "wrong", "Ters Kadraj: yanlış oyuncu reddedilir");
  if (sh.length > 0) {
    const okTurn = (await call("match", "GET", { id: fj.body.matchId, pid: pidS })).body as PublicMatch;
    const mover = okTurn.turn === "X" ? pidS : pidR;
    const good = await call("move", "POST", { id: fj.body.matchId, pid: mover, cell: 0, answer: sh[0] });
    assert(good.body.ok === true && good.body.match.cells[0]?.actor === sh[0], "Ters Kadraj: ortak oyuncu kabul edilir");
  }
  void shared;

  // Option A: Süresiz odada 6 ardışık boş/yanlış hamle kilitsiz sonlandırır
  {
    const infRoom = await call("room-create", "POST", { pid: pidH, name: "Hale", mode: "CLASSIC", lane: "CAYLAK", clock: 0, public: false });
    const infJoin = await call("room-join", "POST", { pid: pidG, name: "Gül", code: infRoom.body.code });
    let im = (await call("match", "GET", { id: infJoin.body.matchId, pid: pidH })).body as PublicMatch;
    const rInf = im.board.rows[0], cInf = im.board.cols[0];
    const wrongInf = (await import("../content/adapters/gameCatalog")).MOVIES_DATABASE.find(
      (mv) => !findMatchingMovies(rInf, cInf, undefined, "FILM").some((x) => x.id === mv.id)
    )!;
    for (let k = 0; k < 6; k++) {
      const mover = im.turn === "X" ? pidH : pidG;
      const res = await call("move", "POST", { id: im.id, pid: mover, cell: 0, answer: wrongInf.id });
      im = res.body.match;
    }
    assert(im.winner === "O" && im.endedBy === "stalemate" && im.consecutiveMisses === 6, "süresiz odada 6 ardışık boş hamlede maç O'ya biter (0-0 kuralı, kilit yok)");
  }

  // Online Altın Makara: 9 kare hat olmadan dolunca devreye girer, doğru film kazanır, timeout foto-finiş çözer
  {
    const { createMatch, applyMove, applyGoldenReelAnswer, applyTimeouts } = await import("../web/online/server/engine");
    const { PRESET_BOARDS } = await import("../data/boards");
    const { MOVIES_DATABASE } = await import("../content/adapters/gameCatalog");
    const b0 = PRESET_BOARDS[0];
    let gm = createMatch({
      id: "0123456789abcdef",
      mode: "CLASSIC",
      board: b0,
      x: { name: "Ada", authHash: "xhash" },
      o: { name: "Bora", authHash: "ohash" },
      now: 1_000_000,
      clockMs: 12_000,
    });
    // Beraberlik dizilimi (3'lü hat yok): X, O, X, O, O, X, X, X, O -> X sırası: 0,2,5,6,7; O sırası: 1,3,4,8
    // Sırayla oynanan hamle sırası: X:0, O:1, X:2, O:3, X:5, O:4, X:6, O:8, X:7 (hiçbir adımda 3'lü hat oluşmaz)
    const seq: [Side: "X" | "O", cell: number][] = [
      ["X", 0], ["O", 1], ["X", 2], ["O", 3], ["X", 5], ["O", 4], ["X", 6], ["O", 8], ["X", 7],
    ];
    const usedIds = new Set<string>();
    let t0 = 1_001_000;
    for (const [side, cell] of seq) {
      const row = b0.rows[Math.floor(cell / 3)], col = b0.cols[cell % 3];
      const mv = findMatchingMovies(row, col, undefined, "FILM").find((m) => !usedIds.has(m.id))!;
      usedIds.add(mv.id);
      t0 += 500;
      gm = applyMove(gm, side, cell, mv.id, t0).state;
    }
    assert(gm.winner === null && gm.goldenReel?.active === true, "online: 9 kare hat çıkmadan dolunca Altın Makara aktifleşir");
    const indieNoOscar = MOVIES_DATABASE.find((m) => !m.hasOscar && m.boxOfficeCategory !== "BLOCKBUSTER" && !usedIds.has(m.id))!;
    const badGr = applyGoldenReelAnswer(gm, "O", indieNoOscar.id, t0 + 500);
    assert(badGr.ok === false && badGr.code === "wrong" && badGr.state.goldenReel?.active === true, "online Altın Makara: geçersiz film reddedilir, yarış sürer");
    const oscarWin = MOVIES_DATABASE.find((m) => m.hasOscar && !usedIds.has(m.id))!;
    const okGr = applyGoldenReelAnswer(badGr.state, "O", oscarWin.id, t0 + 1000);
    assert(okGr.ok === true && okGr.state.winner === "O" && okGr.state.endedBy === "golden_reel" && !okGr.state.goldenReel?.active, "online Altın Makara: ilk doğru Oscar/Gişe filmi maçı kazandırır");
    const timedOutGr = applyTimeouts(badGr.state, t0 + 20_000);
    assert(timedOutGr.winner !== null && timedOutGr.decidedByFotoFinish === true && timedOutGr.endedBy === "foto", "online Altın Makara: süre dolunca Foto-Finiş kazananı belirler");
  }

  // ── Ücretsiz katman koruması: tavanlar, takılı oda yok ────────────────────────────
  {
    let t = 5_000_000, ipn = 0;
    const st = memoryStore(() => t);
    const c = async (op: string, method: "GET" | "POST", payload: Record<string, unknown>, limits: Record<string, number> = {}) => {
      const ip = `10.1.0.${(ipn++ % 200) + 1}`;
      const { pid, ...rest } = payload;
      const q = method === "GET" ? "&" + new URLSearchParams(rest as Record<string, string>).toString() : "";
      const headers: Record<string, string> = { "x-forwarded-for": ip, "content-type": "application/json" };
      if (method === "GET" && typeof pid === "string") headers["x-player-id"] = pid;
      const res = await handle(new Request(`http://x/api/online?op=${op}${q}`, { method, headers, body: method === "POST" ? JSON.stringify(payload) : undefined }), st, t, limits);
      return { status: res.status, body: (await res.json()) as any };
    };
    const P = (n: number) => n.toString(16).padStart(2, "0").repeat(16);

    // Açık oda tavanı
    const lim = { publicRooms: 2 };
    const o1 = await c("room-create", "POST", { pid: P(1), name: "A", mode: "CLASSIC", lane: "CAYLAK", clock: 12, public: true }, lim);
    const o2 = await c("room-create", "POST", { pid: P(2), name: "B", mode: "CLASSIC", lane: "CAYLAK", clock: 12, public: true }, lim);
    const o3 = await c("room-create", "POST", { pid: P(3), name: "C", mode: "CLASSIC", lane: "CAYLAK", clock: 12, public: true }, lim);
    assert(o1.status === 200 && o2.status === 200 && o3.status === 503 && o3.body.error === "lobby-full", "açık oda tavanı: dolunca temiz 'lobby-full' (503)");
    const lst = await c("rooms-list", "GET", { pid: P(9) }, lim);
    assert(lst.body.rooms.length === 2, "açık oda listesi tavan kadar");

    // Sahibi giderse (hb 30 sn) oda listeden düşer ve katılınamaz
    t += 40_000;
    const lst2 = await c("rooms-list", "GET", { pid: P(9) }, lim);
    assert(lst2.body.rooms.length === 0, "sahibi kopan oda listede görünmez (sekme kapandı)");
    const dead = await c("room-join", "POST", { pid: P(8), name: "Z", code: o1.body.code }, lim);
    assert(dead.status === 404 && dead.body.error === "room-gone", "sahibi kopan odaya katılınamaz (room-gone)");

    // Çıkış odayı kapatır ve listeden siler
    const o4 = await c("room-create", "POST", { pid: P(4), name: "D", mode: "CLASSIC", lane: "CAYLAK", clock: 12, public: true }, lim);
    const l4 = await c("rooms-list", "GET", { pid: P(9) }, lim);
    assert(l4.body.rooms.some((r: any) => r.code === o4.body.code), "yeni açık oda listede");
    await c("leave", "POST", { pid: P(4) }, lim);
    const l5 = await c("rooms-list", "GET", { pid: P(9) }, lim);
    assert(!l5.body.rooms.some((r: any) => r.code === o4.body.code), "leave odayı listeden siler");
    const j4 = await c("room-join", "POST", { pid: P(7), name: "Y", code: o4.body.code }, lim);
    assert(j4.status === 404, "leave sonrası oda kapalı");

    // Günlük maç tavanı
    const dl = { dailyMatches: 1 };
    const a1 = await c("join", "POST", { pid: P(11), name: "A", mode: "CLASSIC" }, dl);
    const a2 = await c("join", "POST", { pid: P(12), name: "B", mode: "CLASSIC" }, dl);
    assert(a1.body.status === "waiting" && a2.body.status === "matched", "tavan altında eşleşir");
    const a3 = await c("join", "POST", { pid: P(13), name: "C", mode: "CLASSIC" }, dl);
    const a4 = await c("join", "POST", { pid: P(14), name: "D", mode: "CLASSIC" }, dl);
    assert(a4.status === 503 && a4.body.error === "day-full" || a3.status === 503, "günlük maç tavanı dolunca 'day-full' (503), çökme yok");
    // Oyuncu başı günlük pay: genel tavan açık olsa bile pay 0 ise maç kurulmaz (tek çift genel kotayı tüketemez)
    const pp = { dailyMatches: 99, dailyPerPlayer: 0 };
    await c("join", "POST", { pid: P(51), name: "A", mode: "CLASSIC" }, pp);
    const pp2 = await c("join", "POST", { pid: P(52), name: "B", mode: "CLASSIC" }, pp);
    assert(pp2.status === 503 && pp2.body.error === "day-full", "oyuncu başı pay dolunca 'day-full' (503)");
    // Sıra hatası: kotası dolu saldırgan, bekleyen masum oyuncunun sayacını yakmamalı
    const q1 = { dailyMatches: 99, dailyPerPlayer: 1 };
    await c("join", "POST", { pid: P(71), name: "A", mode: "CLASSIC" }, q1);
    await c("join", "POST", { pid: P(72), name: "B", mode: "CLASSIC" }, q1);
    await c("join", "POST", { pid: P(73), name: "V", mode: "CLASSIC" }, q1);
    await c("join", "POST", { pid: P(71), name: "A", mode: "CLASSIC" }, q1);
    await c("join", "POST", { pid: P(74), name: "W", mode: "CLASSIC" }, q1);
    const vs = await c("status", "GET", { pid: P(73) }, q1);
    assert(vs.body.status === "matched", "kotası dolu saldırganın denemesi bekleyen kurbanın payını yakmaz (kurban sonra eşleşir)");
    // IPv6 /64 normalleştirme
    assert(normalizeClientIp("2001:db8:1:2:aaaa:bbbb:cccc:dddd") === normalizeClientIp("2001:db8:1:2:1111:2222:3333:4444"), "aynı /64'teki IPv6 adresleri tek anahtara düşer");
    assert(normalizeClientIp("2001:db8:1:2::1") === normalizeClientIp("2001:0db8:0001:0002:ffff::9"), "sıkıştırılmış ve açık IPv6 yazımı aynı /64");
    assert(normalizeClientIp("2001:db8:1:3::1") !== normalizeClientIp("2001:db8:1:2::1"), "farklı /64 ayrı kalır");
    assert(normalizeClientIp("::ffff:203.0.113.7") === "203.0.113.7" && normalizeClientIp("203.0.113.7") === "203.0.113.7", "IPv4 ve IPv4-eşlemeli adres IPv4 olarak kalır");
    assert(normalizeClientIp("garip:değer") === "garip:değer" && normalizeClientIp("") === "local", "tanınmayan değer değişmez, boş 'local'");
    // Kendi odasına katılma
    const so = await c("room-create", "POST", { pid: P(21), name: "S", mode: "CLASSIC", lane: "CAYLAK", clock: 12, public: false }, { dailyMatches: 99 });
    const sj = await c("room-join", "POST", { pid: P(21), name: "S", code: so.body.code }, { dailyMatches: 99 });
    assert(sj.status === 409 && sj.body.error === "room-self", "kendi odana katılamazsın");
  }

  // ── Kazıma ve enjeksiyon koruması ─────────────────────────────────────────────────
  {
    const st = memoryStore();
    const raw = (ua: string, body?: string, ip = "10.9.0.1") => handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": ip, "user-agent": ua, "content-type": "application/json" }, body }), st, 9_000_000);
    const okBody = JSON.stringify({ pid: "d".repeat(32), name: "Ada", mode: "CLASSIC" });
    assert((await raw(`Mozilla/5.0 ${(await import("../data/crawlerPolicy.json")).default.trainingBots[0]}/1.1`, okBody, "10.9.0.2")).status === 403, "yapay zekâ botu API'ye giremez (403)");
    assert((await raw("python-requests/2.31", okBody, "10.9.0.3")).status === 403, "kazıma istemcisi API'ye giremez (403)");
    assert((await raw("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 Safari/604.1", okBody, "10.9.0.4")).status === 200, "normal tarayıcı geçer");
    assert((await raw("Mozilla/5.0 Safari", JSON.stringify({ pid: "d".repeat(32), name: "x".repeat(5000) }), "10.9.0.5")).status === 413, "aşırı büyük gövde reddedilir (413)");
    assert((await raw("Mozilla/5.0 Safari", "[1,2]", "10.9.0.6")).status === 400, "dizi/yanlış şema reddedilir");
    assert((await raw("Mozilla/5.0 Safari", "{bozuk", "10.9.0.7")).status === 400, "bozuk JSON reddedilir");
    const xss = await handle(new Request("http://x/api/online?op=room-create", { method: "POST", headers: { "x-forwarded-for": "10.9.0.8", "user-agent": "Mozilla/5.0 Safari" }, body: JSON.stringify({ pid: "e".repeat(32), name: "<img src=x onerror=alert(1)>\u0000\u202e", mode: "CLASSIC", lane: "CAYLAK", clock: 12, public: true }) }), st, 9_000_000);
    const xl = await handle(new Request("http://x/api/online?op=rooms-list", { headers: { "x-forwarded-for": "10.9.0.9", "user-agent": "Mozilla/5.0 Safari", "x-player-id": "f".repeat(32) } }), st, 9_000_000);
    const nm = ((await xl.json()) as any).rooms?.[0]?.name as string;
    assert(xss.status === 200 && typeof nm === "string" && !/[<>=()\u0000\u202e]/.test(nm), "takma addaki HTML/kontrol karakterleri sunucuda süzülür");
    const badCode = await handle(new Request("http://x/api/online?op=room-join", { method: "POST", headers: { "x-forwarded-for": "10.9.0.10", "user-agent": "Mozilla/5.0 Safari" }, body: JSON.stringify({ pid: "a1".repeat(16), name: "Z", code: "<s>" }) }), st, 9_000_000);
    assert(badCode.status === 400, "oda kodu şeması dışı değer reddedilir");
  }

  // Platformdan bağımsızlık: shared/ ve server/ tarayıcı API'si kullanmaz (yalnız client/ kullanır)
  const fs = await import("node:fs");
  const path = await import("node:path");
  const root = path.resolve(__dirname, "../web/online");
  const leaks: string[] = [];
  for (const dir of ["shared", "server"]) {
    for (const f of fs.readdirSync(path.join(root, dir))) {
      const code = fs.readFileSync(path.join(root, dir, f), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
      if (/\b(window|document|localStorage|sessionStorage|navigator)\b/.test(code)) leaks.push(`${dir}/${f}`);
    }
  }
  assert(leaks.length === 0, `shared/ ve server/ tarayıcıya bağlı değil${leaks.length ? " (" + leaks.join(", ") + ")" : ""}`);

  // Hız sınırı
  const rl = memoryStore();
  let blocked = false;
  for (let i = 0; i < 130; i++) {
    const res = await handle(new Request("http://x/api/online?op=ping", { headers: { "x-forwarded-for": "9.9.9.9" } }), rl, T);
    if (res.status === 429) blocked = true;
  }
  assert(blocked, "aşırı istek 429 ile durdurulur");

  // Sertleştirme ek kontrolleri: tip zorlaması, UTF-8 bayt sınırı, HTTP metod, Origin, güvenlik başlıkları, 503, kuyruk TTL
  {
    const st2 = memoryStore();
    const hA = "11".repeat(16), hB = "22".repeat(16);
    const r1 = await handle(new Request("http://x/api/online?op=room-create", { method: "POST", headers: { "x-forwarded-for": "10.8.0.1" }, body: JSON.stringify({ pid: hA, name: "A", mode: "CLASSIC", lane: "CAYLAK", clock: 12, public: false }) }), st2, 10_000_000);
    const code1 = ((await r1.json()) as any).code;
    const j1 = await handle(new Request("http://x/api/online?op=room-join", { method: "POST", headers: { "x-forwarded-for": "10.8.0.2" }, body: JSON.stringify({ pid: hB, name: "B", code: code1 }) }), st2, 10_000_000);
    const mid = ((await j1.json()) as any).matchId;

    for (const badCell of [null, "", false, true, []]) {
      const bm = await handle(new Request("http://x/api/online?op=move", { method: "POST", headers: { "x-forwarded-for": "10.8.0.3" }, body: JSON.stringify({ pid: hA, id: mid, cell: badCell, movieId: "x" }) }), st2, 10_000_000);
      const bmb = (await bm.json()) as any;
      assert(bmb.ok === false && bmb.code === "bad", `sayı olmayan cell (${JSON.stringify(badCell)}) reddedilir`);
    }

    const multiByteStr = "ğ".repeat(1100);
    const bigRes = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.8.0.4" }, body: JSON.stringify({ pid: hA, name: multiByteStr, mode: "CLASSIC" }) }), st2, 10_000_000);
    assert(bigRes.status === 413, "çok baytlı UTF-8 >2KB gövde 413 alır");

    const getLeave = await handle(new Request("http://x/api/online?op=leave", { method: "GET", headers: { "x-forwarded-for": "10.8.0.5", "x-player-id": hA } }), st2, 10_000_000);
    assert(getLeave.status === 405, "GET leave reddedilir (405)");
    const postStatus = await handle(new Request("http://x/api/online?op=status", { method: "POST", headers: { "x-forwarded-for": "10.8.0.6" }, body: JSON.stringify({ pid: hA }) }), st2, 10_000_000);
    assert(postStatus.status === 405, "POST status reddedilir (405)");

    const csRes = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.8.0.7", "sec-fetch-site": "cross-site" }, body: JSON.stringify({ pid: hA, name: "A", mode: "CLASSIC" }) }), st2, 10_000_000);
    assert(csRes.status === 403, "cross-site POST reddedilir (403)");
    const orgRes = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.8.0.8", "origin": "https://evil.example" }, body: JSON.stringify({ pid: hA, name: "A", mode: "CLASSIC" }) }), st2, 10_000_000);
    assert(orgRes.status === 403, "yabancı Origin POST reddedilir (403)");

    const okPing = await handle(new Request("http://x/api/online?op=ping", { headers: { "x-forwarded-for": "10.8.0.9" } }), st2, 10_000_000);
    assert(okPing.headers.get("x-content-type-options") === "nosniff" && okPing.headers.get("x-frame-options") === "DENY" && (okPing.headers.get("x-robots-tag") || "").includes("noai"), "API yanıtlarında güvenlik başlıkları var");

    let qt = 11_000_000;
    const qst = memoryStore(() => qt);
    for (let i = 0; i < 15; i++) {
      await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": `10.7.0.${i + 1}` }, body: JSON.stringify({ pid: (i + 10).toString(16).padStart(2, "0").repeat(16), name: `G${i}`, mode: "CLASSIC" }) }), qst, qt);
    }
    qt += 40_000;
    await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.7.0.50" }, body: JSON.stringify({ pid: "aa".repeat(16), name: "Real1", mode: "CLASSIC" }) }), qst, qt);
    const paired = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.7.0.51" }, body: JSON.stringify({ pid: "bb".repeat(16), name: "Real2", mode: "CLASSIC" }) }), qst, qt);
    assert(((await paired.json()) as any).status === "matched", "bayat kuyruk girişleri gerçek oyuncuları kilitlemez");

    const brokenStore = {
      ...st2,
      async set() { throw new Error("quota"); },
      async get() { throw new Error("quota"); },
      async mget() { throw new Error("quota"); },
      async setNx() { throw new Error("quota"); },
      async del() { throw new Error("quota"); },
      async delIfEq() { throw new Error("quota"); },
      async rpush() { throw new Error("quota"); },
      async lpop() { throw new Error("quota"); },
      async incr() { throw new Error("quota"); },
    };
    const err503 = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.8.0.10" }, body: JSON.stringify({ pid: hA, name: "A", mode: "CLASSIC" }) }), brokenStore, 10_000_000);
    assert(err503.status === 503 && ((await err503.json()) as any).error === "busy", "Redis hatası/kotada 503 busy döner");

    // Rastgele (RANDOM) online havuz birleştirme testleri
    const poolStore = memoryStore();
    const rP1 = "d1".repeat(16), rP2 = "d2".repeat(16), rP3 = "d3".repeat(16), rP4 = "d4".repeat(16), rP5 = "d5".repeat(16), rP6 = "d6".repeat(16);
    const revWait = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.9.0.1" }, body: JSON.stringify({ pid: rP1, name: "RevWait", mode: "REVERSE_CAST" }) }), poolStore, 12_000_000);
    assert(((await revWait.json()) as any).status === "waiting", "RANDOM havuz testi: REVERSE_CAST bekler");
    const randPairRev = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.9.0.2" }, body: JSON.stringify({ pid: rP2, name: "RandJoin", mode: "RANDOM" }) }), poolStore, 12_000_000);
    const randPairRevBody = (await randPairRev.json()) as any;
    assert(randPairRevBody.status === "matched", "RANDOM oyuncu bekleyen REVERSE_CAST oyuncusuyla eşleşir");
    const mRev = (await (await handle(new Request(`http://x/api/online?op=match&id=${randPairRevBody.matchId}`, { headers: { "x-forwarded-for": "10.9.0.2", "x-player-id": rP2 } }), poolStore, 12_000_000)).json()) as PublicMatch;
    assert(mRev.mode === "REVERSE_CAST", "RANDOM + REVERSE_CAST eşleşmesi REVERSE_CAST modunda açılır");

    const randWait = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.9.0.3" }, body: JSON.stringify({ pid: rP3, name: "RandWait", mode: "RANDOM" }) }), poolStore, 12_000_001);
    assert(((await randWait.json()) as any).status === "waiting", "RANDOM bekleyen sıraya girer");
    const specPairRand = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.9.0.4" }, body: JSON.stringify({ pid: rP4, name: "SpecJoin", mode: "CLASSIC" }) }), poolStore, 12_000_001);
    const specPairBody = (await specPairRand.json()) as any;
    assert(specPairBody.status === "matched", "CLASSIC oyuncu bekleyen RANDOM oyuncusuyla eşleşir");
    const mCls = (await (await handle(new Request(`http://x/api/online?op=match&id=${specPairBody.matchId}`, { headers: { "x-forwarded-for": "10.9.0.4", "x-player-id": rP4 } }), poolStore, 12_000_001)).json()) as PublicMatch;
    assert(mCls.mode === "CLASSIC", "CLASSIC + RANDOM eşleşmesi CLASSIC modunda açılır");

    await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.9.0.5" }, body: JSON.stringify({ pid: rP5, name: "RandA", mode: "RANDOM" }) }), poolStore, 12_000_002);
    const r2r = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.9.0.6" }, body: JSON.stringify({ pid: rP6, name: "RandB", mode: "RANDOM" }) }), poolStore, 12_000_002);
    const r2rBody = (await r2r.json()) as any;
    assert(r2rBody.status === "matched", "RANDOM + RANDOM eşleşir");
    const mR2R = (await (await handle(new Request(`http://x/api/online?op=match&id=${r2rBody.matchId}`, { headers: { "x-forwarded-for": "10.9.0.6", "x-player-id": rP6 } }), poolStore, 12_000_002)).json()) as PublicMatch;
    assert(["CLASSIC", "REVERSE_CAST", "CINE_CONCEPT"].includes(mR2R.mode), "RANDOM + RANDOM geçerli bir modla açılır");

    // Oda adı süzgeci & 2 taraf Hazırım (Ready Check) bekleme salonu
    assert(cleanRoomTitle("Nolan Gecesi!") === "Nolan Gecesi!", "geçerli oda adı korunur");
    assert(cleanRoomTitle("https://spam.com gel") === "", "oda adında URL/reklam engellenir");
    assert(cleanRoomTitle("Siktir Gecesi") === "", "oda adında Türkçe küfür engellenir");
    assert(cleanRoomTitle("A".repeat(40)).length === 24, "oda adı 24 karaktere kırpılır");

    const rHost = "f1".repeat(16), rGuest = "f2".repeat(16), rExtra = "f3".repeat(16), rWatcher = "f4".repeat(16);
    const lStore = memoryStore();
    const lNow = 13_000_000;
    const rcReady = await handle(new Request("http://x/api/online?op=room-create", {
      method: "POST",
      headers: { "x-forwarded-for": "10.10.0.1" },
      body: JSON.stringify({ pid: rHost, name: "Host", mode: "CLASSIC", lane: "SEYIRCI", clock: 30, public: true, readyCheck: true, title: "Nolan Gecesi" }),
    }), lStore, lNow);
    const rcReadyBody = (await rcReady.json()) as any;
    assert(rcReady.status === 200 && rcReadyBody.title === "Nolan Gecesi", "oda kurma filtrelenmiş title döner");

    const listWithTitle = await handle(new Request("http://x/api/online?op=rooms-list", { headers: { "x-forwarded-for": "10.10.0.4", "x-player-id": rWatcher } }), lStore, lNow);
    assert(((await listWithTitle.json()) as any).rooms?.[0]?.title === "Nolan Gecesi", "açık salonlar listesi oda adını gösterir");

    const gj = await handle(new Request("http://x/api/online?op=room-join", {
      method: "POST",
      headers: { "x-forwarded-for": "10.10.0.2" },
      body: JSON.stringify({ pid: rGuest, name: "Guest", code: rcReadyBody.code }),
    }), lStore, lNow);
    const gjBody = (await gj.json()) as any;
    assert(gj.status === 200 && gjBody.status === "lobby" && gjBody.room?.readyX === false && gjBody.room?.readyO === false, "readyCheck odasında katılımcı lobby bekleme salonuna girer");

    const ej = await handle(new Request("http://x/api/online?op=room-join", {
      method: "POST",
      headers: { "x-forwarded-for": "10.10.0.3" },
      body: JSON.stringify({ pid: rExtra, name: "Third", code: rcReadyBody.code }),
    }), lStore, lNow);
    assert(ej.status === 410, "bekleme salonu doluyken 3. kişi 410 room-full alır");

    const hs = await handle(new Request(`http://x/api/online?op=status`, { headers: { "x-forwarded-for": "10.10.0.1", "x-player-id": rHost } }), lStore, lNow);
    assert(((await hs.json()) as any).status === "lobby", "kurucu status ile konuğu lobby içinde görür");

    // Konuk ayrılırsa kurucu oda silinmeden waiting'e döner
    await handle(new Request("http://x/api/online?op=leave", { method: "POST", headers: { "x-forwarded-for": "10.10.0.2" }, body: JSON.stringify({ pid: rGuest }) }), lStore, lNow);
    const hsAfterLeave = await handle(new Request(`http://x/api/online?op=status`, { headers: { "x-forwarded-for": "10.10.0.1", "x-player-id": rHost } }), lStore, lNow);
    const hsAfterBody = (await hsAfterLeave.json()) as any;
    assert(hsAfterBody.status === "waiting" && hsAfterBody.roomCode === rcReadyBody.code, "konuk çıkınca oda açık kalır ve kurucu waiting döner");

    // Tekrar katılıp 2 taraf Hazırım deyince maç başlar
    await handle(new Request("http://x/api/online?op=room-join", { method: "POST", headers: { "x-forwarded-for": "10.10.0.2" }, body: JSON.stringify({ pid: rGuest, name: "Guest", code: rcReadyBody.code }) }), lStore, lNow);
    const hr1 = await handle(new Request("http://x/api/online?op=room-ready", { method: "POST", headers: { "x-forwarded-for": "10.10.0.1" }, body: JSON.stringify({ pid: rHost, code: rcReadyBody.code, ready: true }) }), lStore, lNow);
    const hr1Body = (await hr1.json()) as any;
    assert(hr1.status === 200 && hr1Body.status === "lobby" && hr1Body.room?.readyX === true && hr1Body.room?.readyO === false, "kurucu Ready verince O beklenir");

    const gr1 = await handle(new Request("http://x/api/online?op=room-ready", { method: "POST", headers: { "x-forwarded-for": "10.10.0.2" }, body: JSON.stringify({ pid: rGuest, code: rcReadyBody.code, ready: true }) }), lStore, lNow);
    const gr1Body = (await gr1.json()) as any;
    assert(gr1.status === 200 && gr1Body.status === "matched" && Boolean(gr1Body.matchId), "2 taraf da Ready verince maç başlar");
    const hsMatched = await handle(new Request(`http://x/api/online?op=status`, { headers: { "x-forwarded-for": "10.10.0.1", "x-player-id": rHost } }), lStore, lNow);
    assert(((await hsMatched.json()) as any).matchId === gr1Body.matchId, "kurucu status aynı matchId ile eşleşir");

    // Paket 1 Tam State Machine: LOBBY -> room-config (ready sıfırlar) -> PLAYING -> POST_MATCH -> REMATCH (X/O swap + seriesScore) -> LOBBY -> Host Migration -> LEAVE
    const smHost = "a1".repeat(16), smGuest = "b1".repeat(16), smOther = "c1".repeat(16);
    const smStore = memoryStore();
    let smNow = 14_000_000;
    const smCreate = await handle(new Request("http://x/api/online?op=room-create", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.1" },
      body: JSON.stringify({ pid: smHost, name: "HostSM", mode: "CLASSIC", lane: "SEYIRCI", clock: 12, public: false, readyCheck: true, title: "Final Kuşağı" }),
    }), smStore, smNow);
    const smCode = ((await smCreate.json()) as any).code as string;

    await handle(new Request("http://x/api/online?op=room-join", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.2" },
      body: JSON.stringify({ pid: smGuest, name: "GuestSM", code: smCode }),
    }), smStore, smNow);

    await handle(new Request("http://x/api/online?op=room-ready", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.1" },
      body: JSON.stringify({ pid: smHost, code: smCode, ready: true }),
    }), smStore, smNow);

    const guestCfg = await handle(new Request("http://x/api/online?op=room-config", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.2" },
      body: JSON.stringify({ pid: smGuest, code: smCode, mode: "CINE_CONCEPT", clock: 30 }),
    }), smStore, smNow);
    assert(guestCfg.status === 403, "konuk room-config yapamaz (403)");

    const hostCfg = await handle(new Request("http://x/api/online?op=room-config", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.1" },
      body: JSON.stringify({ pid: smHost, code: smCode, mode: "CINE_CONCEPT", clock: 30 }),
    }), smStore, smNow);
    const hostCfgBody = (await hostCfg.json()) as any;
    assert(
      hostCfg.status === 200 &&
        hostCfgBody.room?.mode === "CINE_CONCEPT" &&
        hostCfgBody.room?.clock === 30 &&
        hostCfgBody.room?.readyX === false &&
        hostCfgBody.room?.readyO === false,
      "Host mod değiştirince iki tarafın ready bayrağı sıfırlanır"
    );

    await handle(new Request("http://x/api/online?op=room-ready", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.1" },
      body: JSON.stringify({ pid: smHost, code: smCode, ready: true }),
    }), smStore, smNow);
    const start1 = await handle(new Request("http://x/api/online?op=room-ready", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.2" },
      body: JSON.stringify({ pid: smGuest, code: smCode, ready: true }),
    }), smStore, smNow);
    const m1Id = ((await start1.json()) as any).matchId as string;
    const m1Host = (await (await handle(new Request(`http://x/api/online?op=match&id=${m1Id}`, { headers: { "x-forwarded-for": "10.11.0.1", "x-player-id": smHost } }), smStore, smNow)).json()) as PublicMatch;
    assert(m1Host.me === "X" && m1Host.roomCode === smCode && m1Host.mode === "CINE_CONCEPT", "ilk maçta Host X tarafında ve odası bağlı başlar");

    // 1. maçı Guest bırakır -> Host kazanır -> seriesScore.X = 1
    await handle(new Request("http://x/api/online?op=forfeit", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.2" },
      body: JSON.stringify({ pid: smGuest, id: m1Id }),
    }), smStore, smNow);
    const m1Done = (await (await handle(new Request(`http://x/api/online?op=match&id=${m1Id}`, { headers: { "x-forwarded-for": "10.11.0.1", "x-player-id": smHost } }), smStore, smNow)).json()) as PublicMatch;
    assert(m1Done.seriesScore?.X === 1 && m1Done.seriesScore?.O === 0, "maç bitince oda silinmez ve seri skoru güncellenir");

    // Rövanş (1 taraf basar -> banner sinyali; 2. taraf basar -> X/O yer değiştirerek yeni maç açılır)
    const rem1 = await handle(new Request("http://x/api/online?op=room-rematch", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.1" },
      body: JSON.stringify({ pid: smHost, code: smCode, matchId: m1Id }),
    }), smStore, smNow);
    const rem1Body = (await rem1.json()) as any;
    assert(rem1Body.status === "post_match" && rem1Body.rematch?.meRequested === true, "tek taraf rövanş isterse post_match beklemeye geçer");

    const oppPoll = (await (await handle(new Request(`http://x/api/online?op=match&id=${m1Id}`, { headers: { "x-forwarded-for": "10.11.0.2", "x-player-id": smGuest } }), smStore, smNow)).json()) as PublicMatch;
    assert(oppPoll.rematch?.oppRequested === true && oppPoll.rematch?.meRequested === false, "rakip rövanş isteğini canlı görür");

    const rem2 = await handle(new Request("http://x/api/online?op=room-rematch", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.2" },
      body: JSON.stringify({ pid: smGuest, code: smCode, matchId: m1Id }),
    }), smStore, smNow);
    const m2Id = ((await rem2.json()) as any).matchId as string;
    assert(Boolean(m2Id) && m2Id !== m1Id, "iki taraf rövanş deyince yeni matchId açılır");
    const m2Host = (await (await handle(new Request(`http://x/api/online?op=match&id=${m2Id}`, { headers: { "x-forwarded-for": "10.11.0.1", "x-player-id": smHost } }), smStore, smNow)).json()) as PublicMatch;
    const m2Guest = (await (await handle(new Request(`http://x/api/online?op=match&id=${m2Id}`, { headers: { "x-forwarded-for": "10.11.0.2", "x-player-id": smGuest } }), smStore, smNow)).json()) as PublicMatch;
    assert(m2Host.me === "O" && m2Guest.me === "X" && m2Host.seriesScore?.X === 1, "rövanşta X/O tarafı yer değiştirir ve seriesScore korunur");

    // 2. maçta Host bırakır -> Guest kazanır -> X:1, O:1 -> Lobiye Dön (ready=false, seriesScore korunur)
    await handle(new Request("http://x/api/online?op=forfeit", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.1" },
      body: JSON.stringify({ pid: smHost, id: m2Id }),
    }), smStore, smNow);
    const backLobby = await handle(new Request("http://x/api/online?op=room-lobby", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.2" },
      body: JSON.stringify({ pid: smGuest, code: smCode }),
    }), smStore, smNow);
    const backLobbyBody = (await backLobby.json()) as any;
    assert(
      backLobbyBody.status === "lobby" &&
        backLobbyBody.room?.readyX === false &&
        backLobbyBody.room?.readyO === false &&
        backLobbyBody.room?.seriesScore?.X === 1 &&
        backLobbyBody.room?.seriesScore?.O === 1,
      "Lobiye Dön ready bayraklarını sıfırlar ve seri skorunu korur"
    );

    // Host Migration: Host odadan çıkınca yetki otomatik Guest'e geçer
    await handle(new Request("http://x/api/online?op=room-leave", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.1" },
      body: JSON.stringify({ pid: smHost, code: smCode }),
    }), smStore, smNow);
    const guestNowHostStatus = await handle(new Request("http://x/api/online?op=status", {
      headers: { "x-forwarded-for": "10.11.0.2", "x-player-id": smGuest },
    }), smStore, smNow);
    const migratedBody = (await guestNowHostStatus.json()) as any;
    assert(migratedBody.status === "waiting" && migratedBody.roomCode === smCode && migratedBody.isHost === true, "Host çıkınca yetki otomatik konuğa geçer (Host Migration)");

    // Son kalan da çıkınca oda Redis'ten tamamen silinir
    await handle(new Request("http://x/api/online?op=room-leave", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.2" },
      body: JSON.stringify({ pid: smGuest, code: smCode }),
    }), smStore, smNow);
    const deadJoin = await handle(new Request("http://x/api/online?op=room-join", {
      method: "POST",
      headers: { "x-forwarded-for": "10.11.0.3" },
      body: JSON.stringify({ pid: smOther, name: "Late", code: smCode }),
    }), smStore, smNow);
    assert(deadJoin.status === 404, "iki oyuncu da çıkınca oda Redis'ten temizlenir");

    // Hızlı Eşleşme Rövanş (match-rematch: X/O swap)
    const qmA = "e1".repeat(16), qmB = "e2".repeat(16);
    await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.12.0.1" }, body: JSON.stringify({ pid: qmA, name: "QA", mode: "CLASSIC" }) }), smStore, smNow);
    const qmJoinB = await handle(new Request("http://x/api/online?op=join", { method: "POST", headers: { "x-forwarded-for": "10.12.0.2" }, body: JSON.stringify({ pid: qmB, name: "QB", mode: "CLASSIC" }) }), smStore, smNow);
    const qmId = ((await qmJoinB.json()) as any).matchId as string;
    await handle(new Request("http://x/api/online?op=forfeit", { method: "POST", headers: { "x-forwarded-for": "10.12.0.2" }, body: JSON.stringify({ pid: qmB, id: qmId }) }), smStore, smNow);
    const qmR1 = await handle(new Request("http://x/api/online?op=match-rematch", { method: "POST", headers: { "x-forwarded-for": "10.12.0.1" }, body: JSON.stringify({ pid: qmA, id: qmId }) }), smStore, smNow);
    assert(((await qmR1.json()) as any).status === "post_match", "hızlı eşleşme rövanş isteği beklenir");
    const qmR2 = await handle(new Request("http://x/api/online?op=match-rematch", { method: "POST", headers: { "x-forwarded-for": "10.12.0.2" }, body: JSON.stringify({ pid: qmB, id: qmId }) }), smStore, smNow);
    const qmNextId = ((await qmR2.json()) as any).matchId as string;
    const qmNextA = (await (await handle(new Request(`http://x/api/online?op=match&id=${qmNextId}`, { headers: { "x-forwarded-for": "10.12.0.1", "x-player-id": qmA } }), smStore, smNow)).json()) as PublicMatch;
    assert(Boolean(qmNextId) && qmNextA.me === "O", "hızlı eşleşme rövanşında X/O tarafı yer değiştirir");
    const qmFirstA = (await (await handle(new Request(`http://x/api/online?op=match&id=${qmId}`, { headers: { "x-forwarded-for": "10.12.0.1", "x-player-id": qmA } }), smStore, smNow)).json()) as PublicMatch;
    assert(qmFirstA.h2h === undefined, "ilk maçta seri tablosu yok");
    assert(qmNextA.h2h?.me === 1 && qmNextA.h2h?.opp === 0 && qmNextA.h2h?.draws === 0, "rövanşta önceki galibiyet seriye işlenir (oyuncunun gözünden)");
    await handle(new Request("http://x/api/online?op=forfeit", { method: "POST", headers: { "x-forwarded-for": "10.12.0.1" }, body: JSON.stringify({ pid: qmA, id: qmNextId }) }), smStore, smNow);
    const qmEndA = (await (await handle(new Request(`http://x/api/online?op=match&id=${qmNextId}`, { headers: { "x-forwarded-for": "10.12.0.1", "x-player-id": qmA } }), smStore, smNow)).json()) as PublicMatch;
    const qmEndB = (await (await handle(new Request(`http://x/api/online?op=match&id=${qmNextId}`, { headers: { "x-forwarded-for": "10.12.0.2", "x-player-id": qmB } }), smStore, smNow)).json()) as PublicMatch;
    assert(qmEndA.h2h?.me === 1 && qmEndA.h2h?.opp === 1 && qmEndB.h2h?.me === 1 && qmEndB.h2h?.opp === 1, "biten maç da seriye eklenir; iki taraf aynı tabloyu kendi gözünden görür");
    assert(!/[a-f0-9]{64}/.test(JSON.stringify(qmEndA)), "seri tablosu gizli anahtar özeti sızdırmaz");
  }

  // ── Küfürlü misafir takma adı sunucuda reddedilir (Apple 1.2 / Google UGC) ──
  {
    const ps = memoryStore();
    const pn = 21_000_000;
    let ipx = 0;
    const pc = (op: string, payload: Record<string, unknown>) =>
      handle(new Request(`http://x/api/online?op=${op}`, { method: "POST", headers: { "x-forwarded-for": `10.30.0.${++ipx}` }, body: JSON.stringify(payload) }), ps, pn);
    await pc("join", { pid: "e1".repeat(16), name: "fuckyou", mode: "CLASSIC" });
    const pj = (await (await pc("join", { pid: "e2".repeat(16), name: "Temiz Ad", mode: "CLASSIC" })).json()) as any;
    const pmRes = await handle(new Request(`http://x/api/online?op=match&id=${pj.matchId}`, { headers: { "x-forwarded-for": "10.30.0.99", "x-player-id": "e2".repeat(16) } }), ps, pn);
    const names = ((await pmRes.json()) as any).names;
    assert(!!names && /^Guest\d{4}$/.test(names.X) && names.O === "Temiz Ad", "küfürlü takma ad rastgele misafir adına çevrilir, temiz ad korunur");
  }

  // ── Şikâyet et + engelle (Apple 1.2 / Google UGC) ──
  {
    const rs = memoryStore();
    const rNow = 20_000_000;
    const pA = "d1".repeat(16), pB = "d2".repeat(16), pC = "d3".repeat(16);
    let ipn = 0;
    const rc = (op: string, payload: Record<string, unknown>) =>
      handle(new Request(`http://x/api/online?op=${op}`, { method: "POST", headers: { "x-forwarded-for": `10.20.0.${++ipn}` }, body: JSON.stringify(payload) }), rs, rNow);
    await rc("join", { pid: pA, name: "Rapor A", mode: "CLASSIC" });
    const rj = (await (await rc("join", { pid: pB, name: "Rapor B", mode: "CLASSIC" })).json()) as any;
    const rid = rj.matchId as string;
    const bad = await rc("report", { pid: pA, id: rid, reason: "yok" });
    assert(bad.status === 400, "geçersiz şikâyet nedeni reddedilir");
    const stranger = await rc("report", { pid: pC, id: rid, reason: "abuse" });
    assert(stranger.status === 403, "maça ait olmayan oyuncu şikâyet edemez");
    const ok = await rc("report", { pid: pA, id: rid, reason: "nickname" });
    const okBody = (await ok.json()) as any;
    assert(ok.status === 200 && okBody.ok === true && okBody.blocked === true, "rakip şikâyet edilir ve engellenir");
    const again = await rc("report", { pid: pA, id: rid, reason: "nickname" });
    assert(again.status === 200, "aynı maç için tekrar şikâyet hata vermez");
    // Engelleyen ve engellenen artık eşleşmez (iki yönlü); bekleyen bilet kaybolmaz
    await rc("forfeit", { pid: pB, id: rid });
    await rc("join", { pid: pB, name: "Rapor B", mode: "CLASSIC" });
    const blockedTry = (await (await rc("join", { pid: pA, name: "Rapor A", mode: "CLASSIC" })).json()) as any;
    assert(blockedTry.status === "waiting", "engellenen rakiple yeniden eşleşme olmaz");
    const third = (await (await rc("join", { pid: pC, name: "Rapor C", mode: "CLASSIC" })).json()) as any;
    assert(third.status === "matched", "engellenmemiş oyuncu bekleyen bileti kaybetmeden eşleşir");
  }

  // ── Engelleme odalarda da geçerli (Apple 1.2): engelleyen/engellenen aynı odaya giremez, açık listede görünmez ──
  {
    const bs = memoryStore();
    const bNow = 22_000_000;
    const pA = "f1".repeat(16), pB = "f2".repeat(16), pC = "f3".repeat(16);
    let ipb = 0;
    const bc = (op: string, payload: Record<string, unknown>) =>
      handle(new Request(`http://x/api/online?op=${op}`, { method: "POST", headers: { "x-forwarded-for": `10.40.0.${++ipb}` }, body: JSON.stringify(payload) }), bs, bNow);
    const bl = async (pid: string) =>
      ((await (await handle(new Request("http://x/api/online?op=rooms-list", { headers: { "x-forwarded-for": `10.40.1.${++ipb}`, "x-player-id": pid } }), bs, bNow)).json()) as any).rooms as { code: string }[];
    await bc("join", { pid: pA, name: "Blok A", mode: "CLASSIC" });
    const bj = (await (await bc("join", { pid: pB, name: "Blok B", mode: "CLASSIC" })).json()) as any;
    await bc("report", { pid: pA, id: bj.matchId, reason: "abuse" });
    await bc("forfeit", { pid: pB, id: bj.matchId });
    const roomB = (await (await bc("room-create", { pid: pB, name: "Blok B", mode: "CLASSIC", public: true })).json()) as any;
    const joinBlocker = await bc("room-join", { pid: pA, name: "Blok A", code: roomB.code });
    assert(joinBlocker.status === 404, "engelleyen, engellediği kişinin odasına katılamaz (oda yokmuş gibi 404)");
    assert(!(await bl(pA)).some((r) => r.code === roomB.code), "engellenen kurucunun açık odası engelleyenin listesinde görünmez");
    assert((await bl(pC)).some((r) => r.code === roomB.code), "başka oyuncunun listesinde aynı oda görünür");
    await bc("leave", { pid: pB });
    const roomA = (await (await bc("room-create", { pid: pA, name: "Blok A", mode: "CLASSIC", public: true })).json()) as any;
    const joinBlocked = await bc("room-join", { pid: pB, name: "Blok B", code: roomA.code });
    assert(joinBlocked.status === 404, "engellenen, engelleyenin odasına katılamaz");
    assert(!(await bl(pB)).some((r) => r.code === roomA.code), "engelleyenin açık odası engellenenin listesinde görünmez");
    const joinOk = await bc("room-join", { pid: pC, name: "Blok C", code: roomA.code });
    assert(((await joinOk.json()) as any).status === "matched", "engellenmemiş oyuncu aynı odaya normal katılır");
  }

  // ── Kalıcı moderasyon raporu (DB) + dağıtık Redis rate-limit ──
  {
    const ms = memoryStore();
    const mdb = memoryIdentityDb();
    const mNow = 23_000_000;
    const p1 = "e1".repeat(16), p2 = "e2".repeat(16);
    const callDb = (op: string, payload: Record<string, unknown>, ipAddr: string) =>
      handle(
        new Request(`http://x/api/online?op=${op}`, {
          method: "POST",
          headers: { "x-forwarded-for": ipAddr },
          body: JSON.stringify(payload),
        }),
        ms,
        mNow,
        {},
        { identityDb: mdb, allowLegacyPid: true }
      );
    await callDb("join", { pid: p1, name: "Mod X", mode: "CLASSIC" }, "10.60.0.1");
    const j2 = (await (await callDb("join", { pid: p2, name: "Mod O", mode: "CLASSIC" }, "10.60.0.2")).json()) as any;
    const rep1 = await callDb("report", { pid: p1, id: j2.matchId, reason: "abuse" }, "10.60.0.3");
    const rep2 = await callDb("report", { pid: p1, id: j2.matchId, reason: "abuse" }, "10.60.0.4");
    assert(
      rep1.status === 200 &&
        rep2.status === 200 &&
        mdb._debug.reports.length === 1 &&
        mdb._debug.reports[0].matchId === j2.matchId &&
        mdb._debug.reports[0].reason === "abuse",
      "şikâyetler Redis kuyruğunun yanı sıra kalıcı moderasyon tablosuna idempotent yazılır"
    );

    // Çoklu IP'den aynı kullanıcıya karşı merkezi Redis join hız sınırı çalışır
    let distLimited = 0;
    for (let i = 0; i < 15; i++) {
      const r = await callDb("join", { pid: "e3".repeat(16), name: "Spammer", mode: "CLASSIC" }, `10.61.0.${i + 1}`);
      if (r.status === 429) distLimited++;
    }
    assert(distLimited > 0, "farklı IP'lerden gelen aynı oyuncu istekleri merkezi Redis sınırı ile 429 alır");
  }

  console.log(`\nWEB ONLINE RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed) process.exit(1);
}
main();
