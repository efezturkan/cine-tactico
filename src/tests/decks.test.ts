import fs from "node:fs";
import path from "node:path";
import { DECKS, DECK_MIN_CELL, DECK_HARD_FLOOR, generateDeckBoard, deckOfBoardId, isDeckId, randomSeed } from "../data/decks";
import { MASTERY_KEY, recordDeckResult, loadMastery, tierFor, parseMastery } from "../features/decks/mastery";
import { challengeText } from "../features/decks/invite";
import { MODE_TERM, LANE_TERM, ROOM_TERM } from "../i18n/terms";
import { handle } from "../web/online/server/handler";
import { memoryStore } from "../web/online/server/store";
import { canFillWithDistinctMovies } from "../data/generatedBoards";
import { findMatchingMovies } from "../core/engine/validator";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

const SEEDS = Array.from({ length: 25 }, (_, i) => (i + 1) * 7919);

console.log("SEÇKİ MOTORU: 8 seçki × 25 tohum");
assert(DECKS.length === 8, "tam 8 seçki");
assert(new Set(DECKS.map((d) => d.id)).size === 8, "seçki kimlikleri benzersiz");
for (const d of DECKS) {
  let empty = 0, belowFloor = 0, notBipartite = 0, minCell = 99, wrongMode = 0;
  const titles = new Set<string>();
  const first = generateDeckBoard(d.id, SEEDS[0]);
  for (const s of SEEDS) {
    const b = generateDeckBoard(d.id, s);
    titles.add(b.rows.map((r) => r.label).join("|") + "/" + b.cols.map((c) => c.label).join("|"));
    const counts = Object.values(b.validCounts);
    if (counts.length !== 9 || counts.some((n) => n < 1)) empty++;
    const m = Math.min(...counts);
    minCell = Math.min(minCell, m);
    if (m < DECK_MIN_CELL[d.lane] || m < DECK_HARD_FLOOR) belowFloor++;
    if (b.id !== `deck_${d.id}_${s}` || deckOfBoardId(b.id)?.deckId !== d.id) wrongMode++;
    if (d.mode !== "REVERSE_CAST") {
      const cells = b.rows.flatMap((r) => b.cols.map((c) => findMatchingMovies(r, c).map((m) => m.id)));
      if (!canFillWithDistinctMovies(cells) || cells.some((x) => x.length < 1)) notBipartite++;
    }
  }
  assert(empty === 0, `${d.id}: 25 tohumda boş hücre yok`);
  assert(belowFloor === 0, `${d.id}: her hücre ≥ ${DECK_MIN_CELL[d.lane]} film (en dar ${minCell})`);
  assert(wrongMode === 0, `${d.id}: tahta kimliği seçkiyi taşır`);
  assert(notBipartite === 0, `${d.id}: 9 farklı film ataması mümkün`);
  assert(JSON.stringify(generateDeckBoard(d.id, SEEDS[0])) === JSON.stringify(first), `${d.id}: aynı tohum birebir aynı tahta (Web=iOS)`);
  assert(titles.size >= 10, `${d.id}: rövanş çeşitliliği (${titles.size}/25 farklı 3×3)`);
}

console.log("SEÇKİ KİMLİĞİ");
assert(isDeckId("scifi") && !isDeckId("custom") && !isDeckId(undefined), "isDeckId kapısı");
assert(deckOfBoardId("deck_scifi_42")?.seed === 42 && deckOfBoardId("board_x") === null, "deckOfBoardId yalnız seçki tahtasını tanır");
assert(deckOfBoardId("deck_nope_1") === null, "bilinmeyen seçki reddedilir");
assert(randomSeed() !== randomSeed() || randomSeed() !== randomSeed(), "randomSeed değişir");
assert(DECKS.filter((d) => d.seasonal).map((d) => d.id).join() === "winter", "yalnız Kış seçkisi süreli");

console.log("USTALIK");
const mem = new Map<string, string>();
const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
for (let i = 0; i < 3; i++) recordDeckResult("crime", { matchKey: `m${i}`, won: true, perfect: false }, store);
assert(tierFor(loadMastery(store).records.crime) === "bronze", "3 galibiyet = Bronz");
recordDeckResult("crime", { matchKey: "m0", won: true, perfect: false }, store);
assert(loadMastery(store).records.crime?.wins === 3, "aynı maç iki kez sayılmaz");
recordDeckResult("crime", { matchKey: "l1", won: false, perfect: false }, store);
assert(loadMastery(store).records.crime?.wins === 3, "kayıp ilerletmez");
for (let i = 3; i < 10; i++) recordDeckResult("crime", { matchKey: `m${i}`, won: true, perfect: false }, store);
assert(tierFor(loadMastery(store).records.crime) === "silver", "10 galibiyet = Gümüş");
recordDeckResult("crime", { matchKey: "p1", won: true, perfect: true }, store);
assert(tierFor(loadMastery(store).records.crime) === "gold", "kusursuz 9/9 = Altın");
recordDeckResult("hack", { matchKey: "z", won: true, perfect: true }, store);
assert(!("hack" in loadMastery(store).records), "bilinmeyen seçki yazılmaz");
mem.set(MASTERY_KEY, "{bozuk");
assert(Object.keys(loadMastery(store).records).length === 0, "bozuk kayıt sıfır sayılır");
assert(parseMastery({ records: { crime: { wins: -5, perfect: "x" } } }).records.crime?.wins === 0, "negatif/yanlış tür sıfırlanır");

console.log("DAVET METNİ");
const tr = challengeText({ isEn: false, deckId: "crime", code: "ab3d5f", url: "https://x.test/room/AB3D5F" });
assert(tr.text.includes("Suç & Yeraltı") && tr.text.includes("AB3D5F") && tr.text.includes("https://x.test/room/AB3D5F") && tr.text.includes("12 saniye"), "TR: seçki adı, kod, bağlantı, 12 sn kancası");
const en = challengeText({ isEn: true, deckId: "crime", code: "AB3D5F", url: "https://x.test/room/AB3D5F" });
assert(en.text.includes("Crime & Underworld") && en.text.includes("Room code: AB3D5F") && !/[ğşıİ]/.test(en.text), "EN: doğal metin, Türkçe karakter sızmaz");
assert(challengeText({ isEn: false, deckId: "zzz", code: null, url: "u" }).text.includes("gel 1v1"), "bilinmeyen seçki genel meydan okumaya düşer");
assert(!/^https?:\/\/\S+$/.test(tr.text), "çıplak URL değil");

console.log("SALON + SEÇKİ (sunucu)");
async function main() {
  const st = memoryStore();
  let n = 0;
  const call = async (op: string, payload: Record<string, unknown>) => {
    const req = new Request(`http://x/api/online?op=${op}`, { method: "POST", headers: { "x-forwarded-for": `10.9.0.${(n++ % 200) + 1}`, "content-type": "application/json" }, body: JSON.stringify(payload) });
    const res = await handle(req, st, 5_000_000);
    return { status: res.status, body: (await res.json()) as any };
  };
  const H = "a".repeat(32), G = "b".repeat(32), K = "c".repeat(32);
  const rc = await call("room-create", { pid: H, name: "Hale", mode: "CLASSIC", lane: "CAYLAK", clock: 12, deck: "reverse", public: true });
  assert(rc.body.status === "waiting", "seçkili salon kurulur");
  const getRooms = async () => ((await (await handle(new Request("http://x/api/online?op=rooms-list", { headers: { "x-player-id": K, "x-forwarded-for": `10.9.2.${(n++ % 200) + 1}` } }), st, 5_000_000)).json()) as any).rooms ?? [];
  const rooms = await getRooms();
  const mine = rooms.find((r: any) => r.code === rc.body.code);
  assert(mine?.deck === "reverse" && mine?.mode === "REVERSE_CAST" && mine?.lane === "SINEFIL", "seçki modu ve şeridi sunucuda kilitler (istemci CLASSIC/CAYLAK dese de)");
  const rj = await call("room-join", { pid: G, name: "Gül", code: rc.body.code });
  assert(rj.body.status === "matched", "seçkili salona katılınca maç başlar");
  const m = await (await handle(new Request(`http://x/api/online?op=match&id=${rj.body.matchId}`, { headers: { "x-player-id": H, "x-forwarded-for": "10.9.1.1" } }), st, 5_000_000)).json() as any;
  assert(deckOfBoardId(m.board.id)?.deckId === "reverse", "maç tahtası seçki kimliğini taşır");
  const bad = await call("room-create", { pid: K, name: "Kaan", mode: "CLASSIC", lane: "CAYLAK", clock: 12, deck: "hack" });
  const badList = await getRooms();
  assert(bad.body.status === "waiting" && !badList.some((r: any) => r.deck), "geçersiz seçki yok sayılır, salon serbest kurulur");

  console.log("DİL BÜTÜNLÜĞÜ");
  assert(MODE_TERM.CLASSIC.tr === "Klasik" && MODE_TERM.REVERSE_CAST.en === "Reverse Cut" && MODE_TERM.CINE_CONCEPT.tr === "Tematik" && MODE_TERM.CINE_CONCEPT.en === "Curated", "mod adları");
  assert(LANE_TERM.CAYLAK.tr === "Popüler Gişe" && LANE_TERM.CAYLAK.en === "Box Office" && LANE_TERM.SINEFIL.en === "Archive" && LANE_TERM.SEYIRCI.tr === "Festival", "zorluk adları");
  assert(ROOM_TERM.rooms.tr === "Salonlar" && ROOM_TERM.create.tr === "Salon Kur" && ROOM_TERM.open.en === "Open Rooms" && ROOM_TERM.collections.tr === "Seçkiler", "salon ve seçki adları");

  const root = path.resolve(__dirname, "..");
  const files: string[] = [];
  (function walk(d: string) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) { if (f.name !== "tests") walk(p); }
      else if (/\.(ts|tsx)$/.test(f.name)) files.push(p);
    }
  })(root);
  const banned: [RegExp, string][] = [
    [/"Tahtalar"|"Boards"/, "Tahtalar/Boards"],
    [/"Odalar"/, "Odalar (görünen)"],
    [/Reverse Frame|Cinephile Concept|Classic Duel|Klasik Düello/, "eski mod adı"],
    [/"Popular"/, "Popular (zorluk)"],
  ];
  const hits: string[] = [];
  for (const f of files) {
    if (f.endsWith("criteria.ts")) continue; // eski başlık anahtarları çeviri tablosu
    const src = fs.readFileSync(f, "utf8");
    for (const [re, label] of banned) if (re.test(src)) hits.push(`${path.relative(root, f)}: ${label}`);
  }
  assert(hits.length === 0, `eski terimler görünen metinde yok${hits.length ? " → " + hits.join("; ") : ""}`);

  console.log(`\nDECKS RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed) process.exit(1);
}
main();
