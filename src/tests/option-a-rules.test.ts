import {
  MAX_CONSECUTIVE_MISSES,
  lockExhaustedCells,
  evaluateStalemateOutcome,
  calculateBotMove,
  validateActorIntersection,
  findMatchingMovies,
  createLockedNeutralCell,
  type CellAnswer,
  type GameBoard,
} from "../core";
import { PRESET_BOARDS } from "../data/boards";
import { MOVIES_DATABASE, ACTORS_DATABASE } from "../content/adapters/gameCatalog";
import { rankMoviesForQuery, movieMatchesTitleQuery } from "../content/search/movieTitle";

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) {
    passed++;
    console.log(`  ✓ PASS: ${msg}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${msg}`);
  }
}

console.log("OPTION A KURALLARI, KİLİTLENME KORUMASI & ARAMA");

assert(MAX_CONSECUTIVE_MISSES === 6, "ardışık boş/hatalı tur eşiği 6");

// 1. lockExhaustedCells: kullanılmamış cevabı kalmayan kareleri anında kilitler
{
  const b = PRESET_BOARDS[0];
  const cell0Movies = findMatchingMovies(b.rows[0], b.cols[0], undefined, "FILM").map((m) => m.id);
  const cells: (CellAnswer | null)[] = Array(9).fill(null);
  cells[1] = { movie: MOVIES_DATABASE[0], answeredBy: "X", timestamp: 1, rarityScore: 10 };
  const locked = lockExhaustedCells(b, cells, cell0Movies);
  assert(
    locked.lockedIndices.includes(0) && locked.cells[0]?.isLockedNeutral === true && locked.cells[0]?.answeredBy === "NEUTRAL",
    "film havuzu tükenen boş kare anında kilitli nötr olur"
  );
  assert(locked.cells[1]?.answeredBy === "X", "mevcut dolu kare bozulmaz");
}

// 2. evaluateStalemateOutcome: erken bitiş matematiği
{
  const mv = MOVIES_DATABASE[0];
  const cell = (by: "X" | "O", rarityScore: number, answerSeconds?: number): CellAnswer => ({
    movie: mv,
    answeredBy: by,
    timestamp: 1,
    rarityScore,
    answerSeconds,
  });

  // 0-0 -> O kazanır
  const zero = evaluateStalemateOutcome("CLASSIC", Array(9).fill(null), 0, 0);
  assert(zero.winner === "O" && !zero.decidedByFotoFinish && zero.settledCells.every((c) => c?.isLockedNeutral), "0-0 stalemate O'ya verilir ve kalanlar kilitlenir");

  // Kilitli nötr kareler oyuncu kare sayısına katılmaz: X=2, O=1 + 2 kilitli nötr -> X kazanır
  const mixed: (CellAnswer | null)[] = [
    cell("X", 10),
    cell("X", 10),
    cell("O", 22),
    createLockedNeutralCell(3),
    createLockedNeutralCell(4),
    null,
    null,
    null,
    null,
  ];
  const byCount = evaluateStalemateOutcome("CLASSIC", mixed, 20, 22);
  assert(byCount.winner === "X" && !byCount.decidedByFotoFinish, "Klasik stalemate'te kilitli kareler sayılmaz, çok karesi olan (X) kazanır");

  // Kare eşit (X=2, O=2) -> Foto-Finiş ortalama Rarity
  const tiedCells: (CellAnswer | null)[] = [
    cell("X", 22),
    cell("X", 18),
    cell("O", 10),
    cell("O", 12),
    null,
    null,
    null,
    null,
    null,
  ];
  const byFoto = evaluateStalemateOutcome("CLASSIC", tiedCells, 40, 22);
  assert(byFoto.winner === "X" && byFoto.decidedByFotoFinish === true, "Klasik stalemate eşit karede Foto-Finiş ile çözülür");

  // Ters Kadraj: eşit kare + eşit rarity -> kısa cevap süresi kazanır
  const revCells: (CellAnswer | null)[] = [
    cell("X", 15, 3),
    cell("O", 15, 7),
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ];
  const revSpeed = evaluateStalemateOutcome("REVERSE_CAST", revCells, 15, 15);
  assert(revSpeed.winner === "X" && !revSpeed.decidedByFotoFinish, "Ters Kadraj stalemate'te eşit kare+rarity'de kısa süre (X) kazanır");
}

// 3. Bot Option A uyumu: avoidCells sayesinde aynı karede takılmaz ve 6 ardışık boşta maç sonlanır
{
  const b: GameBoard = PRESET_BOARDS[0];
  const avoid = new Set<number>([4]);
  const dec = calculateBotMove(
    b,
    Array(9).fill(null),
    [],
    "MEDIUM",
    "O",
    {},
    { recall: 0, cult: 0, attack: 0, defend: 0, informed: 0 },
    () => 0.5,
    avoid
  );
  assert(dec !== null && dec.miss === true && dec.cellIndex !== 4, "Bot ıskaladığı kareyi avoidCells ile atlayıp başka kare seçer");
}

// 4. Arama noktalama / Türkçe karakter / oyuncu alias doğrulaması
{
  const spiderHits = rankMoviesForQuery(MOVIES_DATABASE, "spiderman");
  assert(spiderHits.some((m) => m.title.includes("Spider-Man")), "'spiderman' sorgusu Spider-Man filmlerini bulur");
  const walle = MOVIES_DATABASE.find((m) => /WALL[·\- ]?E/i.test(m.title));
  if (walle) {
    assert(movieMatchesTitleQuery(walle, "walle"), "'walle' sorgusu WALL-E ile eşleşir");
  }
  const xmen = MOVIES_DATABASE.find((m) => /X-Men/i.test(m.title));
  if (xmen) {
    assert(movieMatchesTitleQuery(xmen, "xmen"), "'xmen' sorgusu X-Men ile eşleşir");
  }

  // Oyuncu alias testi: veritabanında alias'ı olan ve aynı 2 filmde oynayan gerçek aktör bul
  const actorWithAlias = ACTORS_DATABASE.find((a) => a.normalizedAliases.length > 0 && a.normalizedAliases[0] !== a.normalizedName);
  if (actorWithAlias) {
    const films = MOVIES_DATABASE.filter(
      (m) => m.mediaType !== "SERIES" && m.cast.some((c) => c.toLowerCase() === actorWithAlias.primaryName.toLowerCase())
    );
    if (films.length >= 2) {
      const aliasRes = validateActorIntersection(actorWithAlias.aliases[0], films[0], films[1]);
      assert(aliasRes.isValid && aliasRes.matchedActor?.toLowerCase() === actorWithAlias.primaryName.toLowerCase(), `oyuncu alias doğrulaması (${actorWithAlias.aliases[0]} -> ${actorWithAlias.primaryName})`);
    }
  }
}

console.log(`\nOPTION A RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
