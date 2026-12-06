/**
 * HttpOnly imzalı oturum çerezi (cc_sid), UUIDv7 ve SHA-256 yardımcıları.
 * Yalnızca sunucu tarafında kullanılır. Upstash Redis komutu harcamaz.
 */

export const COOKIE_NAME = "cc_sid";
export const SESSION_TTL_S = 31_536_000; // 365 gün
export const REFRESH_THRESHOLD_S = 30 * 86_400; // <30 gün kaldıysa sessiz yenile

export interface SessionPayload {
  pid: string;
  tv: number;
  iat: number; // saniye
  exp: number; // saniye
}

const te = new TextEncoder();
const td = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(str)) return null;
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  try {
    const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    te.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", te.encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** RFC 9562 zaman sıralı UUIDv7 üretir. */
export function uuidV7(nowMs: number = Date.now()): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const ts = Math.max(0, Math.floor(nowMs));
  bytes[0] = Math.floor(ts / 2 ** 40) & 0xff;
  bytes[1] = Math.floor(ts / 2 ** 32) & 0xff;
  bytes[2] = Math.floor(ts / 2 ** 24) & 0xff;
  bytes[3] = Math.floor(ts / 2 ** 16) & 0xff;
  bytes[4] = Math.floor(ts / 256) & 0xff;
  bytes[5] = ts & 0xff;
  bytes[6] = (bytes[6] & 0x0f) | 0x70; // version 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10xx
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function signSessionCookie(args: {
  pid: string;
  tv: number;
  nowMs: number;
  secret: string;
}): Promise<string> {
  const iat = Math.floor(args.nowMs / 1000);
  const exp = iat + SESSION_TTL_S;
  const payload: SessionPayload = { pid: args.pid, tv: args.tv, iat, exp };
  const body = toBase64Url(te.encode(JSON.stringify(payload)));
  const unsigned = `v1.${body}`;
  const key = await importHmacKey(args.secret);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, te.encode(unsigned)));
  return `${unsigned}.${toBase64Url(sig)}`;
}

export function parseCookieHeader(cookieHeader: string | null, name: string = COOKIE_NAME): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      const v = part.slice(idx + 1).trim();
      if (!v) return null;
      // Bozuk %-kodlu çerez URIError fırlatmasın: ham değer imza doğrulamasında "malformed" olur ve çerez temizlenir.
      try {
        return decodeURIComponent(v);
      } catch {
        return v;
      }
    }
  }
  return null;
}

export async function verifySessionToken(
  token: string | null,
  secret: string,
  nowMs: number = Date.now()
): Promise<{ valid: true; payload: SessionPayload; needsRefresh: boolean } | { valid: false; reason: "missing" | "malformed" | "signature" | "expired" }> {
  if (!token) return { valid: false, reason: "missing" };
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return { valid: false, reason: "malformed" };
  const unsigned = `${parts[0]}.${parts[1]}`;
  const sigBytes = fromBase64Url(parts[2]);
  const bodyBytes = fromBase64Url(parts[1]);
  if (!sigBytes || !bodyBytes) return { valid: false, reason: "malformed" };

  const key = await importHmacKey(secret);
  const expectedSig = new Uint8Array(await crypto.subtle.sign("HMAC", key, te.encode(unsigned)));
  if (!constantTimeEqual(sigBytes, expectedSig)) return { valid: false, reason: "signature" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(td.decode(bodyBytes));
  } catch {
    return { valid: false, reason: "malformed" };
  }
  if (!parsed || typeof parsed !== "object") return { valid: false, reason: "malformed" };
  const p = parsed as Record<string, unknown>;
  if (
    typeof p.pid !== "string" ||
    !UUID_RE.test(p.pid) ||
    typeof p.tv !== "number" ||
    !Number.isInteger(p.tv) ||
    p.tv < 1 ||
    typeof p.iat !== "number" ||
    typeof p.exp !== "number"
  ) {
    return { valid: false, reason: "malformed" };
  }
  const nowS = Math.floor(nowMs / 1000);
  if (p.exp <= nowS) return { valid: false, reason: "expired" };
  return {
    valid: true,
    payload: { pid: p.pid, tv: p.tv, iat: p.iat, exp: p.exp },
    needsRefresh: p.exp - nowS < REFRESH_THRESHOLD_S,
  };
}

export function buildSetCookie(token: string, isSecure: boolean): string {
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_S}${isSecure ? "; Secure" : ""}`;
}

export function buildClearCookie(isSecure: boolean): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isSecure ? "; Secure" : ""}`;
}

export function parseBearerHeader(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const m = authHeader.match(/^Bearer\s+([A-Za-z0-9_.-]+)$/i);
  return m ? m[1] : null;
}

export interface SwitchPayload {
  targetPid: string;
  provider: "email" | "apple" | "google";
  subjectHash: string;
  exp: number;
}

export async function signSwitchToken(args: {
  targetPid: string;
  provider: "email" | "apple" | "google";
  subjectHash: string;
  nowMs: number;
  secret: string;
}): Promise<string> {
  const payload: SwitchPayload = {
    targetPid: args.targetPid,
    provider: args.provider,
    subjectHash: args.subjectHash,
    exp: Math.floor(args.nowMs / 1000) + 300, // 5 dakika
  };
  const body = toBase64Url(te.encode(JSON.stringify(payload)));
  const unsigned = `sw1.${body}`;
  const key = await importHmacKey(args.secret);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, te.encode(unsigned)));
  return `${unsigned}.${toBase64Url(sig)}`;
}

export async function verifySwitchToken(
  token: unknown,
  secret: string,
  nowMs: number = Date.now()
): Promise<SwitchPayload | null> {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "sw1") return null;
  const unsigned = `${parts[0]}.${parts[1]}`;
  const sigBytes = fromBase64Url(parts[2]);
  const bodyBytes = fromBase64Url(parts[1]);
  if (!sigBytes || !bodyBytes) return null;

  const key = await importHmacKey(secret);
  const expectedSig = new Uint8Array(await crypto.subtle.sign("HMAC", key, te.encode(unsigned)));
  if (!constantTimeEqual(sigBytes, expectedSig)) return null;

  try {
    const p = JSON.parse(td.decode(bodyBytes)) as Record<string, unknown>;
    if (
      typeof p.targetPid !== "string" ||
      !UUID_RE.test(p.targetPid) ||
      (p.provider !== "email" && p.provider !== "apple" && p.provider !== "google") ||
      typeof p.subjectHash !== "string" ||
      !p.subjectHash ||
      typeof p.exp !== "number"
    ) {
      return null;
    }
    if (p.exp <= Math.floor(nowMs / 1000)) return null;
    return {
      targetPid: p.targetPid,
      provider: p.provider,
      subjectHash: p.subjectHash,
      exp: p.exp,
    };
  } catch {
    return null;
  }
}

export const GOOGLE_STATE_COOKIE = "cc_gstate";

export interface OAuthStatePayload {
  state: string;
  localMatches: number;
  returnTo: string;
  exp: number;
}

export async function signOAuthStateToken(args: {
  state: string;
  localMatches: number;
  returnTo: string;
  nowMs: number;
  secret: string;
}): Promise<string> {
  const payload: OAuthStatePayload = {
    state: args.state,
    localMatches: Math.max(0, Math.floor(args.localMatches)),
    returnTo: args.returnTo,
    exp: Math.floor(args.nowMs / 1000) + 600,
  };
  const body = toBase64Url(te.encode(JSON.stringify(payload)));
  const unsigned = `gs1.${body}`;
  const key = await importHmacKey(args.secret);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, te.encode(unsigned)));
  return `${unsigned}.${toBase64Url(sig)}`;
}

export async function verifyOAuthStateToken(
  token: unknown,
  secret: string,
  nowMs: number = Date.now()
): Promise<OAuthStatePayload | null> {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "gs1") return null;
  const unsigned = `${parts[0]}.${parts[1]}`;
  const sigBytes = fromBase64Url(parts[2]);
  const bodyBytes = fromBase64Url(parts[1]);
  if (!sigBytes || !bodyBytes) return null;

  const key = await importHmacKey(secret);
  const expectedSig = new Uint8Array(await crypto.subtle.sign("HMAC", key, te.encode(unsigned)));
  if (!constantTimeEqual(sigBytes, expectedSig)) return null;

  try {
    const p = JSON.parse(td.decode(bodyBytes)) as Record<string, unknown>;
    if (
      typeof p.state !== "string" ||
      p.state.length < 16 ||
      typeof p.localMatches !== "number" ||
      typeof p.returnTo !== "string" ||
      typeof p.exp !== "number"
    ) {
      return null;
    }
    if (p.exp <= Math.floor(nowMs / 1000)) return null;
    return {
      state: p.state,
      localMatches: Math.max(0, Math.floor(p.localMatches)),
      returnTo: p.returnTo,
      exp: p.exp,
    };
  } catch {
    return null;
  }
}

export function buildOAuthStateSetCookie(token: string, isSecure: boolean): string {
  return `${GOOGLE_STATE_COOKIE}=${encodeURIComponent(token)}; Path=/api/identity; HttpOnly; SameSite=Lax; Max-Age=600${isSecure ? "; Secure" : ""}`;
}

export function buildOAuthStateClearCookie(isSecure: boolean): string {
  return `${GOOGLE_STATE_COOKIE}=; Path=/api/identity; HttpOnly; SameSite=Lax; Max-Age=0${isSecure ? "; Secure" : ""}`;
}

export function resolveSessionSecret(env: Record<string, string | undefined>): string {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 16) return env.SESSION_SECRET;
  if (env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview") {
    throw new Error("missing-session-secret");
  }
  return "crosscut-local-dev-session-secret-only";
}
