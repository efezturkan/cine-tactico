import type { UserProfile } from "@/types/profile";
import { countDailyFrames, nextDailyStreak } from "@/core/engine/dailyTier";
import type { CellAnswer } from "@/core/types";

/**
 * Biten (ya da yarıda bırakılan) günlük sonucunun profile etkisi: tek yerde.
 * Maç sayısı, galibiyet/mağlubiyet ve art arda gün serisi.
 * En az 1 doğru kare alınmadıysa (ör. 0/9 terk) günlük seri ilerlemez.
 */
export function applyDailyResultToProfile(
  prev: UserProfile,
  winner: "X" | "O",
  cells: readonly (CellAnswer | null)[],
  dateKey: string
): UserProfile {
  const frames = countDailyFrames(cells);
  const earnedStreak = frames >= 1;
  return {
    ...prev,
    totalMatches: prev.totalMatches + 1,
    wins: winner === "X" ? prev.wins + 1 : prev.wins,
    losses: winner === "O" ? prev.losses + 1 : prev.losses,
    dailyStreak: earnedStreak ? nextDailyStreak(prev.dailyStreak, prev.lastStreakDateUtc, dateKey) : prev.dailyStreak,
    lastStreakDateUtc: earnedStreak ? dateKey : prev.lastStreakDateUtc,
  };
}
