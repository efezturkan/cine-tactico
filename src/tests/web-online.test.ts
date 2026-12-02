import { handle } from "../web/online/handler";
import { memoryStore } from "../web/online/store";
import { findMatchingMovies } from "../core";
import { SHOT_CLOCK_MS } from "../web/online/protocol";
import type { PublicMatch } from "../web/online/protocol";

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
  T += 40_000;
  const g = (await call("match", "GET", { id: id2, pid: pidA })).body as PublicMatch;
  assert(g.winner !== null, "rakip kopunca maç sonuçlanır");

  // Özel oda: kodla davet
  const pidH = "d".repeat(32), pidG = "e".repeat(32), pidZ = "f".repeat(32);
  const rc = await call("room-create", "POST", { pid: pidH, name: "Hale", mode: "CLASSIC" });
  const code = rc.body.code as string;
  assert(rc.body.status === "waiting" && /^[A-Z2-9]{5}$/.test(code), "oda kodu 5 karakter, karışan harf yok");
  const selfJoin = await call("room-join", "POST", { pid: pidH, name: "Hale", code });
  assert(selfJoin.status === 409, "kurucu kendi odasına katılamaz");
  const badRoom = await call("room-join", "POST", { pid: pidG, name: "Gül", code: "ZZZZZ" });
  assert(badRoom.status === 404, "olmayan oda 404");
  const rj = await call("room-join", "POST", { pid: pidG, name: "Gül", code: code.toLowerCase() });
  assert(rj.body.status === "matched", "kodla katılan eşleşir (küçük harf de olur)");
  const hs = await call("status", "GET", { pid: pidH });
  assert(hs.body.status === "matched" && hs.body.matchId === rj.body.matchId, "kurucu aynı maçı görür");
  const rm = (await call("match", "GET", { id: rj.body.matchId, pid: pidH })).body as PublicMatch;
  assert(rm.me === "X" && rm.names.X === "Hale" && rm.names.O === "Gül", "kurucu X, katılan O");
  const again = await call("room-join", "POST", { pid: pidZ, name: "Zeki", code });
  assert(again.status === 404, "dolu oda ikinci kişiye kapalı");
  const rc2 = await call("room-create", "POST", { pid: pidZ, name: "Zeki", mode: "CLASSIC" });
  await call("leave", "POST", { pid: pidZ });
  const gone = await call("room-join", "POST", { pid: pidG, name: "Gül", code: rc2.body.code });
  assert(gone.status === 404, "kurucu vazgeçince oda kapanır");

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
