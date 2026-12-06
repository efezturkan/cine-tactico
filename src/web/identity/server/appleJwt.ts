/**
 * Sıfır bağımlılıklı Sign in with Apple JWT (RS256) doğrulayıcısı.
 * Apple JWKS genel anahtarlarını (`appleid.apple.com/auth/keys`) bellek içinde 1 saat önbellekler
 * ve standart Web Crypto API ile imzayı doğrular.
 */

export interface VerifiedAppleClaims {
  ok: true;
  sub: string;
  email?: string;
}

export type AppleTokenVerifyResult =
  | VerifiedAppleClaims
  | { ok: false; reason: "malformed" | "expired" | "audience" | "issuer" | "key" | "signature" | "nonce" };

export type AppleTokenVerifier = (
  identityToken: string,
  nowMs?: number,
  /** Beklenen nonce SHA-256 (hex). Verilirse jetondaki `nonce` talebiyle birebir eşleşmelidir. */
  expectedNonceHash?: string
) => Promise<AppleTokenVerifyResult>;

interface AppleJwk extends JsonWebKey {
  kid: string;
  kty: string;
  alg?: string;
  use?: string;
}

const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_KEYS_URL = "https://appleid.apple.com/auth/keys";
const DEFAULT_APPLE_AUDIENCES = new Set(["com.crosscutgame.app"]);

const td = new TextDecoder();
const te = new TextEncoder();

let cachedKeys: { fetchedAt: number; keys: AppleJwk[] } | null = null;
const KEY_CACHE_TTL_MS = 3_600_000;

function decodeB64UrlBytes(str: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(str)) return null;
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  try {
    const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

async function loadAppleJwks(nowMs: number, forceRefresh = false): Promise<AppleJwk[]> {
  if (!forceRefresh && cachedKeys && nowMs - cachedKeys.fetchedAt < KEY_CACHE_TTL_MS) {
    return cachedKeys.keys;
  }
  const res = await fetch(APPLE_KEYS_URL, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error("apple-jwks-fetch");
  const json = (await res.json()) as { keys?: AppleJwk[] };
  if (!Array.isArray(json.keys)) throw new Error("apple-jwks-shape");
  cachedKeys = { fetchedAt: nowMs, keys: json.keys };
  return json.keys;
}

export function createAppleTokenVerifier(extraAudiences?: string[]): AppleTokenVerifier {
  const allowedAudiences = new Set([
    ...Array.from(DEFAULT_APPLE_AUDIENCES),
    ...(extraAudiences ?? []),
  ]);

  return async (identityToken: string, nowMs: number = Date.now(), expectedNonceHash?: string): Promise<AppleTokenVerifyResult> => {
    const parts = identityToken.split(".");
    if (parts.length !== 3) return { ok: false, reason: "malformed" };

    const hdrBytes = decodeB64UrlBytes(parts[0]);
    const payloadBytes = decodeB64UrlBytes(parts[1]);
    const sigBytes = decodeB64UrlBytes(parts[2]);
    if (!hdrBytes || !payloadBytes || !sigBytes) return { ok: false, reason: "malformed" };

    let hdr: Record<string, unknown>;
    let payload: Record<string, unknown>;
    try {
      hdr = JSON.parse(td.decode(hdrBytes)) as Record<string, unknown>;
      payload = JSON.parse(td.decode(payloadBytes)) as Record<string, unknown>;
    } catch {
      return { ok: false, reason: "malformed" };
    }

    if (hdr.alg !== "RS256" || typeof hdr.kid !== "string" || !hdr.kid) {
      return { ok: false, reason: "malformed" };
    }
    if (payload.iss !== APPLE_ISSUER) return { ok: false, reason: "issuer" };
    if (typeof payload.aud !== "string" || !allowedAudiences.has(payload.aud)) {
      return { ok: false, reason: "audience" };
    }
    if (typeof payload.sub !== "string" || !payload.sub.trim()) {
      return { ok: false, reason: "malformed" };
    }
    if (expectedNonceHash !== undefined && payload.nonce !== expectedNonceHash) {
      return { ok: false, reason: "nonce" };
    }
    const nowS = Math.floor(nowMs / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= nowS) {
      return { ok: false, reason: "expired" };
    }

    let jwk: AppleJwk | undefined;
    try {
      let keys = await loadAppleJwks(nowMs, false);
      jwk = keys.find((k) => k.kid === hdr.kid && k.kty === "RSA");
      if (!jwk) {
        keys = await loadAppleJwks(nowMs, true);
        jwk = keys.find((k) => k.kid === hdr.kid && k.kty === "RSA");
      }
    } catch {
      return { ok: false, reason: "key" };
    }
    if (!jwk) return { ok: false, reason: "key" };

    try {
      const cryptoKey = await crypto.subtle.importKey(
        "jwk",
        jwk,
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["verify"]
      );
      const signingInput = te.encode(`${parts[0]}.${parts[1]}`);
      const sigBuf = new Uint8Array(sigBytes).buffer;
      const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, sigBuf, signingInput);
      if (!valid) return { ok: false, reason: "signature" };
    } catch {
      return { ok: false, reason: "signature" };
    }

    return {
      ok: true,
      sub: payload.sub,
      ...(typeof payload.email === "string" ? { email: payload.email.toLowerCase() } : {}),
    };
  };
}
