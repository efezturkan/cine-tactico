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
import type { IdentityDb } from "./db";
import {
  buildClearCookie,
  buildSetCookie,
  parseCookieHeader,
  sha256Hex,
  signSessionCookie,
  verifySessionToken,
} from "./session";

const SEC_HEADERS: Record<string, string> = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "x-robots-tag": "noindex, noai, noimageai",
};

function json(body: unknown, status = 200, cookies: string[] = []): Response {
  const h = new Headers(SEC_HEADERS);
  for (const c of cookies) h.append("set-cookie", c);
  return new Response(JSON.stringify(body), { status, headers: h });
}

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SCRAPER_UA = new RegExp(`(${[...policy.trainingBots, ...policy.scraperClients].map(escRe).join("|")})`, "i");
const MAX_BODY = 2048;
const ALLOWED_AVATARS = new Set(AVATAR_OPTIONS.map((a) => a.id));
const NONCE_TTL_MS = 15_000;
const CLIENT_NONCE_RE = /^[A-Za-z0-9_-]{16,128}$/;

const GET_OPS = new Set(["me", "handle-check"]);
const POST_OPS = new Set(["session", "handle-set", "profile-update", "progress-sync", "revoke", "delete"]);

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
}

export async function handleIdentity(req: Request, deps: IdentityHandlerDeps): Promise<Response> {
  const now = deps.now ?? Date.now();
  const url = new URL(req.url);
  const op = url.searchParams.get("op") || "";
  const secure = isSecureRequest(req, url);

  if (SCRAPER_UA.test(req.headers.get("user-agent") || "")) {
    return json({ error: "forbidden" }, 403);
  }
  if (GET_OPS.has(op) && req.method !== "GET") return json({ error: "method" }, 405);
  if (POST_OPS.has(op) && req.method !== "POST") return json({ error: "method" }, 405);
  if (!GET_OPS.has(op) && !POST_OPS.has(op)) return json({ error: "op" }, 400);

  if (req.method === "POST") {
    const sfs = req.headers.get("sec-fetch-site");
    if (sfs === "cross-site") return json({ error: "origin" }, 403);
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "origin" }, 403);
  }

  const rawCookie = parseCookieHeader(req.headers.get("cookie"));

  // ── 1. GET ?op=me (0 DB yazma, 0 Redis komutu; çerez yoksa 0 DB sorgusu) ──────
  if (op === "me") {
    const v = await verifySessionToken(rawCookie, deps.secret, now);
    if (!v.valid) {
      const clear = v.reason !== "missing" ? [buildClearCookie(secure)] : [];
      return json({ authenticated: false }, 200, clear);
    }
    try {
      const rec = await deps.db.getPlayerById(v.payload.pid);
      if (!rec || rec.deletedAt !== null || rec.tokenVersion !== v.payload.tv) {
        return json({ authenticated: false, error: "unauthorized" }, 401, [buildClearCookie(secure)]);
      }
      const cookies: string[] = [];
      if (v.needsRefresh) {
        const fresh = await signSessionCookie({
          pid: rec.player.id,
          tv: rec.tokenVersion,
          nowMs: now,
          secret: deps.secret,
        });
        cookies.push(buildSetCookie(fresh, secure));
      }
      return json({ authenticated: true, player: rec.player }, 200, cookies);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    }
  }

  const ip = clientIp(req);
  const ipHash = await sha256Hex(`${ip}:${deps.secret}`);

  // ── 2. GET ?op=handle-check (Redis 30/dk IP sınırı, fail-closed) ──────────────
  if (op === "handle-check") {
    const rl = await enforceRedisRate(deps.store, `rl:id:chk:${ipHash}`, 90, 60);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    if (rl === "rate") return json({ error: "rate" }, 429);

    const val = validateHandle(url.searchParams.get("handle") ?? "");
    if (!val.ok) return json({ available: false, code: val.code }, 200);

    let excludeId: string | undefined;
    const tok = await verifySessionToken(rawCookie, deps.secret, now);
    if (tok.valid) excludeId = tok.payload.pid;

    try {
      const available = await deps.db.isHandleAvailable(val.canonical, excludeId);
      return json({ available, canonical: val.canonical, ...(available ? {} : { code: "taken" }) }, 200);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    }
  }

  // POST gövdesi okuma
  const parsed = await readBoundedJson(req);
  if (parsed.error) return json({ error: parsed.error }, parsed.status!);
  const body = parsed.body!;

  // ── 3. POST ?op=session (Misafir oluşturma/yeniden kullanma, IP başı 30 / 10 dk: mobil operatör ve okul/ofis ağları IP paylaşır) ───────
  if (op === "session") {
    const rl = await enforceRedisRate(deps.store, `rl:id:sess:${ipHash}`, 30, 600);
    if (rl === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    if (rl === "rate") return json({ error: "rate" }, 429);

    // Zaten geçerli bir oturum çerezi varsa yeni kayıt üretmeden mevcut oyuncuyu dön
    const existingTok = await verifySessionToken(rawCookie, deps.secret, now);
    if (existingTok.valid) {
      try {
        const rec = await deps.db.getPlayerById(existingTok.payload.pid);
        if (rec && rec.deletedAt === null && rec.tokenVersion === existingTok.payload.tv) {
          const cookies: string[] = [];
          if (existingTok.needsRefresh) {
            const fresh = await signSessionCookie({
              pid: rec.player.id,
              tv: rec.tokenVersion,
              nowMs: now,
              secret: deps.secret,
            });
            cookies.push(buildSetCookie(fresh, secure));
          }
          return json({ authenticated: true, created: false, player: rec.player }, 200, cookies);
        }
      } catch {
        return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
      }
    }

    const clientNonce = body.client_nonce;
    if (typeof clientNonce !== "string" || !CLIENT_NONCE_RE.test(clientNonce)) {
      return json({ error: "nonce" }, 400);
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
        return json({ error: "nonce-conflict" }, 409);
      }
      const cookieVal = await signSessionCookie({
        pid: res.player.id,
        tv: res.tokenVersion,
        nowMs: now,
        secret: deps.secret,
      });
      return json(
        { authenticated: true, created: res.created, player: res.player },
        200,
        [buildSetCookie(cookieVal, secure)]
      );
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    }
  }

  // Bundan sonraki POST uçları geçerli `cc_sid` + DB `token_version` doğrulaması gerektirir
  const tok = await verifySessionToken(rawCookie, deps.secret, now);
  if (!tok.valid) {
    return json({ error: "unauthorized" }, 401, rawCookie ? [buildClearCookie(secure)] : []);
  }
  const { pid, tv } = tok.payload;

  // ── 4. POST ?op=handle-set (Oyuncu başı 5/saat, IP başı 60/saat: paylaşılan IP'li meşru oyuncular engellenmesin; fail-closed) ────────────
  if (op === "handle-set") {
    const rlP = await enforceRedisRate(deps.store, `rl:id:hset:p:${pid}`, 5, 3600);
    if (rlP === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    if (rlP === "rate") return json({ error: "rate" }, 429);

    const rlIp = await enforceRedisRate(deps.store, `rl:id:hset:ip:${ipHash}`, 60, 3600);
    if (rlIp === "redis-down") return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    if (rlIp === "rate") return json({ error: "rate" }, 429);

    const val = validateHandle(body.handle);
    if (!val.ok) return json({ ok: false, code: val.code }, 400);

    try {
      const res = await deps.db.setHandle({
        playerId: pid,
        tokenVersion: tv,
        handle: val.handle,
        canonical: val.canonical,
        now,
      });
      if (res.status === "unauthorized") return json({ error: "unauthorized" }, 401, [buildClearCookie(secure)]);
      if (res.status === "cooldown") return json({ ok: false, code: "cooldown", retryAfterMs: res.retryAfterMs }, 429);
      if (res.status === "taken") return json({ ok: false, code: "taken" }, 409);
      return json({ ok: true, player: res.player }, 200);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    }
  }

  // ── 5. POST ?op=profile-update ────────────────────────────────────────────────
  if (op === "profile-update") {
    let avatarId: string | undefined;
    if (body.avatarId !== undefined) {
      if (typeof body.avatarId !== "string" || !ALLOWED_AVATARS.has(body.avatarId)) {
        return json({ error: "avatar" }, 400);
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
        return json({ error: "director" }, 400);
      }
    }
    let profileVisibility: ProfileVisibility | undefined;
    if (body.profileVisibility !== undefined) {
      if (body.profileVisibility !== "public" && body.profileVisibility !== "private") {
        return json({ error: "visibility" }, 400);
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
      if (res.status === "unauthorized") return json({ error: "unauthorized" }, 401, [buildClearCookie(secure)]);
      return json({ ok: true, player: res.player }, 200);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    }
  }

  // ── 6. POST ?op=progress-sync (Tek seferlik, kırpılmış eski ilerleme aktarımı) ─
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
      return json({ error: "bad-input" }, 400);
    }
    if (lastDate !== null && (typeof lastDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(lastDate))) {
      return json({ error: "bad-input" }, 400);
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
      if (res.status === "unauthorized") return json({ error: "unauthorized" }, 401, [buildClearCookie(secure)]);
      return json({ ok: true, alreadyImported: res.alreadyImported, player: res.player }, 200);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    }
  }

  // ── 7. POST ?op=revoke (Oturumu anında iptal et: token_version++) ─────────────
  if (op === "revoke") {
    try {
      const ok = await deps.db.revokeSession({ playerId: pid, tokenVersion: tv, now });
      if (!ok) return json({ error: "unauthorized" }, 401, [buildClearCookie(secure)]);
      return json({ ok: true }, 200, [buildClearCookie(secure)]);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    }
  }

  // ── 8. POST ?op=delete (Atomik hesap silme & anonimleştirme) ──────────────────
  if (op === "delete") {
    try {
      const ok = await deps.db.deleteAccount({ playerId: pid, tokenVersion: tv, now });
      if (!ok) return json({ error: "unauthorized" }, 401, [buildClearCookie(secure)]);
      return json({ ok: true }, 200, [buildClearCookie(secure)]);
    } catch {
      return json({ error: "IDENTITY_UNAVAILABLE" }, 503);
    }
  }

  return json({ error: "op" }, 400);
}
