/**
 * Sign in with Apple OAuth Token Exchange & Revocation + AES-256-GCM Saklama Şifrelemesi.
 * Sıfır dış bağımlılık: standart Web Crypto API (ES256 PKCS#8 + AES-GCM).
 * Apple yapılandırması yoksa sahte başarı üretmez (`not_configured`).
 */

export interface AppleRevokeEnv {
  APPLE_TEAM_ID?: string;
  APPLE_KEY_ID?: string;
  APPLE_CLIENT_ID?: string;
  APPLE_PRIVATE_KEY?: string;
}

export interface AppleExchangeResult {
  ok: boolean;
  refreshToken?: string;
  reason?: string;
}

export interface AppleRevokeResult {
  ok: boolean;
  reason?: string;
}

const DEFAULT_APPLE_CLIENT_ID = "com.crosscutgame.app";
const APPLE_TOKEN_URL = "https://appleid.apple.com/auth/token";
const APPLE_REVOKE_URL = "https://appleid.apple.com/auth/revoke";

const te = new TextEncoder();
const td = new TextDecoder();

function b64UrlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64UrlDecode(str: string): Uint8Array | null {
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

export function isAppleRevokeConfigured(env: Record<string, string | undefined>): boolean {
  return Boolean(
    env.APPLE_TEAM_ID?.trim() &&
      env.APPLE_KEY_ID?.trim() &&
      env.APPLE_PRIVATE_KEY?.trim()
  );
}

function pemToPkcs8Bytes(pemRaw: string): Uint8Array | null {
  const normalized = pemRaw.replace(/\\n/g, "\n").trim();
  const body = normalized
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  if (!body) return null;
  try {
    const bin = atob(body);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

/**
 * Apple REST API için 5 dakikalık ES256 client_secret JWT üretir.
 * @see https://developer.apple.com/documentation/signinwithapplerestapi/generate_and_validate_tokens
 */
export async function signAppleClientSecret(
  env: Record<string, string | undefined>,
  nowMs: number = Date.now()
): Promise<string | null> {
  const teamId = env.APPLE_TEAM_ID?.trim();
  const keyId = env.APPLE_KEY_ID?.trim();
  const clientId = env.APPLE_CLIENT_ID?.trim() || DEFAULT_APPLE_CLIENT_ID;
  const pkcs8 = env.APPLE_PRIVATE_KEY ? pemToPkcs8Bytes(env.APPLE_PRIVATE_KEY) : null;
  if (!teamId || !keyId || !pkcs8) return null;

  try {
    const keyBuf = pkcs8.buffer.slice(pkcs8.byteOffset, pkcs8.byteOffset + pkcs8.byteLength) as ArrayBuffer;
    const key = await crypto.subtle.importKey(
      "pkcs8",
      keyBuf,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"]
    );
    const iat = Math.floor(nowMs / 1000);
    const header = b64UrlEncode(te.encode(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" })));
    const payload = b64UrlEncode(
      te.encode(
        JSON.stringify({
          iss: teamId,
          iat,
          exp: iat + 300,
          aud: "https://appleid.apple.com",
          sub: clientId,
        })
      )
    );
    const sigBuf = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      te.encode(`${header}.${payload}`)
    );
    return `${header}.${payload}.${b64UrlEncode(new Uint8Array(sigBuf))}`;
  } catch {
    return null;
  }
}

async function deriveAesKey(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest("SHA-256", te.encode(`apple-rt:${secret}`));
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

/** Refresh token'ı uygulama sırrından türetilmiş 256-bit anahtarla AES-256-GCM şifreler. */
export async function encryptAppleToken(plaintext: string, secret: string): Promise<string> {
  const key = await deriveAesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(plaintext));
  return `v1.${b64UrlEncode(iv)}.${b64UrlEncode(new Uint8Array(ct))}`;
}

/** Şifrelenmiş refresh token'ı çözer; bozuk/yetkisiz veri için null döner. */
export async function decryptAppleToken(ciphertext: string, secret: string): Promise<string | null> {
  const parts = ciphertext.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  const iv = b64UrlDecode(parts[1]);
  const ct = b64UrlDecode(parts[2]);
  if (!iv || iv.length !== 12 || !ct) return null;
  try {
    const key = await deriveAesKey(secret);
    const ivBuf = iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength) as ArrayBuffer;
    const ctBuf = ct.buffer.slice(ct.byteOffset, ct.byteOffset + ct.byteLength) as ArrayBuffer;
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ivBuf }, key, ctBuf);
    return td.decode(pt);
  } catch {
    return null;
  }
}

export type AppleAuthCodeExchanger = (args: {
  code: string;
  env: Record<string, string | undefined>;
  nowMs?: number;
}) => Promise<AppleExchangeResult>;

export type AppleRefreshTokenRevoker = (args: {
  refreshToken: string;
  env: Record<string, string | undefined>;
  nowMs?: number;
}) => Promise<AppleRevokeResult>;

export async function defaultExchangeAppleAuthCode(
  args: { code: string; env: Record<string, string | undefined>; nowMs?: number },
  fetchImpl: typeof fetch = fetch
): Promise<AppleExchangeResult> {
  if (!isAppleRevokeConfigured(args.env)) return { ok: false, reason: "not_configured" };
  const clientId = args.env.APPLE_CLIENT_ID?.trim() || DEFAULT_APPLE_CLIENT_ID;
  const clientSecret = await signAppleClientSecret(args.env, args.nowMs);
  if (!clientSecret) return { ok: false, reason: "invalid_key" };

  try {
    const res = await fetchImpl(APPLE_TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code: args.code,
        grant_type: "authorization_code",
      }).toString(),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return { ok: false, reason: `http_${res.status}` };
    const data = (await res.json()) as { refresh_token?: string };
    if (!data.refresh_token || typeof data.refresh_token !== "string") {
      return { ok: false, reason: "missing_refresh_token" };
    }
    return { ok: true, refreshToken: data.refresh_token };
  } catch {
    return { ok: false, reason: "network" };
  }
}

export async function defaultRevokeAppleRefreshToken(
  args: { refreshToken: string; env: Record<string, string | undefined>; nowMs?: number },
  fetchImpl: typeof fetch = fetch
): Promise<AppleRevokeResult> {
  if (!isAppleRevokeConfigured(args.env)) return { ok: false, reason: "not_configured" };
  const clientId = args.env.APPLE_CLIENT_ID?.trim() || DEFAULT_APPLE_CLIENT_ID;
  const clientSecret = await signAppleClientSecret(args.env, args.nowMs);
  if (!clientSecret) return { ok: false, reason: "invalid_key" };

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    token: args.refreshToken,
    token_type_hint: "refresh_token",
  }).toString();

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetchImpl(APPLE_REVOKE_URL, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) return { ok: true };
      if (res.status < 500 || attempt === 1) return { ok: false, reason: `http_${res.status}` };
    } catch {
      if (attempt === 1) return { ok: false, reason: "network" };
    }
  }
  return { ok: false, reason: "network" };
}
