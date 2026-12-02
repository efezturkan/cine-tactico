/**
 * Sunucuda koşan maç makinesi. Kurallar `src/core` ile aynı: tek kaynak.
 * Saf fonksiyonlar: girdi durumu değiştirilmez, zaman dışarıdan verilir (test edilebilir).
 */
import {
  GameBoard,
  CellAnswer,
  PlayerSymbol,
  validateMove,
  findMatchingMovies,
  calculateCellRarity,
  calculateActorRarity,
  validateActorIntersection,
  normalizeActorName,
  evaluateOutcome,
  registerFailedAttempt,
  hasPlayerTriedCell,
  resolveFotoFinish,
  AttemptsPerCell,
} from "@/core";
import type { Movie } from "@/core";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import { CLOCK_GRACE_MS, SHOT_CLOCK_MS, Side, WireCell, PublicMatch, OnlineMode, Lane } from "../shared/protocol";

export interface MatchState {
  id: string;
  mode: OnlineMode;
  board: GameBoard;
  /** Gizli anahtarın SHA-256 özeti: yalnızca sunucuda durur, istemciye gitmez */
  auth: { X: string; O: string };
  names: { X: string; O: string };
  cells: (WireCell | null)[];
  attempts: AttemptsPerCell;
  usedMovieIds: string[];
  rarity: { X: number; O: number };
  turn: Side;
  /** Bu turun bitişi (ms); 0 = süresiz */
  deadline: number;
  /** Hamle süresi ms; 0 = süresiz oda */
  clockMs: number;
  lane: Lane | null;
  winner: Side | "DRAW" | null;
  winningLine: [number, number, number] | null;
  decidedByFotoFinish: boolean;
  endedBy: string | null;
  scoreX: number;
  scoreO: number;
  version: number;
  createdAt: number;
}

const other = (s: Side): Side => (s === "X" ? "O" : "X");
const nextDeadline = (clockMs: number, now: number) => (clockMs === 0 ? 0 : now + clockMs + CLOCK_GRACE_MS);

function movieById(id: string): Movie | undefined {
  return MOVIES_DATABASE.find((m) => m.id === id);
}

function toCellAnswers(cells: (WireCell | null)[]): (CellAnswer | null)[] {
  return cells.map((c, i) => {
    if (!c) return null;
    if (c.by === "NEUTRAL") {
      return { movie: MOVIES_DATABASE[0], answeredBy: "NEUTRAL", timestamp: 0, isLockedNeutral: true } as CellAnswer;
    }
    if (c.actor) {
      return { movie: { id: `actor_${i}`, title: c.actor, year: 0, director: "", cast: [c.actor], genres: [], hasOscar: false }, actorName: c.actor, answeredBy: c.by, timestamp: i, rarityScore: c.rarityScore, pointsEarned: c.points } as CellAnswer;
    }
    const movie = (c.movieId && movieById(c.movieId)) || MOVIES_DATABASE[0];
    return { movie, answeredBy: c.by, timestamp: i, rarityScore: c.rarityScore, pointsEarned: c.points } as CellAnswer;
  });
}

export function createMatch(args: {
  id: string;
  mode: OnlineMode;
  board: GameBoard;
  x: { name: string; authHash: string };
  o: { name: string; authHash: string };
  now: number;
  /** Hamle süresi ms (0 = süresiz); verilmezse hızlı eşleşmenin 12 sn'si */
  clockMs?: number;
  lane?: Lane | null;
}): MatchState {
  const clockMs = args.clockMs ?? SHOT_CLOCK_MS;
  return {
    id: args.id,
    mode: args.mode,
    board: args.board,
    auth: { X: args.x.authHash, O: args.o.authHash },
    names: { X: args.x.name, O: args.o.name },
    cells: Array(9).fill(null),
    attempts: {},
    usedMovieIds: [],
    rarity: { X: 0, O: 0 },
    turn: "X",
    deadline: clockMs === 0 ? 0 : args.now + clockMs + CLOCK_GRACE_MS + 3000, // ilk tura giriş sayacı payı
    clockMs,
    lane: args.lane ?? null,
    winner: null,
    winningLine: null,
    decidedByFotoFinish: false,
    endedBy: null,
    scoreX: 0,
    scoreO: 0,
    version: 0,
    createdAt: args.now,
  };
}

const withScore = (s: MatchState): MatchState => ({ ...s, scoreX: s.winner === "X" ? 1 : 0, scoreO: s.winner === "O" ? 1 : 0 });

/** Hamleden sonra tahtayı karara bağlar: hat, ya da 9 kare dolunca foto-finiş. */
function settle(s: MatchState): MatchState {
  const answers = toCellAnswers(s.cells);
  const outcome = evaluateOutcome(s.board.boardMode, answers, s.rarity.X, s.rarity.O);
  if (outcome.kind === "WIN") {
    return withScore({ ...s, winner: outcome.winner as Side, winningLine: outcome.line, endedBy: "line" });
  }
  if (outcome.kind === "GOLDEN_REEL") {
    const cx = s.cells.filter((c) => c?.by === "X").length;
    const co = s.cells.filter((c) => c?.by === "O").length;
    const w = resolveFotoFinish(s.rarity.X, s.rarity.O, cx, co);
    return withScore({ ...s, winner: w, decidedByFotoFinish: true, endedBy: "foto" });
  }
  return s;
}

function burn(s: MatchState, cell: number, side: Side, now: number): MatchState {
  const r = registerFailedAttempt(s.attempts, toCellAnswers(s.cells), cell, side as PlayerSymbol);
  const cells = [...s.cells];
  if (r.locked) cells[cell] = { by: "NEUTRAL", locked: true };
  let next: MatchState = { ...s, attempts: r.attempts, cells, version: s.version + 1 };
  if (r.locked) next = settle(next);
  if (next.winner === null) next = { ...next, turn: other(side), deadline: nextDeadline(s.clockMs, now) };
  return next;
}

export type MoveCode = "wrong" | "used" | "taken" | "burned" | "turn" | "over" | "bad";
export interface MoveResult {
  state: MatchState;
  ok: boolean;
  code?: MoveCode;
}

/** Süre dolduysa sırası gelen oyuncu bir hak yakar (kural: süre aşımı bir yanlış denemedir). Birden çok tur bir seferde işlenebilir. */
export function applyTimeouts(state: MatchState, now: number, rnd: () => number = Math.random): MatchState {
  let s = state;
  let guard = 0;
  while (s.winner === null && s.deadline > 0 && now > s.deadline && guard++ < 20) {
    const side = s.turn;
    const candidates = s.cells
      .map((c, i) => (c === null && !hasPlayerTriedCell(s.attempts, i, side as PlayerSymbol) ? i : -1))
      .filter((i) => i >= 0);
    if (candidates.length === 0) {
      // Oynayacak kare kalmadı: maç sonuçlandırılır
      s = settle({ ...s, cells: s.cells.map((c) => c ?? { by: "NEUTRAL", locked: true } as WireCell) });
      if (s.winner === null) s = withScore({ ...s, winner: "DRAW", endedBy: "abandoned" });
      break;
    }
    const cell = candidates[Math.floor(rnd() * candidates.length)];
    // Zaman aşımı turu `deadline` anından sayılır (istek gecikse bile ardışık turlar doğru işler)
    s = burn(s, cell, side, s.deadline);
  }
  return s;
}

/** `answer`: klasik/konsept modda film kimliği, Ters Kadrajda yazılan oyuncu adı. */
export function applyMove(state: MatchState, side: Side, cell: number, answer: string, now: number): MoveResult {
  let s = applyTimeouts(state, now);
  if (s.winner !== null) return { state: s, ok: false, code: "over" };
  if (s.turn !== side) return { state: s, ok: false, code: "turn" };
  if (!Number.isInteger(cell) || cell < 0 || cell > 8) return { state: s, ok: false, code: "bad" };
  if (s.cells[cell] !== null) return { state: s, ok: false, code: "taken" };
  if (hasPlayerTriedCell(s.attempts, cell, side as PlayerSymbol)) return { state: s, ok: false, code: "burned" };
  const row = s.board.rows[Math.floor(cell / 3)];
  const col = s.board.cols[cell % 3];

  if (s.board.boardMode === "REVERSE_CAST") {
    const input = String(answer ?? "").slice(0, 80);
    const v = validateActorIntersection(input, row.value, col.value);
    if (!v.isValid || !v.matchedActor) return { state: burn(s, cell, side, now), ok: false, code: "wrong" };
    const key = "a:" + normalizeActorName(v.matchedActor);
    if (s.usedMovieIds.includes(key)) return { state: burn(s, cell, side, now), ok: false, code: "used" };
    const ar = calculateActorRarity(v.matchedActor, row.value, col.value);
    const acells = [...s.cells];
    acells[cell] = { by: side, actor: v.matchedActor, points: ar.totalPoints, rarityScore: ar.totalPoints };
    s = { ...s, cells: acells, usedMovieIds: [...s.usedMovieIds, key], rarity: { ...s.rarity, [side]: s.rarity[side] + ar.totalPoints }, version: s.version + 1 };
    s = settle(s);
    if (s.winner === null) s = { ...s, turn: other(side), deadline: nextDeadline(s.clockMs, now) };
    return { state: s, ok: true };
  }

  const movie = movieById(answer);
  if (!movie) return { state: s, ok: false, code: "bad" };

  if (s.usedMovieIds.includes(movie.id) || !validateMove(movie, row, col)) {
    return { state: burn(s, cell, side, now), ok: false, code: s.usedMovieIds.includes(movie.id) ? "used" : "wrong" };
  }

  const rarity = calculateCellRarity(movie, findMatchingMovies(row, col, undefined, "FILM"));
  const cells = [...s.cells];
  cells[cell] = { by: side, movieId: movie.id, points: rarity.totalPoints, rarityScore: rarity.totalPoints };
  s = {
    ...s,
    cells,
    usedMovieIds: [...s.usedMovieIds, movie.id],
    rarity: { ...s.rarity, [side]: s.rarity[side] + rarity.totalPoints },
    version: s.version + 1,
  };
  s = settle(s);
  if (s.winner === null) s = { ...s, turn: other(side), deadline: nextDeadline(s.clockMs, now) };
  return { state: s, ok: true };
}

export function forfeit(state: MatchState, side: Side): MatchState {
  if (state.winner !== null) return state;
  const w = other(side);
  return { ...state, winner: w, endedBy: "forfeit", scoreX: w === "X" ? 1 : 0, scoreO: w === "O" ? 1 : 0, version: state.version + 1 };
}

export function toPublic(state: MatchState, me: Side, now: number): PublicMatch {
  return {
    id: state.id,
    mode: state.mode,
    board: state.board,
    me,
    names: state.names,
    cells: state.cells,
    attempts: state.attempts as PublicMatch["attempts"],
    usedMovieIds: state.usedMovieIds,
    turn: state.turn,
    deadline: state.deadline,
    clockMs: state.clockMs,
    serverNow: now,
    winner: state.winner,
    winningLine: state.winningLine,
    decidedByFotoFinish: state.decidedByFotoFinish,
    endedBy: state.endedBy,
    scoreX: state.scoreX,
    scoreO: state.scoreO,
    version: state.version,
  };
}
