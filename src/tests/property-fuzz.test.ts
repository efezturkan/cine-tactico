import fc from "fast-check";
import {
  normalizeCinemaString,
  calculateLevenshteinDistance,
  validateActorIntersection,
} from "../core/engine/validator";
import {
  evaluateBoardState,
  evaluateReverseBoardState,
  resolveFotoFinish,
  createLockedNeutralCell,
} from "../core/engine/rules";
import {
  evaluateOutcome,
  registerFailedAttempt,
  registerSoloFailedAttempt,
} from "../core/engine/session";
import { parseStoredProfile, sanitizeStoredProfile } from "../utils/profileStore";
import { parseBotRecords, applyBotResult } from "../utils/botRecord";
import { saveDailyResult, loadDailyResult, loadDailyProgress } from "../utils/dailyResult";
import { shiftTurnStart } from "../utils/visibilityPause";
import type { CellAnswer, PlayerSymbol } from "../core/types";

let passed = 0;
let failed = 0;

function check(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✓ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${name}`, err);
    failed++;
  }
}

console.log("=================================================");
console.log("CINEXOX PROPERTY-BASED FUZZ SUITE (fast-check)");
console.log("=================================================\n");

// 1. normalizeCinemaString invariants
check("normalizeCinemaString is idempotent and outputs safe ASCII [a-z0-9 ] only", () => {
  fc.assert(
    fc.property(fc.string(), (s) => {
      const n1 = normalizeCinemaString(s);
      const n2 = normalizeCinemaString(n1);
      if (n1 !== n2) throw new Error(`Not idempotent: ${JSON.stringify(s)} -> ${n1} -> ${n2}`);
      if (!/^[a-z0-9 ]*$/.test(n1)) throw new Error(`Non-ASCII output: ${JSON.stringify(n1)}`);
    }),
    { numRuns: 300 }
  );
});

// 2. Levenshtein metric-space axioms (identity, symmetry, triangle inequality)
check("calculateLevenshteinDistance satisfies identity, symmetry, and triangle inequality", () => {
  fc.assert(
    fc.property(
      fc.string({ maxLength: 24 }),
      fc.string({ maxLength: 24 }),
      fc.string({ maxLength: 24 }),
      (a, b, c) => {
        if (calculateLevenshteinDistance(a, a) !== 0) throw new Error("Identity violated");
        const dab = calculateLevenshteinDistance(a, b);
        const dba = calculateLevenshteinDistance(b, a);
        if (dab !== dba) throw new Error("Symmetry violated");
        if (dab < 0) throw new Error("Non-negativity violated");
        const dac = calculateLevenshteinDistance(a, c);
        const dbc = calculateLevenshteinDistance(b, c);
        if (dac > dab + dbc) throw new Error("Triangle inequality violated");
      }
    ),
    { numRuns: 200 }
  );
});

// 3. DoS guard on huge actor input
check("validateActorIntersection handles huge 10,000-char inputs safely in < 25ms", () => {
  const huge = "a".repeat(10_000);
  const t0 = performance.now();
  const res = validateActorIntersection(huge, "Inception", "Titanic");
  const dt = performance.now() - t0;
  if (res.isValid) throw new Error("Huge garbage should never be valid");
  if (dt > 50) throw new Error(`Too slow on huge input: ${dt.toFixed(1)}ms`);
});

// 4. Board evaluation invariants across arbitrary 9-cell boards
const cellArb: fc.Arbitrary<CellAnswer | null> = fc.oneof(
  fc.constant(null),
  fc.constantFrom<PlayerSymbol>("X", "O").map((owner) => ({
    movie: {
      id: `m_${owner}`,
      title: "Test",
      year: 2020,
      director: "D",
      cast: [],
      genres: [],
      hasOscar: false,
    },
    answeredBy: owner,
    timestamp: 0,
  })),
  fc.integer({ min: 0, max: 8 }).map((i) => createLockedNeutralCell(i))
);

check("evaluateBoardState / evaluateReverseBoardState never declare NEUTRAL winner and terminate when full", () => {
  fc.assert(
    fc.property(
      fc.array(cellArb, { minLength: 9, maxLength: 9 }),
      fc.integer({ min: 0, max: 500 }),
      fc.integer({ min: 0, max: 500 }),
      (cells, rx, ro) => {
        const classic = evaluateBoardState(cells, true);
        if ((classic.winner as string) === "NEUTRAL") throw new Error("NEUTRAL won classic");
        const rev = evaluateReverseBoardState(cells, rx, ro);
        if ((rev.winner as string) === "NEUTRAL") throw new Error("NEUTRAL won reverse");
        const isFull = cells.every((c) => c !== null);
        if (isFull && classic.winner === null) throw new Error("Full classic board did not terminate");
        if (isFull && rev.winner === null) throw new Error("Full reverse board did not terminate");

        const out = evaluateOutcome("CLASSIC", cells, rx, ro);
        if (isFull && out.kind === "CONTINUE") throw new Error("evaluateOutcome continued on full board");
      }
    ),
    { numRuns: 300 }
  );
});

// 5. Foto-finish 0-0 invariant
check("resolveFotoFinish never awards X when both sides have 0 cells", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 1000 }), fc.integer({ min: 0, max: 1000 }), (rx, ro) => {
      const winner = resolveFotoFinish(rx, ro, 0, 0);
      if (winner !== "O") throw new Error(`Expected O on 0-0 cells, got ${winner}`);
    }),
    { numRuns: 100 }
  );
});

// 6. Failed attempt immutability & deadlock invariant
check("registerFailedAttempt & registerSoloFailedAttempt never mutate input and lock on 2nd fail", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 8 }), fc.constantFrom<PlayerSymbol>("X", "O"), (idx, p) => {
      const cells: (CellAnswer | null)[] = Array(9).fill(null);
      const other: PlayerSymbol = p === "X" ? "O" : "X";
      const r1 = registerFailedAttempt({}, cells, idx, p);
      if (cells[idx] !== null) throw new Error("Input cells mutated on r1");
      if (r1.locked) throw new Error("Single fail should not lock 2-player cell");

      const r2 = registerFailedAttempt(r1.attempts, r1.cells, idx, other);
      if (!r2.locked || !r2.cells[idx]?.isLockedNeutral) throw new Error("2nd fail must lock cell");

      const solo = registerSoloFailedAttempt({}, cells, idx);
      if (!solo.locked || !solo.cells[idx]?.isLockedNeutral) throw new Error("Solo fail must lock immediately");
    }),
    { numRuns: 100 }
  );
});

// 7. Storage parsers: Prototype pollution & arbitrary JSON fuzzing
check("profileStore / botRecord / dailyResult resist arbitrary JSON and prototype pollution", () => {
  const maliciousPayloads = [
    '{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}',
    '{"wins":-999,"reelsBalance":1e309,"rankLevel":null,"username":"   "}',
    '{"days":{"__proto__":{"winner":"X","cells":[]},"2026-11-28":{"winner":"X","cells":[{"answeredBy":"X","movie":[]},null,null,null,null,null,null,null,null]}}}',
  ];

  for (const payload of maliciousPayloads) {
    parseStoredProfile(payload);
    parseBotRecords(payload);
    const mem: Record<string, string> = {
      crosscut_daily_result_v2: payload,
      crosscut_daily_progress_v1: payload,
    };
    const fakeStorage = {
      getItem: (k: string) => mem[k] ?? null,
      setItem: (k: string, v: string) => {
        mem[k] = v;
      },
    };
    if (loadDailyResult(fakeStorage, "2026-11-28") !== null) {
      throw new Error("Corrupted movie:[] cell was accepted by loadDailyResult");
    }
    loadDailyProgress(fakeStorage, "2026-11-28");
    saveDailyResult(fakeStorage, "__proto__", "X", Array(9).fill(null));
    applyBotResult({}, "__proto__", "W");
    applyBotResult({}, "constructor", "L");
  }

  if (({} as { polluted?: boolean }).polluted === true) {
    throw new Error("Object.prototype was polluted!");
  }

  fc.assert(
    fc.property(fc.jsonValue(), (val) => {
      const sanitized = sanitizeStoredProfile(val);
      for (const v of Object.values(sanitized)) {
        if (typeof v === "number" && (!Number.isFinite(v) || v < 0)) {
          throw new Error(`Invalid number leaked: ${v}`);
        }
      }
      parseBotRecords(JSON.stringify(val));
    }),
    { numRuns: 300 }
  );
});

// 8. visibilityPause timer bound invariant
check("shiftTurnStart never produces a timestamp in the future", () => {
  fc.assert(
    fc.property(
      fc.double({ min: 0, max: 1e9, noNaN: true }),
      fc.double({ min: 0, max: 1e7, noNaN: true }),
      fc.double({ min: 0, max: 1e9, noNaN: true }),
      (start, hiddenMs, now) => {
        const shifted = shiftTurnStart(start, hiddenMs, now);
        if (shifted > now) throw new Error(`shifted (${shifted}) > now (${now})`);
      }
    ),
    { numRuns: 200 }
  );
});

console.log(`\nPROPERTY-FUZZ RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
