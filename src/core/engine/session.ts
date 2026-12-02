import { CellAnswer, GameBoard, PlayerSymbol } from "../types";
import { countDailyFrames, isDailyWin } from "./dailyTier";
import {
  evaluateBoardState,
  evaluateReverseBoardState,
  createLockedNeutralCell,
  isCellDeadlocked,
  resolveFotoFinish,
  WINNING_LINES,
} from "./rules";
import { findMatchingMovies, getSharedActors, normalizeCinemaString } from "./validator";

/** Option A düello kuralı: iki taraftan toplam 6 ardışık boş/hatalı tur sonunda maç erken biter. */
export const MAX_CONSECUTIVE_MISSES = 6;

/** Bir hamleden sonra maçın ne durumda olduğu. Hook, bot ve testler aynı kararı kullanır. */
export type BoardOutcome =
  | { kind: "CONTINUE" }
  | { kind: "WIN"; winner: PlayerSymbol; line: [number, number, number] | null }
  | { kind: "GOLDEN_REEL" };

export type AttemptsPerCell = Record<number, { X: boolean; O: boolean }>;

/**
 * Tahtanın mevcut durumunu tek yerden karara bağlar (Spec v3):
 * - Ters Kadraj: 9 hücre dolunca en çok hücre, eşitlikte rarity. Altın Makara yok.
 * - Klasik / Konsept: 3'lü hat anında kazandırır; 9 hücre sonuçlanıp hat yoksa Altın Makara.
 */
export function evaluateOutcome(
  boardMode: GameBoard["boardMode"],
  cells: readonly (CellAnswer | null)[],
  rarityX: number,
  rarityO: number
): BoardOutcome {
  if (boardMode === "REVERSE_CAST") {
    const r = evaluateReverseBoardState(cells, rarityX, rarityO);
    if (r.winner === "X" || r.winner === "O") return { kind: "WIN", winner: r.winner, line: null };
    return { kind: "CONTINUE" };
  }
  const r = evaluateBoardState(cells, true);
  if (r.winner === "X" || r.winner === "O") return { kind: "WIN", winner: r.winner, line: r.line };
  if (r.winner === "GOLDEN_REEL" || r.winner === "DRAW") return { kind: "GOLDEN_REEL" };
  return { kind: "CONTINUE" };
}

export interface FailedAttemptResult {
  attempts: AttemptsPerCell;
  cells: (CellAnswer | null)[];
  /** İki taraf da bu hücrede başarısız olduysa hücre kilitlendi */
  locked: boolean;
}

/**
 * Yanlış cevap veya süre aşımı: oyuncunun o hücredeki deneme hakkı biter.
 * İki taraf da tükettiyse hücre sahipsiz kilitlenir (deadlock emniyeti).
 * Saf fonksiyon: girdileri değiştirmez.
 */
export function registerFailedAttempt(
  attempts: AttemptsPerCell,
  cells: readonly (CellAnswer | null)[],
  cellIndex: number,
  player: PlayerSymbol
): FailedAttemptResult {
  const current = attempts[cellIndex] ?? { X: false, O: false };
  const updated = { ...current, [player]: true };
  const nextAttempts: AttemptsPerCell = { ...attempts, [cellIndex]: updated };
  const nextCells = [...cells];

  const shouldLock = isCellDeadlocked(updated) && nextCells[cellIndex] === null;
  if (shouldLock) nextCells[cellIndex] = createLockedNeutralCell(cellIndex);

  return { attempts: nextAttempts, cells: nextCells, locked: shouldLock };
}

/** Oyuncu bu hücrede zaten denedi mi? (Her oyuncu hücre başına tek hak) */
export function hasPlayerTriedCell(attempts: AttemptsPerCell, cellIndex: number, player: PlayerSymbol): boolean {
  return Boolean(attempts[cellIndex]?.[player]);
}

/**
 * GÜNLÜK KADRAJ (kelime oyunu mantığı): rakip yok, oyuncu yalnızca X'tir ve 9 kareyi de oynar.
 * Kare başına tek hak: yanlış cevap ya da süre aşımı kareyi hemen kilitler.
 */
export function isSoloMode(mode: string): boolean {
  return mode === "DAILY_SOLO";
}

/** Sırayı kim alır? Günlük'te hep X; diğer modlarda sırayla. */
export function nextTurnAfter(mode: string, current: PlayerSymbol): PlayerSymbol {
  if (isSoloMode(mode)) return "X";
  return current === "X" ? "O" : "X";
}

/** Tek oyunculu modda yanlış cevap: rakip olmadığı için kare iki hak beklenmeden kilitlenir. */
export function registerSoloFailedAttempt(
  attempts: AttemptsPerCell,
  cells: readonly (CellAnswer | null)[],
  cellIndex: number
): FailedAttemptResult {
  const nextCells = [...cells];
  const shouldLock = nextCells[cellIndex] === null;
  if (shouldLock) nextCells[cellIndex] = createLockedNeutralCell(cellIndex);
  return {
    attempts: { ...attempts, [cellIndex]: { X: true, O: true } },
    cells: nextCells,
    locked: shouldLock,
  };
}

/**
 * Günlük sonucu: 9 kare sonuçlanana kadar sürer (hat kurmak oyunu bitirmez).
 * Bitince karelerin çoğunluğu (5/9+) senindeyse "Sahne senin" (X), değilse "Bu çekim olmadı" (O).
 * Kademe (kusursuz, başrol...) ve ödül `dailyTier.ts` içinde kare sayısından hesaplanır. Altın Makara yoktur.
 * `line`, varsa süs olarak üçlü hattı verir; kararı etkilemez.
 */
export function evaluateSoloOutcome(cells: readonly (CellAnswer | null)[]): BoardOutcome {
  if (!cells.every(c => c !== null)) return { kind: "CONTINUE" };
  const winner = isDailyWin(countDailyFrames(cells)) ? "X" : "O";
  let line: [number, number, number] | null = null;
  if (winner === "X") {
    const mine = (c: CellAnswer | null) => Boolean(c && !c.isLockedNeutral && c.answeredBy === "X");
    line = WINNING_LINES.find(combo => combo.every(i => mine(cells[i]))) ?? null;
  }
  return { kind: "WIN", winner, line };
}

/** Normalizes an actor name (stripping diacritics/punctuation/spacing) so accent variants match cleanly. */
export function normalizeActorName(name: string): string {
  return normalizeCinemaString(name);
}

/** Reverse Frame: players already placed on the board (an actor may be used once per board). */
export function getUsedActors(cells: readonly (CellAnswer | null)[]): Set<string> {
  const used = new Set<string>();
  for (const cell of cells) {
    if (cell?.actorName) used.add(normalizeActorName(cell.actorName));
  }
  return used;
}

/** Foto-finiş kararının gerekçesi: kare sayıları ve hücre başına ortalama Rarity puanı (sonuç kartı bunu yazar). */
export function fotoFinishBreakdown(cells: readonly (CellAnswer | null)[]): {
  cellsX: number;
  cellsO: number;
  avgX: number;
  avgO: number;
} {
  let cellsX = 0, cellsO = 0, sumX = 0, sumO = 0;
  for (const c of cells) {
    if (c?.answeredBy === "X") { cellsX++; sumX += c.rarityScore ?? 0; }
    if (c?.answeredBy === "O") { cellsO++; sumO += c.rarityScore ?? 0; }
  }
  return { cellsX, cellsO, avgX: cellsX ? sumX / cellsX : 0, avgO: cellsO ? sumO / cellsO : 0 };
}

/**
 * Option A: Kullanılmamış geçerli cevabı (film veya ortak oyuncu) kalmayan boş kareleri anında kilitler.
 * Saf fonksiyon: girdi dizisini bozmaz.
 */
export function lockExhaustedCells(
  board: GameBoard,
  cells: readonly (CellAnswer | null)[],
  usedMovieIds: readonly string[]
): { cells: (CellAnswer | null)[]; lockedIndices: number[] } {
  const nextCells = [...cells];
  const lockedIndices: number[] = [];
  const usedMovieSet = new Set(usedMovieIds);
  const usedActors = board.boardMode === "REVERSE_CAST" ? getUsedActors(nextCells) : null;

  for (let i = 0; i < nextCells.length; i++) {
    if (nextCells[i] !== null) continue;
    const row = board.rows[Math.floor(i / 3)];
    const col = board.cols[i % 3];
    if (!row || !col) continue;

    const hasValid =
      board.boardMode === "REVERSE_CAST"
        ? getSharedActors(row.value, col.value).some(a => !usedActors!.has(normalizeActorName(a)))
        : findMatchingMovies(row, col, undefined, "FILM").some(m => !usedMovieSet.has(m.id));

    if (!hasValid) {
      nextCells[i] = createLockedNeutralCell(i);
      lockedIndices.push(i);
    }
  }

  return { cells: nextCells, lockedIndices };
}

/**
 * Option A erken bitiş (6 ardışık boş/hatalı tur):
 * - Kalan boş kareler kilitli nötr olarak kapatılır (oyuncu puanına/karesine sayılmaz).
 * - Ters Kadrajda `evaluateReverseBoardState` çalışır (en çok kare -> rarity -> süre -> O).
 * - Klasik/Konsept'te en çok kare kazanan alır; kare sayısı eşitse Foto-Finiş (hücre başı ort. Rarity -> O).
 *   Kimse kare alamadıysa (0-0) zafer ikinci oyuncuya (O) yazılır.
 */
export function evaluateStalemateOutcome(
  boardMode: GameBoard["boardMode"],
  cells: readonly (CellAnswer | null)[],
  rarityX: number,
  rarityO: number
): { winner: PlayerSymbol; decidedByFotoFinish: boolean; settledCells: (CellAnswer | null)[] } {
  const settledCells = cells.map((c, idx) => c ?? createLockedNeutralCell(idx));

  if (boardMode === "REVERSE_CAST") {
    const r = evaluateReverseBoardState(settledCells, rarityX, rarityO);
    const winner: PlayerSymbol = r.winner === "X" ? "X" : "O";
    return { winner, decidedByFotoFinish: false, settledCells };
  }

  let cellsX = 0;
  let cellsO = 0;
  for (const c of settledCells) {
    if (c && !c.isLockedNeutral && c.answeredBy === "X") cellsX++;
    else if (c && !c.isLockedNeutral && c.answeredBy === "O") cellsO++;
  }

  if (cellsX === 0 && cellsO === 0) {
    return { winner: "O", decidedByFotoFinish: false, settledCells };
  }
  if (cellsX > cellsO) return { winner: "X", decidedByFotoFinish: false, settledCells };
  if (cellsO > cellsX) return { winner: "O", decidedByFotoFinish: false, settledCells };

  return {
    winner: resolveFotoFinish(rarityX, rarityO, cellsX, cellsO),
    decidedByFotoFinish: true,
    settledCells,
  };
}
