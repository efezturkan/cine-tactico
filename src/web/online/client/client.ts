"use client";
import type { JoinResponse, MoveResponse, PublicMatch, PublicRoom, QuickQueueMode, RoomSettings } from "../shared/protocol";
import { ensureSession } from "../../identity/client/identityClient";
import { getSessionToken, isNativeApp } from "../../identity/client/secureStorage";
import { apiUrl } from "./bootstrap";

const ONLINE_TIMEOUT_MS = 9000;

/** Yerel uygulama: çerez yok, `Authorization: Bearer` + `x-client-platform` (kimlik istemcisiyle aynı sözleşme). */
async function nativeHeaders(): Promise<Record<string, string>> {
  if (!isNativeApp()) return {};
  const h: Record<string, string> = { "x-client-platform": "native" };
  const token = await getSessionToken();
  if (token) h.authorization = `Bearer ${token}`;
  return h;
}

async function call<T>(op: string, init?: { body?: Record<string, unknown>; query?: Record<string, string> }): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error("OFFLINE");
  }
  const q = new URLSearchParams({ op, ...(init?.query ?? {}) });
  const headers: Record<string, string> = await nativeHeaders();
  if (init?.body) headers["content-type"] = "application/json";
  const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), ONLINE_TIMEOUT_MS) : null;
  try {
    const res = await fetch(`${apiUrl("online")}?${q.toString()}`, {
      method: init?.body ? "POST" : "GET",
      credentials: isNativeApp() ? "omit" : "same-origin",
      headers: Object.keys(headers).length ? headers : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
      signal: ac?.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      let code = String(res.status);
      try {
        const j = (await res.json()) as { error?: string };
        if (j.error) code = j.error === "server" && res.status === 503 ? "busy" : j.error;
      } catch { /* gövde yok */ }
      throw new Error(code);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("NETWORK_TIMEOUT");
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export const online = {
  ping: () => call<{ ok: boolean; now: number }>("ping"),
  join: async (_name: string, mode: QuickQueueMode) => {
    await ensureSession();
    return call<JoinResponse>("join", { body: { mode } });
  },
  status: () => call<JoinResponse>("status"),
  roomCreate: async (_name: string, cfg: RoomSettings, isPublic: boolean, title?: string) => {
    await ensureSession();
    const cleanTitle = title?.trim();
    return call<{ status: "waiting"; code: string; title?: string }>("room-create", {
      body: { ...cfg, public: isPublic, readyCheck: true, ...(cleanTitle ? { title: cleanTitle } : {}) },
    });
  },
  roomsList: () => call<{ rooms: PublicRoom[] }>("rooms-list"),
  roomJoin: async (_name: string, code: string) => {
    await ensureSession();
    return call<JoinResponse>("room-join", { body: { code } });
  },
  roomConfig: (code: string, cfg: RoomSettings, title?: string) =>
    call<JoinResponse>("room-config", {
      body: { code, ...cfg, ...(title !== undefined ? { title } : {}) },
    }),
  roomReady: (code: string, ready = true) =>
    call<JoinResponse>("room-ready", { body: { code, ready } }),
  roomRematch: (code: string, matchId?: string) =>
    call<JoinResponse>("room-rematch", { body: { code, ...(matchId ? { matchId } : {}) } }),
  roomLobby: (code: string) =>
    call<JoinResponse>("room-lobby", { body: { code } }),
  roomLeave: (code?: string) =>
    call<{ ok: boolean }>("room-leave", { body: code ? { code } : {} }),
  matchRematch: (id: string) =>
    call<JoinResponse>("match-rematch", { body: { id } }),
  leave: () => call<{ ok: boolean }>("leave", { body: {} }),
  /** Sekme kapanırken: oda/sıra anında kapatılır (web: cc_sid same-origin çerezi sendBeacon ile gider). */
  leaveBeacon: () => {
    try {
      if (isNativeApp()) {
        // sendBeacon başlık gönderemez; yerel istemci Bearer ile keepalive isteği yollar.
        void nativeHeaders().then((h) =>
          fetch(`${apiUrl("online")}?op=leave`, {
            method: "POST", keepalive: true, credentials: "omit", body: "{}",
            headers: { ...h, "content-type": "application/json" },
          }).catch(() => {})
        );
        return;
      }
      navigator.sendBeacon?.(`${apiUrl("online")}?op=leave`, new Blob(["{}"], { type: "application/json" }));
    } catch { /* tarayıcı desteklemiyor: 30 sn sonra kendiliğinden kapanır */ }
  },
  match: (id: string) => call<PublicMatch>("match", { query: { id } }),
  move: (id: string, cell: number, answer: string) => call<MoveResponse>("move", { body: { id, cell, answer } }),
  golden: (id: string, movieId: string) => call<MoveResponse>("golden", { body: { id, movieId } }),
  forfeit: (id: string) => call<unknown>("forfeit", { body: { id } }),
  report: (id: string, reason: "nickname" | "cheating" | "abuse" | "other") =>
    call<{ ok: boolean; blocked: boolean }>("report", { body: { id, reason } }),
};
