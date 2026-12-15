/**
 * Misafir eşleşme sunucusunun tüm mantığı. Vercel işlevi ve yerel test sunucusu aynı fonksiyonu çağırır.
 * Web üretiminde kimlik `HttpOnly` imzalı `cc_sid` çereziyle doğrulanır; canlı hamle/yoklama uçları
 * 0 DB sorgusuyla (yalnız HMAC + Redis) çalışır, maç başlangıçları 1 kez `token_version` doğrular.
 *
 * Ücretsiz katman bütçesi (Upstash: ayda 500K komut): okuma yolları kilitsiz ve ucuzdur (bir `match` yoklaması
 * 2-3 komut), hız sınırı bellekte tutulur (Redis'e yazmaz), günlük maç ve oda sayısı sınırlıdır, her anahtarın
 * ömrü vardır (terk edilen oda/maç kendiliğinden silinir).
 */
import { normalizeClientIp } from "../shared/ip";
import policy from "../../../data/crawlerPolicy.json";
import { getBoardForMode } from "@/data/boards";
import type { DeckId } from "@/data/decks";
import { DECK_BY_ID, generateDeckBoard, isDeckId, deckOfBoardId, randomSeed } from "@/data/decks";
import { Store } from "./store";
import { MatchState, createMatch, applyMove, applyGoldenReelAnswer, applyTimeouts, forfeit, toPublic } from "./engine";
import { deriveBothFacts } from "./matchFacts";
import { ACH_BY_ID } from "../../../core/progression/achievements";
import { cleanNick } from "../shared/nicknames";
import { containsProfanity } from "../../identity/shared/handle";
import {
  MATCH_TTL_S, QUEUE_TTL_S, DISCONNECT_S, ROOM_CODE_LEN, DEFAULT_ROOM, DEFAULT_LIMITS, REMATCH_TIMEOUT_MS, cleanRoomTitle,
  OnlineMode, QuickQueueMode, RoomMode, RoomPhase, SeriesScore, Lane, ClockSeconds, RoomSettings, PublicMatch, PublicRoom, PublicRoomLobby, Limits, Side, JoinResponse, MoveResponse,
  PublicAchievementUnlock,
} from "../shared/protocol";
import type { IdentityDb } from "../../identity/server/db";
import { isWithinBand } from "../../../core/progression/rating";
import { buildClearCookie, parseBearerHeader, parseCookieHeader, uuidV7, verifySessionToken } from "../../identity/server/session";
import { applyCorsHeaders, resolveCorsOrigin } from "../../identity/server/cors";

const SEC_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "x-robots-tag": "noindex, noai, noimageai",
};
const json = (body: unknown, status = 200, cookies: string[] = []) => {
  const h = new Headers(SEC_HEADERS);
  for (const c of cookies) h.append("set-cookie", c);
  return new Response(JSON.stringify(body), { status, headers: h });
};

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function cleanName(raw: unknown): string {
  const nick = cleanNick(typeof raw === "string" ? raw : "");
  // Apple 1.2 / Google UGC: küfürlü takma ad sunucuda reddedilir, rastgele misafir adı atanır.
  return nick && !containsProfanity(nick) ? nick : `Guest${Math.floor(1000 + Math.random() * 9000)}`;
}

function randomHex(bytesLen: number): string {
  const b = crypto.getRandomValues(new Uint8Array(bytesLen));
  return Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
}

const validPid = (p: unknown): p is string => typeof p === "string" && /^[a-f0-9]{32,64}$/.test(p);
const validMode = (m: unknown): m is OnlineMode => m === "CLASSIC" || m === "CINE_CONCEPT" || m === "REVERSE_CAST";
const validQuickMode = (m: unknown): m is QuickQueueMode => m === "RANDOM" || validMode(m);
const RANDOM_POOL_MODES: OnlineMode[] = ["CLASSIC", "REVERSE_CAST", "CINE_CONCEPT"];
const LANE_DIFFICULTY: Record<Lane, "EASY" | "MEDIUM" | "HARD"> = { CAYLAK: "EASY", SEYIRCI: "MEDIUM", SINEFIL: "HARD" };
/** Oda ayarı beyaz liste: bilinmeyen değer varsayılana düşer, istemciye güvenilmez. */
function cleanSettings(b: Record<string, unknown>): RoomSettings {
  const mode: RoomMode =
    b.mode === "REVERSE_CAST" || b.mode === "CINE_CONCEPT" || b.mode === "RANDOM" || b.mode === "CLASSIC"
      ? b.mode
      : "CLASSIC";
  const lane: Lane = b.lane === "CAYLAK" || b.lane === "SINEFIL" || b.lane === "SEYIRCI" ? b.lane : DEFAULT_ROOM.lane;
  const clock: ClockSeconds = b.clock === 30 || b.clock === 0 || b.clock === 12 ? b.clock : DEFAULT_ROOM.clock;
  // Seçki seçiliyse mod ve zorluk seçkinin kendisidir: istemcinin gönderdiği değer yok sayılır (sunucu otoritesi)
  const def = isDeckId(b.deck) ? DECK_BY_ID.get(b.deck) : undefined;
  if (def) return { mode: def.mode, lane: def.lane, clock, deck: def.id };
  return { mode, lane, clock };
}

function resolveRoomMode(mode: RoomMode): OnlineMode {
  if (mode === "RANDOM") {
    return RANDOM_POOL_MODES[Math.floor(Math.random() * RANDOM_POOL_MODES.length)];
  }
  return mode;
}

async function withOneRetry<T>(label: string, meta: Record<string, unknown>, fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch {
    await new Promise((r) => setTimeout(r, 120));
    try {
      return await fn();
    } catch (err) {
      console.error(`[online] ${label} failed after retry`, { ...meta, error: err instanceof Error ? err.message : String(err) });
      return null;
    }
  }
}

async function withLock<T>(store: Store, key: string, fn: () => Promise<T>): Promise<T> {
  const token = randomHex(16);
  for (let i = 0; i < 25; i++) {
    if (await store.setNx(key, token, 4000)) {
      try { return await fn(); } finally {
        try { await store.delIfEq(key, token); } catch { /* kilit TTL ile açılır */ }
      }
    }
    await new Promise((r) => setTimeout(r, 30 + Math.floor(Math.random() * 25)));
  }
  throw new Error("busy");
}

// ── Hız sınırı: okuma/ping yolunda bellek-içi kaba koruma, kritik yazma yollarında merkezi atomik Redis sınırı ──
const hits = new Map<string, { n: number; reset: number }>();
function allow(key: string, max: number, windowMs: number, now: number): boolean {
  if (hits.size > 5000) Array.from(hits.entries()).forEach(([k, v]) => { if (v.reset < now) hits.delete(k); });
  const e = hits.get(key);
  if (!e || e.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return true; }
  e.n++;
  return e.n <= max;
}
async function enforceOnlineRate(store: Store, key: string, max: number, ttlS: number): Promise<"ok" | "rate" | "redis-down"> {
  try {
    const count = await store.incr(key, ttlS);
    return count <= max ? "ok" : "rate";
  } catch {
    return "redis-down";
  }
}

/** `r` = gizli puan (yalnız sunucuda, eşleşme bandı için); istemciye asla dönmez. */
interface Ticket { h: string; name: string; ts: number; playerId?: string; r?: number }

async function loadMatch(store: Store, id: string): Promise<MatchState | null> {
  const raw = await store.get(`m:${id}`);
  return raw ? (JSON.parse(raw) as MatchState) : null;
}
const saveMatch = (store: Store, m: MatchState) => store.set(`m:${m.id}`, JSON.stringify(m), MATCH_TTL_S);

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_TTL_S = 900;
const normCode = (c: unknown) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, ROOM_CODE_LEN);
// ROOM_ALPHABET has 32 symbols and 32 divides 256, so `byte % 32` is unbiased.
function newRoomCode(): string {
  const b = crypto.getRandomValues(new Uint8Array(ROOM_CODE_LEN));
  return Array.from(b).map((x) => ROOM_ALPHABET[x % ROOM_ALPHABET.length]).join("");
}
interface Room extends RoomSettings {
  host: Ticket;
  pub: boolean;
  title?: string;
  readyCheck?: boolean;
  phase?: RoomPhase;
  guest?: Ticket;
  ready?: { X: boolean; O: boolean };
  rematch?: { X: boolean; O: boolean; requestedAt?: number };
  seriesScore?: SeriesScore;
  sidesSwapped?: boolean;
  matchId?: string;
  scoredMatchId?: string;
  bothSeatedAt?: number;
}

const emptySeries = (): SeriesScore => ({ X: 0, O: 0, draws: 0 });

function toPublicLobby(room: Room, code: string, me: Side, now?: number): PublicRoomLobby {
  const rematchExpired = Boolean(
    room.rematch?.requestedAt && now !== undefined && now - room.rematch.requestedAt > REMATCH_TIMEOUT_MS
  );
  return {
    code,
    ...(room.title ? { title: room.title } : {}),
    phase: room.phase ?? "LOBBY",
    mode: room.mode,
    lane: room.lane,
    clock: room.clock,
    ...(room.deck ? { deck: room.deck } : {}),
    pub: room.pub,
    me,
    isHost: me === "X",
    hostName: room.host.name,
    guestName: room.guest?.name || "Guest",
    readyX: Boolean(room.ready?.X),
    readyO: Boolean(room.ready?.O),
    seriesScore: room.seriesScore ?? emptySeries(),
    ...(room.matchId ? { matchId: room.matchId } : {}),
    ...(room.bothSeatedAt ? { waitingSince: room.bothSeatedAt } : {}),
    ...(room.rematch && !rematchExpired
      ? {
          rematchX: Boolean(room.rematch.X),
          rematchO: Boolean(room.rematch.O),
          ...(room.rematch.requestedAt ? { rematchExpiresAt: room.rematch.requestedAt + REMATCH_TIMEOUT_MS } : {}),
        }
      : {}),
  };
}

// ── Açık oda dizini: tek anahtar, özetiyle birlikte (liste 2 komutla okunur: GET + MGET) ──
interface IndexEntry { code: string; h: string; name: string; title?: string; mode: RoomMode; lane: Lane; clock: ClockSeconds; deck?: DeckId; ts: number }
const readIndex = async (store: Store): Promise<IndexEntry[]> => JSON.parse((await store.get("pub:index")) || "[]") as IndexEntry[];
const writeIndex = (store: Store, idx: IndexEntry[]) => store.set("pub:index", JSON.stringify(idx), ROOM_TTL_S);
const listCache = new WeakMap<Store, { at: number; rooms: (PublicRoom & { h: string })[] }>();

/** Kurucusu bağlı olmayan girişleri düşürür (sekme kapanmış). Dizin kilidi altında çağrılır. */
async function livePublic(store: Store, idx: IndexEntry[]): Promise<IndexEntry[]> {
  if (idx.length === 0) return idx;
  const alive = await store.mget(idx.map((e) => `hb:${e.h}`));
  return idx.filter((_, i) => alive[i] !== null);
}
async function dropFromIndex(store: Store, code: string): Promise<void> {
  await withLock(store, "lock:pub", async () => {
    const idx = await readIndex(store);
    if (idx.some((e) => e.code === code)) await writeIndex(store, idx.filter((e) => e.code !== code));
  });
  listCache.delete(store);
}

/** Maç başlatır; günlük sınır dolduysa null. Sayaç yalnızca maç kurulurken artar (ucuz). */
async function startMatch(store: Store, limits: Limits, now: number, args: Omit<Parameters<typeof createMatch>[0], "id" | "board" | "now"> & { board: ReturnType<typeof getBoardForMode>["board"] }): Promise<string | null> {
  const day = new Date(now).toISOString().slice(0, 10);
  // 1) Oyuncu başına pay ÖNCE yalnızca okunur: reddedilen eşleşme, bekleyen masum rakibin sayacını yakmaz.
  const hashes = Array.from(new Set([args.x.authHash, args.o.authHash]));
  const used = await store.mget(hashes.map((h) => `cap:dayp:${day}:${h}`));
  if (used.some((v) => Number(v ?? 0) >= limits.dailyPerPlayer)) return null;
  // 2) Genel günlük bütçe (Redis komut bütçesi), 3) ancak maç kesinleşince oyuncu sayaçları artar.
  if ((await store.incr(`cap:day:${day}`, 90_000)) > limits.dailyMatches) return null;
  for (const h of hashes) await store.incr(`cap:dayp:${day}:${h}`, 90_000);
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8))).map((b) => b.toString(16).padStart(2, "0")).join("");
  await saveMatch(store, createMatch({ ...args, id, now }));
  return id;
}

async function tryPairFromQueue(
  store: Store,
  limits: Limits,
  queueKey: string,
  matchMode: OnlineMode,
  me: Ticket,
  now: number
): Promise<string | null | "day-full"> {
  const skipped: string[] = [];
  const restore = async () => { for (const r of skipped) await store.rpush(queueKey, r, QUEUE_TTL_S * 4, 64); };
  for (let i = 0; i < 64; i++) {
    const raw = await store.lpop(queueKey);
    if (!raw) { await restore(); return null; }
    let t: Ticket;
    try { t = JSON.parse(raw) as Ticket; } catch { continue; }
    if (!t || t.h === me.h) continue;
    if (!(await store.get(`hb:${t.h}`))) continue; // koptu
    if (await store.get(`ticket:${t.h}`)) continue; // zaten eşleşmiş
    // Engellenen çift (iki yönlü) eşleştirilmez; bekleyen bilet kuyruğa geri konur, kaybolmaz.
    const [blockedByMe, blockedByThem] = await store.mget([`blk:${me.h}:${t.h}`, `blk:${t.h}:${me.h}`]);
    if (blockedByMe || blockedByThem) { skipped.push(raw); continue; }
    // Puan bandı: bekleyen biletin süresine göre genişler (±100, 5 sn'de +50). Dışında kalan bekler, kaybolmaz.
    if (typeof t.r === "number" && typeof me.r === "number" && !isWithinBand(t.r, me.r, Math.max(0, now - t.ts))) {
      skipped.push(raw);
      continue;
    }
    const { board } = getBoardForMode(matchMode);
    const id = await startMatch(store, limits, now, {
      mode: matchMode,
      queueType: "quick",
      board,
      x: { name: t.name, authHash: t.h, playerId: t.playerId },
      o: { name: me.name, authHash: me.h, playerId: me.playerId },
    });
    if (!id) { skipped.push(raw); await restore(); return "day-full"; }
    await restore();
    await store.set(`ticket:${t.h}`, id, 120);
    await store.set(`ticket:${me.h}`, id, 120);
    return id;
  }
  await restore();
  return null;
}

/** Sırada bekleyen biri varsa eşleştirir; RANDOM kuyruğu belirli modlarla havuz paylaşır. */
async function tryPair(store: Store, limits: Limits, mode: QuickQueueMode, me: Ticket, now: number): Promise<string | null | "day-full"> {
  if (mode === "RANDOM") {
    const startIdx = Math.abs(Math.floor(now)) % RANDOM_POOL_MODES.length;
    for (let k = 0; k < RANDOM_POOL_MODES.length; k++) {
      const m = RANDOM_POOL_MODES[(startIdx + k) % RANDOM_POOL_MODES.length];
      const f = await tryPairFromQueue(store, limits, `q:${m}`, m, me, now);
      if (f !== null) return f;
    }
    const picked = RANDOM_POOL_MODES[Math.floor(Math.random() * RANDOM_POOL_MODES.length)];
    return tryPairFromQueue(store, limits, "q:RANDOM", picked, me, now);
  }
  const direct = await tryPairFromQueue(store, limits, `q:${mode}`, mode, me, now);
  if (direct !== null) return direct;
  return tryPairFromQueue(store, limits, "q:RANDOM", mode, me, now);
}

/** Bilinen yapay zekâ/kazıma istemcileri API'ye giremez (tarayıcı oyuncuları etkilenmez). */
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SCRAPER_UA = new RegExp(`(${[...policy.trainingBots, ...policy.scraperClients].map(escRe).join("|")})`, "i");
const MAX_BODY = 2048;
const REPORT_REASONS = new Set(["nickname", "cheating", "abuse", "other"]);
const REPORT_TTL_S = 30 * 86_400;
const QUEUE_LIST_TTL_S = QUEUE_TTL_S * 4;
const GET_OPS = new Set(["ping", "status", "rooms-list", "match"]);
const POST_OPS = new Set([
  "join",
  "room-create",
  "room-join",
  "room-config",
  "room-ready",
  "room-rematch",
  "room-lobby",
  "room-leave",
  "match-rematch",
  "leave",
  "move",
  "golden",
  "forfeit",
  "report",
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
  return xff ? (xff.split(",")[0].trim() || "local") : "local";
}

async function readBoundedBody(req: Request, maxBytes: number): Promise<{ raw?: string; status?: number; error?: string }> {
  const cl = req.headers.get("content-length");
  if (cl && /^\d+$/.test(cl.trim()) && Number(cl.trim()) > maxBytes) {
    return { status: 413, error: "too-large" };
  }
  if (!req.body) {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > maxBytes) return { status: 413, error: "too-large" };
    return { raw };
  }
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          return { status: 413, error: "too-large" };
        }
        chunks.push(value);
      }
    }
  } catch {
    return { status: 400, error: "json" };
  }
  const merged = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { merged.set(c, off); off += c.byteLength; }
  return { raw: new TextDecoder("utf-8").decode(merged) };
}

export interface OnlineHandlerDeps {
  identityDb?: IdentityDb;
  sessionSecret?: string;
  allowLegacyPid?: boolean;
}

/**
 * Giriş noktası: yerel (Capacitor) uygulamanın kaynağına CORS verir ve `OPTIONS` ön denetimini yanıtlar.
 * Yerel istemci çerez yerine `Authorization: Bearer` gönderir; web aynı kaynaktan çerezle çalışmaya devam eder.
 */
export async function handle(
  req: Request,
  store: Store,
  now: number = Date.now(),
  limitsIn: Partial<Limits> = {},
  deps?: OnlineHandlerDeps
): Promise<Response> {
  const url = new URL(req.url);
  const origin = req.headers.get("origin");
  const isProd = process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
  // Aynı kaynak (web) CORS gerektirmez: başlık yalnızca farklı kaynaktan gelen (yerel uygulama) isteğe eklenir.
  const crossOrigin = Boolean(origin) && origin !== url.origin;
  const corsOrigin = crossOrigin ? resolveCorsOrigin(origin, url.origin, isProd) : null;
  if (req.method === "OPTIONS") {
    if (crossOrigin && !corsOrigin) return json({ error: "origin" }, 403);
    const h = new Headers(SEC_HEADERS);
    applyCorsHeaders(h, corsOrigin);
    return new Response(null, { status: 204, headers: h });
  }
  const res = await handleCore(req, store, now, limitsIn, deps, corsOrigin);
  applyCorsHeaders(res.headers, corsOrigin);
  return res;
}

async function handleCore(
  req: Request,
  store: Store,
  now: number,
  limitsIn: Partial<Limits>,
  deps: OnlineHandlerDeps | undefined,
  corsOrigin: string | null
): Promise<Response> {
  const limits: Limits = { ...DEFAULT_LIMITS, ...limitsIn };
  const url = new URL(req.url);
  const op = url.searchParams.get("op") || "";
  const ip = clientIp(req);
  const secure = url.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  if (SCRAPER_UA.test(req.headers.get("user-agent") || "")) return json({ error: "forbidden" }, 403);
  if (!allow(`rl:${ip}`, 120, 10_000, now)) return json({ error: "rate" }, 429);

  if (GET_OPS.has(op) && req.method !== "GET") return json({ error: "method" }, 405);
  if (POST_OPS.has(op) && req.method !== "POST") return json({ error: "method" }, 405);

  if (req.method === "POST") {
    const sfs = req.headers.get("sec-fetch-site");
    if (sfs === "cross-site" && !corsOrigin) return json({ error: "origin" }, 403);
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin && !corsOrigin) return json({ error: "origin" }, 403);
  }

  let body: Record<string, unknown> = {};
  if (req.method === "POST") {
    const read = await readBoundedBody(req, MAX_BODY);
    if (read.error) return json({ error: read.error }, read.status!);
    try {
      const parsed = JSON.parse(read.raw || "") as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return json({ error: "json" }, 400);
      body = parsed as Record<string, unknown>;
    } catch { return json({ error: "json" }, 400); }
  }

  if (op === "ping") return json({ ok: true, now });

  const useCookieAuth = Boolean(deps?.sessionSecret);
  const allowLegacy = deps === undefined || deps.allowLegacyPid === true;

  let h = "";
  let playerId: string | undefined;
  let authoritativeName: string | undefined;

  if (useCookieAuth) {
    const bearerToken = parseBearerHeader(req.headers.get("authorization"));
    const rawCookie = bearerToken || parseCookieHeader(req.headers.get("cookie"));
    const v = await verifySessionToken(rawCookie, deps!.sessionSecret!, now);
    if (op === "rooms-list") {
      // Açık oda listesi salt-okunur ve 0 DB maliyetlidir; oturum yoksa da listeler.
      if (v.valid) {
        playerId = v.payload.pid;
        h = await sha256(playerId);
      }
    } else {
      if (!v.valid) {
        return json({ error: "unauthorized" }, 401, v.reason !== "missing" && !bearerToken ? [buildClearCookie(secure)] : []);
      }
      playerId = v.payload.pid;
      h = await sha256(playerId);

      // Yalnızca maç başlangıç uçlarında 1 kez DB'den token_version & deleted_at doğrulanır.
      if (deps?.identityDb && (op === "join" || op === "room-create" || op === "room-join")) {
        let rec;
        try {
          rec = await deps.identityDb.getPlayerById(playerId);
        } catch {
          return json({ error: "busy" }, 503);
        }
        if (!rec || rec.deletedAt !== null || rec.tokenVersion !== v.payload.tv) {
          return json({ error: "unauthorized" }, 401, bearerToken ? [] : [buildClearCookie(secure)]);
        }
        authoritativeName = rec.player.handle;
        // Avatar kimliği bu tek doğrulama sorgusundan store'a yazılır; maç yoklaması DB'ye gitmez.
        if (/^avatar_[a-z0-9_]{1,40}$/.test(rec.player.avatarId)) {
          await store.set(`av:${playerId}`, rec.player.avatarId, 6 * 3600).catch(() => {});
        }
      }
    }
  } else if (allowLegacy) {
    const pid = (req.method === "POST" ? body.pid : req.headers.get("x-player-id")) as unknown;
    if (!validPid(pid)) return json({ error: "pid" }, 400);
    h = await sha256(pid as string);
  } else {
    return json({ error: "unauthorized" }, 401);
  }

  const resolvedName = () => authoritativeName ?? cleanName(body.name);

  try {
    if (op === "join") {
      const mode = body.mode;
      if (!validQuickMode(mode)) return json({ error: "mode" }, 400);
      const rlP = await enforceOnlineRate(store, `rl:on:join:p:${h}`, 12, 60);
      if (rlP === "redis-down") return json({ error: "busy" }, 503);
      if (rlP === "rate") return json({ error: "rate" }, 429);
      const rlIp = await enforceOnlineRate(store, `rl:on:join:ip:${ip}`, 60, 60);
      if (rlIp === "redis-down") return json({ error: "busy" }, 503);
      if (rlIp === "rate") return json({ error: "rate" }, 429);
      const me: Ticket = { h, name: resolvedName(), ts: now, playerId };
      if (playerId && deps?.identityDb) {
        // Puan okunamazsa bantsız eşleşir (eşleşme DB arızasında durmaz)
        const pr = await deps.identityDb.getProgress({ playerId, now }).catch(() => null);
        if (pr) me.r = pr.mmr;
      }
      await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
      await store.del(`ticket:${h}`);
      const found = await withLock(store, "lock:pair", async () => {
        const f = await tryPair(store, limits, mode, me, now);
        if (f === null) await store.rpush(`q:${mode}`, JSON.stringify(me), QUEUE_LIST_TTL_S, 64);
        return f;
      });
      if (found === "day-full") return json({ error: "day-full" }, 503);
      const res: JoinResponse = found ? { status: "matched", matchId: found } : { status: "waiting" };
      return json(res);
    }

    const upsertPublicIndex = async (code: string, room: Room) => {
      if (!room.pub) return;
      await withLock(store, "lock:pub", async () => {
        const idx = await livePublic(store, await readIndex(store));
        const entry: IndexEntry = {
          code,
          h: room.host.h,
          name: room.host.name,
          ...(room.title ? { title: room.title } : {}),
          mode: room.mode,
          lane: room.lane,
          clock: room.clock,
          ...(room.deck ? { deck: room.deck } : {}),
          ts: room.host.ts,
        };
        const rest = idx.filter((e) => e.code !== code);
        await writeIndex(store, [...rest, entry]);
      });
      listCache.delete(store);
    };

    const leaveRoomInternal = async (leaverHash: string, explicitCode?: string) => {
      const rc = explicitCode || (await store.get(`roomOf:${leaverHash}`));
      await store.del(`hb:${leaverHash}`);
      await store.del(`ticket:${leaverHash}`);
      if (!rc) return;
      let shouldDropIndex = false;
      let reindexRoom: Room | null = null;
      await withLock(store, `lock:room:${rc}`, async () => {
        const raw = await store.get(`room:${rc}`);
        if (!raw) return;
        const room = JSON.parse(raw) as Room;
        if (room.guest?.h === leaverHash) {
          delete room.guest;
          delete room.ready;
          delete room.rematch;
          delete room.bothSeatedAt;
          delete room.matchId;
          delete room.scoredMatchId;
          room.phase = "LOBBY";
          room.sidesSwapped = false;
          room.seriesScore = emptySeries();
          await store.set(`room:${rc}`, JSON.stringify(room), ROOM_TTL_S);
          if (room.pub) reindexRoom = room;
          return;
        }
        if (room.host.h === leaverHash) {
          if (room.guest && (await store.get(`hb:${room.guest.h}`))) {
            // Host Migration: kalan konuk otomatik yeni Host olur, oda LOBBY fazına döner
            const nextHost = room.guest;
            room.host = nextHost;
            delete room.guest;
            delete room.ready;
            delete room.rematch;
            delete room.bothSeatedAt;
            delete room.matchId;
            delete room.scoredMatchId;
            room.phase = "LOBBY";
            room.sidesSwapped = false;
            room.seriesScore = emptySeries();
            await store.set(`room:${rc}`, JSON.stringify(room), ROOM_TTL_S);
            await store.del(`ticket:${nextHost.h}`);
            await store.set(`roomOf:${nextHost.h}`, rc, ROOM_TTL_S);
            if (room.pub) reindexRoom = room;
            return;
          }
          shouldDropIndex = Boolean(room.pub);
          await store.del(`room:${rc}`);
        }
      });
      await store.del(`roomOf:${leaverHash}`);
      if (shouldDropIndex) await dropFromIndex(store, rc);
      else if (reindexRoom) await upsertPublicIndex(rc, reindexRoom);
    };

    const syncRoomAfterMatchFinish = async (m: MatchState): Promise<Room | null> => {
      if (!m.roomCode || m.winner === null) return null;
      return withLock(store, `lock:room:${m.roomCode}`, async () => {
        const raw = await store.get(`room:${m.roomCode}`);
        if (!raw) return null;
        const room = JSON.parse(raw) as Room;
        if (room.scoredMatchId !== m.id) {
          const sc = room.seriesScore ? { ...room.seriesScore } : emptySeries();
          const hostSideInMatch: Side | null = m.auth.X === room.host.h ? "X" : m.auth.O === room.host.h ? "O" : null;
          if (m.winner === "DRAW") sc.draws += 1;
          else if (hostSideInMatch && m.winner === hostSideInMatch) sc.X += 1;
          else sc.O += 1;
          room.seriesScore = sc;
          room.scoredMatchId = m.id;
          if (room.matchId === m.id) {
            room.phase = "POST_MATCH";
            room.ready = { X: false, O: false };
            delete room.rematch;
          }
          await store.set(`room:${m.roomCode}`, JSON.stringify(room), ROOM_TTL_S);
          await store.del(`ticket:${room.host.h}`);
          if (room.guest) await store.del(`ticket:${room.guest.h}`);
        }
        return room;
      });
    };

    /** Tarafların takılı kozmetikleri. Yalnız slot->öğe kimliği; 60 sn önbellekli, hata maçı bozmaz. */
    const equippedOf = async (playerId: string | undefined): Promise<Record<string, string> | undefined> => {
      if (!playerId || !deps?.identityDb) return undefined;
      try {
        const key = `cos:${playerId}`;
        const hit = await store.get(key);
        if (hit) return JSON.parse(hit) as Record<string, string>;
        const eq = (await deps.identityDb.getProgress({ playerId, now })).equipped as Record<string, string>;
        const clean: Record<string, string> = {};
        for (const k of ["frame", "theme", "title", "seal"]) if (typeof eq?.[k] === "string") clean[k] = eq[k];
        await store.set(key, JSON.stringify(clean), 60);
        return clean;
      } catch {
        return undefined;
      }
    };
    /** Oyuncunun avatar kimliği: yalnız store'dan okunur (join'de yazılır); canlı yoklama DB'ye gitmez. */
    const avatarOf = async (playerId: string | undefined): Promise<string | undefined> => {
      if (!playerId) return undefined;
      try {
        return (await store.get(`av:${playerId}`)) ?? undefined;
      } catch {
        return undefined;
      }
    };
    const withAvatars = async (base: PublicMatch, m: MatchState): Promise<PublicMatch> => {
      if (!m.playerIds) return base;
      const [ax, ao] = await Promise.all([avatarOf(m.playerIds.X), avatarOf(m.playerIds.O)]);
      if (ax || ao) base.avatars = { ...(ax ? { X: ax } : {}), ...(ao ? { O: ao } : {}) };
      return base;
    };
    const withCosmetics = async (base: PublicMatch, m: MatchState): Promise<PublicMatch> => {
      if (m.playerIds) {
        const [cx, co] = await Promise.all([equippedOf(m.playerIds.X), equippedOf(m.playerIds.O)]);
        if (cx || co) base.cosmetics = { ...(cx ? { X: cx } : {}), ...(co ? { O: co } : {}) };
      }
      return base;
    };
    const withReward = async (base: PublicMatch, m: MatchState, side: Side): Promise<PublicMatch> => {
      if (m.winner === null || !m.playerIds) return base;
      try {
        const raw = await store.get(`rw:${m.id}`);
        const mine = raw ? (JSON.parse(raw) as Record<string, { xp: number; makara: number; ranked: boolean; ach?: PublicAchievementUnlock[] }>)[m.playerIds[side]] : undefined;
        if (mine && (mine.xp > 0 || mine.makara > 0 || mine.ach?.length)) {
          base.reward = { xp: mine.xp, makara: mine.makara, ranked: mine.ranked, ...(mine.ach?.length ? { ach: mine.ach } : {}) };
        }
      } catch { /* ödül satırı yoksa maç sonucu yine görünür */ }
      return base;
    };
    const enrichMatch = async (m: MatchState, side: Side): Promise<PublicMatch> => {
      const base = await withReward(await withAvatars(await withCosmetics(toPublic(m, side, now), m), m), m, side);
      if (!m.roomCode) return base;
      const raw = await store.get(`room:${m.roomCode}`);
      if (!raw) return base;
      let room = JSON.parse(raw) as Room;
      if (m.winner !== null && room.scoredMatchId !== m.id) {
        room = (await syncRoomAfterMatchFinish(m)) ?? room;
      }
      base.seriesScore = room.seriesScore ?? emptySeries();
      base.roomIsHost = room.host.h === h;
      if (room.phase === "LOBBY") {
        base.rematch = { meRequested: false, oppRequested: false, roomReturnedToLobby: true };
      } else if (room.phase === "PLAYING" && room.matchId && room.matchId !== m.id) {
        base.rematch = { meRequested: true, oppRequested: true, nextMatchId: room.matchId };
      } else if (room.phase === "POST_MATCH") {
        const expired = Boolean(room.rematch?.requestedAt && now - room.rematch.requestedAt > REMATCH_TIMEOUT_MS);
        const iAmHost = room.host.h === h;
        const meRequested = !expired && Boolean(iAmHost ? room.rematch?.X : room.rematch?.O);
        const oppRequested = !expired && Boolean(iAmHost ? room.rematch?.O : room.rematch?.X);
        base.rematch = {
          meRequested,
          oppRequested,
          ...(!expired && room.rematch?.requestedAt ? { expiresAt: room.rematch.requestedAt + REMATCH_TIMEOUT_MS } : {}),
        };
      }
      return base;
    };

    if (op === "room-create") {
      const rlP = await enforceOnlineRate(store, `rl:on:rc:p:${h}`, 8, 60);
      if (rlP === "redis-down") return json({ error: "busy" }, 503);
      if (rlP === "rate") return json({ error: "rate" }, 429);
      const rlIp = await enforceOnlineRate(store, `rl:on:rc:ip:${ip}`, 40, 60);
      if (rlIp === "redis-down") return json({ error: "busy" }, 503);
      if (rlIp === "rate") return json({ error: "rate" }, 429);
      if ((await store.incr("cap:rooms", ROOM_TTL_S)) > limits.roomsPer15Min) return json({ error: "lobby-full" }, 503);
      const cfg = cleanSettings(body);
      const isPublic = body.public === true;
      const title = cleanRoomTitle(body.title);
      const readyCheck = body.readyCheck === true;
      if (await store.get(`roomOf:${h}`)) {
        await leaveRoomInternal(h);
      }
      await store.del(`ticket:${h}`);
      await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
      const room: Room = {
        ...cfg,
        phase: "LOBBY",
        seriesScore: emptySeries(),
        sidesSwapped: false,
        host: { h, name: resolvedName(), ts: now, playerId },
        pub: isPublic,
        ...(title ? { title } : {}),
        ...(readyCheck ? { readyCheck: true } : {}),
      };
      const make = async (): Promise<string> => {
        for (let i = 0; i < 6; i++) {
          const c = newRoomCode();
          if (await store.setNx(`room:${c}`, JSON.stringify(room), ROOM_TTL_S * 1000)) return c;
        }
        return "";
      };
      let code = "";
      if (isPublic) {
        const r = await withLock(store, "lock:pub", async () => {
          const idx = await livePublic(store, await readIndex(store));
          if (idx.length >= limits.publicRooms) { await writeIndex(store, idx); return "lobby-full" as const; }
          const c = await make();
          if (c) await writeIndex(store, [...idx, { code: c, h, name: room.host.name, ...(title ? { title } : {}), mode: cfg.mode, lane: cfg.lane, clock: cfg.clock, ...(cfg.deck ? { deck: cfg.deck } : {}), ts: now }]);
          return c;
        });
        listCache.delete(store);
        if (r === "lobby-full") return json({ error: "lobby-full" }, 503);
        code = r;
      } else code = await make();
      if (!code) return json({ error: "busy" }, 503);
      await store.set(`roomOf:${h}`, code, ROOM_TTL_S);
      return json({ status: "waiting", code, ...(title ? { title } : {}) });
    }

    if (op === "rooms-list") {
      let c = listCache.get(store);
      if (!c || now - c.at > 4000 || now < c.at) {
        const idx = await readIndex(store);
        const live = await livePublic(store, idx);
        c = { at: now, rooms: live.slice(-10).reverse().map((e) => ({ code: e.code, h: e.h, name: e.name, ...(e.title ? { title: e.title } : {}), mode: e.mode, lane: e.lane, clock: e.clock, ...(e.deck ? { deck: e.deck } : {}), ageS: Math.max(0, Math.round((now - e.ts) / 1000)) })) };
        listCache.set(store, c);
      }
      const others = c.rooms.filter((r) => r.h !== h);
      // Engelleme (Apple 1.2): engellediğim ya da beni engelleyen kurucunun odası listemde görünmez
      const flags = others.length ? await store.mget(others.flatMap((r) => [`blk:${h}:${r.h}`, `blk:${r.h}:${h}`])) : [];
      return json({ rooms: others.filter((_, i) => !flags[i * 2] && !flags[i * 2 + 1]).map(({ h: _h, ...r }) => r) });
    }

    const launchRoomMatch = async (code: string, room: Room, guest: Ticket) => {
      const actualMode = resolveRoomMode(room.mode);
      const board = room.deck ? generateDeckBoard(room.deck, randomSeed()) : getBoardForMode(actualMode, undefined, actualMode === "CLASSIC" ? LANE_DIFFICULTY[room.lane] : undefined).board;
      const swapped = Boolean(room.sidesSwapped);
      const xPlayer = swapped ? guest : room.host;
      const oPlayer = swapped ? room.host : guest;
      const id = await startMatch(store, limits, now, {
        mode: actualMode,
        queueType: room.pub ? "room_public" : "room_private",
        ...(room.readyCheck ? { roomCode: code, roomHostHash: room.host.h } : {}),
        board,
        x: { name: xPlayer.name, authHash: xPlayer.h, playerId: xPlayer.playerId },
        o: { name: oPlayer.name, authHash: oPlayer.h, playerId: oPlayer.playerId },
        clockMs: room.clock * 1000,
        lane: actualMode === "CLASSIC" ? room.lane : null,
      });
      if (!id) return null;
      if (room.readyCheck) {
        room.phase = "PLAYING";
        room.matchId = id;
        room.ready = { X: false, O: false };
        delete room.rematch;
        delete room.bothSeatedAt;
        await store.set(`room:${code}`, JSON.stringify(room), ROOM_TTL_S);
        await store.set(`roomOf:${room.host.h}`, code, ROOM_TTL_S);
        await store.set(`roomOf:${guest.h}`, code, ROOM_TTL_S);
        await store.set(`hb:${room.host.h}`, "1", ROOM_TTL_S);
        await store.set(`hb:${guest.h}`, "1", ROOM_TTL_S);
      } else {
        await store.del(`room:${code}`);
        await store.del(`roomOf:${room.host.h}`);
        await store.del(`roomOf:${guest.h}`);
        await store.set(`roomfull:${code}`, "1", ROOM_TTL_S);
      }
      await store.set(`ticket:${room.host.h}`, id, 120);
      await store.set(`ticket:${guest.h}`, id, 120);
      return id;
    };

    if (op === "room-join") {
      const code = normCode(body.code);
      if (code.length !== ROOM_CODE_LEN) return json({ error: "code" }, 400);
      const rlP = await enforceOnlineRate(store, `rl:on:rj:p:${h}`, 20, 60);
      if (rlP === "redis-down") return json({ error: "busy" }, 503);
      if (rlP === "rate") return json({ error: "rate" }, 429);
      const rlIp = await enforceOnlineRate(store, `rl:on:rj:ip:${ip}`, 60, 60);
      if (rlIp === "redis-down") return json({ error: "busy" }, 503);
      if (rlIp === "rate") return json({ error: "rate" }, 429);
      const guest: Ticket = { h, name: resolvedName(), ts: now, playerId };
      const out = await withLock(store, `lock:room:${code}`, async () => {
        const raw = await store.get(`room:${code}`);
        if (!raw) return { error: ((await store.get(`roomfull:${code}`)) ? "room-full" : "room-gone") as "room-full" | "room-gone" };
        const room = JSON.parse(raw) as Room;
        if (room.host.h === h) return { error: "room-self" as const };
        // Apple 1.2: engelleyen ya da engellenen taraf aynı odaya giremez (sebep sızdırılmaz: oda yokmuş gibi yanıt)
        const [iBlocked, theyBlocked] = await store.mget([`blk:${h}:${room.host.h}`, `blk:${room.host.h}:${h}`]);
        if (iBlocked || theyBlocked) return { error: "room-gone" as const };
        if ((room.phase ?? "LOBBY") !== "LOBBY") {
          if (room.guest?.h === h) {
            await store.set(`hb:${h}`, "1", ROOM_TTL_S);
            if (room.phase === "PLAYING" && room.matchId) return { id: room.matchId, drop: false };
            return { lobby: toPublicLobby(room, code, "O", now), drop: false };
          }
          return { error: "room-full" as const };
        }
        if (!(await store.get(`hb:${room.host.h}`))) {
          // Kurucunun sekmesi kapanmış: oda kapatılır, listeden de düşer
          await store.del(`room:${code}`);
          await store.del(`roomOf:${room.host.h}`);
          return { error: "room-gone" as const, drop: room.pub };
        }
        if (room.guest) {
          if (room.guest.h === h) {
            await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
            return { lobby: toPublicLobby(room, code, "O", now), drop: false };
          }
          if (await store.get(`hb:${room.guest.h}`)) {
            return { error: "room-full" as const };
          }
          delete room.guest;
          delete room.ready;
          delete room.bothSeatedAt;
        }
        if (room.readyCheck) {
          room.guest = guest;
          room.phase = "LOBBY";
          room.ready = { X: false, O: false };
          room.bothSeatedAt = now;
          room.seriesScore = room.seriesScore ?? emptySeries();
          await store.set(`room:${code}`, JSON.stringify(room), ROOM_TTL_S);
          await store.set(`hb:${guest.h}`, "1", QUEUE_TTL_S);
          await store.set(`roomOf:${guest.h}`, code, ROOM_TTL_S);
          return { lobby: toPublicLobby(room, code, "O", now), drop: room.pub };
        }
        const id = await launchRoomMatch(code, room, guest);
        if (!id) return { error: "day-full" as const };
        return { id, drop: room.pub };
      });
      if ("drop" in out && out.drop) await dropFromIndex(store, code);
      if ("error" in out) {
        const st = out.error === "room-self" ? 409 : out.error === "room-full" ? 410 : out.error === "day-full" ? 503 : 404;
        return json({ error: out.error }, st);
      }
      if ("lobby" in out) return json({ status: "lobby", room: out.lobby } as JoinResponse);
      return json({ status: "matched", matchId: out.id } as JoinResponse);
    }

    if (op === "room-config") {
      const code = normCode(body.code);
      if (code.length !== ROOM_CODE_LEN) return json({ error: "code" }, 400);
      const cfg = cleanSettings(body);
      const hasTitle = body.title !== undefined;
      const nextTitle = hasTitle ? cleanRoomTitle(body.title) : undefined;
      let reindexRoom: Room | null = null;
      const out = await withLock(store, `lock:room:${code}`, async () => {
        const raw = await store.get(`room:${code}`);
        if (!raw) return { error: "room-gone" as const };
        const room = JSON.parse(raw) as Room;
        if (room.host.h !== h) return { error: "forbidden" as const };
        if ((room.phase ?? "LOBBY") !== "LOBBY") return { error: "not-lobby" as const };
        room.mode = cfg.mode;
        room.lane = cfg.lane;
        room.clock = cfg.clock;
        if (cfg.deck) room.deck = cfg.deck;
        else delete room.deck;
        if (hasTitle) {
          if (nextTitle) room.title = nextTitle;
          else delete room.title;
        }
        // Mod/süre değiştiği an iki tarafın ready bayrağı sıfırlanır
        room.ready = { X: false, O: false };
        if (room.guest) room.bothSeatedAt = now;
        await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
        await store.set(`room:${code}`, JSON.stringify(room), ROOM_TTL_S);
        if (room.pub && !room.guest) reindexRoom = room;
        return { lobby: toPublicLobby(room, code, "X", now) };
      });
      if (reindexRoom) await upsertPublicIndex(code, reindexRoom);
      if ("error" in out) {
        const st = out.error === "forbidden" ? 403 : out.error === "not-lobby" ? 409 : 404;
        return json({ error: out.error }, st);
      }
      return json({ status: "lobby", room: out.lobby } as JoinResponse);
    }

    if (op === "room-ready") {
      const code = normCode(body.code);
      if (code.length !== ROOM_CODE_LEN) return json({ error: "code" }, 400);
      const wantReady = body.ready !== false;
      const out = await withLock(store, `lock:room:${code}`, async () => {
        const raw = await store.get(`room:${code}`);
        if (!raw) {
          const t = await store.get(`ticket:${h}`);
          if (t) return { id: t, drop: false };
          return { error: "room-gone" as const };
        }
        const room = JSON.parse(raw) as Room;
        const mySide: Side | null = room.host.h === h ? "X" : room.guest?.h === h ? "O" : null;
        if (!mySide) return { error: "forbidden" as const };
        await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
        if (room.phase === "PLAYING" && room.matchId) {
          return { id: room.matchId, drop: false };
        }

        if (mySide === "X") {
          if (!room.guest || !(await store.get(`hb:${room.guest.h}`))) {
            delete room.guest;
            delete room.ready;
            delete room.bothSeatedAt;
            await store.set(`room:${code}`, JSON.stringify(room), ROOM_TTL_S);
            return { waiting: code, title: room.title, seriesScore: room.seriesScore ?? emptySeries() };
          }
        } else if (!(await store.get(`hb:${room.host.h}`))) {
          await store.del(`room:${code}`);
          await store.del(`roomOf:${h}`);
          return { error: "room-gone" as const, drop: room.pub };
        }

        const ready = { X: room.ready?.X ?? false, O: room.ready?.O ?? false, [mySide]: wantReady };
        room.ready = ready;
        if (ready.X && ready.O && room.guest) {
          const id = await launchRoomMatch(code, room, room.guest);
          if (!id) return { error: "day-full" as const };
          return { id, drop: room.pub };
        }
        await store.set(`room:${code}`, JSON.stringify(room), ROOM_TTL_S);
        return { lobby: toPublicLobby(room, code, mySide, now) };
      });
      if ("drop" in out && out.drop) await dropFromIndex(store, code);
      if ("error" in out) {
        const st = out.error === "forbidden" ? 403 : out.error === "day-full" ? 503 : 404;
        return json({ error: out.error }, st);
      }
      if ("id" in out) return json({ status: "matched", matchId: out.id } as JoinResponse);
      if ("waiting" in out) {
        return json({
          status: "waiting",
          roomCode: out.waiting,
          isHost: true,
          seriesScore: out.seriesScore,
          ...(out.title ? { title: out.title } : {}),
        } as JoinResponse);
      }
      return json({ status: "lobby", room: out.lobby } as JoinResponse);
    }

    if (op === "room-rematch") {
      const code = normCode(body.code);
      if (code.length !== ROOM_CODE_LEN) return json({ error: "code" }, 400);
      const clientMatchId = typeof body.matchId === "string" ? body.matchId : undefined;
      const out = await withLock(store, `lock:room:${code}`, async () => {
        const raw = await store.get(`room:${code}`);
        if (!raw) return { error: "room-gone" as const };
        const room = JSON.parse(raw) as Room;
        const mySide: Side | null = room.host.h === h ? "X" : room.guest?.h === h ? "O" : null;
        if (!mySide) return { error: "forbidden" as const };
        await store.set(`hb:${h}`, "1", ROOM_TTL_S);

        if (room.phase === "PLAYING" && room.matchId) {
          if (clientMatchId && room.matchId !== clientMatchId) {
            return { id: room.matchId };
          }
          const liveM = await loadMatch(store, room.matchId);
          if (!liveM || liveM.winner === null) return { error: "not-finished" as const };
          const sc = room.seriesScore ? { ...room.seriesScore } : emptySeries();
          if (room.scoredMatchId !== liveM.id) {
            const hostSideInMatch: Side | null = liveM.auth.X === room.host.h ? "X" : liveM.auth.O === room.host.h ? "O" : null;
            if (liveM.winner === "DRAW") sc.draws += 1;
            else if (hostSideInMatch && liveM.winner === hostSideInMatch) sc.X += 1;
            else sc.O += 1;
            room.seriesScore = sc;
            room.scoredMatchId = liveM.id;
          }
          room.phase = "POST_MATCH";
          room.ready = { X: false, O: false };
        }

        if (!room.guest || !(await store.get(`hb:${room.guest.h}`))) {
          return { error: "room-gone" as const };
        }
        if (mySide === "O" && !(await store.get(`hb:${room.host.h}`))) {
          return { error: "room-gone" as const };
        }
        if ((room.phase ?? "LOBBY") !== "POST_MATCH") {
          return { error: "not-post-match" as const };
        }

        const expired = Boolean(room.rematch?.requestedAt && now - room.rematch.requestedAt > REMATCH_TIMEOUT_MS);
        const rematch = expired
          ? { X: false, O: false, requestedAt: now }
          : {
              X: Boolean(room.rematch?.X),
              O: Boolean(room.rematch?.O),
              requestedAt: room.rematch?.requestedAt ?? now,
            };
        rematch[mySide] = true;
        room.rematch = rematch;

        if (rematch.X && rematch.O) {
          room.sidesSwapped = !room.sidesSwapped;
          const id = await launchRoomMatch(code, room, room.guest);
          if (!id) return { error: "day-full" as const };
          return { id };
        }

        await store.set(`room:${code}`, JSON.stringify(room), ROOM_TTL_S);
        const oppSide: Side = mySide === "X" ? "O" : "X";
        return {
          postMatch: {
            status: "post_match" as const,
            rematch: {
              meRequested: Boolean(rematch[mySide]),
              oppRequested: Boolean(rematch[oppSide]),
              expiresAt: rematch.requestedAt + REMATCH_TIMEOUT_MS,
            },
            seriesScore: room.seriesScore ?? emptySeries(),
          },
        };
      });
      if ("error" in out) {
        const st = out.error === "forbidden" ? 403 : out.error === "day-full" ? 503 : out.error === "room-gone" ? 404 : 409;
        return json({ error: out.error }, st);
      }
      if ("id" in out) return json({ status: "matched", matchId: out.id } as JoinResponse);
      return json(out.postMatch as JoinResponse);
    }

    if (op === "room-lobby") {
      const code = normCode(body.code);
      if (code.length !== ROOM_CODE_LEN) return json({ error: "code" }, 400);
      const out = await withLock(store, `lock:room:${code}`, async () => {
        const raw = await store.get(`room:${code}`);
        if (!raw) return { error: "room-gone" as const };
        const room = JSON.parse(raw) as Room;
        const mySide: Side | null = room.host.h === h ? "X" : room.guest?.h === h ? "O" : null;
        if (!mySide) return { error: "forbidden" as const };
        await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
        room.phase = "LOBBY";
        room.ready = { X: false, O: false };
        delete room.rematch;
        room.bothSeatedAt = room.guest ? now : undefined;
        await store.set(`room:${code}`, JSON.stringify(room), ROOM_TTL_S);
        await store.del(`ticket:${room.host.h}`);
        if (room.guest) {
          await store.del(`ticket:${room.guest.h}`);
          return { lobby: toPublicLobby(room, code, mySide, now) };
        }
        return { waiting: code, title: room.title, seriesScore: room.seriesScore ?? emptySeries(), isHost: mySide === "X" };
      });
      if ("error" in out) {
        const st = out.error === "forbidden" ? 403 : 404;
        return json({ error: out.error }, st);
      }
      if ("waiting" in out) {
        return json({
          status: "waiting",
          roomCode: out.waiting,
          isHost: out.isHost,
          seriesScore: out.seriesScore,
          ...(out.title ? { title: out.title } : {}),
        } as JoinResponse);
      }
      return json({ status: "lobby", room: out.lobby } as JoinResponse);
    }

    if (op === "room-leave") {
      const code = typeof body.code === "string" && body.code.trim() ? normCode(body.code) : undefined;
      await leaveRoomInternal(h, code);
      return json({ ok: true });
    }

    if (op === "match-rematch") {
      const id = body.id;
      if (typeof id !== "string" || !/^[a-f0-9]{16}$/.test(id)) return json({ error: "id" }, 400);
      const out = await withLock(store, `lock:m:${id}`, async () => {
        const m0 = await loadMatch(store, id);
        if (!m0) return { error: "gone" as const };
        const side: Side | null = m0.auth.X === h ? "X" : m0.auth.O === h ? "O" : null;
        if (!side) return { error: "forbidden" as const };
        if (m0.roomCode) return { error: "use-room-rematch" as const };
        let m = applyTimeouts(m0, now);
        if (m.winner === null) return { error: "not-finished" as const };
        if (m.rematch?.nextMatchId) return { id: m.rematch.nextMatchId };

        const expired = Boolean(m.rematch?.requestedAt && now - m.rematch.requestedAt > REMATCH_TIMEOUT_MS);
        const rematch: NonNullable<MatchState["rematch"]> = expired
          ? { X: false, O: false, requestedAt: now }
          : {
              X: Boolean(m.rematch?.X),
              O: Boolean(m.rematch?.O),
              requestedAt: m.rematch?.requestedAt ?? now,
            };
        rematch[side] = true;

        if (rematch.X && rematch.O) {
          // Rövanşta seçki yeni tohumla taze tahta verir; seçkisiz maçta aynı zorluk şeridi korunur
          const prevDeck = deckOfBoardId(m.board.id);
          const board = prevDeck
            ? generateDeckBoard(prevDeck.deckId, randomSeed())
            : getBoardForMode(m.mode, undefined, m.mode === "CLASSIC" && m.lane ? LANE_DIFFICULTY[m.lane] : undefined).board;
          const newId = await startMatch(store, limits, now, {
            mode: m.mode,
            queueType: m.queueType ?? "quick",
            board,
            x: { name: m.names.O, authHash: m.auth.O, playerId: m.playerIds?.O },
            o: { name: m.names.X, authHash: m.auth.X, playerId: m.playerIds?.X },
            h2h: (() => {
              const wins = { ...(m.h2h?.wins ?? {}) };
              const awardedBy = { ...(m.h2h?.awardedBy ?? {}) };
              let draws = m.h2h?.draws ?? 0;
              if (m.winner === "X" || m.winner === "O") {
                if (deriveBothFacts(m)[m.winner].rematchSeriesWonBy2) {
                  awardedBy[m.auth[m.winner]] = true;
                }
                wins[m.auth[m.winner]] = (wins[m.auth[m.winner]] ?? 0) + 1;
              } else {
                draws++;
              }
              return { wins, draws, ...(Object.keys(awardedBy).length ? { awardedBy } : {}) };
            })(),
            clockMs: m.clockMs,
            lane: m.lane,
          });
          if (!newId) return { error: "day-full" as const };
          rematch.nextMatchId = newId;
          m = { ...m, rematch };
          await saveMatch(store, m);
          return { id: newId };
        }
        m = { ...m, rematch };
        await saveMatch(store, m);
        return { match: toPublic(m, side, now) };
      });
      if ("error" in out) {
        const st = out.error === "forbidden" ? 403 : out.error === "day-full" ? 503 : out.error === "gone" ? 404 : 409;
        return json({ error: out.error }, st);
      }
      if ("id" in out) return json({ status: "matched", matchId: out.id } as JoinResponse);
      return json({
        status: "post_match",
        rematch: out.match.rematch ?? { meRequested: true, oppRequested: false },
        seriesScore: emptySeries(),
      } as JoinResponse);
    }

    if (op === "status") {
      // Yalnızca bilet kontrolü: eşleştirme `join`/`room-join`/`room-ready` anında yapılır, burada denenmez.
      await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
      const t = await store.get(`ticket:${h}`);
      if (t) return json({ status: "matched", matchId: t });
      const rc = await store.get(`roomOf:${h}`);
      if (rc) {
        const raw = await store.get(`room:${rc}`);
        if (raw) {
          const room = JSON.parse(raw) as Room;
          if (room.phase === "PLAYING" && room.matchId) {
            return json({ status: "matched", matchId: room.matchId });
          }
          if (room.guest) {
            if (room.host.h === h) {
              if (await store.get(`hb:${room.guest.h}`)) {
                return json({ status: "lobby", room: toPublicLobby(room, rc, "X", now) } as JoinResponse);
              }
              await withLock(store, `lock:room:${rc}`, async () => {
                const freshRaw = await store.get(`room:${rc}`);
                if (!freshRaw) return;
                const fresh = JSON.parse(freshRaw) as Room;
                delete fresh.guest;
                delete fresh.ready;
                delete fresh.rematch;
                delete fresh.bothSeatedAt;
                fresh.phase = "LOBBY";
                fresh.sidesSwapped = false;
                await store.set(`room:${rc}`, JSON.stringify(fresh), ROOM_TTL_S);
              });
            } else if (room.guest.h === h) {
              if (await store.get(`hb:${room.host.h}`)) {
                return json({ status: "lobby", room: toPublicLobby(room, rc, "O", now) } as JoinResponse);
              }
              await store.del(`roomOf:${h}`);
              return json({ status: "waiting" });
            }
          }
          return json({
            status: "waiting",
            roomCode: rc,
            isHost: room.host.h === h,
            seriesScore: room.seriesScore ?? emptySeries(),
            ...(room.title ? { title: room.title } : {}),
          } as JoinResponse);
        }
        await store.del(`roomOf:${h}`);
      }
      return json({ status: "waiting" });
    }

    if (op === "leave") {
      await leaveRoomInternal(h);
      return json({ ok: true });
    }

    if (op === "report") {
      // Apple 1.2 / Google UGC: oyuncu şikâyet edip rakibi engelleyebilir. Yalnızca kendi maçındaki rakip.
      const rlP = await enforceOnlineRate(store, `rl:on:rpt:p:${h}`, 6, 60);
      if (rlP === "redis-down") return json({ error: "busy" }, 503);
      if (rlP === "rate") return json({ error: "rate" }, 429);
      const rlIp = await enforceOnlineRate(store, `rl:on:rpt:ip:${ip}`, 30, 60);
      if (rlIp === "redis-down") return json({ error: "busy" }, 503);
      if (rlIp === "rate") return json({ error: "rate" }, 429);
      const id = body.id;
      const reason = body.reason;
      if (typeof id !== "string" || !/^[a-f0-9]{16}$/.test(id)) return json({ error: "id" }, 400);
      if (typeof reason !== "string" || !REPORT_REASONS.has(reason)) return json({ error: "reason" }, 400);
      const m = await loadMatch(store, id);
      if (!m) return json({ error: "gone" }, 404);
      const side: Side | null = m.auth.X === h ? "X" : m.auth.O === h ? "O" : null;
      if (!side) return json({ error: "forbidden" }, 403);
      const opp: Side = side === "X" ? "O" : "X";
      // Botlar ve boş koltuklar şikâyet edilemez
      if (!m.auth[opp] || m.auth[opp] === h) return json({ error: "no-opponent" }, 400);
      if ((await store.incr(`rptday:${h}`, 86_400)) > 20) return json({ error: "rate" }, 429);
      const fresh = await store.setNx(`rptd:${id}:${side}`, "1", REPORT_TTL_S * 1000);
      await store.set(`blk:${h}:${m.auth[opp]}`, "1", REPORT_TTL_S);
      if (fresh) {
        if (deps?.identityDb) {
          await withOneRetry("moderation-report", { matchId: id }, () =>
            deps.identityDb!.recordModerationReport({
              id: uuidV7(now),
              matchId: id,
              mode: m.mode,
              reporterHash: h,
              reportedHash: m.auth[opp],
              reportedName: m.names[opp],
              reason,
              now,
              expiresAt: now + REPORT_TTL_S * 1000,
            })
          );
        }
        await store.rpush(
          "reports",
          JSON.stringify({ t: now, matchId: id, mode: m.mode, reportedName: m.names[opp], reportedHash: m.auth[opp], reason }),
          REPORT_TTL_S,
          500
        );
      }
      return json({ ok: true, blocked: true });
    }

    if (op === "match" || op === "move" || op === "golden" || op === "forfeit") {
      const id = (op === "move" || op === "golden" || op === "forfeit" ? body.id : url.searchParams.get("id")) as unknown;
      if (typeof id !== "string" || !/^[a-f0-9]{16}$/.test(id)) return json({ error: "id" }, 400);
      if (op === "move" || op === "golden") {
        const rlMv = await enforceOnlineRate(store, `rl:on:mv:p:${h}`, 30, 60);
        if (rlMv === "redis-down") return json({ error: "busy" }, 503);
        if (rlMv === "rate") return json({ error: "rate" }, 429);
      }

      // Kilitsiz hızlı yol: yalnızca okuma. Süre dolmadıysa ve rakip görünüyorsa 2-3 komutla biter.
      if (op === "match") {
        const m0 = await loadMatch(store, id);
        if (!m0) return json({ error: "gone" }, 404);
        const side: Side | null = m0.auth.X === h ? "X" : m0.auth.O === h ? "O" : null;
        if (!side) return json({ error: "forbidden" }, 403);
        await store.set(`seen:${id}:${side}`, String(now), DISCONNECT_S);
        let needsWrite = false;
        if (m0.winner === null) {
          if (m0.deadline > 0 && now > m0.deadline) needsWrite = true;
          else if (now - m0.createdAt > DISCONNECT_S * 1000) {
            const opp: Side = side === "X" ? "O" : "X";
            needsWrite = !(await store.get(`seen:${id}:${opp}`));
          }
        }
        if (!needsWrite) return json(await enrichMatch(m0, side));
      }

      return await withLock(store, `lock:m:${id}`, async () => {
        const m0 = await loadMatch(store, id);
        if (!m0) return json({ error: "gone" }, 404);
        const side: Side | null = m0.auth.X === h ? "X" : m0.auth.O === h ? "O" : null;
        if (!side) return json({ error: "forbidden" }, 403);
        await store.set(`seen:${id}:${side}`, String(now), DISCONNECT_S);

        let m = m0;
        let result: MoveResponse | null = null;
        if (op === "move") {
          const cell = typeof body.cell === "number" ? body.cell : NaN;
          const r = applyMove(m, side, cell, String(body.answer ?? body.movieId ?? ""), now);
          m = r.state;
          result = { ok: r.ok, code: r.code, match: await withCosmetics(toPublic(m, side, now), m) };
        } else if (op === "golden") {
          const r = applyGoldenReelAnswer(m, side, String(body.movieId ?? ""), now);
          m = r.state;
          result = { ok: r.ok, code: r.code, match: await withCosmetics(toPublic(m, side, now), m) };
        } else if (op === "forfeit") {
          m = forfeit(m, side);
        } else {
          m = applyTimeouts(m, now);
        }
        // Rakip 45 sn'dir hiç görünmediyse (sekme kapandı, bağlantı koptu) maç onun aleyhine biter
        if (m.winner === null && now - m.createdAt > DISCONNECT_S * 1000) {
          const opp: Side = side === "X" ? "O" : "X";
          if (!(await store.get(`seen:${id}:${opp}`))) m = { ...forfeit(m, opp), endedBy: "abandoned" };
        }
        if (m !== m0) await saveMatch(store, m);

        if (m0.winner === null && m.winner !== null) {
          await syncRoomAfterMatchFinish(m);
        }

        if (m0.winner === null && m.winner !== null && deps?.identityDb && m.playerIds) {
          // İki yazım birbirinden bağımsız ve maç kimliğiyle idempotent; kilit süresi (4 sn) içinde art arda beklemek yerine birlikte çalışır.
          const idb = deps.identityDb;
          const pids = m.playerIds;
          const utcDay = new Date(now).toISOString().slice(0, 10);
          const validMoves = m.usedMovieIds.length;
          const durationMs = Math.max(0, now - m.createdAt);
          const endedBy = m.endedBy === "abandoned" && validMoves < 2 ? "aborted" : (m.endedBy ?? "line");
          const winner = m.winner;
          const progression = withOneRetry("match-progression", { matchId: m.id, mode: m.mode }, async () => {
            const r = await idb.recordMatchProgression({ matchId: m.id, queueType: m.queueType ?? "quick", utcDay, xId: pids.X, oId: pids.O, winner, validMoves, durationMs, endedBy, mode: m.mode, now, facts: deriveBothFacts(m) });
            // Rakip sonucu yoklamayla alır: oyuncu başına ödül özeti kısa süre saklanır (ham puan yok).
            const rw: Record<string, { xp: number; makara: number; ranked: boolean; ach?: PublicAchievementUnlock[] }> = {};
            for (const [pid, sm] of Object.entries(r.summaries ?? {})) {
              rw[pid] = { xp: sm.xp, makara: sm.makara, ranked: sm.ranked };
              if (sm.achievements?.length) rw[pid].ach = sm.achievements.flatMap((u) => { const d = ACH_BY_ID.get(u.id); return d ? [{ id: u.id, step: u.step, steps: d.steps.length, makara: u.makara, tr: d.tr, en: d.en }] : []; });
            }
            if (Object.keys(rw).length) await store.set(`rw:${m.id}`, JSON.stringify(rw), MATCH_TTL_S);
          });
          const writes: Promise<unknown>[] = [progression];
          if (winner !== "DRAW") {
            const loseSide: Side = winner === "X" ? "O" : "X";
            writes.push(
              withOneRetry("match-progress-legacy", { matchId: m.id }, () =>
                idb.recordMatchProgress({ matchId: m.id, queueType: m.queueType ?? "quick", utcDay, winnerId: pids[winner], loserId: pids[loseSide], validMoves, durationMs, endedBy, now })
              ),
            );
          }
          // Yanıt dönmeden önce iki yazım (ve gerekirse 1 yeniden deneme) tamamlanır; Serverless yarıda kesmez.
          await Promise.all(writes);
        }

        const enriched = await enrichMatch(m, side);
        if (result) return json({ ...result, match: enriched });
        return json(enriched);
      });
    }

    return json({ error: "op" }, 400);
  } catch {
    return json({ error: "busy" }, 503);
  }
}
