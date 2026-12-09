import { resolveDailyStreak, utcTodayKey } from "@/core/engine/dailyTier";
import type { UserProfile } from "@/types/profile";

/**
 * Tüm ekranların (üst çubuk, profil, istatistik, kilometre taşları, paylaşım kartı, hesap kartı) gösterdiği tek seri sayısı.
 * Yerel profil sunucu serisiyle `mergeIdentityIntoProfile` içinde birleşir; burada yalnız canlılık (bugün/dün) uygulanır.
 */
export function profileStreak(profile: Pick<UserProfile, "dailyStreak" | "lastStreakDateUtc">, now: Date = new Date()): number {
  return resolveDailyStreak({ streak: profile.dailyStreak, lastDateKey: profile.lastStreakDateUtc }, null, utcTodayKey(now));
}
