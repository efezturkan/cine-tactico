import { handle } from "../web/online/server/handler";
import { memoryStore } from "../web/online/server/store";
import { findMatchingMovies, getSharedActors } from "../core";
import { SHOT_CLOCK_MS } from "../web/online/shared/protocol";
import type { PublicMatch } from "../web/online/shared/protocol";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

const pidA = "a".repeat(32), pidB = "b".repeat(32), pidC = "c".repeat(32);
const store = memoryStore();
let T = 1_000_000;
let ipSeq = 0;
async function call(op: string, method: "GET" | "POST", payload: Record<string, unknown>) {
  const ip = `10.0.0.${(ipSeq++ % 200) + 1}`; // hız sınırını bu testte aşmamak için dağıt
  const q = method === "GET" ? "&" + new URLSearchParams(payload as Record<string, string>).toString() : "";
  const req = new Request(`http://x/api/online?op=${op}${q}`, { method, headers: { "x-forwarded-for": ip, "content-type": "application/json" }, body: method === "POST" ? JSON.stringify(payload) : undefined });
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
  const answerFor = (cell: number, skip: Set<string>) => {
    const row = board.rows[Math.floor(cell / 3)], col = board.cols[cell % 3];
    return findMatchingMovies(row, col, undefined, "FILM").find((m) => !skip.has(m.id));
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

  // İkinci maç: yanlış cevap hak yakar; süre aşımı sıra devreder
  await call("join", "POST", { pid: pidA, name: "Ada", mode: "CINE_CONCEPT" });
  const j2 = await call("join", "POST", { pid: pidC, name: "Can", mode: "CINE_CONCEPT" });
  const id2 = j2.body.matchId as string;
  let m2 = (await call("match", "GET", { id: id2, pid: pidA })).body as PublicMatch;
  const row = m2.board.rows[0], col = m2.board.cols[0];
  const wrongMovie = (await import("../content/adapters/gameCatalog")).MOVIES_DATABASE.find((mv) => !findMatchingMovies(row, col, undefined, "FILM").some((x) => x.id === mv.id))!;
  const w = await call("move", "POST", { id: id2, pid: pidA, cell: 0, movieId: wrongMovie.id });
  assert(w.body.ok === false && w.body.code === "wrong", "yanlış film reddedilir");
  assert(w.body.match.turn === "O" && w.body.match.attempts[0]?.X === true, "yanlış cevap hakkı yakar ve sırayı geçirir");

  // O oynamaz: süre dolunca O bir hak yakar, sıra X'e döner
  T += SHOT_CLOCK_MS + 2000;
  m2 = (await call("match", "GET", { id: id2, pid: pidA })).body as PublicMatch;
  assert(m2.turn === "X" && Object.values(m2.attempts).some((a: any) => a.O), "süre aşımı rakibe bir hak yakar");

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
  assert(mj.clockMs === 60_000 && mj.board.boardMode !== "REVERSE_CAST", "geçersiz ayar varsayılana düşer (60 sn, klasik)");
  const jr = await call("room-join", "POST", { pid: pidQ, name: "Kaan", code: priv.body.code });
  const mr = (await call("match", "GET", { id: jr.body.matchId, pid: pidR })).body as PublicMatch;
  assert(mr.clockMs === 0 && mr.deadline === 0 && mr.board.boardMode === "REVERSE_CAST", "süresiz Ters Kadraj odası");
  T += 600_000;
  const still = (await call("match", "GET", { id: jr.body.matchId, pid: pidR })).body as PublicMatch;
  assert(still.winner === null || still.endedBy === "abandoned", "süresiz odada süre aşımı hak yakmaz (yalnızca kopuşla biter)");
  // Ters Kadraj: oyuncu adı sunucuda doğrulanır
  const r0 = mr.board.rows[0], c0 = mr.board.cols[0];
  const shared = getSharedActors(r0.value, c0.value);
  const fresh = await call("room-create", "POST", { pid: pidS, name: "Sel", mode: "REVERSE_CAST", lane: "SEYIRCI", clock: 60, public: false });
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

  console.log(`\nWEB ONLINE RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed) process.exit(1);
}
main();
