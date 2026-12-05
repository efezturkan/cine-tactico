/**
 * Global ASCII @handle doğrulaması, ayrılmış kelime/hakaret süzgeci,
 * küratörlü sinema adı üreteci ve değişmeyen public_code üreteci.
 * Saf TypeScript (DOM/window/DB bağımsız).
 */

export const HANDLE_MIN_LEN = 3;
export const HANDLE_MAX_LEN = 18;
export const HANDLE_COOLDOWN_MS = 7 * 86_400_000;
export const HANDLE_RE = /^(?!.*\.\.)(?!\.)(?!.*\.$)[A-Za-z0-9_.]{3,18}$/;

export type HandleRejectCode = "length" | "chars" | "dots" | "reserved" | "profanity";

export type HandleValidationResult =
  | { ok: true; handle: string; canonical: string }
  | { ok: false; code: HandleRejectCode };

const RESERVED_HANDLES = new Set([
  "admin",
  "administrator",
  "crosscut",
  "crosscutgame",
  "mod",
  "moderator",
  "support",
  "help",
  "system",
  "official",
  "staff",
  "root",
  "api",
  "null",
  "undefined",
  "deleted",
  "guest",
  "bot",
  "sinefilbot",
  "profile",
  "room",
  "rooms",
  "daily",
  "archive",
  "stats",
  "privacy",
  "security",
  "owner",
  "developer",
]);

const PROFANITY_SUBSTRING_TERMS = [
  "fuck",
  "shit",
  "bitch",
  "cunt",
  "dick",
  "cock",
  "pussy",
  "asshole",
  "bastard",
  "slut",
  "whore",
  "nigger",
  "nigga",
  "faggot",
  "retard",
  "nazi",
  "hitler",
  "porn",
  "amk",
  "orospu",
  "piclik",
  "picsin",
  "siktir",
  "sikim",
  "yarrak",
  "yarak",
  "gotveren",
  "kahpe",
  "kaltak",
  "ibne",
  "pezevenk",
  "pust",
];

// Kısa/belirsiz terimler yalnızca ayrı kelime token'ı olarak yakalanır ("Picture", "EpicFilm", "Aquaman" engellenmez).
const PROFANITY_TOKEN_TERMS = new Set(["pic", "aq"]);

function foldAscii(text: string): string {
  return text
    .toLowerCase()
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/[ıİ]/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u");
}

/** Handle ve oda başlıklarında ortak küfür/hakaret süzgeci (tek kaynak). */
export function containsProfanity(raw: string): boolean {
  const canonical = foldAscii(raw);
  const stripped = canonical.replace(/[^a-z0-9]/g, "");
  const tokens = canonical.split(/[^a-z0-9]+/).filter(Boolean);
  return (
    PROFANITY_SUBSTRING_TERMS.some((term) => canonical.includes(term) || stripped.includes(term)) ||
    PROFANITY_TOKEN_TERMS.has(canonical) ||
    PROFANITY_TOKEN_TERMS.has(stripped) ||
    tokens.some((tok) => PROFANITY_TOKEN_TERMS.has(tok))
  );
}

/**
 * ASCII @handle doğrulama: yalnızca a-z, A-Z, 0-9, _ ve . kabul edilir.
 * Mixed-script, Türkçe harf, Kiril ve homoglyph girişleri reddedilir.
 */
export function validateHandle(raw: unknown): HandleValidationResult {
  if (typeof raw !== "string") return { ok: false, code: "length" };
  const handle = raw.trim().replace(/^@+/, "");
  if (handle.length < HANDLE_MIN_LEN || handle.length > HANDLE_MAX_LEN) {
    return { ok: false, code: "length" };
  }
  if (/[^A-Za-z0-9_.]/.test(handle)) {
    return { ok: false, code: "chars" };
  }
  if (!HANDLE_RE.test(handle)) {
    return { ok: false, code: "dots" };
  }
  const canonical = handle.toLowerCase();
  const stripped = canonical.replace(/[._]/g, "");
  if (
    RESERVED_HANDLES.has(canonical) ||
    RESERVED_HANDLES.has(stripped) ||
    canonical.startsWith("deleted_") ||
    canonical.startsWith("crosscut_")
  ) {
    return { ok: false, code: "reserved" };
  }
  if (containsProfanity(canonical)) {
    return { ok: false, code: "profanity" };
  }
  return { ok: true, handle, canonical };
}

const PREFIXES = [
  "Frame",
  "Reel",
  "Lens",
  "Cut",
  "Noir",
  "Slate",
  "Matinee",
  "Focus",
  "Dolly",
  "Cinema",
  "Montage",
  "Cameo",
  "Studio",
  "Script",
  "Track",
  "Scene",
  "Gala",
  "Clapper",
  "Prism",
  "Silver",
];

const SUFFIXES = [
  "Nomad",
  "Scout",
  "Craft",
  "Keeper",
  "Pilot",
  "Fox",
  "Owl",
  "Drift",
  "Sage",
  "Critic",
  "Spark",
  "Echo",
  "Pulse",
  "Loom",
  "Vanguard",
  "Voyager",
];

/**
 * Küratörlü, sinema temalı ASCII isim üretir (ilk denemede sayısal ek yok;
 * yalnızca çakışma durumunda kısa 2-3 haneli sonek eklenir).
 */
export function generateCuratedHandle(rnd: () => number = Math.random, attempt = 0): string {
  const pre = PREFIXES[Math.floor(rnd() * PREFIXES.length) % PREFIXES.length];
  const suf = SUFFIXES[Math.floor(rnd() * SUFFIXES.length) % SUFFIXES.length];
  const base = `${pre}${suf}`.slice(0, HANDLE_MAX_LEN);
  if (attempt <= 0) return base;
  const num = Math.floor(10 + rnd() * 989); // 10..998
  const tag = String(num);
  return `${base.slice(0, HANDLE_MAX_LEN - tag.length)}${tag}`;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Değişmeyen teknik oyuncu kodu: CC-XXXXXX (0/O/1/I hariç).
 */
export function generatePublicCode(rnd: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(rnd() * CODE_ALPHABET.length) % CODE_ALPHABET.length];
  }
  return `CC-${code}`;
}
