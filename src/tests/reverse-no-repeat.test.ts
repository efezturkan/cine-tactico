import { calculateBotMove, getUsedActors } from "../core";
import type { CellAnswer, GameBoard } from "../core";
import { generateReverseBoard } from "../data/generatedBoards";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}

console.log("TERS KADRAJ: AYNI OYUNCU BİR TAHTADA İKİ KEZ KULLANILAMAZ");

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cellOf = (actor: string, who: "X" | "O"): CellAnswer =>
  ({
    movie: { id: `actor_${actor}`, title: actor, year: 0, director: "", cast: [actor], genres: [], hasOscar: false },
    actorName: actor,
    answeredBy: who,
    timestamp: 0,
    pointsEarned: 0,
    rarityScore: 0,
  } as CellAnswer);

assert(getUsedActors([null, cellOf("Johnny Depp", "X"), null, cellOf("Bill Murray", "O")]).size === 2, "kullanılan oyuncular hücrelerden okunur");
assert(getUsedActors([null, null]).size === 0, "boş tahtada kullanılmış oyuncu yok");
assert(getUsedActors([cellOf("  johnny depp ", "X")]).has(getUsedActors([cellOf("Johnny Depp", "X")]).values().next().value as string), "büyük/küçük harf ve boşluk farkı aynı oyuncudur");

// Bot, tahtada daha önce kullanılmış oyuncuyu seçmemeli (3 seviye, çok sayıda tahta)
let boards = 0, moves = 0, repeats = 0;
for (let seed = 1; seed <= 60; seed++) {
  const board: GameBoard | null = generateReverseBoard(seed);
  if (!board) continue;
  boards++;
  for (const difficulty of ["EASY", "MEDIUM", "HARD"] as const) {
    const rand = mulberry32(seed * 7 + difficulty.length);
    const cells: (CellAnswer | null)[] = Array(9).fill(null);
    let symbol: "X" | "O" = "O";
    for (let turn = 0; turn < 9; turn++) {
      const decision = calculateBotMove(board, cells, [], difficulty, symbol, {}, { recall: 1, cult: 1, informed: 1 }, rand);
      if (!decision || decision.miss || !decision.actorName) break;
      moves++;
      if (getUsedActors(cells).has(getUsedActors([cellOf(decision.actorName, symbol)]).values().next().value as string)) repeats++;
      cells[decision.cellIndex] = cellOf(decision.actorName, symbol);
      symbol = symbol === "O" ? "X" : "O";
    }
  }
}
assert(boards >= 30, `yeterli Ters Kadraj tahtası üretildi (${boards})`);
assert(moves >= 100, `yeterli bot hamlesi denendi (${moves})`);
assert(repeats === 0, `bot hiçbir tahtada aynı oyuncuyu ikinci kez kullanmadı (tekrar: ${repeats})`);

// Regresyon: kalan tek açık hücrenin tüm ortak oyuncuları başka hücrelerde kullanıldıysa
// bot null yerine miss:true döndürmeli (hak yanar, sonsuz tur döngüsü oluşmaz).
const exhaustedBoard = generateReverseBoard(5);
if (exhaustedBoard) {
  const filled: (CellAnswer | null)[] = Array(9).fill(null).map((_, idx) =>
    idx === 6 ? null : cellOf(idx === 3 ? "Paul Walker" : `DummyActor_${idx}`, "X")
  );
  const exhaustedDecision = calculateBotMove(
    exhaustedBoard,
    filled,
    [],
    "HARD",
    "O",
    { 6: { X: true, O: false } },
    { recall: 1, cult: 1, informed: 1 },
    mulberry32(99)
  );
  assert(
    exhaustedDecision !== null && exhaustedDecision.miss === true && exhaustedDecision.cellIndex === 6,
    "tükenen son Ters Kadraj hücresinde bot null değil miss:true döndürür (sonsuz döngü yok)"
  );
}

console.log(`\nREVERSE NO-REPEAT RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
