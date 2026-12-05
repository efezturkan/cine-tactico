/**
 * Konsolide Web Kimlik Sunucu İşleyicisi (`/api/identity?op=...`).
 * Vercel Hobby 12 fonksiyon sınırını korumak için tüm kimlik uçları tek fonksiyonda toplanır.
 */
import policy from "../../../data/crawlerPolicy.json";
import { AVATAR_OPTIONS } from "@/types/profile";
import { currentEdition } from "@/lib/webRoutes";
import type { Store } from "../../online/server/store";
import { validateHandle } from "../shared/handle";
import type { ProfileVisibility } from "../shared/protocol";
import { createOtpEmailSender, normalizeEmail, type EmailSender } from "./email";
import { createAppleTokenVerifier, type AppleTokenVerifier } from "./appleJwt";
import type { IdentityDb } from "./db";
import {
  buildClearCookie,
  buildSetCookie,
  parseBearerHeader,
  parseCookieHeader,
  sha256Hex,
  signSessionCookie,
  signSwitchToken,
  verifySessionToken,
  verifySwitchToken,
} from "./session";

const SEC_HEADERS: Record<string, string> = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "x-robots-tag": "noindex, noai, noimageai",
};

const ALLOWED_CORS_ORIGIN_RE = /^(capacitor:\/\/localhost|https:\/\/localhost(:\d+)?|http:\/\/localhost(:\d+)?|http:\/\/127\.0\.0\.1(:\d+)?)$/i;

function resolveCorsOrigin(origin: string | null, reqOrigin: string): string | null {
  if (!origin) return null;
  if (origin === reqOrigin || ALLOWED_CORS_ORIGIN_RE.test(origin)) return origin;
  return null;
}

function isNativeCorsOrigin(origin: string | null): boolean {
  return Boolean(origin && ALLOWED_CORS_ORIGIN_RE.test(origin));
}

function json(
  body: unknown,
  status = 200,
  cookies: string[] = [],
  corsOrigin: string | null = null
): Response {
  const h = new Headers(SEC_HEADERS);
  if (corsOrigin) {
    h.set("access-control-allow-origin", corsOrigin);
    h.set("access-control-allow-methods", "GET, POST, OPTIONS");
    h.set("access-control-allow-headers", "content-type, authorization, x-client-platform");
    h.set("vary", "Origin");
  }
  for (const c of cookies) h.append("set-cookie", c);
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: h });
}

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SCRAPER_UA = new RegExp(`(${[...policy.trainingBots, ...policy.scraperClients].map(escRe).join("|")})`, "i");
const MAX_BODY = 2048;
const ALLOWED_AVATARS = new Set(AVATAR_OPTIONS.map((a) => a.id));
const NONCE_TTL_MS = 15_000;
const CLIENT_NONCE_RE = /^[A-Za-z0-9_-]{16,128}$/;

const GET_OPS = new Set(["me", "handle-check"]);
const POST_OPS = new Set([
  "session",
  "handle-set",
  "profile-update",
  "progress-sync",
  "revoke",
  "delete",
  "email-start",
  "email-verify",
  "apple-auth",
]);

function clientIp(req: Request): string {
  const vff = req.headers.get("x-vercel-forwarded-for");
  if (vff) return vff.split(",")[0].trim() || "local";
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim() || "local";
  const xff = req.headers.get("x-forwarded-for");
  return xff ? xff.split(",")[0].trim() || "local" : "local";
}

function isSecureRequest(req: Request, url: URL): boolean {
  if (url.protocol === "https:") return true;
  return req.headers.get("x-forwarded-proto") === "https";
}

async function readBoundedJson(req: Request): Promise<{ body?: Record<string, unknown>; status?: number; error?: string }> {
  const cl = req.headers.get("content-length");
  if (cl && /^\d+$/.test(cl.trim()) && Number(cl.trim()) > MAX_BODY) {
    return { status: 413, error: "too-large" };
  }
  const raw = await req.text().catch(() => null);
  if (raw === null) return { status: 400, error: "json" };
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY) {
    return { status: 413, error: "too-large" };
  }
  try {
    const parsed = JSON.parse(raw || "{}") as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { status: 400, error: "json" };
    return { body: parsed as Record<string, unknown> };
  } catch {
    return { status: 400, error: "json" };
  }
}

async function enforceRedisRate(store: Store, key: string, max: number, ttlS: number): Promise<"ok" | "rate" | "redis-down"> {
  try {
    const count = await store.incr(key, ttlS);
    return count <= max ? "ok" : "rate";
  } catch {
    return "redis-down";
  }
}

export interface IdentityHandlerDeps {
  db: IdentityDb;
  store: Store;
  secret: string;
  now?: number;
  rnd?: () => number;
  sendEmail?: EmailSender;
  verifyAppleToken?: AppleTokenVerifier;
  env?: Record<string, string | undefined>;
}

function generateSixDigitOtp(rnd?: () => number): string {
  if (!rnd) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(100_000 + (arr[0] % 900_000));
  }
  return String(100_000 + Math.floor(rnd() * 900_000) % 900_000);
}

export async function handleIdentity(req: Request, deps: IdentityHandlerDeps): Promise<Response> {
  const now = deps.now ?? Date.now();
  const url = new URL(req.url);
  const op = url.searchParams.get("op") || "";
  const secure = isSecureRequest(req, url);
  const reqOriginHdr = req.headers.get("origin");
  const corsOrigin = resolveCorsOrigin(reqOriginHdr, url.origin);
  const isNativeClient =
    isNativeCorsOrigin(reqOriginHdr) || req.headers.get("x-client-platform") === "native";

  if (req.method === "OPTIONS") {
    if (reqOriginHdr && !corsOrigin) return json({ error: "origin" }, 403);
    return json(null, 204, [], corsOrigin);
  }

  if (SCRAPER_UA.test(req.headers.get("user-agent") || "")) {
    return json({ error: "forbidden" }, 403, [], corsOrigin);
  }
  if (GET_OPS.has(op) && req.method !== "GET") return json({ error: "method" }, 405, [], corsOrigin);
  if (POST_OPS.has(op) && req.method !== "POST") return json({ error: "method" }, 405, [], corsOrigin);
  if (!GET_OPS.has(op) && !POST_OPS.has(op)) return json({ error: "op" }, 400, [], corsOrigin);

  if (req.method === "POST") {
    const sfs = req.headers.get("sec-fetch-site");
    if (reqOriginHdr && !corsOrigin) return json({ error: "origin" }, 403);
    if (sfs === "cross-site" && !corsOrigin) return json({ error: "origin" }, 403);
  }

  const bearerToken = parseBearerHeader(req.headers.get("authorization"));
  const rawToken = bearerToken || parseCookieHeader(req.headers.get("cookie"));

  // ── 1. GET ?op=me (0 DB yazma, 0 Redis komutu; çerez yoksa 0 DB sorgusu) ──────
  if (op === "me") {
    const envMap = deps.env ?? (process.env as Record<string, string | undefined>);
    const emailFrom = envMap.EMAIL_FROM?.trim() || "";
    const hasCustomFrom = emailFrom.length > 0 && !/onboarding@resend\.dev/i.test(emailFrom);
    const emailOtpEnabled = Boolean(
      deps.sendEmail ||
        ((envMap.RESEND_API_KEY?.trim() || envMap.BREVO_API_KEY?.trim()) && hasCustomFrom) ||
        (envMap.REVIEW_TEST_EMAIL?.trim() && envMap.REVIEW_TEST_OTP?.trim())
    );
    const v = await verifySessionToken(rawToken, deps.secret, now);
    if (!v.valid) {
      const clear = v.reason !== "missing" && !bearerToken ? [buildClearCookie(secure)] : [];
      return json({ authenticated: false, emailOtpEnabled }, 200, clear, corsOrigin);
    }
    try {
      const rec = await deps.db.getPlayerById(v.payload.pid);
      if (!rec || rec.deletedAt !== null || rec.tokenVersion !== v.payload.tv) {
        return json({ authenticated: false, emailOtpEnabled, error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
      }
      const cookies: string[] = [];
      let refreshedToken: string | undefined;
      if (v.needsRefresh) {
        refreshedToken = await signSessionCookie({
          pid: rec.player.id,
          tv: rec.tokenVersion,
          nowMs: now,
          secret: deps.secret,
        });
        cookies.push(buildSetCookie(refreshedToken, secure));
      }
      return json(
        {
          authenticated: true,
          player: rec.player,
          emailOtpEnabled,
          ...(isNativeClient && refreshedToken ? { sessionToken: refreshedToken } : {}),
        },
        200,
        cookies,
        corsOrigin
      );
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  const ip = clientIp(req);
  const ipHash = await sha256Hex(`${ip}:${deps.secret}`);

  // ── 2. GET ?op=handle-check ──────────────────────────────────────────────────
  if (op === "handle-check") {
    const rl = await enforceRedisRate(deps.store, `rl:id:chk:${ipHash}`, 90, 60);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rl === "rate") return json({ error: "rate" }, 429, [], corsOrigin);

    const val = validateHandle(url.searchParams.get("handle") ?? "");
    if (!val.ok) return json({ available: false, code: val.code }, 200, [], corsOrigin);

    let excludeId: string | undefined;
    const tok = await verifySessionToken(rawToken, deps.secret, now);
    if (tok.valid) excludeId = tok.payload.pid;

    try {
      const available = await deps.db.isHandleAvailable(val.canonical, excludeId);
      return json({ available, canonical: val.canonical, ...(available ? {} : { code: "taken" }) }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // POST gövdesi okuma
  const parsed = await readBoundedJson(req);
  if (parsed.error) return json({ error: parsed.error }, parsed.status!, [], corsOrigin);
  const body = parsed.body!;

  // ── 3. POST ?op=session ──────────────────────────────────────────────────────
  if (op === "session") {
    const rl = await enforceRedisRate(deps.store, `rl:id:sess:${ipHash}`, 30, 600);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rl === "rate") return json({ error: "rate" }, 429, [], corsOrigin);

    const existingTok = await verifySessionToken(rawToken, deps.secret, now);
    if (existingTok.valid) {
      try {
        const rec = await deps.db.getPlayerById(existingTok.payload.pid);
        if (rec && rec.deletedAt === null && rec.tokenVersion === existingTok.payload.tv) {
          const cookies: string[] = [];
          let refreshedToken: string | undefined;
          if (existingTok.needsRefresh) {
            refreshedToken = await signSessionCookie({
              pid: rec.player.id,
              tv: rec.tokenVersion,
              nowMs: now,
              secret: deps.secret,
            });
            cookies.push(buildSetCookie(refreshedToken, secure));
          }
          return json(
            {
              authenticated: true,
              created: false,
              player: rec.player,
              ...(isNativeClient ? { sessionToken: refreshedToken || rawToken } : {}),
            },
            200,
            cookies,
            corsOrigin
          );
        }
      } catch {
        return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
      }
    }

    const clientNonce = body.client_nonce;
    if (typeof clientNonce !== "string" || !CLIENT_NONCE_RE.test(clientNonce)) {
      return json({ error: "nonce" }, 400, [], corsOrigin);
    }
    const nonceHash = await sha256Hex(`${clientNonce}:${deps.secret}`);

    try {
      const res = await deps.db.createOrReuseGuestSession({
        nonceHash,
        ipHash,
        ttlMs: NONCE_TTL_MS,
        now,
        rnd: deps.rnd,
      });
      if (res.status === "conflict") {
        return json({ error: "nonce-conflict" }, 409, [], corsOrigin);
      }
      const cookieVal = await signSessionCookie({
        pid: res.player.id,
        tv: res.tokenVersion,
        nowMs: now,
        secret: deps.secret,
      });
      return json(
        {
          authenticated: true,
          created: res.created,
          player: res.player,
          ...(isNativeClient ? { sessionToken: cookieVal } : {}),
        },
        200,
        [buildSetCookie(cookieVal, secure)],
        corsOrigin
      );
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // Yardımcı: 3 senaryolu kimlik bağlama sonucunu HTTP cevabına dönüştürür
  const respondClaimResult = async (
    provider: "email" | "apple" | "google",
    subjectHash: string,
    localMatches: number,
    confirmSwitch: boolean,
    currentPid?: string,
    currentTv?: number
  ): Promise<Response> => {
    const res = await deps.db.findOrBindIdentity({
      provider,
      providerSubject: subjectHash,
      currentPlayerId: currentPid,
      currentTokenVersion: currentTv,
      localMatches,
      confirmSwitch,
      now,
      rnd: deps.rnd,
    });
    if (res.status === "confirm_switch") {
      const switchToken = await signSwitchToken({
        targetPid: res.existingPlayer.id,
        provider,
        subjectHash,
        nowMs: now,
        secret: deps.secret,
      });
      return json(
        {
          status: "confirm_switch",
          switchToken,
          existingPlayer: {
            handle: res.existingPlayer.handle,
            publicCode: res.existingPlayer.publicCode,
            careerMatches: res.existingPlayer.careerMatches + res.existingPlayer.legacyMatchesClaimed,
            careerWins: res.existingPlayer.careerWins + res.existingPlayer.legacyWinsClaimed,
          },
        },
        200,
        [],
        corsOrigin
      );
    }
    const token = await signSessionCookie({
      pid: res.player.id,
      tv: res.tokenVersion,
      nowMs: now,
      secret: deps.secret,
    });
    return json(
      {
        status: res.status,
        ...(res.status === "linked" ? { created: res.created } : {}),
        player: res.player,
        ...(isNativeClient ? { sessionToken: token } : {}),
      },
      200,
      [buildSetCookie(token, secure)],
      corsOrigin
    );
  };

  // ── 3B. POST ?op=email-start (6 Haneli E-posta OTP Gönderimi) ─────────────────
  if (op === "email-start") {
    const email = normalizeEmail(body.email);
    if (!email) return json({ error: "bad-email" }, 400, [], corsOrigin);

    const rlIp = await enforceRedisRate(deps.store, `rl:id:otp:ip:${ipHash}`, 10, 3600);
    if (rlIp === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rlIp === "rate") return json({ error: "rate" }, 429, [], corsOrigin);

    const emailHash = await sha256Hex(`email:${email}`);
    const cdKey = `rl:id:otp:cd:${emailHash}`;
    try {
      const cdOk = await deps.store.setNx(cdKey, "1", 60_000);
      if (!cdOk) return json({ error: "cooldown", cooldownSec: 60 }, 429, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }

    const envMap = deps.env ?? (process.env as Record<string, string | undefined>);
    const reviewEmail = normalizeEmail(envMap.REVIEW_TEST_EMAIL);
    const reviewOtp = typeof envMap.REVIEW_TEST_OTP === "string" && /^\d{6}$/.test(envMap.REVIEW_TEST_OTP.trim())
      ? envMap.REVIEW_TEST_OTP.trim()
      : null;
    const isReviewTestAccount = Boolean(reviewEmail && reviewOtp && email === reviewEmail);

    const code = isReviewTestAccount ? reviewOtp! : generateSixDigitOtp(deps.rnd);
    const codeHash = await sha256Hex(`${code}:${emailHash}:${deps.secret}`);
    const otpKey = `otp:email:${emailHash}`;
    try {
      await deps.store.set(otpKey, JSON.stringify({ codeHash, attempts: 0 }), 600);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }

    if (isReviewTestAccount) {
      return json({ ok: true, cooldownSec: 60 }, 200, [], corsOrigin);
    }

    const sender = deps.sendEmail ?? createOtpEmailSender(envMap);
    const locale = body.locale === "en" ? "en" : "tr";
    const idempotencyKey = `otp-${emailHash.slice(0, 16)}-${Math.floor(now / 1000)}`;
    const mailRes = await sender({ to: email, code, locale, idempotencyKey });
    if (!mailRes.sent) {
      await deps.store.del(cdKey).catch(() => {});
      await deps.store.del(otpKey).catch(() => {});
      return json(
        { error: mailRes.reason === "not_configured" ? "EMAIL_NOT_CONFIGURED" : "EMAIL_UNAVAILABLE" },
        503,
        [],
        corsOrigin
      );
    }

    return json({ ok: true, cooldownSec: 60 }, 200, [], corsOrigin);
  }

  // ── 3C. POST ?op=email-verify (6 Haneli Kod Doğrulama + 3 Senaryolu Bağlama) ──
  if (op === "email-verify") {
    const curTok = await verifySessionToken(rawToken, deps.secret, now);
    const curPid = curTok.valid ? curTok.payload.pid : undefined;
    const curTv = curTok.valid ? curTok.payload.tv : undefined;

    if (body.confirmSwitch === true && typeof body.switchToken === "string") {
      const sw = await verifySwitchToken(body.switchToken, deps.secret, now);
      if (!sw || sw.provider !== "email") return json({ error: "invalid-switch" }, 401, [], corsOrigin);
      try {
        return await respondClaimResult("email", sw.subjectHash, 0, true);
      } catch {
        return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
      }
    }

    const email = normalizeEmail(body.email);
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const localMatches =
      typeof body.localMatches === "number" && Number.isFinite(body.localMatches) && body.localMatches > 0
        ? Math.floor(body.localMatches)
        : 0;
    if (!email || !/^\d{6}$/.test(code)) return json({ error: "bad-input" }, 400, [], corsOrigin);

    const emailHash = await sha256Hex(`email:${email}`);
    const otpKey = `otp:email:${emailHash}`;
    let storedRaw: string | null = null;
    try {
      storedRaw = await deps.store.get(otpKey);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
    if (!storedRaw) return json({ error: "expired" }, 410, [], corsOrigin);

    let parsedOtp: { codeHash?: string; attempts?: number };
    try {
      parsedOtp = JSON.parse(storedRaw) as { codeHash?: string; attempts?: number };
    } catch {
      await deps.store.del(otpKey).catch(() => {});
      return json({ error: "expired" }, 410, [], corsOrigin);
    }

    const expectedHash = await sha256Hex(`${code}:${emailHash}:${deps.secret}`);
    if (parsedOtp.codeHash !== expectedHash) {
      const nextAttempts = (parsedOtp.attempts ?? 0) + 1;
      if (nextAttempts >= 5) {
        await deps.store.del(otpKey).catch(() => {});
        return json({ error: "locked" }, 429, [], corsOrigin);
      }
      await deps.store
        .set(otpKey, JSON.stringify({ codeHash: parsedOtp.codeHash, attempts: nextAttempts }), 600)
        .catch(() => {});
      return json({ error: "bad-code", attemptsRemaining: 5 - nextAttempts }, 400, [], corsOrigin);
    }

    await deps.store.del(otpKey).catch(() => {});
    try {
      return await respondClaimResult("email", emailHash, localMatches, false, curPid, curTv);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 3D. POST ?op=apple-auth (Sign in with Apple Token Doğrulama + 3 Senaryo) ──
  if (op === "apple-auth") {
    const curTok = await verifySessionToken(rawToken, deps.secret, now);
    const curPid = curTok.valid ? curTok.payload.pid : undefined;
    const curTv = curTok.valid ? curTok.payload.tv : undefined;

    if (body.confirmSwitch === true && typeof body.switchToken === "string") {
      const sw = await verifySwitchToken(body.switchToken, deps.secret, now);
      if (!sw || sw.provider !== "apple") return json({ error: "invalid-switch" }, 401, [], corsOrigin);
      try {
        return await respondClaimResult("apple", sw.subjectHash, 0, true);
      } catch {
        return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
      }
    }

    const identityToken = typeof body.identityToken === "string" ? body.identityToken.trim() : "";
    const localMatches =
      typeof body.localMatches === "number" && Number.isFinite(body.localMatches) && body.localMatches > 0
        ? Math.floor(body.localMatches)
        : 0;
    if (!identityToken) return json({ error: "bad-input" }, 400, [], corsOrigin);

    const extraAud = (deps.env?.APPLE_CLIENT_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const verifier = deps.verifyAppleToken ?? createAppleTokenVerifier(extraAud);
    const claims = await verifier(identityToken, now);
    if (!claims.ok) return json({ error: `apple-${claims.reason}` }, 401, [], corsOrigin);

    const appleHash = await sha256Hex(`apple:${claims.sub}`);
    try {
      return await respondClaimResult("apple", appleHash, localMatches, false, curPid, curTv);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // Bundan sonraki POST uçları geçerli `cc_sid` / `Bearer` + DB `token_version` doğrulaması gerektirir
  const tok = await verifySessionToken(rawToken, deps.secret, now);
  if (!tok.valid) {
    return json({ error: "unauthorized" }, 401, rawToken && !bearerToken ? [buildClearCookie(secure)] : [], corsOrigin);
  }
  const { pid, tv } = tok.payload;

  // ── 4. POST ?op=handle-set ──────────────────────────────────────────────────
  if (op === "handle-set") {
    const rlP = await enforceRedisRate(deps.store, `rl:id:hset:p:${pid}`, 5, 3600);
    if (rlP === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rlP === "rate") return json({ error: "rate" }, 429, [], corsOrigin);

    const rlIp = await enforceRedisRate(deps.store, `rl:id:hset:ip:${ipHash}`, 60, 3600);
    if (rlIp === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rlIp === "rate") return json({ error: "rate" }, 429, [], corsOrigin);

    const val = validateHandle(body.handle);
    if (!val.ok) return json({ ok: false, code: val.code }, 400, [], corsOrigin);

    try {
      const res = await deps.db.setHandle({
        playerId: pid,
        tokenVersion: tv,
        handle: val.handle,
        canonical: val.canonical,
        now,
      });
      if (res.status === "unauthorized") return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
      if (res.status === "cooldown") return json({ ok: false, code: "cooldown", retryAfterMs: res.retryAfterMs }, 429, [], corsOrigin);
      if (res.status === "taken") return json({ ok: false, code: "taken" }, 409, [], corsOrigin);
      return json({ ok: true, player: res.player }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 5. POST ?op=profile-update ────────────────────────────────────────────────
  if (op === "profile-update") {
    let avatarId: string | undefined;
    if (body.avatarId !== undefined) {
      if (typeof body.avatarId !== "string" || !ALLOWED_AVATARS.has(body.avatarId)) {
        return json({ error: "avatar" }, 400, [], corsOrigin);
      }
      avatarId = body.avatarId;
    }
    let favoriteDirector: string | null | undefined;
    if (body.favoriteDirector !== undefined) {
      if (body.favoriteDirector === null || body.favoriteDirector === "") {
        favoriteDirector = null;
      } else if (typeof body.favoriteDirector === "string") {
        favoriteDirector = body.favoriteDirector.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 60) || null;
      } else {
        return json({ error: "director" }, 400, [], corsOrigin);
      }
    }
    let profileVisibility: ProfileVisibility | undefined;
    if (body.profileVisibility !== undefined) {
      if (body.profileVisibility !== "public" && body.profileVisibility !== "private") {
        return json({ error: "visibility" }, 400, [], corsOrigin);
      }
      profileVisibility = body.profileVisibility;
    }

    try {
      const res = await deps.db.updateProfile({
        playerId: pid,
        tokenVersion: tv,
        avatarId,
        favoriteDirector,
        profileVisibility,
        now,
      });
      if (res.status === "unauthorized") return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
      return json({ ok: true, player: res.player }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 6. POST ?op=progress-sync ─────────────────────────────────────────────────
  if (op === "progress-sync") {
    const wins = body.wins;
    const matches = body.matches;
    const streak = body.dailyStreak ?? 0;
    const lastDate = body.lastStreakDateUtc ?? null;
    if (
      typeof wins !== "number" ||
      !Number.isFinite(wins) ||
      wins < 0 ||
      typeof matches !== "number" ||
      !Number.isFinite(matches) ||
      matches < 0 ||
      typeof streak !== "number" ||
      !Number.isFinite(streak) ||
      streak < 0
    ) {
      return json({ error: "bad-input" }, 400, [], corsOrigin);
    }
    if (lastDate !== null && (typeof lastDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(lastDate))) {
      return json({ error: "bad-input" }, 400, [], corsOrigin);
    }

    const todayUtc = new Date(now).toISOString().slice(0, 10);
    const yesterdayUtc = new Date(now - 86_400_000).toISOString().slice(0, 10);
    const ed = currentEdition(new Date(now));

    try {
      const res = await deps.db.importLegacyProgress({
        playerId: pid,
        tokenVersion: tv,
        legacyWins: wins,
        legacyMatches: matches,
        dailyStreak: streak,
        lastStreakDateUtc: lastDate,
        currentEdition: ed,
        todayUtc,
        yesterdayUtc,
        now,
      });
      if (res.status === "unauthorized") return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
      return json({ ok: true, alreadyImported: res.alreadyImported, player: res.player }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 7. POST ?op=revoke ────────────────────────────────────────────────────────
  if (op === "revoke") {
    try {
      const ok = await deps.db.revokeSession({ playerId: pid, tokenVersion: tv, now });
      if (!ok) return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
      return json({ ok: true }, 200, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 8. POST ?op=delete ────────────────────────────────────────────────────────
  if (op === "delete") {
    try {
      const ok = await deps.db.deleteAccount({ playerId: pid, tokenVersion: tv, now });
      if (!ok) return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
      return json({ ok: true }, 200, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  return json({ error: "op" }, 400, [], corsOrigin);
}
