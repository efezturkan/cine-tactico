/**
 * Misafir eşleşme sunucusunun tüm mantığı. Vercel işlevi ve yerel test sunucusu aynı fonksiyonu çağırır.
 * Web üretiminde kimlik `HttpOnly` imzalı `cc_sid` çereziyle doğrulanır; canlı hamle/yoklama uçları
 * 0 DB sorgusuyla (yalnız HMAC + Redis) çalışır, maç başlangıçları 1 kez `token_version` doğrular.
 *
 * Ücretsiz katman bütçesi (Upstash: ayda 500K komut): okuma yolları kilitsiz ve ucuzdur (bir `match` yoklaması
 * 2-3 komut), hız sınırı bellekte tutulur (Redis'e yazmaz), günlük maç ve oda sayısı sınırlıdır, her anahtarın
 * ömrü vardır (terk edilen oda/maç kendiliğinden silinir).
 */
import policy from "../../../data/crawlerPolicy.json";
import { getBoardForMode } from "@/data/boards";
import { Store } from "./store";
import { MatchState, createMatch, applyMove, applyGoldenReelAnswer, applyTimeouts, forfeit, toPublic } from "./engine";
import { cleanNick } from "../shared/nicknames";
import {
  MATCH_TTL_S, QUEUE_TTL_S, DISCONNECT_S, ROOM_CODE_LEN, DEFAULT_ROOM, DEFAULT_LIMITS, cleanRoomTitle,
  OnlineMode, QuickQueueMode, RoomMode, Lane, ClockSeconds, RoomSettings, PublicRoom, PublicRoomLobby, Limits, Side, JoinResponse, MoveResponse,
} from "../shared/protocol";
import type { IdentityDb } from "../../identity/server/db";
import { buildClearCookie, parseCookieHeader, verifySessionToken } from "../../identity/server/session";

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
  return cleanNick(typeof raw === "string" ? raw : "") || `Guest${Math.floor(1000 + Math.random() * 9000)}`;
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
  const mode: RoomMode = b.mode === "REVERSE_CAST" ? "REVERSE_CAST" : "CLASSIC";
  const lane: Lane = b.lane === "CAYLAK" || b.lane === "SINEFIL" || b.lane === "SEYIRCI" ? b.lane : DEFAULT_ROOM.lane;
  const clock: ClockSeconds = b.clock === 30 || b.clock === 0 || b.clock === 12 ? b.clock : DEFAULT_ROOM.clock;
  return { mode, lane, clock };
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

// ── Hız sınırı: bellekte (Redis komutu harcamaz). Sunucusuz örnekler ayrı sayar; kaba koruma yeter. ──
const hits = new Map<string, { n: number; reset: number }>();
function allow(key: string, max: number, windowMs: number, now: number): boolean {
  if (hits.size > 5000) Array.from(hits.entries()).forEach(([k, v]) => { if (v.reset < now) hits.delete(k); });
  const e = hits.get(key);
  if (!e || e.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return true; }
  e.n++;
  return e.n <= max;
}

interface Ticket { h: string; name: string; ts: number; playerId?: string }

async function loadMatch(store: Store, id: string): Promise<MatchState | null> {
  const raw = await store.get(`m:${id}`);
  return raw ? (JSON.parse(raw) as MatchState) : null;
}
const saveMatch = (store: Store, m: MatchState) => store.set(`m:${m.id}`, JSON.stringify(m), MATCH_TTL_S);

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_TTL_S = 900;
const normCode = (c: unknown) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, ROOM_CODE_LEN);
function newRoomCode(): string {
  const b = crypto.getRandomValues(new Uint8Array(ROOM_CODE_LEN));
  return Array.from(b).map((x) => ROOM_ALPHABET[x % ROOM_ALPHABET.length]).join("");
}
interface Room extends RoomSettings {
  host: Ticket;
  pub: boolean;
  title?: string;
  readyCheck?: boolean;
  guest?: Ticket;
  ready?: { X: boolean; O: boolean };
}

function toPublicLobby(room: Room, code: string, me: Side): PublicRoomLobby {
  return {
    code,
    ...(room.title ? { title: room.title } : {}),
    mode: room.mode,
    lane: room.lane,
    clock: room.clock,
    pub: room.pub,
    me,
    hostName: room.host.name,
    guestName: room.guest?.name || "Guest",
    readyX: Boolean(room.ready?.X),
    readyO: Boolean(room.ready?.O),
  };
}

// ── Açık oda dizini: tek anahtar, özetiyle birlikte (liste 2 komutla okunur: GET + MGET) ──
interface IndexEntry { code: string; h: string; name: string; title?: string; mode: RoomMode; lane: Lane; clock: ClockSeconds; ts: number }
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
  const dayKey = `cap:day:${new Date(now).toISOString().slice(0, 10)}`;
  if ((await store.incr(dayKey, 90_000)) > limits.dailyMatches) return null;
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
  for (let i = 0; i < 64; i++) {
    const raw = await store.lpop(queueKey);
    if (!raw) return null;
    let t: Ticket;
    try { t = JSON.parse(raw) as Ticket; } catch { continue; }
    if (!t || t.h === me.h) continue;
    if (!(await store.get(`hb:${t.h}`))) continue; // koptu
    if (await store.get(`ticket:${t.h}`)) continue; // zaten eşleşmiş
    const { board } = getBoardForMode(matchMode);
    const id = await startMatch(store, limits, now, {
      mode: matchMode,
      queueType: "quick",
      board,
      x: { name: t.name, authHash: t.h, playerId: t.playerId },
      o: { name: me.name, authHash: me.h, playerId: me.playerId },
    });
    if (!id) { await store.rpush(queueKey, raw, QUEUE_TTL_S * 4, 64); return "day-full"; }
    await store.set(`ticket:${t.h}`, id, 120);
    await store.set(`ticket:${me.h}`, id, 120);
    return id;
  }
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
const QUEUE_LIST_TTL_S = QUEUE_TTL_S * 4;
const GET_OPS = new Set(["ping", "status", "rooms-list", "match"]);
const POST_OPS = new Set(["join", "room-create", "room-join", "room-ready", "leave", "move", "golden", "forfeit"]);

function clientIp(req: Request): string {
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

export async function handle(
  req: Request,
  store: Store,
  now: number = Date.now(),
  limitsIn: Partial<Limits> = {},
  deps?: OnlineHandlerDeps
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
    if (sfs === "cross-site") return json({ error: "origin" }, 403);
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "origin" }, 403);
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
    const rawCookie = parseCookieHeader(req.headers.get("cookie"));
    const v = await verifySessionToken(rawCookie, deps!.sessionSecret!, now);
    if (op === "rooms-list") {
      // Açık oda listesi salt-okunur ve 0 DB maliyetlidir; oturum yoksa da listeler.
      if (v.valid) {
        playerId = v.payload.pid;
        h = await sha256(playerId);
      }
    } else {
      if (!v.valid) {
        return json({ error: "unauthorized" }, 401, v.reason !== "missing" ? [buildClearCookie(secure)] : []);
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
          return json({ error: "unauthorized" }, 401, [buildClearCookie(secure)]);
        }
        authoritativeName = rec.player.handle;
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
      if (!allow(`join:${ip}`, 12, 60_000, now)) return json({ error: "rate" }, 429);
      const me: Ticket = { h, name: resolvedName(), ts: now, playerId };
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

    if (op === "room-create") {
      if (!allow(`room:${ip}`, 8, 60_000, now)) return json({ error: "rate" }, 429);
      if ((await store.incr("cap:rooms", ROOM_TTL_S)) > limits.roomsPer15Min) return json({ error: "lobby-full" }, 503);
      const cfg = cleanSettings(body);
      const isPublic = body.public === true;
      const title = cleanRoomTitle(body.title);
      const readyCheck = body.readyCheck === true;
      const old = await store.get(`roomOf:${h}`);
      if (old) {
        await withLock(store, `lock:room:${old}`, async () => {
          const oldRaw = await store.get(`room:${old}`);
          if (oldRaw) {
            const oldRoom = JSON.parse(oldRaw) as Room;
            if (oldRoom.host.h === h) await store.del(`room:${old}`);
            else if (oldRoom.guest?.h === h) {
              delete oldRoom.guest;
              delete oldRoom.ready;
              await store.set(`room:${old}`, JSON.stringify(oldRoom), ROOM_TTL_S);
            }
          }
        });
        await dropFromIndex(store, old);
      }
      await store.del(`ticket:${h}`);
      await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
      const room: Room = {
        ...cfg,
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
          if (c) await writeIndex(store, [...idx, { code: c, h, name: room.host.name, ...(title ? { title } : {}), mode: cfg.mode, lane: cfg.lane, clock: cfg.clock, ts: now }]);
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
        c = { at: now, rooms: live.slice(-10).reverse().map((e) => ({ code: e.code, h: e.h, name: e.name, ...(e.title ? { title: e.title } : {}), mode: e.mode, lane: e.lane, clock: e.clock, ageS: Math.max(0, Math.round((now - e.ts) / 1000)) })) };
        listCache.set(store, c);
      }
      return json({ rooms: c.rooms.filter((r) => r.h !== h).map(({ h: _h, ...r }) => r) });
    }

    const launchRoomMatch = async (code: string, room: Room, guest: Ticket) => {
      const { board } = getBoardForMode(room.mode, undefined, LANE_DIFFICULTY[room.lane]);
      const id = await startMatch(store, limits, now, {
        mode: room.mode,
        queueType: room.pub ? "room_public" : "room_private",
        board,
        x: { name: room.host.name, authHash: room.host.h, playerId: room.host.playerId },
        o: { name: guest.name, authHash: guest.h, playerId: guest.playerId },
        clockMs: room.clock * 1000,
        lane: room.mode === "CLASSIC" ? room.lane : null,
      });
      if (!id) return null;
      await store.del(`room:${code}`);
      await store.del(`roomOf:${room.host.h}`);
      await store.del(`roomOf:${guest.h}`);
      await store.set(`roomfull:${code}`, "1", ROOM_TTL_S);
      await store.set(`ticket:${room.host.h}`, id, 120);
      await store.set(`ticket:${guest.h}`, id, 120);
      return id;
    };

    if (op === "room-join") {
      const code = normCode(body.code);
      if (code.length !== ROOM_CODE_LEN) return json({ error: "code" }, 400);
      const guest: Ticket = { h, name: resolvedName(), ts: now, playerId };
      const out = await withLock(store, `lock:room:${code}`, async () => {
        const raw = await store.get(`room:${code}`);
        if (!raw) return { error: ((await store.get(`roomfull:${code}`)) ? "room-full" : "room-gone") as "room-full" | "room-gone" };
        const room = JSON.parse(raw) as Room;
        if (room.host.h === h) return { error: "room-self" as const };
        if (!(await store.get(`hb:${room.host.h}`))) {
          // Kurucunun sekmesi kapanmış: oda kapatılır, listeden de düşer
          await store.del(`room:${code}`);
          await store.del(`roomOf:${room.host.h}`);
          return { error: "room-gone" as const, drop: room.pub };
        }
        if (room.guest) {
          if (room.guest.h === h) {
            await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
            return { lobby: toPublicLobby(room, code, "O"), drop: false };
          }
          if (await store.get(`hb:${room.guest.h}`)) {
            return { error: "room-full" as const };
          }
          delete room.guest;
          delete room.ready;
        }
        if (room.readyCheck) {
          room.guest = guest;
          room.ready = { X: false, O: false };
          await store.set(`room:${code}`, JSON.stringify(room), ROOM_TTL_S);
          await store.set(`hb:${guest.h}`, "1", QUEUE_TTL_S);
          await store.set(`roomOf:${guest.h}`, code, ROOM_TTL_S);
          return { lobby: toPublicLobby(room, code, "O"), drop: room.pub };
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

        if (mySide === "X") {
          if (!room.guest || !(await store.get(`hb:${room.guest.h}`))) {
            delete room.guest;
            delete room.ready;
            await store.set(`room:${code}`, JSON.stringify(room), ROOM_TTL_S);
            return { waiting: code, title: room.title };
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
        return { lobby: toPublicLobby(room, code, mySide) };
      });
      if ("drop" in out && out.drop) await dropFromIndex(store, code);
      if ("error" in out) {
        const st = out.error === "forbidden" ? 403 : out.error === "day-full" ? 503 : 404;
        return json({ error: out.error }, st);
      }
      if ("id" in out) return json({ status: "matched", matchId: out.id } as JoinResponse);
      if ("waiting" in out) return json({ status: "waiting", roomCode: out.waiting, ...(out.title ? { title: out.title } : {}) } as JoinResponse);
      return json({ status: "lobby", room: out.lobby } as JoinResponse);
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
          if (room.guest) {
            if (room.host.h === h) {
              if (await store.get(`hb:${room.guest.h}`)) {
                return json({ status: "lobby", room: toPublicLobby(room, rc, "X") } as JoinResponse);
              }
              await withLock(store, `lock:room:${rc}`, async () => {
                const freshRaw = await store.get(`room:${rc}`);
                if (!freshRaw) return;
                const fresh = JSON.parse(freshRaw) as Room;
                delete fresh.guest;
                delete fresh.ready;
                await store.set(`room:${rc}`, JSON.stringify(fresh), ROOM_TTL_S);
              });
            } else if (room.guest.h === h) {
              if (await store.get(`hb:${room.host.h}`)) {
                return json({ status: "lobby", room: toPublicLobby(room, rc, "O") } as JoinResponse);
              }
              await store.del(`roomOf:${h}`);
              return json({ status: "waiting" });
            }
          }
          return json({ status: "waiting", roomCode: rc, ...(room.title ? { title: room.title } : {}) });
        }
        await store.del(`roomOf:${h}`);
      }
      return json({ status: "waiting" });
    }

    if (op === "leave") {
      await store.del(`hb:${h}`);
      await store.del(`ticket:${h}`);
      const rc = await store.get(`roomOf:${h}`);
      if (rc) {
        let isPub = false;
        await withLock(store, `lock:room:${rc}`, async () => {
          const raw = await store.get(`room:${rc}`);
          if (!raw) return;
          const room = JSON.parse(raw) as Room;
          if (room.host.h !== h && room.guest?.h === h) {
            delete room.guest;
            delete room.ready;
            await store.set(`room:${rc}`, JSON.stringify(room), ROOM_TTL_S);
            return;
          }
          isPub = !!room.pub;
          await store.del(`room:${rc}`);
        });
        await store.del(`roomOf:${h}`);
        if (isPub) await dropFromIndex(store, rc);
      }
      return json({ ok: true });
    }

    if (op === "match" || op === "move" || op === "golden" || op === "forfeit") {
      const id = (op === "move" || op === "golden" || op === "forfeit" ? body.id : url.searchParams.get("id")) as unknown;
      if (typeof id !== "string" || !/^[a-f0-9]{16}$/.test(id)) return json({ error: "id" }, 400);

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
        if (!needsWrite) return json(toPublic(m0, side, now));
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
          result = { ok: r.ok, code: r.code, match: toPublic(m, side, now) };
        } else if (op === "golden") {
          const r = applyGoldenReelAnswer(m, side, String(body.movieId ?? ""), now);
          m = r.state;
          result = { ok: r.ok, code: r.code, match: toPublic(m, side, now) };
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

        if (m0.winner === null && m.winner !== null && deps?.identityDb && m.playerIds && m.winner !== "DRAW") {
          const winSide = m.winner;
          const loseSide: Side = winSide === "X" ? "O" : "X";
          const endedReason =
            m.endedBy === "abandoned" && m.usedMovieIds.length < 2
              ? "aborted"
              : (m.endedBy ?? "line");
          await deps.identityDb
            .recordMatchProgress({
              matchId: m.id,
              queueType: m.queueType ?? "quick",
              utcDay: new Date(now).toISOString().slice(0, 10),
              winnerId: m.playerIds[winSide],
              loserId: m.playerIds[loseSide],
              validMoves: m.usedMovieIds.length,
              durationMs: Math.max(0, now - m.createdAt),
              endedBy: endedReason,
              now,
            })
            .catch(() => {});
        }

        if (result) return json({ ...result, match: toPublic(m, side, now) });
        return json(toPublic(m, side, now));
      });
    }

    return json({ error: "op" }, 400);
  } catch {
    return json({ error: "busy" }, 503);
  }
}
