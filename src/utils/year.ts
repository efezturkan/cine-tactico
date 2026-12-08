import type { MatchRecord } from "@/types/profile";
import { computeMastery } from "./mastery";

/** Yıl özeti için en az bu kadar maç gerekir; azıyla özet anlamsız olur ve gösterilmez. */
export const YEAR_MIN_MATCHES = 5;

export interface YearSummary {
  year: number;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  /** 0..100, tam sayı */
  winRate: number;
  /** Takvim sırasıyla en uzun üst üste galibiyet */
  bestStreak: number;
  /** Ay başına maç (0 = Ocak) */
  perMonth: number[];
  busiestMonth: number;
  favoriteMode: MatchRecord["mode"];
  /** Doğru cevap ortalaması (sn); yeterli veri yoksa null */
  avgSeconds: number | null;
}

/**
 * Sinefil Yılı: yalnız yerel maç geçmişinden, çevrimdışı. Film adı ve rakip adı içermez.
 * Yeterli maç yoksa null (ekranda hiçbir şey çizilmez).
 */
export function computeYearSummary(history: readonly MatchRecord[] | undefined, year: number): YearSummary | null {
  const inYear = (history ?? []).filter((m) => new Date(m.timestamp).getFullYear() === year);
  if (inYear.length < YEAR_MIN_MATCHES) return null;
  const chrono = [...inYear].sort((a, b) => a.timestamp - b.timestamp);
  const wins = chrono.filter((m) => m.outcome === "VICTORY").length;
  const draws = chrono.filter((m) => m.outcome === "DRAW").length;
  let best = 0;
  let run = 0;
  for (const m of chrono) {
    run = m.outcome === "VICTORY" ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const perMonth = Array<number>(12).fill(0);
  const modes = new Map<MatchRecord["mode"], number>();
  for (const m of chrono) {
    perMonth[new Date(m.timestamp).getMonth()]++;
    modes.set(m.mode, (modes.get(m.mode) ?? 0) + 1);
  }
  const busiestMonth = perMonth.indexOf(Math.max(...perMonth));
  const favoriteMode = Array.from(modes.entries()).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  const mastery = computeMastery([...inYear].sort((a, b) => b.timestamp - a.timestamp));
  return {
    year,
    matches: chrono.length,
    wins,
    draws,
    losses: chrono.length - wins - draws,
    winRate: Math.round((wins / chrono.length) * 100),
    bestStreak: best,
    perMonth,
    busiestMonth,
    favoriteMode,
    avgSeconds: mastery ? mastery.avgSeconds : null,
  };
}

export const MONTHS_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MODE_TR: Record<MatchRecord["mode"], string> = { CLASSIC: "Klasik", REVERSE_CAST: "Ters Kadraj", CINE_CONCEPT: "Sinefil Konsept", DAILY_SOLO: "Günün Kadrajı" };
export const MODE_EN: Record<MatchRecord["mode"], string> = { CLASSIC: "Classic", REVERSE_CAST: "Reverse Frame", CINE_CONCEPT: "Cine Concept", DAILY_SOLO: "Daily Reel" };
