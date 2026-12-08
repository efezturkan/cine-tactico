import type { UserProfile } from "@/types/profile";

/**
 * Yerel profil kaydı (save-systems: sürüm damgası, savunmacı yükleme, doğrulama).
 * Bozuk, eksik ya da elle değiştirilmiş kayıt oyunu çökertmez ve ekranda NaN göstermez:
 * yalnızca bilinen alanlar, doğru türde ve makul aralıkta alınır; gerisi varsayılanda kalır.
 */
export const PROFILE_SCHEMA_VERSION = 2;

const TAG_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const PLAYER_TAG_RE = /^CC-[A-Z0-9]{6}$/;

/** Kalıcı, silinemeyen oyuncu etiketi üretir (ör. CC-7F4K2M). */
export function generatePlayerTag(rand: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    const idx = Math.min(TAG_ALPHABET.length - 1, Math.floor(Math.max(0, rand()) * TAG_ALPHABET.length));
    code += TAG_ALPHABET[idx];
  }
  return `CC-${code}`;
}

/**
 * Sunucu kimliğini yerel profile işler. Oyuncunun tek bir kodu olur: sunucu `publicCode`
 * geçerli biçimdeyse yerel `playerTag`'in yerine geçer (üstte ve hesap kartında iki kod görünmez).
 */
export function mergeIdentityIntoProfile<
  P extends { username: string; playerTag?: string; avatarId?: string; favoriteDirector?: string; dailyStreak: number },
>(
  prev: P,
  id: { publicCode: string; handle: string; avatarId: string; favoriteDirector: string | null; dailyStreak: number },
): P {
  return {
    ...prev,
    username: id.handle,
    ...(PLAYER_TAG_RE.test(id.publicCode) ? { playerTag: id.publicCode } : {}),
    avatarId: id.avatarId || prev.avatarId,
    ...(id.favoriteDirector ? { favoriteDirector: id.favoriteDirector } : {}),
    dailyStreak: Math.max(prev.dailyStreak, id.dailyStreak || 0),
  };
}

/** v1 varsayılan `"Sinefil #3095"` / `"Cinephile #4821"` adından `#XXXX` ekini ayırır; özel adları korur. */
export function splitLegacyUsername(raw: string): { guestName: string; hadSuffix: boolean } {
  const trimmed = raw.trim();
  const m = /^(.*?)\s+#\d{4}$/.exec(trimmed);
  if (m && m[1].trim()) {
    return { guestName: m[1].trim().slice(0, 24), hadSuffix: true };
  }
  return { guestName: trimmed.slice(0, 24), hadSuffix: false };
}

const NUMBER_KEYS = [
  "rankLevel", "totalMatches", "wins", "losses", "draws", "highestCombo", "dailyStreak",
] as const;
const STRING_KEYS = ["avatarId", "rankTitle", "favoriteGenre", "favoriteDirector", "favoriteMode"] as const;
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
  if (typeof raw.guestName === "string") {
    const gn = raw.guestName.trim().slice(0, 24);
    if (gn) out.guestName = gn;
  }
  if (typeof raw.playerTag === "string" && PLAYER_TAG_RE.test(raw.playerTag.trim().toUpperCase())) {
    out.playerTag = raw.playerTag.trim().toUpperCase();
  }
  if (typeof raw.lastStreakDateUtc === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastStreakDateUtc)) {
    out.lastStreakDateUtc = raw.lastStreakDateUtc;
  }
  if (Array.isArray(raw.lastFiveMatches)) {
    out.lastFiveMatches = raw.lastFiveMatches.filter(x => x === "W" || x === "L" || x === "D").slice(-5);
  }
  if (Array.isArray(raw.matchHistory)) {
    out.matchHistory = raw.matchHistory
      .filter((m): m is Record<string, unknown> =>
        isPlainObject(m) && typeof m.id === "string" && isPlainObject(m.board) && typeof (m.board as Record<string, unknown>).title === "string")
      .slice(0, 20) as unknown as UserProfile["matchHistory"];
  }
  if (isPlainObject(raw.tasteDna)) out.tasteDna = raw.tasteDna;
  return out as Partial<UserProfile>;
}

/**
 * Eski sürüm kayıtlarını adım adım yeniye taşır:
 * - v1 -> v2: görünen ad (`guestName`) ve silinemez kalıcı etiket (`playerTag`: `CC-XXXXXX`) ayrılır.
 */
export const PROFILE_MIGRATIONS: Record<number, (data: Record<string, unknown>) => Record<string, unknown>> = {
  1: (data) => {
    const rawUser = typeof data.username === "string" ? data.username : "";
    const rawGuest = typeof data.guestName === "string" ? data.guestName.trim() : "";
    const { guestName: splitName } = splitLegacyUsername(rawUser);
    const nextGuestName = (rawGuest || splitName || "Sinefil").slice(0, 24);
    const existingTag =
      typeof data.playerTag === "string" && PLAYER_TAG_RE.test(data.playerTag.trim().toUpperCase())
        ? data.playerTag.trim().toUpperCase()
        : generatePlayerTag();
    return {
      ...data,
      guestName: nextGuestName,
      username: nextGuestName,
      playerTag: existingTag,
    };
  },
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
