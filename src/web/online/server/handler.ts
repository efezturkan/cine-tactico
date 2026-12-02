/**
 * Misafir eşleşme sunucusunun tüm mantığı. Vercel işlevi ve yerel test sunucusu aynı fonksiyonu çağırır.
 * Hesap yok: kimlik, tarayıcının ürettiği gizli `pid`; depoda yalnızca SHA-256 özeti durur.
 */
import { getBoardForMode } from "@/data/boards";
import { Store } from "./store";
import { MatchState, createMatch, applyMove, applyTimeouts, forfeit, toPublic } from "./engine";
import { MATCH_TTL_S, QUEUE_TTL_S, DISCONNECT_S, ROOM_CODE_LEN, DEFAULT_ROOM, OnlineMode, RoomMode, Lane, ClockSeconds, RoomSettings, PublicRoom, Side, JoinResponse, MoveResponse } from "../shared/protocol";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function cleanName(raw: unknown): string {
  const s = String(raw ?? "").replace(/[^A-Za-z0-9\u00C0-\u024F\u0130\u0131 _.\-#]/g, "").trim().slice(0, 18);
  return s || `Guest${Math.floor(1000 + Math.random() * 9000)}`;
}

const validPid = (p: unknown): p is string => typeof p === "string" && /^[a-f0-9]{32,64}$/.test(p);
const validMode = (m: unknown): m is OnlineMode => m === "CLASSIC" || m === "CINE_CONCEPT" || m === "REVERSE_CAST";
const LANE_DIFFICULTY: Record<Lane, "EASY" | "MEDIUM" | "HARD"> = { CAYLAK: "EASY", SEYIRCI: "MEDIUM", SINEFIL: "HARD" };
/** Oda ayarı beyaz liste: bilinmeyen değer varsayılana düşer, istemciye güvenilmez. */
function cleanSettings(b: Record<string, unknown>): RoomSettings {
  const mode: RoomMode = b.mode === "REVERSE_CAST" ? "REVERSE_CAST" : "CLASSIC";
  const lane: Lane = b.lane === "CAYLAK" || b.lane === "SINEFIL" || b.lane === "SEYIRCI" ? b.lane : DEFAULT_ROOM.lane;
  const clock: ClockSeconds = b.clock === 30 || b.clock === 0 || b.clock === 60 ? b.clock : DEFAULT_ROOM.clock;
  return { mode, lane, clock };
}

async function withLock<T>(store: Store, key: string, fn: () => Promise<T>): Promise<T> {
  for (let i = 0; i < 25; i++) {
    if (await store.setNx(key, "1", 4000)) {
      try { return await fn(); } finally { await store.del(key); }
    }
    await new Promise((r) => setTimeout(r, 40));
  }
  throw new Error("busy");
}

interface Ticket { h: string; name: string; ts: number }

async function loadMatch(store: Store, id: string): Promise<MatchState | null> {
  const raw = await store.get(`m:${id}`);
  return raw ? (JSON.parse(raw) as MatchState) : null;
}
const saveMatch = (store: Store, m: MatchState) => store.set(`m:${m.id}`, JSON.stringify(m), MATCH_TTL_S);

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_TTL_S = 900;
const PUB_MAX = 30;
const normCode = (c: unknown) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, ROOM_CODE_LEN);
function newRoomCode(): string {
  const b = crypto.getRandomValues(new Uint8Array(ROOM_CODE_LEN));
  return Array.from(b).map((x) => ROOM_ALPHABET[x % ROOM_ALPHABET.length]).join("");
}
interface Room extends RoomSettings { host: Ticket; pub: boolean }

/** Sırada bekleyen biri varsa eşleştirir; yoksa `null`. Kilit altında çağrılır. */
async function tryPair(store: Store, mode: OnlineMode, me: Ticket, now: number): Promise<string | null> {
  for (let i = 0; i < 8; i++) {
    const raw = await store.lpop(`q:${mode}`);
    if (!raw) return null;
    const t = JSON.parse(raw) as Ticket;
    if (t.h === me.h) continue;
    if (!(await store.get(`hb:${t.h}`))) continue; // koptu
    if (await store.get(`ticket:${t.h}`)) continue; // zaten eşleşmiş
    const { board } = getBoardForMode(mode);
    const idBytes = crypto.getRandomValues(new Uint8Array(8));
    const id = Array.from(idBytes).map((b) => b.toString(16).padStart(2, "0")).join("");
    const match = createMatch({ id, mode, board, x: { name: t.name, authHash: t.h }, o: { name: me.name, authHash: me.h }, now });
    await saveMatch(store, match);
    await store.set(`ticket:${t.h}`, id, 120);
    await store.set(`ticket:${me.h}`, id, 120);
    return id;
  }
  return null;
}

export async function handle(req: Request, store: Store, now: number = Date.now()): Promise<Response> {
  const url = new URL(req.url);
  const op = url.searchParams.get("op") || "";
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  if ((await store.incr(`rl:${ip}`, 10)) > 120) return json({ error: "rate" }, 429);

  let body: Record<string, unknown> = {};
  if (req.method === "POST") {
    try { body = (await req.json()) as Record<string, unknown>; } catch { return json({ error: "json" }, 400); }
  }
  const pid = (req.method === "POST" ? body.pid : url.searchParams.get("pid")) as unknown;
  if (op !== "ping" && !validPid(pid)) return json({ error: "pid" }, 400);
  if (op === "ping") return json({ ok: true, now });
  const h = await sha256(pid as string);

  try {
    if (op === "join") {
      const mode = body.mode;
      if (!validMode(mode)) return json({ error: "mode" }, 400);
      const me: Ticket = { h, name: cleanName(body.name), ts: now };
      await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
      await store.del(`ticket:${h}`);
      const id = await withLock(store, "lock:pair", async () => {
        const found = await tryPair(store, mode, me, now);
        if (!found) await store.rpush(`q:${mode}`, JSON.stringify(me));
        return found;
      });
      const res: JoinResponse = id ? { status: "matched", matchId: id } : { status: "waiting" };
      return json(res);
    }

    if (op === "room-create") {
      const cfg = cleanSettings(body);
      const isPublic = body.public === true;
      const old = await store.get(`roomOf:${h}`);
      if (old) await store.del(`room:${old}`);
      await store.del(`ticket:${h}`);
      await store.set(`hb:${h}`, "1", ROOM_TTL_S);
      let code = "";
      const room: Room = { ...cfg, host: { h, name: cleanName(body.name), ts: now }, pub: isPublic };
      for (let i = 0; i < 6; i++) {
        const c = newRoomCode();
        if (await store.setNx(`room:${c}`, JSON.stringify(room), ROOM_TTL_S * 1000)) { code = c; break; }
      }
      if (!code) return json({ error: "busy" }, 503);
      await store.set(`roomOf:${h}`, code, ROOM_TTL_S);
      if (isPublic) {
        await withLock(store, "lock:pub", async () => {
          const idx = JSON.parse((await store.get("pub:index")) || "[]") as { code: string; ts: number }[];
          idx.push({ code, ts: now });
          await store.set("pub:index", JSON.stringify(idx.slice(-PUB_MAX)), ROOM_TTL_S);
        });
      }
      return json({ status: "waiting", code });
    }

    if (op === "rooms-list") {
      const idx = JSON.parse((await store.get("pub:index")) || "[]") as { code: string; ts: number }[];
      const out: PublicRoom[] = [];
      for (const e of idx.slice().reverse()) {
        if (out.length >= 10) break;
        const raw = await store.get(`room:${e.code}`);
        if (!raw) continue;
        const r = JSON.parse(raw) as Room;
        if (!r.pub || r.host.h === h || !(await store.get(`hb:${r.host.h}`))) continue; // kurucu gitmiş ya da kendi odan
        out.push({ code: e.code, name: r.host.name, mode: r.mode, lane: r.lane, clock: r.clock, ageS: Math.max(0, Math.round((now - e.ts) / 1000)) });
      }
      return json({ rooms: out });
    }

    if (op === "room-join") {
      const code = normCode(body.code);
      if (code.length !== ROOM_CODE_LEN) return json({ error: "code" }, 400);
      const guest: Ticket = { h, name: cleanName(body.name), ts: now };
      const out = await withLock(store, `lock:room:${code}`, async () => {
        const raw = await store.get(`room:${code}`);
        if (!raw) return { error: ((await store.get(`roomfull:${code}`)) ? "room-full" : "room-gone") as "room-full" | "room-gone" };
        const room = JSON.parse(raw) as Room;
        if (room.host.h === h) return { error: "room-self" as const };
        if (!(await store.get(`hb:${room.host.h}`))) { await store.del(`room:${code}`); return { error: "room-gone" as const }; }
        await store.del(`room:${code}`);
        await store.del(`roomOf:${room.host.h}`);
        await store.set(`roomfull:${code}`, "1", ROOM_TTL_S);
        const { board } = getBoardForMode(room.mode, undefined, LANE_DIFFICULTY[room.lane]);
        const id = Array.from(crypto.getRandomValues(new Uint8Array(8))).map((b) => b.toString(16).padStart(2, "0")).join("");
        const match = createMatch({
          id, mode: room.mode, board,
          x: { name: room.host.name, authHash: room.host.h }, o: { name: guest.name, authHash: guest.h },
          now, clockMs: room.clock * 1000, lane: room.mode === "CLASSIC" ? room.lane : null,
        });
        await saveMatch(store, match);
        await store.set(`ticket:${room.host.h}`, id, 120);
        await store.set(`ticket:${guest.h}`, id, 120);
        return { id };
      });
      if ("error" in out) return json({ error: out.error }, out.error === "room-self" ? 409 : out.error === "room-full" ? 410 : 404);
      return json({ status: "matched", matchId: out.id } as JoinResponse);
    }

    if (op === "status") {
      await store.set(`hb:${h}`, "1", QUEUE_TTL_S);
      const t = await store.get(`ticket:${h}`);
      if (t) return json({ status: "matched", matchId: t });
      const mode = url.searchParams.get("mode");
      if (validMode(mode)) {
        const me: Ticket = { h, name: cleanName(url.searchParams.get("name")), ts: now };
        const id = await withLock(store, "lock:pair", async () => (await store.get(`ticket:${h}`)) ?? (await tryPair(store, mode, me, now)));
        if (id) return json({ status: "matched", matchId: id });
      }
      return json({ status: "waiting" });
    }

    if (op === "leave") {
      await store.del(`hb:${h}`);
      await store.del(`ticket:${h}`);
      const rc = await store.get(`roomOf:${h}`);
      if (rc) { await store.del(`room:${rc}`); await store.del(`roomOf:${h}`); }
      return json({ ok: true });
    }

    if (op === "match" || op === "move" || op === "forfeit") {
      const id = (op === "move" || op === "forfeit" ? body.id : url.searchParams.get("id")) as unknown;
      if (typeof id !== "string" || !/^[a-f0-9]{16}$/.test(id)) return json({ error: "id" }, 400);
      return await withLock(store, `lock:m:${id}`, async () => {
        const m0 = await loadMatch(store, id);
        if (!m0) return json({ error: "gone" }, 404);
        const side: Side | null = m0.auth.X === h ? "X" : m0.auth.O === h ? "O" : null;
        if (!side) return json({ error: "forbidden" }, 403);
        await store.set(`seen:${id}:${side}`, String(now), DISCONNECT_S);

        let m = m0;
        let result: MoveResponse | null = null;
        if (op === "move") {
          const r = applyMove(m, side, Number(body.cell), String(body.answer ?? body.movieId ?? ""), now);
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
        if (result) return json({ ...result, match: toPublic(m, side, now) });
        return json(toPublic(m, side, now));
      });
    }

    return json({ error: "op" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message === "busy" ? "busy" : "server" }, 503);
  }
}
