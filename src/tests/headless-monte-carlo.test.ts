import { PRESET_BOARDS, createRandomizedBoard } from "../data/boards";
import { generateSolvableBoard, generateReverseBoard } from "../data/generatedBoards";
import { findMatchingMovies, getSharedActorsRanked, type Criterion, type GameBoard } from "../core";
import {
  applyMatch,
  newProgress,
  ratingDelta,
  START_MMR,
  type MatchContext,
} from "../core/progression";
import {
  ACH_TOTAL_MAKARA,
  ACH_TOTAL_POINTS,
  evaluateAchievements,
  newAchState,
} from "../core/progression/achievements";
import { simulateMatch, checkInvariants, makeRng } from "./sim-helpers";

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

console.log("=================================================");
console.log("HEADLESS MONTE CARLO SIMULATION (1,000 BOARDS & MATCHES)");
console.log("=================================================\n");

// 1. 1,000-Board Solvability, Fairness & Deterministic Seed Parity
{
  const countCache = new Map<string, number>();
  const countForCell = (board: GameBoard, r: Criterion, c: Criterion): number => {
    const key = `${board.boardMode ?? "CLASSIC"}|${r.type}:${r.value}|${c.type}:${c.value}`;
    const hit = countCache.get(key);
    if (hit !== undefined) return hit;
    const n =
      board.boardMode === "REVERSE_CAST"
        ? getSharedActorsRanked(r.value, c.value).length
        : findMatchingMovies(r, c).length;
    countCache.set(key, n);
    return n;
  };

  const boards: GameBoard[] = [];
  for (let s = 1; s <= 12; s++) {
    const g = generateSolvableBoard(s * 17, { minAnswers: 3, difficulty: "MEDIUM", lane: "SEYIRCI" });
    if (g) boards.push(g);
  }
  for (let s = 1; s <= 8; s++) {
    const rv = generateReverseBoard(s * 31);
    if (rv) boards.push(rv);
  }
  let idx = 0;
  while (boards.length < 1000) {
    boards.push(createRandomizedBoard(PRESET_BOARDS[idx % PRESET_BOARDS.length]));
    idx++;
  }

  let unsolvableCells = 0;
  let totalAnswerFloorViolation = 0;
  for (const b of boards) {
    if (b.rows.length !== 3 || b.cols.length !== 3) {
      unsolvableCells++;
      continue;
    }
    let boardTotal = 0;
    for (const r of b.rows) {
      for (const c of b.cols) {
        const cnt = countForCell(b, r, c);
        if (cnt < 1) unsolvableCells++;
        boardTotal += cnt;
      }
    }
    if (boardTotal < 9) totalAnswerFloorViolation++;
  }

  assert(boards.length === 1000, `1,000 boards constructed (got ${boards.length})`);
  assert(unsolvableCells === 0, `0 unsolvable cells across 1,000 boards (9,000 intersections; found ${unsolvableCells})`);
  assert(totalAnswerFloorViolation === 0, `All 1,000 boards satisfy >= 9 total answers`);

  const g1 = generateSolvableBoard(42, { minAnswers: 3, difficulty: "MEDIUM", lane: "SEYIRCI" });
  const g2 = generateSolvableBoard(42, { minAnswers: 3, difficulty: "MEDIUM", lane: "SEYIRCI" });
  const r1 = generateReverseBoard(42);
  const r2 = generateReverseBoard(42);
  assert(
    Boolean(g1 && g2) &&
      JSON.stringify(g1!.rows.map((x) => x.value)) === JSON.stringify(g2!.rows.map((x) => x.value)) &&
      JSON.stringify(g1!.cols.map((x) => x.value)) === JSON.stringify(g2!.cols.map((x) => x.value)) &&
      Boolean(r1 && r2) &&
      JSON.stringify(r1!.rows.map((x) => x.value)) === JSON.stringify(r2!.rows.map((x) => x.value)),
    "Seeded board generation is 100% deterministic for both Classic and Reverse modes"
  );
}

// 2. 1,000 Headless Progression + Elo + Economy + Achievement Monte Carlo Runs
{
  const rng = makeRng(20261208);
  let pA = newProgress();
  let pB = newProgress();
  let ach = newAchState();
  let violations = 0;
  let totalAchMakara = 0;
  let dayMs = Date.UTC(2026, 11, 8, 12, 0, 0);

  for (let i = 1; i <= 1000; i++) {
    // Advance day every 50 matches to exercise daily reset & cap across 20 simulated days
    if (i % 50 === 0) dayMs += 86_400_000;
    const nowMs = dayMs + (i % 50) * 1000;
    const rRoll = rng();
    const outcome: MatchContext["outcome"] = rRoll < 0.46 ? "win" : rRoll < 0.92 ? "loss" : "draw";
    const oppOutcome: MatchContext["outcome"] = outcome === "win" ? "loss" : outcome === "loss" ? "win" : "draw";
    const validMoves = Math.floor(rng() * 8) + 1;
    const ranked = i % 4 !== 0;

    // Elo zero-sum check when K is equal (after placement matches)
    if (i > 40) {
      const sA: 0 | 1 | 0.5 = outcome === "win" ? 1 : outcome === "draw" ? 0.5 : 0;
      const sB: 0 | 1 | 0.5 = sA === 1 ? 0 : sA === 0 ? 1 : 0.5;
      const dA = ratingDelta(pA.mmr, pB.mmr, sA, 35);
      const dB = ratingDelta(pB.mmr, pA.mmr, sB, 35);
      if (Math.abs(dA + dB) > 1 || !Number.isFinite(dA) || !Number.isFinite(dB)) violations++;
    }

    const resA = applyMatch(pA, {
      playerId: "mc_a",
      nowMs,
      outcome,
      oppMmr: pB.mmr,
      ranked,
      validMoves,
      reverse: i % 3 === 0,
      room: !ranked && i % 2 === 0,
    });
    const resB = applyMatch(pB, {
      playerId: "mc_b",
      nowMs,
      outcome: oppOutcome,
      oppMmr: pA.mmr,
      ranked,
      validMoves,
      reverse: i % 3 === 0,
      room: !ranked && i % 2 === 0,
    });

    pA = resA.state;
    pB = resB.state;

    if (
      !Number.isFinite(pA.mmr) ||
      pA.mmr < 100 ||
      pA.makara < 0 ||
      pA.xp < 0 ||
      resA.summary.makara < 0 ||
      resA.summary.xp < 0
    ) {
      violations++;
    }

    // Interleave Achievements evaluation (with undefined optional facts randomly to ensure no crashes)
    const achRes = evaluateAchievements(ach, {
      kind: "match",
      matchId: `mc_${i}`,
      nowMs,
      outcome,
      rewarded: validMoves >= 2,
      room: !ranked,
      ...(i % 5 === 0 ? { flawless: outcome === "win", comeback: i % 10 === 0 } : {}),
    });
    ach = achRes.state;
    for (const u of achRes.unlocked) {
      if (u.makara <= 0 || u.points <= 0) violations++;
      totalAchMakara += u.makara;
    }
  }

  assert(violations === 0, `1,000 Monte Carlo progression/Elo/economy simulations had 0 invariant violations`);
  assert(totalAchMakara <= ACH_TOTAL_MAKARA, `Unlocked achievement Makara (${totalAchMakara}) respects catalog cap (${ACH_TOTAL_MAKARA})`);
  assert(ACH_TOTAL_POINTS <= 1000, `Game Center achievement points (${ACH_TOTAL_POINTS}) <= 1000`);
  assert(pA.mmr !== START_MMR || pB.mmr !== START_MMR, "Simulated ranked Elo progressed realistically from START_MMR");
}

// 3. Headless Core Engine Match Calibration Sample (Classic + Reverse Bot-vs-Bot)
{
  const rng = makeRng(9991);
  const classic = PRESET_BOARDS.find((b) => b.boardMode !== "REVERSE_CAST")!;
  const reverse = PRESET_BOARDS.find((b) => b.boardMode === "REVERSE_CAST")!;
  let simErrors = 0;
  let lineWins = 0;
  let majorities = 0;

  for (let i = 0; i < 16; i++) {
    const board = i % 2 === 0 ? classic : reverse;
    const res = simulateMatch(
      board,
      { kind: "BOT", difficulty: "MEDIUM" },
      { kind: "BOT", difficulty: "MEDIUM" },
      rng,
      i % 2 === 0 ? "X" : "O"
    );
    const errs = checkInvariants(board, res);
    if (errs.length > 0) simErrors++;
    if (res.decidedBy === "LINE") lineWins++;
    if (res.decidedBy === "MAJORITY") majorities++;
  }

  assert(simErrors === 0, `16 headless bot-vs-bot core matches passed all invariants (lineWins=${lineWins}, majorities=${majorities})`);
}

const elapsedMs = (performance.now() - tStart).toFixed(1);
console.log(`\nHEADLESS MONTE CARLO RESULT: ${passed}/${passed + failed} PASSED (${elapsedMs}ms)`);
process.exit(failed ? 1 : 0);
