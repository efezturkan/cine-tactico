/**
 * Sunucuda koşan maç makinesi. Kurallar `src/core` ile aynı: tek kaynak (Option A).
 * Saf fonksiyonlar: girdi durumu değiştirilmez, zaman dışarıdan verilir (test edilebilir).
 */
import {
  GameBoard,
  CellAnswer,
  validateMove,
  matchesContentPool,
  findMatchingMovies,
  calculateCellRarity,
  calculateActorRarity,
  validateActorIntersection,
  normalizeActorName,
  evaluateOutcome,
  lockExhaustedCells,
  evaluateStalemateOutcome,
  MAX_CONSECUTIVE_MISSES,
  resolveFotoFinish,
  AttemptsPerCell,
} from "@/core";
import type { Movie } from "@/core";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import {
  CLOCK_GRACE_MS,
  SHOT_CLOCK_MS,
  REMATCH_TIMEOUT_MS,
  Side,
  WireCell,
  PublicGoldenReel,
  PublicMatch,
  PublicMatchRematch,
  OnlineMode,
  Lane,
  QueueType,
} from "../shared/protocol";

export interface MatchState {
  id: string;
  mode: OnlineMode;
  queueType: QueueType;
  roomCode?: string;
  roomHostHash?: string;
  rematch?: { X: boolean; O: boolean; requestedAt?: number; nextMatchId?: string };
  /** Hızlı eşleşme rövanş zinciri: bu maçtan ÖNCEKİ oyunların tablosu (anahtar: gizli anahtar özeti, yalnız sunucuda). */
  h2h?: { wins: Record<string, number>; draws: number; awardedBy?: Record<string, boolean> };
  board: GameBoard;
  /** Gizli anahtarın SHA-256 özeti: yalnızca sunucuda durur, istemciye gitmez */
  auth: { X: string; O: string };
  /** Kalıcı oyuncu kimlikleri: yalnızca sunucuda durur, istemciye gitmez */
  playerIds?: { X: string; O: string };
  names: { X: string; O: string };
  cells: (WireCell | null)[];
  attempts: AttemptsPerCell;
  usedMovieIds: string[];
  rarity: { X: number; O: number };
  turn: Side;
  consecutiveMisses: number;
  turnStartedAt: number;
  goldenReel: PublicGoldenReel | null;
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
  /**
   * Başarım olguları için sunucu sayaçları (istemciye gitmez: toPublic alanları tek tek seçer).
   * Eski maçlarda yoktur; yoksa bu olgular "bilinmiyor" sayılır ve sayaç artmaz.
   */
  stats?: MatchStats;
}

export interface MatchStats {
  /** Taraf başına ıska (yanlış cevap, kullanılmış cevap ve süre aşımı) */
  miss: { X: number; O: number };
  /** Taraf başına en büyük geride kalma (hücre farkı) */
  deficit: { X: number; O: number };
  /** Kazandıran hamle son saniyede (hamle süresinin ≤1 sn'si kala) geldiyse o taraf */
  lastSecondBy?: Side;
  /** İnsan-dışı hızlı (< 400 ms) doğru hamle sayacı (shadow flag, yalnız sunucuda) */
  fastMoves?: { X: number; O: number };
  /** Aynı maçta ≥2 kez < 400 ms doğru eşleşme yapıldığında sessiz denetim bayrağı */
  shadowFlagged?: boolean;
}

const emptyStats = (): MatchStats => ({ miss: { X: 0, O: 0 }, deficit: { X: 0, O: 0 }, fastMoves: { X: 0, O: 0 } });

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
      return {
        movie: { id: `actor_${i}`, title: c.actor, year: 0, director: "", cast: [c.actor], genres: [], hasOscar: false },
        actorName: c.actor,
        answeredBy: c.by,
        timestamp: i,
        rarityScore: c.rarityScore,
        pointsEarned: c.points,
        answerSeconds: c.answerSeconds,
      } as CellAnswer;
    }
    const movie = (c.movieId && movieById(c.movieId)) || MOVIES_DATABASE[0];
    return {
      movie,
      answeredBy: c.by,
      timestamp: i,
      rarityScore: c.rarityScore,
      pointsEarned: c.points,
      answerSeconds: c.answerSeconds,
    } as CellAnswer;
  });
}

export function createMatch(args: {
  id: string;
  mode: OnlineMode;
  queueType?: QueueType;
  roomCode?: string;
  roomHostHash?: string;
  board: GameBoard;
  x: { name: string; authHash: string; playerId?: string };
  o: { name: string; authHash: string; playerId?: string };
  now: number;
  h2h?: { wins: Record<string, number>; draws: number; awardedBy?: Record<string, boolean> };
  /** Hamle süresi ms (0 = süresiz); verilmezse hızlı eşleşmenin 12 sn'si */
  clockMs?: number;
  lane?: Lane | null;
}): MatchState {
  const clockMs = args.clockMs ?? SHOT_CLOCK_MS;
  return {
    id: args.id,
    mode: args.mode,
    queueType: args.queueType ?? "quick",
    ...(args.roomCode ? { roomCode: args.roomCode } : {}),
    ...(args.roomHostHash ? { roomHostHash: args.roomHostHash } : {}),
    ...(args.h2h ? { h2h: args.h2h } : {}),
    board: args.board,
    auth: { X: args.x.authHash, O: args.o.authHash },
    ...(args.x.playerId && args.o.playerId ? { playerIds: { X: args.x.playerId, O: args.o.playerId } } : {}),
    names: { X: args.x.name, O: args.o.name },
    cells: Array(9).fill(null),
    attempts: {},
    usedMovieIds: [],
    rarity: { X: 0, O: 0 },
    turn: "X",
    consecutiveMisses: 0,
    turnStartedAt: args.now,
    goldenReel: null,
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
    stats: emptyStats(),
  };
}

const withScore = (s: MatchState): MatchState => ({ ...s, scoreX: s.winner === "X" ? 1 : 0, scoreO: s.winner === "O" ? 1 : 0 });

/** Hamleden sonra tahtayı karara bağlar: hat, ya da 9 kare dolunca Altın Makara. */
function settle(s: MatchState, now: number): MatchState {
  const answers = toCellAnswers(s.cells);
  const outcome = evaluateOutcome(s.board.boardMode, answers, s.rarity.X, s.rarity.O);
  if (outcome.kind === "WIN") {
    return withScore({ ...s, winner: outcome.winner as Side, winningLine: outcome.line, endedBy: "line" });
  }
  if (outcome.kind === "GOLDEN_REEL") {
    const deadline = now + SHOT_CLOCK_MS + CLOCK_GRACE_MS;
    return {
      ...s,
      goldenReel: { active: true, startedAt: now, deadline },
      deadline,
      version: s.version + 1,
    };
  }
  return s;
}

/**
 * Option A başarısız/boş hamle kaydı:
 * Kare açık kalır, yalnızca ardışık boş/hatalı tur sayacı artar ve sıra rakibe geçer.
 * 6 ardışık başarısız hamlede maç deterministik olarak sonlandırılır.
 */
function recordMiss(s0: MatchState, side: Side, now: number): MatchState {
  const st = s0.stats ?? emptyStats();
  const s: MatchState = s0.stats ? { ...s0, stats: { ...st, miss: { ...st.miss, [side]: st.miss[side] + 1 } } } : s0;
  const consecutiveMisses = (s.consecutiveMisses ?? 0) + 1;
  if (consecutiveMisses >= MAX_CONSECUTIVE_MISSES) {
    const stalemate = evaluateStalemateOutcome(s.board.boardMode, toCellAnswers(s.cells), s.rarity.X, s.rarity.O);
    const nextCells = s.cells.map((c) => c ?? ({ by: "NEUTRAL", locked: true } as WireCell));
    return withScore({
      ...s,
      cells: nextCells,
      consecutiveMisses,
      winner: stalemate.winner as Side,
      winningLine: null,
      decidedByFotoFinish: stalemate.decidedByFotoFinish,
      endedBy: stalemate.decidedByFotoFinish ? "foto" : "stalemate",
      version: s.version + 1,
    });
  }
  return {
    ...s,
    consecutiveMisses,
    turn: other(side),
    turnStartedAt: now,
    deadline: nextDeadline(s.clockMs, now),
    version: s.version + 1,
  };
}

export type MoveCode = "wrong" | "used" | "taken" | "burned" | "turn" | "over" | "bad";
export interface MoveResult {
  state: MatchState;
  ok: boolean;
  code?: MoveCode;
}

/** Süre dolduysa Altın Makara Foto-Finiş ile biter; normal turda sıra rakibe geçer (Option A). */
export function applyTimeouts(state: MatchState, now: number): MatchState {
  let s = state;
  if (s.winner === null && s.goldenReel?.active && now > s.goldenReel.deadline) {
    const cx = s.cells.filter((c) => c?.by === "X").length;
    const co = s.cells.filter((c) => c?.by === "O").length;
    const w = resolveFotoFinish(s.rarity.X, s.rarity.O, cx, co);
    return withScore({
      ...s,
      winner: w,
      decidedByFotoFinish: true,
      endedBy: "foto",
      goldenReel: { ...s.goldenReel, active: false },
      version: s.version + 1,
    });
  }
  let guard = 0;
  while (s.winner === null && !s.goldenReel?.active && s.deadline > 0 && now > s.deadline && guard++ < 20) {
    // Zaman aşımı turu `deadline` anından sayılır (istek gecikse bile ardışık turlar doğru işler)
    s = recordMiss(s, s.turn, s.deadline);
  }
  return s;
}

const FAST_MOVE_MS = 400;

/** Hamle sonrası başarım sayaçları ve sessiz hız anomalisi bayrağı (shadow flag). Yalnız stats varsa çalışır. */
function trackMove(s: MatchState, side: Side, turnStart: number, now: number): MatchState {
  if (!s.stats) return s;
  const cx = s.cells.filter((c) => c?.by === "X").length;
  const co = s.cells.filter((c) => c?.by === "O").length;
  const lastSecond = s.winner === side && s.endedBy === "line" && s.clockMs > 0 && turnStart + s.clockMs - now <= 1000;
  const prevFast = s.stats.fastMoves ?? { X: 0, O: 0 };
  const isTooFast = s.clockMs > 0 && now >= turnStart && now - turnStart < FAST_MOVE_MS;
  const nextFastSide = isTooFast ? prevFast[side] + 1 : prevFast[side];
  const nextFast = isTooFast ? { ...prevFast, [side]: nextFastSide } : prevFast;
  const flagged = Boolean(s.stats.shadowFlagged) || nextFastSide >= 2;
  if (isTooFast && !s.stats.shadowFlagged && nextFastSide >= 2) {
    console.warn("[online] shadow-flag fast-moves", { matchId: s.id, side, fastCount: nextFastSide });
  }
  return {
    ...s,
    stats: {
      ...s.stats,
      deficit: { X: Math.max(s.stats.deficit.X, co - cx), O: Math.max(s.stats.deficit.O, cx - co) },
      fastMoves: nextFast,
      ...(flagged ? { shadowFlagged: true } : {}),
      ...(lastSecond ? { lastSecondBy: side } : {}),
    },
  };
}

/** `answer`: klasik/konsept modda film kimliği, Ters Kadrajda yazılan oyuncu adı. */
export function applyMove(state: MatchState, side: Side, cell: number, answer: string, now: number): MoveResult {
  let s = applyTimeouts(state, now);
  if (s.winner !== null || s.goldenReel?.active) return { state: s, ok: false, code: "over" };
  if (s.turn !== side) return { state: s, ok: false, code: "turn" };
  if (!Number.isInteger(cell) || cell < 0 || cell > 8) return { state: s, ok: false, code: "bad" };
  if (s.cells[cell] !== null) return { state: s, ok: false, code: "taken" };
  const row = s.board.rows[Math.floor(cell / 3)];
  const col = s.board.cols[cell % 3];
  const turnStart = s.turnStartedAt ?? s.createdAt;
  const answerSeconds =
    s.clockMs === 0 ? undefined : Math.max(0, Math.round((now - (s.turnStartedAt ?? s.createdAt)) / 1000));

  if (s.board.boardMode === "REVERSE_CAST") {
    const input = String(answer ?? "").slice(0, 80);
    const v = validateActorIntersection(input, row.value, col.value);
    if (!v.isValid || !v.matchedActor) return { state: recordMiss(s, side, now), ok: false, code: "wrong" };
    const key = "a:" + normalizeActorName(v.matchedActor);
    if (s.usedMovieIds.includes(key)) return { state: recordMiss(s, side, now), ok: false, code: "used" };
    const ar = calculateActorRarity(v.matchedActor, row.value, col.value);
    const acells = [...s.cells];
    acells[cell] = {
      by: side,
      actor: v.matchedActor,
      points: ar.totalPoints,
      rarityScore: ar.totalPoints,
      answerSeconds,
    };
    const usedMovieIds = [...s.usedMovieIds, key];
    const { lockedIndices } = lockExhaustedCells(s.board, toCellAnswers(acells), usedMovieIds);
    for (const idx of lockedIndices) acells[idx] = { by: "NEUTRAL", locked: true };
    s = {
      ...s,
      cells: acells,
      usedMovieIds,
      consecutiveMisses: 0,
      rarity: { ...s.rarity, [side]: s.rarity[side] + ar.totalPoints },
      version: s.version + 1,
    };
    s = trackMove(settle(s, now), side, turnStart, now);
    if (s.winner === null && !s.goldenReel?.active) {
      s = { ...s, turn: other(side), turnStartedAt: now, deadline: nextDeadline(s.clockMs, now) };
    }
    return { state: s, ok: true };
  }

  const movie = movieById(answer);
  if (!movie) return { state: s, ok: false, code: "bad" };

  // Havuz FILM: dizi cevabı istemci/bot/kilit mantığıyla tutarsız olur; geçersiz say (miss sayılır).
  if (s.usedMovieIds.includes(movie.id) || !matchesContentPool(movie, "FILM") || !validateMove(movie, row, col)) {
    return {
      state: recordMiss(s, side, now),
      ok: false,
      code: s.usedMovieIds.includes(movie.id) ? "used" : "wrong",
    };
  }

  const rarity = calculateCellRarity(movie, findMatchingMovies(row, col, undefined, "FILM"));
  const cells = [...s.cells];
  cells[cell] = {
    by: side,
    movieId: movie.id,
    points: rarity.totalPoints,
    rarityScore: rarity.totalPoints,
    answerSeconds,
  };
  const usedMovieIds = [...s.usedMovieIds, movie.id];
  const { lockedIndices } = lockExhaustedCells(s.board, toCellAnswers(cells), usedMovieIds);
  for (const idx of lockedIndices) cells[idx] = { by: "NEUTRAL", locked: true };
  s = {
    ...s,
    cells,
    usedMovieIds,
    consecutiveMisses: 0,
    rarity: { ...s.rarity, [side]: s.rarity[side] + rarity.totalPoints },
    version: s.version + 1,
  };
  s = trackMove(settle(s, now), side, turnStart, now);
  if (s.winner === null && !s.goldenReel?.active) {
    s = { ...s, turn: other(side), turnStartedAt: now, deadline: nextDeadline(s.clockMs, now) };
  }
  return { state: s, ok: true };
}

/** Altın Makara (Sudden Death) sunucu doğrulaması: ilk doğru Oscar/Gişe filmini sunucuya ulaştıran kazanır. */
export function applyGoldenReelAnswer(state: MatchState, side: Side, movieId: string, now: number): MoveResult {
  let s = applyTimeouts(state, now);
  if (s.winner !== null || !s.goldenReel?.active) return { state: s, ok: false, code: "over" };
  const movie = movieById(movieId);
  if (!movie) return { state: s, ok: false, code: "bad" };
  if (s.usedMovieIds.includes(movie.id)) return { state: s, ok: false, code: "used" };
  if (movie.hasOscar || movie.boxOfficeCategory === "BLOCKBUSTER") {
    return {
      state: withScore({
        ...s,
        winner: side,
        endedBy: "golden_reel",
        goldenReel: { ...s.goldenReel, active: false },
        version: s.version + 1,
      }),
      ok: true,
    };
  }
  return { state: s, ok: false, code: "wrong" };
}

export function forfeit(state: MatchState, side: Side): MatchState {
  if (state.winner !== null) return state;
  const w = other(side);
  return {
    ...state,
    winner: w,
    endedBy: "forfeit",
    scoreX: w === "X" ? 1 : 0,
    scoreO: w === "O" ? 1 : 0,
    ...(state.goldenReel?.active ? { goldenReel: { ...state.goldenReel, active: false } } : {}),
    version: state.version + 1,
  };
}

/** Rövanş zinciri tablosu, bakan oyuncunun gözünden. Bitmiş maçın kendi sonucu da eklenir. */
export function h2hFor(state: MatchState, me: Side): { me: number; opp: number; draws: number } {
  const opp: Side = me === "X" ? "O" : "X";
  const w = state.h2h?.wins ?? {};
  let mine = w[state.auth[me]] ?? 0;
  let theirs = w[state.auth[opp]] ?? 0;
  let draws = state.h2h?.draws ?? 0;
  if (state.winner === "DRAW") draws++;
  else if (state.winner === me) mine++;
  else if (state.winner === opp) theirs++;
  return { me: mine, opp: theirs, draws };
}

export function toPublic(state: MatchState, me: Side, now: number): PublicMatch {
  const opp: Side = me === "X" ? "O" : "X";
  let rematch: PublicMatchRematch | undefined;
  if (state.rematch) {
    const expired =
      Boolean(state.rematch.requestedAt && now - state.rematch.requestedAt > REMATCH_TIMEOUT_MS) &&
      !state.rematch.nextMatchId;
    if (!expired) {
      rematch = {
        meRequested: Boolean(state.rematch[me]),
        oppRequested: Boolean(state.rematch[opp]),
        ...(state.rematch.requestedAt ? { expiresAt: state.rematch.requestedAt + REMATCH_TIMEOUT_MS } : {}),
        ...(state.rematch.nextMatchId ? { nextMatchId: state.rematch.nextMatchId } : {}),
      };
    }
  }
  return {
    id: state.id,
    mode: state.mode,
    queueType: state.queueType ?? "quick",
    ...(state.roomCode ? { roomCode: state.roomCode } : {}),
    ...(rematch ? { rematch } : {}),
    ...(state.h2h ? { h2h: h2hFor(state, me) } : {}),
    board: state.board,
    me,
    names: state.names,
    cells: state.cells,
    attempts: state.attempts as PublicMatch["attempts"],
    usedMovieIds: state.usedMovieIds,
    turn: state.turn,
    consecutiveMisses: state.consecutiveMisses ?? 0,
    goldenReel: state.goldenReel ?? null,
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
