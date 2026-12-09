/**
 * Web istatistik ve arşiv hesapları (saf, depolamadan bağımsız). Veri: günlük sonuçlar + profil.
 * Yalnızca tarayıcı depolaması; sunucuya gitmez.
 */
import { profileStreak } from "@/features/profile/streak";
import type { CellAnswer } from "@/core";
import type { UserProfile } from "@/types/profile";
import type { StoredDailyResult } from "@/utils/dailyResult";
import { computeCultScore } from "./cultScore";
import { currentEdition, editionToDateKey } from "@/lib/webRoutes";

export type ArchiveStatus = "completed" | "partial" | "unplayed";

export interface ArchiveDay {
  edition: number;
  dateKey: string;
  status: ArchiveStatus;
  /** Yalnızca completed: oyuncu kazandı mı. */
  won?: boolean;
  /** Yalnızca completed: o günün Cult Skoru. */
  cult?: number;
  /** Yalnızca completed: 3x3 iz (X = oyuncu, O = rakip/bot, N = kilitli, . = boş). */
  trace?: string;
}

export function traceOf(cells: readonly (CellAnswer | null)[]): string {
  let out = "";
  for (let i = 0; i < 9; i++) {
    const c = cells[i];
    out += !c ? "." : c.isLockedNeutral || c.answeredBy === "NEUTRAL" ? "N" : c.answeredBy === "X" ? "X" : "O";
  }
  return out;
}

/** Bugünden geriye `count` gün (bugün dahil), en yeni başta. Lansmandan önceki numara üretilmez. */
export function buildArchive(
  results: readonly StoredDailyResult[],
  progressDateKey: string | null,
  now: Date = new Date(),
  count = 60
): ArchiveDay[] {
  const byKey = new Map(results.map((r) => [r.dateKey, r]));
  const today = currentEdition(now);
  const out: ArchiveDay[] = [];
  for (let n = today; n >= 1 && out.length < count; n--) {
    const dateKey = editionToDateKey(n);
    const r = byKey.get(dateKey);
    if (r) {
      const cult = computeCultScore(r.cells);
      out.push({ edition: n, dateKey, status: "completed", won: r.winner === "X", trace: traceOf(r.cells), cult: cult.owned > 0 ? cult.score : undefined });
    } else if (progressDateKey === dateKey) {
      out.push({ edition: n, dateKey, status: "partial" });
    } else {
      out.push({ edition: n, dateKey, status: "unplayed" });
    }
  }
  return out;
}

const DAY_MS = 86_400_000;
const dayNum = (key: string) => Math.floor(Date.parse(`${key}T00:00:00Z`) / DAY_MS);

/** Ardışık günlerde kazanılan en uzun seri (kayıtlı günlerden). */
export function longestWinStreak(results: readonly StoredDailyResult[]): number {
  const wins = Array.from(
    new Set(results.filter((r) => r.winner === "X").map((r) => dayNum(r.dateKey)))
  ).sort((a, b) => a - b);
  let best = 0, run = 0, prev = -Infinity;
  for (const d of wins) {
    run = d === prev + 1 ? run + 1 : 1;
    if (run > best) best = run;
    prev = d;
  }
  return best;
}

export interface WebStats {
  matches: number;
  wins: number;
  winRate: number | null; // 0-100, maç yoksa null
  dailyPlayed: number;
  /** Lansmandan bu yana (en fazla saklama penceresi içinde) tamamlanan günlerin oranı, 0-100. */
  completionRate: number | null;
  currentStreak: number;
  longestStreak: number;
  avgCult: number | null;
  modes: { mode: "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "DAILY_SOLO"; count: number }[];
}

export function computeWebStats(profile: UserProfile, results: readonly StoredDailyResult[], now: Date = new Date(), windowDays = 60): WebStats {
  const matches = profile.totalMatches || 0;
  const wins = profile.wins || 0;
  const cults = results.map((r) => computeCultScore(r.cells)).filter((c) => c.owned > 0).map((c) => c.score);
  const window = Math.min(windowDays, currentEdition(now));
  const lowest = currentEdition(now) - window + 1;
  const inWindow = results.filter((r) => {
    const n = dayNum(r.dateKey) - dayNum(editionToDateKey(1)) + 1;
    return n >= lowest;
  }).length;
  const counts = { CLASSIC: 0, REVERSE_CAST: 0, CINE_CONCEPT: 0, DAILY_SOLO: 0 };
  for (const m of profile.matchHistory ?? []) if (m.mode in counts) counts[m.mode]++;
  counts.DAILY_SOLO = Math.max(counts.DAILY_SOLO, results.length);
  return {
    matches,
    wins,
    winRate: matches > 0 ? Math.round((100 * wins) / matches) : null,
    dailyPlayed: results.length,
    completionRate: window > 0 && results.length > 0 ? Math.min(100, Math.round((100 * inWindow) / window)) : null,
    currentStreak: profileStreak(profile, now),
    longestStreak: Math.max(longestWinStreak(results), profileStreak(profile, now)),
    avgCult: cults.length ? Math.round(cults.reduce((a, b) => a + b, 0) / cults.length) : null,
    modes: (Object.keys(counts) as (keyof typeof counts)[]).map((mode) => ({ mode, count: counts[mode] })),
  };
}

/** Günlük sonuçlarda oyuncunun aldığı kare sayısı dağılımı: dizin 0-9, değer gün sayısı. */
export function dailyOwnedDistribution(results: readonly StoredDailyResult[]): number[] {
  const out = Array<number>(10).fill(0);
  for (const r of results) {
    const owned = Math.max(0, Math.min(9, computeCultScore(r.cells).owned));
    out[owned]++;
  }
  return out;
}
