import { CellAnswer, PlayerSymbol } from "../types";

export const WINNING_LINES: readonly [number, number, number][] = [
  // Rows
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  // Columns
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  // Diagonals
  [0, 4, 8],
  [2, 4, 6],
];

export interface WinCheckResult {
  winner: PlayerSymbol | "DRAW" | "GOLDEN_REEL" | null;
  line: [number, number, number] | null;
}

export function evaluateBoardState(
  cells: readonly (CellAnswer | null)[],
  enableGoldenReel: boolean = false
): WinCheckResult {
  // 1. ANINDA GALİBİYET: 3'lü hat her şeyden önce gelir (Spec v3 Madde 80 & 199)
  for (const combo of WINNING_LINES) {
    const [a, b, c] = combo;
    const cellA = cells[a];
    const cellB = cells[b];
    const cellC = cells[c];

    if (
      cellA &&
      cellB &&
      cellC &&
      cellA.answeredBy !== "NEUTRAL" &&
      !cellA.isLockedNeutral &&
      cellA.answeredBy === cellB.answeredBy &&
      cellB.answeredBy === cellC.answeredBy
    ) {
      return { winner: cellA.answeredBy as PlayerSymbol, line: combo };
    }
  }

  // 2. 9 Hücre de sonuçlandı mı? (Kazanılmış veya sahipsiz kilitli)
  const isFull = cells.every(cell => cell !== null);
  if (isFull) {
    if (enableGoldenReel) {
      return { winner: "GOLDEN_REEL", line: null };
    }
    return { winner: "DRAW", line: null };
  }

  return { winner: null, line: null };
}

/**
 * ALTIN MAKARA (SUDDEN DEATH) FOTO-FİNİŞ KARARI:
 * 12 saniyelik tek soruda iki taraf da bilemezse, maç boyunca
 * toplanan toplam Rarity puanları kıyaslanır. Beraberlik oranı %0'dır.
 */
export function resolveFotoFinish(
  scoreRarityX: number,
  scoreRarityO: number,
  cellsX?: number,
  cellsO?: number
): PlayerSymbol {
  // Hücre sayıları verildiyse HÜCRE BAŞINA ortalama kıyaslanır: X 5, O 4 hücre doldurduğu için
  // toplam puan yapısal olarak X'i öne geçirir (ölçüm: foto-finişte X ~%90).
  if (cellsX !== undefined && cellsO !== undefined) {
    // Sıfır kare "bilinmiyor" değil, bir sayıdır: biri hiç kare alamadıysa diğeri kazanır.
    // İkisi de 0 ise (tahta tamamen kilitlendi, oyuncu boşta kaldı) oyuncuya zafer VERİLMEZ.
    if (cellsX === 0 && cellsO === 0) return "O";
    if (cellsX === 0) return "O";
    if (cellsO === 0) return "X";
    const avgX = scoreRarityX / cellsX;
    const avgO = scoreRarityO / cellsO;
    if (avgX > avgO) return "X";
    if (avgO > avgX) return "O";
    // Tam eşitlikte ikinci oyuncu kazanır: ilk hamle avantajını dengeler
    return "O";
  }
  if (scoreRarityX > scoreRarityO) return "X";
  if (scoreRarityO > scoreRarityX) return "O";
  // Hücre sayısı bilinmiyorsa (eski çağrı): ilk hamle sahibi (X) kazanır
  return "X";
}

/**
 * SAHİPSİZ HÜCRE EMNİYETİ (DEADLOCK PREVENTION):
 * İki oyuncu da bir hücrede 1'er kez yanlış yaptığında (veya süresini tükettiğinde)
 * o hücre kilitlenir ve LOCKED_NEUTRAL olarak sahipsiz kalır.
 */
export function isCellDeadlocked(
  attemptsForCell: { X?: boolean; O?: boolean } | undefined
): boolean {
  if (!attemptsForCell) return false;
  return Boolean(attemptsForCell.X && attemptsForCell.O);
}

export function createLockedNeutralCell(cellIndex: number): CellAnswer {
  return {
    movie: {
      id: `neutral_locked_${cellIndex}`,
      title: "Sahipsiz Hücre",
      year: 0,
      director: "Kilitli",
      cast: [],
      genres: [],
      hasOscar: false,
    },
    answeredBy: "NEUTRAL",
    isLockedNeutral: true,
    timestamp: Date.now(),
    pointsEarned: 0,
    rarityScore: 0,
  };
}

/**
 * TERS KADRAJ (ORTAK OYUNCU) KAZANMA KOŞULU:
 * 3'lü hat aranmaz. 9 hücre sonuçlandığında en çok hücreyi kazanan kazanır.
 * Eşitlikte toplam Rarity puanı karşılaştırılır.
 */
export function evaluateReverseBoardState(
  cells: readonly (CellAnswer | null)[],
  totalRarityX: number = 0,
  totalRarityO: number = 0
): WinCheckResult {
  const isFull = cells.every(cell => cell !== null);
  if (!isFull) {
    return { winner: null, line: null };
  }

  let countX = 0;
  let countO = 0;

  for (const c of cells) {
    if (c?.answeredBy === "X") countX++;
    if (c?.answeredBy === "O") countO++;
  }

  // Kimse kare alamadıysa (tahta tamamen kilitlendi, oyuncu boşta kaldı) oyuncuya zafer verilmez.
  if (countX === 0 && countO === 0) return { winner: "O", line: null };

  if (countX > countO) return { winner: "X", line: null };
  if (countO > countX) return { winner: "O", line: null };

  if (totalRarityX > totalRarityO) return { winner: "X", line: null };
  if (totalRarityO > totalRarityX) return { winner: "O", line: null };

  // Kare ve puan eşit: toplam doğru cevap süresi KISA olan kazanır (spec).
  // Süre yalnızca İKİ tarafın da bütün cevaplarında geçerli süre verisi varsa karşılaştırılır (eski/eksik kayıt 0 sn sayılmaz).
  let timeX = 0;
  let timeO = 0;
  let timesValid = true;
  for (const c of cells) {
    if (c?.answeredBy !== "X" && c?.answeredBy !== "O") continue;
    const t = c.answerSeconds;
    if (typeof t !== "number" || !Number.isFinite(t) || t < 0) { timesValid = false; break; }
    if (c.answeredBy === "X") timeX += t; else timeO += t;
  }
  if (timesValid) {
    if (timeX < timeO) return { winner: "X", line: null };
    if (timeO < timeX) return { winner: "O", line: null };
  }

  // Beraberlik oranı %0: tam eşitlikte ikinci oyuncu (O) kazanır. İlk oynayanın yapısal avantajını dengeler
  // (ölçüm: eşit beceride ilk oynayan Ters Kadraj'ın ~%65'ini kazanıyor; bkz. docs/product/RULE_DECISIONS.md).
  return { winner: "O", line: null };
}
