import type { UserProfile } from "@/types/profile";

/**
 * Yerel profil kaydı (save-systems: sürüm damgası, savunmacı yükleme, doğrulama).
 * Bozuk, eksik ya da elle değiştirilmiş kayıt oyunu çökertmez ve ekranda NaN göstermez:
 * yalnızca bilinen alanlar, doğru türde ve makul aralıkta alınır; gerisi varsayılanda kalır.
 */
export const PROFILE_SCHEMA_VERSION = 2;

const NUMBER_KEYS = [
  "rankLevel", "totalMatches", "wins", "losses", "draws", "highestCombo", "dailyStreak", "bestStreak", "reelsBalance", "diamondsBalance",
] as const;
const STRING_KEYS = ["avatarId", "rankTitle", "favoriteGenre", "favoriteDirector", "favoriteMode", "letterboxdUsername"] as const;
const MAX_NUMBER = 1_000_000_000;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function sanitizeStoredProfile(raw: unknown): Partial<UserProfile> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, unknown> = {};

  for (const k of NUMBER_KEYS) {
    const v = raw[k];
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) out[k] = Math.min(MAX_NUMBER, Math.floor(v));
  }
  for (const k of STRING_KEYS) {
    const v = raw[k];
    if (typeof v === "string" && v.length > 0 && v.length <= 60) out[k] = v;
  }
  if (typeof raw.username === "string") {
    const name = raw.username.trim().slice(0, 24);
    if (name) out.username = name;
  }
  if (typeof raw.lastStreakDateUtc === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastStreakDateUtc)) {
    out.lastStreakDateUtc = raw.lastStreakDateUtc;
  }
  for (const k of ["streakProtected", "isPro"] as const) {
    if (typeof raw[k] === "boolean") out[k] = raw[k];
  }
  if (Array.isArray(raw.lastFiveMatches)) {
    out.lastFiveMatches = raw.lastFiveMatches.filter(x => x === "W" || x === "L" || x === "D").slice(-5);
  }
  if (Array.isArray(raw.unlockedAvatars)) {
    out.unlockedAvatars = raw.unlockedAvatars.filter((x): x is string => typeof x === "string" && x.length <= 60).slice(0, 100);
  }
  if (Array.isArray(raw.matchHistory)) {
    out.matchHistory = raw.matchHistory.filter(isPlainObject).slice(0, 20);
  }
  if (isPlainObject(raw.powerups)) out.powerups = raw.powerups;
  if (isPlainObject(raw.tasteDna)) out.tasteDna = raw.tasteDna;
  return out as Partial<UserProfile>;
}

/**
 * Eski sürüm kayıtlarını adım adım yeniye taşır. v1 -> v2 (bestStreak) uygulanmıştır.
 * Sonraki şema değişikliğinde `PROFILE_MIGRATIONS[2]` eklenir ve `PROFILE_SCHEMA_VERSION` artırılır.
 * Adım yoksa kayıt olduğu gibi kalır (sanitize varsayılanları doldurur).
 */
export const PROFILE_MIGRATIONS: Record<number, (data: Record<string, unknown>) => Record<string, unknown>> = {
  // v1 -> v2: en uzun seri alanı eklendi; mevcut seri en az o kadar uzun sayılır.
  1: (d) => ({ ...d, bestStreak: typeof d.dailyStreak === "number" && d.dailyStreak > 0 ? d.dailyStreak : 0 }),
};

export function applyProfileMigrations(
  data: Record<string, unknown>,
  migrations: Record<number, (d: Record<string, unknown>) => Record<string, unknown>> = PROFILE_MIGRATIONS,
  target: number = PROFILE_SCHEMA_VERSION
): Record<string, unknown> {
  let version = typeof data.schemaVersion === "number" ? data.schemaVersion : 1;
  let out: Record<string, unknown> = { ...data };
  while (version < target) {
    const step = migrations[version];
    if (!step) break;
    out = step(out);
    version += 1;
    out.schemaVersion = version;
  }
  return out;
}

/** Diske yazılacak biçim: sürüm damgalı */
export function serializeProfile(profile: UserProfile): string {
  return JSON.stringify({ ...profile, schemaVersion: PROFILE_SCHEMA_VERSION });
}

/** Diskteki kayıt bu sürümden yeniyse true: bu durumda üzerine yazılmamalı (eski sürüme dönülmüş olabilir) */
export function isNewerSchema(text: string | null): boolean {
  if (!text) return false;
  try {
    const parsed = JSON.parse(text) as unknown;
    return isPlainObject(parsed) && typeof parsed.schemaVersion === "number" && parsed.schemaVersion > PROFILE_SCHEMA_VERSION;
  } catch {
    return false;
  }
}

/** Okuma: JSON bozuksa ya da daha yeni sürümse boş döner (varsayılanlar kullanılır) */
export function parseStoredProfile(text: string | null): Partial<UserProfile> {
  if (!text) return {};
  try {
    const parsed = JSON.parse(text) as unknown;
    if (isPlainObject(parsed) && typeof parsed.schemaVersion === "number" && parsed.schemaVersion > PROFILE_SCHEMA_VERSION) return {};
    return sanitizeStoredProfile(isPlainObject(parsed) ? applyProfileMigrations(parsed) : parsed);
  } catch {
    return {};
  }
}
