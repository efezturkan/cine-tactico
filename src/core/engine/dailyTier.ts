import type { CellAnswer } from "../types";

/**
 * GÜNLÜK KADRAJ KADEMELERİ (kelime oyunu mantığı: kaç kareyi doldurdun?).
 * Wordle benzeri oyunlar cezalandırmaz, derecelendirir.
 */
export type DailyTier = "PERFECT" | "LEAD" | "WIN" | "HALF" | "NONE";

/** Kademeye girmek için gereken en az kare (9 üzerinden). "WIN" = çoğunluk. */
export const DAILY_TIER_MIN: Record<Exclude<DailyTier, "NONE">, number> = {
  PERFECT: 9,
  LEAD: 7,
  WIN: 5,
  HALF: 3,
};

/** Oyuncunun (X) gerçekten kazandığı kare sayısı; kilitli (sahipsiz) kareler sayılmaz. */
export function countDailyFrames(cells: readonly (CellAnswer | null)[]): number {
  return cells.filter(c => c && !c.isLockedNeutral && c.answeredBy === "X").length;
}

export function dailyTierFor(frames: number): DailyTier {
  if (frames >= DAILY_TIER_MIN.PERFECT) return "PERFECT";
  if (frames >= DAILY_TIER_MIN.LEAD) return "LEAD";
  if (frames >= DAILY_TIER_MIN.WIN) return "WIN";
  if (frames >= DAILY_TIER_MIN.HALF) return "HALF";
  return "NONE";
}

/** Çoğunluğu (5/9+) alan "Sahne senin" der; gerisi "Bu çekim olmadı". */
export function isDailyWin(frames: number): boolean {
  return frames >= DAILY_TIER_MIN.WIN;
}

/**
 * Kademeye göre geri bildirim paketi (game-feel: küçük/orta/büyük kademe, orantılı).
 * Tek yerde durur; kanıt testi ve hook aynı tabloyu kullanır. Yanıp sönme yok (WCAG 2.3.1).
 * `sound`: "victory" fanfar, "select" nötr tık, "error" yumuşak olmayan düşüş sesi.
 */
export interface DailyFeedback {
  sound: "victory" | "select" | "error";
  haptic: "success" | "medium" | "error";
}

export const DAILY_FEEDBACK: Record<DailyTier, DailyFeedback> = {
  PERFECT: { sound: "victory", haptic: "success" },
  LEAD: { sound: "victory", haptic: "success" },
  WIN: { sound: "victory", haptic: "success" },
  HALF: { sound: "select", haptic: "medium" },
  NONE: { sound: "error", haptic: "error" },
};

function utcDayNumber(dateKey: string): number {
  return Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000);
}

/**
 * Günlük seri: art arda kaç UTC günü Günlük'ü bitirdin (kademe fark etmez, ceza yok).
 * Aynı gün ikinci kez sayılmaz; cihaz saati geri alınırsa seri değişmez; bir gün atlanırsa 1'e döner.
 */
export function nextDailyStreak(prevStreak: number, lastDateKey: string | undefined, todayKey: string): number {
  const prev = Number.isFinite(prevStreak) && prevStreak > 0 ? Math.floor(prevStreak) : 0;
  if (!lastDateKey) return 1;
  const last = utcDayNumber(lastDateKey);
  const today = utcDayNumber(todayKey);
  if (!Number.isFinite(last) || !Number.isFinite(today)) return Math.max(prev, 1);
  if (today <= last) return Math.max(prev, 1);
  return today - last === 1 ? prev + 1 : 1;
}

/**
 * Günlük yarıda bırakılırsa (terk, uygulama kapanması) sonuç: kayıtlı kareler sayılır, açık kareler senin değildir.
 */
export function finishDailyEarly(cells: readonly (CellAnswer | null)[]): { winner: "X" | "O"; frames: number; tier: DailyTier } {
  const frames = countDailyFrames(cells);
  return { winner: isDailyWin(frames) ? "X" : "O", frames, tier: dailyTierFor(frames) };
}

/** Bugünün UTC tarih anahtarı (YYYY-MM-DD). Seri hesabı yerel saate değil UTC'ye bağlıdır. */
export function utcTodayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Ekranda gösterilen seri (tek kaynak): son seri günü bugün ya da dün ise seri canlıdır, daha eskiyse sönmüştür (0).
 * Tarihsiz eski kayıtta sayı aynen korunur. Kayıtlı sayı bozuksa (NaN, negatif, kesirli) 0 ya da tabana indirilir. Gelecek tarih (saat geri alma) seriyi korur.
 */
export function liveDailyStreak(streak: number, lastDateKey: string | undefined | null, todayKey: string): number {
  const n = Number.isFinite(streak) && streak > 0 ? Math.floor(streak) : 0;
  if (n === 0) return 0;
  if (!lastDateKey) return n; // eski kayıt: tarih yok, canlılık bilinemez, sayı korunur
  const last = utcDayNumber(lastDateKey);
  const today = utcDayNumber(todayKey);
  if (!Number.isFinite(last) || !Number.isFinite(today)) return n;
  return today - last <= 1 ? n : 0;
}

/** Yerel ve sunucu serisinden ekrana tek sayı: ikisinden büyük olan canlı seri. Her ekran bunu kullanır. */
export function resolveDailyStreak(
  local: { streak: number; lastDateKey?: string | null },
  server: { streak: number; lastDateKey?: string | null } | null,
  todayKey: string,
): number {
  const a = liveDailyStreak(local.streak, local.lastDateKey, todayKey);
  const b = server ? liveDailyStreak(server.streak, server.lastDateKey, todayKey) : 0;
  return Math.max(a, b);
}
