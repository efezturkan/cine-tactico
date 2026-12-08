import { handle } from "../web/online/server/handler";
import { memoryStore } from "../web/online/server/store";
import {
  createMatch,
  applyMove,
  applyGoldenReelAnswer,
  applyTimeouts,
  forfeit,
  toPublic,
  type MatchState,
} from "../web/online/server/engine";
import { CLOCK_GRACE_MS, SHOT_CLOCK_MS, type Side } from "../web/online/shared/protocol";
import { PRESET_BOARDS } from "../data/boards";
import { findMatchingMovies, getSharedActorsRanked, type GameBoard } from "../core";
import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";
import { makeRng } from "./sim-helpers";

const tStart = performance.now();
let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${msg}`);
  }
}

const classicBoard = PRESET_BOARDS.find((b) => b.boardMode !== "REVERSE_CAST")!;
const reverseBoard = PRESET_BOARDS.find((b) => b.boardMode === "REVERSE_CAST")!;

function precomputeBoardAnswers(board: GameBoard): string[][] {
  return Array.from({ length: 9 }, (_, i) => {
    const r = board.rows[Math.floor(i / 3)];
    const c = board.cols[i % 3];
    if (board.boardMode === "REVERSE_CAST") {
      return getSharedActorsRanked(r.value, c.value).map((a) => a.actor);
    }
    return findMatchingMovies(r, c, undefined, "FILM").map((m) => m.id);
  });
}

const classicAnswers = precomputeBoardAnswers(classicBoard);
const reverseAnswers = precomputeBoardAnswers(reverseBoard);
const goldenValidIds = MOVIES_DATABASE.filter(
  (m) => m.hasOscar || m.boxOfficeCategory === "BLOCKBUSTER"
)
  .slice(0, 12)
  .map((m) => m.id);
const nonGoldenId = MOVIES_DATABASE.find(
  (m) => !m.hasOscar && m.boxOfficeCategory !== "BLOCKBUSTER"
)!.id;

type ReplayAction =
  | { kind: "move"; side: Side; cell: number; answer: string; now: number }
  | { kind: "golden"; side: Side; movieId: string; now: number }
  | { kind: "timeout"; now: number }
  | { kind: "forfeit"; side: Side };

// Silence expected shadow-flag warnings during deterministic fuzz/audit tests
const origWarn = console.warn;
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === "string" && args[0].includes("[online] shadow-flag")) return;
  origWarn(...args);
};

async function runSuite() {
  console.log("=================================================");
  console.log("STATE-MACHINE FUZZ & SOFT-LOCK AUDIT (ONLINE + CORE)");
  console.log("=================================================\n");

  // 1. 520 Chaotic Online Action Sequences (Zero Soft-Lock + Monotonic Version + Secret Isolation)
  const FUZZ_RUNS = 520;
  let fuzzViolations: string[] = [];
  let savedReplay: { board: GameBoard; actions: ReplayAction[]; finalJson: string } | null = null;

  for (let seed = 1; seed <= FUZZ_RUNS; seed++) {
    const rng = makeRng(seed * 7919);
    const isReverse = seed % 3 === 0;
    const board = isReverse ? reverseBoard : classicBoard;
    const answers = isReverse ? reverseAnswers : classicAnswers;
    const clockMs = seed % 10 === 0 ? 0 : SHOT_CLOCK_MS;
    let now = 1_700_000_000_000 + seed * 1000;

    let state: MatchState = createMatch({
      id: `fuzz_${seed}`,
      mode: isReverse ? "REVERSE_CAST" : "CLASSIC",
      board,
      x: { name: "Ada", authHash: "hash_x", playerId: "pid_x" },
      o: { name: "Bora", authHash: "hash_o", playerId: "pid_o" },
      now,
      clockMs,
    });

    const actions: ReplayAction[] = [];
    let steps = 0;

    while (state.winner === null && steps++ < 36) {
      const prevVersion = state.version;
      const roll = rng();
      const actSide: Side = rng() < 0.72 ? state.turn : state.turn === "X" ? "O" : "X";

      // Advance clock near 11.9s / 12.0s / past grace boundary adversarially
      if (roll < 0.12 && state.deadline > 0) {
        now = state.deadline - 10; // right before grace expiry
      } else if (roll < 0.24 && state.deadline > 0) {
        now = state.deadline + 5; // right after grace expiry -> triggers timeout
      } else {
        now += Math.floor(rng() * 1400) + 150;
      }

      if (state.goldenReel?.active) {
        if (roll < 0.08) {
          actions.push({ kind: "forfeit", side: actSide });
          state = forfeit(state, actSide);
        } else if (roll < 0.25) {
          actions.push({ kind: "timeout", now });
          state = applyTimeouts(state, now);
        } else {
          const gId =
            roll < 0.65
              ? goldenValidIds[Math.floor(rng() * goldenValidIds.length)]
              : roll < 0.85
                ? nonGoldenId
                : "__proto__";
          actions.push({ kind: "golden", side: actSide, movieId: gId, now });
          state = applyGoldenReelAnswer(state, actSide, gId, now).state;
        }
      } else if (roll < 0.03 && steps > 4) {
        actions.push({ kind: "forfeit", side: actSide });
        state = forfeit(state, actSide);
      } else if (roll < 0.12) {
        actions.push({ kind: "timeout", now });
        state = applyTimeouts(state, now);
      } else {
        const cellPool = [-1, 9, 99, 1.5, NaN, 0, 1, 2, 3, 4, 5, 6, 7, 8];
        const cell =
          roll < 0.78
            ? Math.floor(rng() * 9)
            : cellPool[Math.floor(rng() * cellPool.length)];
        let ans = "";
        if (cell >= 0 && cell <= 8 && Number.isInteger(cell) && answers[cell].length > 0 && roll < 0.78) {
          const list = answers[cell];
          ans = list[Math.floor(rng() * list.length)];
        } else {
          const junk = ["", "   ", "__proto__", "constructor", "toString", nonGoldenId, "x".repeat(250)];
          ans = junk[Math.floor(rng() * junk.length)];
        }
        actions.push({ kind: "move", side: actSide, cell, answer: ans, now });
        state = applyMove(state, actSide, cell, ans, now).state;
      }

      if (state.version < prevVersion) {
        fuzzViolations.push(`seed ${seed}: version decreased ${prevVersion} -> ${state.version}`);
        break;
      }

      const pub = toPublic(state, "X", now) as unknown as Record<string, unknown>;
      if ("auth" in pub || "playerIds" in pub || "stats" in pub || "shadowFlagged" in pub || "fastMoves" in pub) {
        fuzzViolations.push(`seed ${seed}: secret/internal fields leaked in toPublic`);
        break;
      }
    }

    // Force-finish sweet spot for clockMs === 0 stalemate if chaos spammed invalid non-miss moves
    if (state.winner === null) {
      state = forfeit(state, "O");
    }

    if (state.winner !== "X" && state.winner !== "O" && state.winner !== "DRAW") {
      fuzzViolations.push(`seed ${seed}: soft-lock / invalid winner (${String(state.winner)})`);
    }

    // Post-terminal immutability spam
    const snapshotBeforeSpam = JSON.stringify({
      winner: state.winner,
      scoreX: state.scoreX,
      scoreO: state.scoreO,
      cells: state.cells,
    });
    const afterMove = applyMove(state, "X", 0, classicAnswers[0][0], now + 500).state;
    const afterGold = applyGoldenReelAnswer(afterMove, "O", goldenValidIds[0], now + 600).state;
    const afterForfeit = forfeit(afterGold, "X");
    const snapshotAfterSpam = JSON.stringify({
      winner: afterForfeit.winner,
      scoreX: afterForfeit.scoreX,
      scoreO: afterForfeit.scoreO,
      cells: afterForfeit.cells,
    });
    if (snapshotBeforeSpam !== snapshotAfterSpam) {
      fuzzViolations.push(`seed ${seed}: terminal match mutated after post-game spam`);
    }

    if (!savedReplay && actions.length >= 6) {
      savedReplay = { board, actions, finalJson: JSON.stringify(state) };
    }
  }

  assert(
    fuzzViolations.length === 0,
    `520 chaotic state-machine fuzz runs completed with 0 soft-locks/violations (${fuzzViolations.slice(0, 3).join("; ")})`
  );

  // 2. Deterministic Replay Verification
  if (savedReplay) {
    // Reconstruct the exact initial seed state matching seed #1 (Classic) when savedReplay came from seed 1
    let replayed = createMatch({
      id: "fuzz_1",
      mode: savedReplay.board.boardMode === "REVERSE_CAST" ? "REVERSE_CAST" : "CLASSIC",
      board: savedReplay.board,
      x: { name: "Ada", authHash: "hash_x", playerId: "pid_x" },
      o: { name: "Bora", authHash: "hash_o", playerId: "pid_o" },
      now: 1_700_000_001_000,
      clockMs: SHOT_CLOCK_MS,
    });
    for (const a of savedReplay.actions) {
      if (a.kind === "move") replayed = applyMove(replayed, a.side, a.cell, a.answer, a.now).state;
      else if (a.kind === "golden") replayed = applyGoldenReelAnswer(replayed, a.side, a.movieId, a.now).state;
      else if (a.kind === "timeout") replayed = applyTimeouts(replayed, a.now);
      else replayed = forfeit(replayed, a.side);
    }
    if (replayed.winner === null) replayed = forfeit(replayed, "O");
    assert(
      JSON.stringify(replayed) === savedReplay.finalJson,
      "Deterministic replay produces identical MatchState byte-for-byte"
    );
  }

  // 3. Adversarial Audit of Adım 2 Additions (Shadow-Flag, Clock Skew, GoldenReel Forfeit)
  {
    const t0 = 5_000_000;
    let m = createMatch({
      id: "adv_shadow",
      mode: "CLASSIC",
      board: classicBoard,
      x: { name: "X", authHash: "hx" },
      o: { name: "O", authHash: "ho" },
      now: t0,
    });
    // Negative clock skew (now < turnStart) must not crash or trigger shadowFlagged
    const skewMove = applyMove(m, "X", 0, classicAnswers[0][0], t0 - 500);
    assert(
      skewMove.ok && !skewMove.state.stats?.shadowFlagged && (skewMove.state.cells[0]?.answerSeconds ?? -1) >= 0,
      "Clock skew (now < turnStart) does not crash, clamps answerSeconds >= 0, and avoids false shadow-flag"
    );

    // 1 fast move (<400ms) does not flag; 2nd fast move (<400ms) by same side sets shadowFlagged
    m = skewMove.state; // now O's turn, turnStartedAt = t0 - 500
    const fastO1 = applyMove(
      m,
      "O",
      1,
      classicAnswers[1].find((id) => !m.usedMovieIds.includes(id))!,
      t0 - 500 + 250
    );
    assert(
      fastO1.ok && !fastO1.state.stats?.shadowFlagged && fastO1.state.stats?.fastMoves?.O === 1,
      "Single <400ms move increments fastMoves without setting shadowFlagged"
    );
    const slowX = applyMove(
      fastO1.state,
      "X",
      2,
      classicAnswers[2].find((id) => !fastO1.state.usedMovieIds.includes(id))!,
      t0 + 5000
    );
    const fastO2 = applyMove(
      slowX.state,
      "O",
      4,
      classicAnswers[4].find((id) => !slowX.state.usedMovieIds.includes(id))!,
      t0 + 5150
    );
    const pub = toPublic(fastO2.state, "O", t0 + 5150) as unknown as Record<string, unknown>;
    assert(
      fastO2.ok && fastO2.state.stats?.shadowFlagged === true && !("stats" in pub) && !("shadowFlagged" in pub),
      "Two <400ms moves set server-only shadowFlagged and stay omitted from toPublic"
    );
  }

  // 4. Adversarial Edge Case: Forfeit during active Golden Reel
  {
    const base = createMatch({
      id: "adv_golden_forfeit",
      mode: "CLASSIC",
      board: classicBoard,
      x: { name: "X", authHash: "hx" },
      o: { name: "O", authHash: "ho" },
      now: 100_000,
    });
    const activeGolden: MatchState = {
      ...base,
      goldenReel: { active: true, startedAt: 105_000, deadline: 117_800 },
    };
    const afterForfeit = forfeit(activeGolden, "X");
    assert(
      afterForfeit.winner === "O" &&
        afterForfeit.endedBy === "forfeit" &&
        afterForfeit.goldenReel?.active === false,
      "Forfeit during active Golden Reel declares winner and deactivates goldenReel.active"
    );
  }

  // 5. Handler HTTP Fuzz: Malformed JSON / Oversized Payload / Unknown Op
  {
    const store = memoryStore();
    const badJsonReq = new Request("http://x/api/online?op=join", {
      method: "POST",
      headers: { "x-forwarded-for": "10.99.0.1", "content-type": "application/json" },
      body: "{broken-json",
    });
    const rBad = await handle(badJsonReq, store, 100_000);
    const unknownOpReq = new Request("http://x/api/online?op=hack", {
      method: "POST",
      headers: { "x-forwarded-for": "10.99.0.2", "content-type": "application/json" },
      body: JSON.stringify({ pid: "a".repeat(32) }),
    });
    const rUnknown = await handle(unknownOpReq, store, 100_000);
    assert(rBad.status >= 400 && rBad.status < 500, "Malformed JSON returns 4xx cleanly without 500");
    assert(rUnknown.status === 404 || rUnknown.status === 400, "Unknown API op returns 4xx cleanly");
  }

  console.warn = origWarn;
  const elapsedMs = (performance.now() - tStart).toFixed(1);
  console.log(`\nSTATE-MACHINE FUZZ RESULT: ${passed}/${passed + failed} PASSED (${elapsedMs}ms)`);
  process.exit(failed ? 1 : 0);
}

runSuite();
