/**
 * Konsolide Web Kimlik Sunucu İşleyicisi (`/api/identity?op=...`).
 * Vercel Hobby 12 fonksiyon sınırını korumak için tüm kimlik uçları tek fonksiyonda toplanır.
 */
import { normalizeClientIp } from "../../online/shared/ip";
import policy from "../../../data/crawlerPolicy.json";
import { AVATAR_OPTIONS } from "@/types/profile";
import { applyCorsHeaders, isNativeCorsOrigin, resolveCorsOrigin } from "./cors";
import { currentEdition } from "@/lib/webRoutes";
import type { Store } from "../../online/server/store";
import { containsProfanity, validateHandle } from "../shared/handle";
import type { ProfileVisibility } from "../shared/protocol";
import { createOtpEmailSender, normalizeEmail, type EmailSender } from "./email";
import { createAppleTokenVerifier, type AppleTokenVerifier } from "./appleJwt";
import {
  decryptAppleToken,
  defaultExchangeAppleAuthCode,
  defaultRevokeAppleRefreshToken,
  encryptAppleToken,
  isAppleRevokeConfigured,
  type AppleAuthCodeExchanger,
  type AppleRefreshTokenRevoker,
} from "./appleRevoke";
import type { IdentityDb } from "./db";
import { buildAchStats, type AchStatsView, toProgressView, buildDashboard, RECENT_RESULTS, buildLeaderboard, LEADERBOARD_DEFAULT_LIMIT, type LeaderboardCandidate } from "../../../core/progression";
import {
  buildClearCookie,
  buildOAuthStateClearCookie,
  buildOAuthStateSetCookie,
  buildSetCookie,
  GOOGLE_STATE_COOKIE,
  parseBearerHeader,
  parseCookieHeader,
  sha256Hex,
  signOAuthStateToken,
  signSessionCookie,
  signSwitchToken,
  verifyOAuthStateToken,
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

function json(
  body: unknown,
  status = 200,
  cookies: string[] = [],
  corsOrigin: string | null = null
): Response {
  const h = new Headers(SEC_HEADERS);
  applyCorsHeaders(h, corsOrigin);
  for (const c of cookies) h.append("set-cookie", c);
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: h });
}

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SCRAPER_UA = new RegExp(`(${[...policy.trainingBots, ...policy.scraperClients].map(escRe).join("|")})`, "i");
const MAX_BODY = 2048;
const ALLOWED_AVATARS = new Set(AVATAR_OPTIONS.map((a) => a.id));
const NONCE_TTL_MS = 15_000;
const CLIENT_NONCE_RE = /^[A-Za-z0-9_-]{16,128}$/;

const GET_OPS = new Set(["me", "handle-check", "google-start", "google-callback", "progress", "leaderboard", "dashboard", "ach-stats"]);
const POST_OPS = new Set([
  "session",
  "handle-set",
  "profile-update",
  "progress-sync",
  "quest-claim",
  "shop-buy",
  "shop-equip",
  "ach-showcase",
  "quest-swap",
  "favorites-set",
  "revoke",
  "delete",
  "email-start",
  "email-verify",
  "apple-auth",
  "google-confirm-switch",
]);

function clientIp(req: Request): string {
  return normalizeClientIp(clientIpRaw(req));
}
function clientIpRaw(req: Request): string {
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

export type GoogleCodeExchanger = (args: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}) => Promise<{ ok: true; sub: string; emailVerified?: boolean } | { ok: false; reason: string }>;

async function defaultExchangeGoogleCode(args: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<{ ok: true; sub: string; emailVerified?: boolean } | { ok: false; reason: string }> {
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: args.code,
        client_id: args.clientId,
        client_secret: args.clientSecret,
        redirect_uri: args.redirectUri,
        grant_type: "authorization_code",
      }).toString(),
      signal: AbortSignal.timeout(6000),
    });
    if (!tokenRes.ok) return { ok: false, reason: "token_exchange_failed" };
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) return { ok: false, reason: "missing_access_token" };

    const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { authorization: `Bearer ${tokenJson.access_token}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!userRes.ok) return { ok: false, reason: "userinfo_failed" };
    const userJson = (await userRes.json()) as { sub?: string; email_verified?: boolean };
    if (!userJson.sub || typeof userJson.sub !== "string") return { ok: false, reason: "missing_sub" };
    if (userJson.email_verified === false) return { ok: false, reason: "email_unverified" };
    return { ok: true, sub: userJson.sub, emailVerified: userJson.email_verified };
  } catch {
    return { ok: false, reason: "network" };
  }
}

function redirect(location: string, cookies: string[] = []): Response {
  const h = new Headers({
    location,
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "x-robots-tag": "noindex, noai, noimageai",
  });
  for (const c of cookies) h.append("set-cookie", c);
  return new Response(null, { status: 302, headers: h });
}

export interface IdentityHandlerDeps {
  db: IdentityDb;
  store: Store;
  secret: string;
  now?: number;
  rnd?: () => number;
  sendEmail?: EmailSender;
  verifyAppleToken?: AppleTokenVerifier;
  exchangeAppleAuthCode?: AppleAuthCodeExchanger;
  revokeAppleRefreshToken?: AppleRefreshTokenRevoker;
  exchangeGoogleCode?: GoogleCodeExchanger;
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
  const corsEnv = deps.env ?? (process.env as Record<string, string | undefined>);
  const isProdEnv = corsEnv.VERCEL_ENV === "production" || corsEnv.NODE_ENV === "production";
  const corsOrigin = resolveCorsOrigin(reqOriginHdr, url.origin, isProdEnv);
  const isNativeClient = isNativeCorsOrigin(reqOriginHdr);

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
  const envMap = deps.env ?? (process.env as Record<string, string | undefined>);
  const emailFrom = envMap.EMAIL_FROM?.trim() || "";
  const hasCustomFrom = emailFrom.length > 0 && !/onboarding@resend\.dev/i.test(emailFrom);
  const emailOtpEnabled = Boolean(
    deps.sendEmail ||
      ((envMap.RESEND_API_KEY?.trim() || envMap.BREVO_API_KEY?.trim()) && hasCustomFrom) ||
      (envMap.REVIEW_TEST_EMAIL?.trim() && envMap.REVIEW_TEST_OTP?.trim())
  );
  const googleClientId = envMap.GOOGLE_CLIENT_ID?.trim() || "";
  const googleClientSecret = envMap.GOOGLE_CLIENT_SECRET?.trim() || "";
  const googleAuthEnabled = Boolean(googleClientId && googleClientSecret);
  const appleAuthEnabled = Boolean(deps.verifyAppleToken || envMap.APPLE_AUTH_ENABLED?.trim() === "1");

  // ── 0. GET ?op=purge: Vercel Cron (günlük). Yalnızca CRON_SECRET (>=16 karakter) ile; saklama sürelerini uygular. ──
  if (op === "purge") {
    const cronSecret = envMap.CRON_SECRET?.trim() ?? "";
    const given = req.headers.get("authorization") ?? "";
    const want = `Bearer ${cronSecret}`;
    let diff = given.length ^ want.length;
    for (let i = 0; i < want.length; i++) diff |= (given.charCodeAt(i) || 0) ^ want.charCodeAt(i);
    if (req.method !== "GET" || cronSecret.length < 16 || diff !== 0) return json({ error: "unauthorized" }, 401, [], corsOrigin);
    try {
      return json({ ok: true, ...(await deps.db.purgeExpired({ now })) }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  if (op === "me") {
    const v = await verifySessionToken(rawToken, deps.secret, now);
    if (!v.valid) {
      const clear = v.reason !== "missing" && !bearerToken ? [buildClearCookie(secure)] : [];
      return json({ authenticated: false, googleAuthEnabled, emailOtpEnabled, appleAuthEnabled }, 200, clear, corsOrigin);
    }
    try {
      const rec = await deps.db.getPlayerById(v.payload.pid);
      if (!rec || rec.deletedAt !== null || rec.tokenVersion !== v.payload.tv) {
        return json(
          { authenticated: false, googleAuthEnabled, emailOtpEnabled, appleAuthEnabled, error: "unauthorized" },
          401,
          bearerToken ? [] : [buildClearCookie(secure)],
          corsOrigin
        );
      }
      const linkedProviders = await deps.db.getLinkedProviders(rec.player.id).catch(() => []);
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
          player: { ...rec.player, linkedProviders },
          googleAuthEnabled,
          emailOtpEnabled,
          appleAuthEnabled,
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

  // ── 1B. GET ?op=google-start (Web OAuth 2.0 Authorization Code + CSRF state) ─
  if (op === "google-start") {
    if (!googleAuthEnabled) {
      return json({ error: "GOOGLE_NOT_CONFIGURED" }, 503, [], corsOrigin);
    }
    const rawLm = Number(url.searchParams.get("localMatches") || "0");
    const localMatches = Number.isFinite(rawLm) && rawLm > 0 ? Math.min(5000, Math.floor(rawLm)) : 0;
    const rawRt = url.searchParams.get("returnTo") || "/profile";
    const returnTo = rawRt === "/" || rawRt === "/profile" ? rawRt : "/profile";

    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const state = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
    const stateToken = await signOAuthStateToken({
      state,
      localMatches,
      returnTo,
      nowMs: now,
      secret: deps.secret,
    });
    const redirectUri = `${url.origin}/api/identity?op=google-callback`;
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.searchParams.set("client_id", googleClientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "openid email profile");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("prompt", "select_account");
    return redirect(authUrl.toString(), [buildOAuthStateSetCookie(stateToken, secure)]);
  }

  // ── 1C. GET ?op=google-callback ───────────────────────────────────────────────
  if (op === "google-callback") {
    const clearState = buildOAuthStateClearCookie(secure);
    const rawStateCookie = parseCookieHeader(req.headers.get("cookie"), GOOGLE_STATE_COOKIE);
    const statePayload = await verifyOAuthStateToken(rawStateCookie, deps.secret, now);
    const stateParam = url.searchParams.get("state") || "";
    if (!statePayload || !stateParam || statePayload.state !== stateParam) {
      return json({ error: "invalid-oauth-state" }, 403, [clearState], corsOrigin);
    }
    const targetPath = statePayload.returnTo === "/" ? "/" : "/profile";
    const oauthErr = url.searchParams.get("error");
    if (oauthErr) {
      return redirect(`${url.origin}${targetPath}#google-error=cancelled`, [clearState]);
    }
    if (!googleAuthEnabled) {
      return json({ error: "GOOGLE_NOT_CONFIGURED" }, 503, [clearState], corsOrigin);
    }
    const code = url.searchParams.get("code")?.trim() || "";
    if (!code) {
      return redirect(`${url.origin}${targetPath}#google-error=missing-code`, [clearState]);
    }
    const exchanger = deps.exchangeGoogleCode ?? defaultExchangeGoogleCode;
    const claims = await exchanger({
      code,
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      redirectUri: `${url.origin}/api/identity?op=google-callback`,
    });
    if (!claims.ok) {
      return redirect(`${url.origin}${targetPath}#google-error=${encodeURIComponent(claims.reason)}`, [clearState]);
    }

    const googleHash = await sha256Hex(`google:${claims.sub}`);
    const curTok = await verifySessionToken(rawToken, deps.secret, now);
    const curPid = curTok.valid ? curTok.payload.pid : undefined;
    const curTv = curTok.valid ? curTok.payload.tv : undefined;

    try {
      const res = await deps.db.findOrBindIdentity({
        provider: "google",
        providerSubject: googleHash,
        currentPlayerId: curPid,
        currentTokenVersion: curTv,
        localMatches: statePayload.localMatches,
        confirmSwitch: false,
        now,
        rnd: deps.rnd,
      });
      if (res.status === "confirm_switch") {
        const switchToken = await signSwitchToken({
          targetPid: res.existingPlayer.id,
          provider: "google",
          subjectHash: googleHash,
          nowMs: now,
          secret: deps.secret,
        });
        const switchPayload = JSON.stringify({
          switchToken,
          existingPlayer: {
            handle: res.existingPlayer.handle,
            publicCode: res.existingPlayer.publicCode,
            careerMatches: res.existingPlayer.careerMatches + res.existingPlayer.legacyMatchesClaimed,
            careerWins: res.existingPlayer.careerWins + res.existingPlayer.legacyWinsClaimed,
          },
          localMatches: statePayload.localMatches,
        });
        return redirect(
          `${url.origin}${targetPath}#google-switch=${encodeURIComponent(switchPayload)}`,
          [clearState]
        );
      }
      const token = await signSessionCookie({
        pid: res.player.id,
        tv: res.tokenVersion,
        nowMs: now,
        secret: deps.secret,
      });
      return redirect(
        `${url.origin}${targetPath}#google-status=${res.status}`,
        [clearState, buildSetCookie(token, secure)]
      );
    } catch {
      return redirect(`${url.origin}${targetPath}#google-error=unavailable`, [clearState]);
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

  // ── 2A. GET ?op=leaderboard (Sıralama: herkes görür; yalnız hesap bağlamış ve profili açık oyuncular). Ham puan asla dönmez. ──
  if (op === "leaderboard") {
    const rl = await enforceRedisRate(deps.store, `rl:id:lb:${ipHash}`, 60, 60);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rl === "rate") return json({ error: "rate" }, 429, [], corsOrigin);
    try {
      // Aday listesi 30 sn önbellekli (DB'yi yoklamaya karşı); yalnız sıralama için gereken alanlar tutulur.
      const key = "lb:cand:v1";
      let cands: LeaderboardCandidate[] | null = null;
      const hit = await deps.store.get(key);
      if (hit) cands = JSON.parse(hit) as LeaderboardCandidate[];
      if (!cands) {
        const rows = await deps.db.listLeaderboardCandidates({ cap: 500 });
        cands = rows.map((c) => ({
          playerId: c.playerId, handle: c.handle, publicCode: c.publicCode, avatarId: c.avatarId,
          progress: {
            mmr: c.progress.mmr, mmrMatches: c.progress.mmrMatches, peakTier: c.progress.peakTier,
            xp: c.progress.xp, equipped: c.progress.equipped,
          } as LeaderboardCandidate["progress"],
        }));
        await deps.store.set(key, JSON.stringify(cands), 30);
      }
      let viewerId: string | undefined;
      const tokL = await verifySessionToken(rawToken, deps.secret, now);
      if (tokL.valid) viewerId = tokL.payload.pid;
      const limRaw = Number(url.searchParams.get("limit"));
      const view = buildLeaderboard(cands, Number.isFinite(limRaw) && limRaw > 0 ? limRaw : LEADERBOARD_DEFAULT_LIMIT, viewerId);
      return json({ ok: true, ...view }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 2D. GET ?op=ach-stats (başarım nadirliği: toplu yüzdeler, kişi yok; yeterli oyuncu yoksa null) ──
  if (op === "ach-stats") {
    const rl = await enforceRedisRate(deps.store, `rl:id:achs:${ipHash}`, 30, 60);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rl === "rate") return json({ error: "rate" }, 429, [], corsOrigin);
    try {
      const key = "ach:stats:v1";
      const hit = await deps.store.get(key);
      let stats: AchStatsView | null;
      if (hit) {
        stats = (JSON.parse(hit) as { s: AchStatsView | null }).s;
      } else {
        const c = await deps.db.achievementCounts();
        stats = buildAchStats(c.players, c.tierCounts);
        await deps.store.set(key, JSON.stringify({ s: stats }), 600);
      }
      return json({ ok: true, stats }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 2C. GET ?op=dashboard (Gösterge paneli: rütbe, seviye, son sonuçlar, kariyer). Ham puan asla dönmez. ──
  if (op === "dashboard") {
    const tokD = await verifySessionToken(rawToken, deps.secret, now);
    if (!tokD.valid) return json({ error: "unauthorized" }, 401, [], corsOrigin);
    const rl = await enforceRedisRate(deps.store, `rl:id:dash:${tokD.payload.pid}`, 60, 60);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rl === "rate") return json({ error: "rate" }, 429, [], corsOrigin);
    try {
      const rec = await deps.db.getPlayerById(tokD.payload.pid);
      if (!rec || rec.deletedAt !== null || rec.tokenVersion !== tokD.payload.tv) {
        return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
      }
      const [p, recent] = await Promise.all([
        deps.db.getProgress({ playerId: rec.player.id, now }),
        deps.db.listRecentResults({ playerId: rec.player.id, limit: RECENT_RESULTS }),
      ]);
      const career = {
        matches: rec.player.careerMatches + rec.player.legacyMatchesClaimed,
        wins: rec.player.careerWins + rec.player.legacyWinsClaimed,
        dailyStreak: rec.player.dailyStreak,
      };
      return json({ ok: true, dashboard: buildDashboard(p, career, recent) }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 2B. GET ?op=progress (Sahne: seviye, görünür rütbe, görevler, Makara). Ham puan asla dönmez. ──
  if (op === "progress") {
    const tokP = await verifySessionToken(rawToken, deps.secret, now);
    if (!tokP.valid) return json({ error: "unauthorized" }, 401, [], corsOrigin);
    const rl = await enforceRedisRate(deps.store, `rl:id:prog:${tokP.payload.pid}`, 120, 60);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rl === "rate") return json({ error: "rate" }, 429, [], corsOrigin);
    try {
      const rec = await deps.db.getPlayerById(tokP.payload.pid);
      if (!rec || rec.deletedAt !== null || rec.tokenVersion !== tokP.payload.tv) {
        return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
      }
      const p = await deps.db.getProgress({ playerId: rec.player.id, now });
      return json({ ok: true, progress: toProgressView(p) }, 200, [], corsOrigin);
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
    const linkedProviders = await deps.db.getLinkedProviders(res.player.id).catch(() => []);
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
        player: { ...res.player, linkedProviders },
        ...(isNativeClient ? { sessionToken: token } : {}),
      },
      200,
      [buildSetCookie(token, secure)],
      corsOrigin
    );
  };

  // Anahtar yeniden oynatmayı engeller: bir switchToken yalnızca bir kez tüketilebilir (depo hatasında kapalı kalır).
  const consumeSwitchToken = async (token: string): Promise<boolean> => {
    try {
      const h = await sha256Hex(`swuse:${token}`);
      return await deps.store.setNx(`sw:used:${h}`, "1", 600_000);
    } catch {
      return false;
    }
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
      await deps.store.del(`otp:att:${emailHash}`).catch(() => {});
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
    const rlVerify = await enforceRedisRate(deps.store, `rl:id:otpv:ip:${ipHash}`, 30, 600);
    if (rlVerify === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rlVerify === "rate") return json({ error: "rate" }, 429, [], corsOrigin);
    const curTok = await verifySessionToken(rawToken, deps.secret, now);
    const curPid = curTok.valid ? curTok.payload.pid : undefined;
    const curTv = curTok.valid ? curTok.payload.tv : undefined;

    if (body.confirmSwitch === true && typeof body.switchToken === "string") {
      const sw = await verifySwitchToken(body.switchToken, deps.secret, now);
      if (!sw || sw.provider !== "email" || !(await consumeSwitchToken(body.switchToken))) {
        return json({ error: "invalid-switch" }, 401, [], corsOrigin);
      }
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

    let parsedOtp: { codeHash?: string };
    try {
      parsedOtp = JSON.parse(storedRaw) as { codeHash?: string };
    } catch {
      await deps.store.del(otpKey).catch(() => {});
      return json({ error: "expired" }, 410, [], corsOrigin);
    }

    // Deneme hakkı karşılaştırmadan ÖNCE atomik olarak rezerve edilir: paralel tahminler
    // kontrol-sonra-artır (TOCTOU) aralığından sınırı aşamaz. Saatlik e-posta bütçesi (10) de
    // yeni kod isteyerek sayaç sıfırlamayı önler.
    const failKey = `rl:id:otp:fail:${emailHash}`;
    let nextAttempts: number;
    let hourly: number;
    try {
      nextAttempts = await deps.store.incr(`otp:att:${emailHash}`, 600);
      hourly = await deps.store.incr(failKey, 3600);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
    if (nextAttempts > 5 || hourly > 10) {
      await deps.store.del(otpKey).catch(() => {});
      return json({ error: "locked" }, 429, [], corsOrigin);
    }

    const expectedHash = await sha256Hex(`${code}:${emailHash}:${deps.secret}`);
    if (parsedOtp.codeHash !== expectedHash) {
      if (nextAttempts >= 5) {
        await deps.store.del(otpKey).catch(() => {});
        return json({ error: "locked" }, 429, [], corsOrigin);
      }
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
    if (!appleAuthEnabled) return json({ error: "apple-disabled" }, 503, [], corsOrigin);
    const rlApple = await enforceRedisRate(deps.store, `rl:id:apple:ip:${ipHash}`, 20, 600);
    if (rlApple === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rlApple === "rate") return json({ error: "rate" }, 429, [], corsOrigin);
    const curTok = await verifySessionToken(rawToken, deps.secret, now);
    const curPid = curTok.valid ? curTok.payload.pid : undefined;
    const curTv = curTok.valid ? curTok.payload.tv : undefined;

    if (body.confirmSwitch === true && typeof body.switchToken === "string") {
      const sw = await verifySwitchToken(body.switchToken, deps.secret, now);
      if (!sw || sw.provider !== "apple" || !(await consumeSwitchToken(body.switchToken))) {
        return json({ error: "invalid-switch" }, 401, [], corsOrigin);
      }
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
    // Yeniden oynatılmış kimlik jetonlarına karşı: istemci ham nonce gönderir, Apple jetonundaki nonce onun SHA-256 özeti olmalı.
    const rawNonce = typeof body.nonce === "string" ? body.nonce.trim() : "";
    if (rawNonce.length < 16 || rawNonce.length > 128) return json({ error: "nonce-required" }, 400, [], corsOrigin);
    const nonceHash = await sha256Hex(rawNonce);

    const extraAud = (deps.env?.APPLE_CLIENT_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const verifier = deps.verifyAppleToken ?? createAppleTokenVerifier(extraAud);
    const claims = await verifier(identityToken, now, nonceHash);
    if (!claims.ok) return json({ error: `apple-${claims.reason}` }, 401, [], corsOrigin);

    try {
      const nonceFresh = await deps.store.setNx(`apple:nonce:${nonceHash}`, "1", 600_000);
      if (!nonceFresh) return json({ error: "apple-nonce-reused" }, 401, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }

    const appleHash = await sha256Hex(`apple:${claims.sub}`);
    const authCode = typeof body.authorizationCode === "string" ? body.authorizationCode.trim() : "";
    try {
      const claimRes = await respondClaimResult("apple", appleHash, localMatches, false, curPid, curTv);
      if (authCode && (deps.exchangeAppleAuthCode || isAppleRevokeConfigured(envMap))) {
        const cloned = (await claimRes.clone().json().catch(() => null)) as
          | { status?: string; player?: { id?: string } }
          | null;
        if (cloned && cloned.status !== "confirm_switch" && cloned.player?.id) {
          const ex = deps.exchangeAppleAuthCode ?? defaultExchangeAppleAuthCode;
          const exRes = await ex({ code: authCode, env: envMap, nowMs: now }).catch(() => ({ ok: false as const }));
          if (exRes.ok && exRes.refreshToken) {
            const encrypted = await encryptAppleToken(exRes.refreshToken, deps.secret);
            await deps.db.saveIdentityRefreshToken({
              playerId: cloned.player.id,
              provider: "apple",
              encryptedRefreshToken: encrypted,
            });
          }
        }
      }
      return claimRes;
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 3E. POST ?op=google-confirm-switch (Senaryo 3 Onayı) ───────────────────
  if (op === "google-confirm-switch") {
    const switchToken = typeof body.switchToken === "string" ? body.switchToken : "";
    if (!switchToken) return json({ error: "invalid-switch" }, 401, [], corsOrigin);
    const sw = await verifySwitchToken(switchToken, deps.secret, now);
    if (!sw || sw.provider !== "google" || !(await consumeSwitchToken(switchToken))) {
      return json({ error: "invalid-switch" }, 401, [], corsOrigin);
    }
    try {
      return await respondClaimResult("google", sw.subjectHash, 0, true);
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

  // ── 3B. Sahne: görev ödülü, mağaza satın alma, kuşanma (sunucu tüm sayıları hesaplar) ──
  if (op === "quest-claim" || op === "quest-swap" || op === "shop-buy" || op === "shop-equip") {
    const rl = await enforceRedisRate(deps.store, `rl:id:prog-w:${pid}`, 40, 60);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rl === "rate") return json({ error: "rate" }, 429, [], corsOrigin);
    const id = typeof body.id === "string" && body.id.length <= 64 && /^[a-z0-9_]+$/.test(body.id) ? body.id : "";
    if (!id && !(op === "shop-equip" && body.id === null)) return json({ error: "bad-input" }, 400, [], corsOrigin);
    try {
      let res;
      if (op === "quest-claim") {
        res = await deps.db.claimQuestReward({ playerId: pid, tokenVersion: tv, questId: id, now });
      } else if (op === "quest-swap") {
        res = await deps.db.swapQuest({ playerId: pid, tokenVersion: tv, questId: id, now });
      } else if (op === "shop-buy") {
        res = await deps.db.buyCosmetic({ playerId: pid, tokenVersion: tv, itemId: id, now });
      } else {
        const slot = typeof body.slot === "string" ? body.slot : "";
        if (!["frame", "theme", "title", "seal", "icon"].includes(slot)) return json({ error: "bad-input" }, 400, [], corsOrigin);
        res = await deps.db.equipCosmetic({ playerId: pid, tokenVersion: tv, slot: slot as "frame" | "theme" | "title" | "seal" | "icon", itemId: id || null, now });
      }
      if (!res.ok) {
        if (res.code === "unauthorized") return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
        return json({ ok: false, code: res.code }, res.code === "not_found" || res.code === "unknown_item" ? 404 : 409, [], corsOrigin);
      }
      return json({ ok: true, ...(op === "quest-claim" ? { reward: res.value } : {}), progress: toProgressView(res.state) }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 3C. Vitrin: en çok 3 açılmış başarım rozeti ──
  if (op === "ach-showcase") {
    const rl = await enforceRedisRate(deps.store, `rl:id:prog-w:${pid}`, 40, 60);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rl === "rate") return json({ error: "rate" }, 429, [], corsOrigin);
    const ids = body.ids;
    if (!Array.isArray(ids) || ids.length > 3 || !ids.every((x) => typeof x === "string" && x.length <= 32 && /^[a-z0-9_]+$/.test(x))) {
      return json({ error: "bad-input" }, 400, [], corsOrigin);
    }
    try {
      const res = await deps.db.setShowcase({ playerId: pid, tokenVersion: tv, ids: ids as string[], now });
      if (!res.ok) {
        if (res.code === "unauthorized") return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
        return json({ ok: false, code: res.code }, 409, [], corsOrigin);
      }
      return json({ ok: true, progress: toProgressView(res.state) }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  // ── 3D. Dört Favori Film: yalnız kimlikler (en çok 4); sunucu biçimi doğrular, ad ve yılı istemci kataloğu çözer ──
  if (op === "favorites-set") {
    const rl = await enforceRedisRate(deps.store, `rl:id:prog-w:${pid}`, 40, 60);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    if (rl === "rate") return json({ error: "rate" }, 429, [], corsOrigin);
    const ids = body.ids;
    if (!Array.isArray(ids) || ids.length > 4 || !ids.every((x) => typeof x === "string" && /^[A-Za-z0-9_-]{1,48}$/.test(x))) {
      return json({ error: "bad-input" }, 400, [], corsOrigin);
    }
    try {
      const res = await deps.db.setFavorites({ playerId: pid, tokenVersion: tv, ids: ids as string[], now });
      if (!res.ok) {
        if (res.code === "unauthorized") return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
        return json({ ok: false, code: res.code }, 409, [], corsOrigin);
      }
      return json({ ok: true, progress: toProgressView(res.state) }, 200, [], corsOrigin);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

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
        if (favoriteDirector && containsProfanity(favoriteDirector)) {
          return json({ error: "profanity" }, 400, [], corsOrigin);
        }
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
      const appleTokens = await deps.db.getIdentityRefreshTokens(pid, "apple").catch(() => []);
      let appleRevoked: boolean | null = null;
      if (appleTokens.length > 0 && (deps.revokeAppleRefreshToken || isAppleRevokeConfigured(envMap))) {
        const revoker = deps.revokeAppleRefreshToken ?? defaultRevokeAppleRefreshToken;
        let allOk = true;
        for (const item of appleTokens) {
          const plain = await decryptAppleToken(item.encryptedRefreshToken, deps.secret);
          if (!plain) {
            allOk = false;
            continue;
          }
          const rRes = await revoker({ refreshToken: plain, env: envMap, nowMs: now }).catch(() => ({
            ok: false,
          }));
          if (!rRes.ok) allOk = false;
        }
        appleRevoked = allOk;
      } else if (appleTokens.length > 0) {
        appleRevoked = false;
      }

      // Apple 5.1.1(v): iptal yapılandırılmış ve BAŞARISIZ ise hesabı silme; jeton DB'den silinirse yeniden denenemez.
      if (appleRevoked === false && (deps.revokeAppleRefreshToken || isAppleRevokeConfigured(envMap))) {
        return json({ error: "apple-revoke-failed" }, 502, [], corsOrigin);
      }
      const ok = await deps.db.deleteAccount({ playerId: pid, tokenVersion: tv, now });
      if (!ok) return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)], corsOrigin);
      return json(
        { ok: true, ...(appleRevoked !== null ? { appleRevoked } : {}) },
        200,
        bearerToken ? [] : [buildClearCookie(secure)],
        corsOrigin
      );
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503, [], corsOrigin);
    }
  }

  return json({ error: "op" }, 400, [], corsOrigin);
}
