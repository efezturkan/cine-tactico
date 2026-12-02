"use client";
import type { JoinResponse, MoveResponse, OnlineMode, PublicMatch, PublicRoom, RoomSettings } from "../shared/protocol";

const PID_KEY = "crosscut_guest_pid";

/** Misafir kimliği: tarayıcıda rastgele gizli anahtar. Hesap yok, e-posta yok; temizlenirse yeni misafir olunur. */
export function guestPid(): string {
  try {
    const have = localStorage.getItem(PID_KEY);
    if (have && /^[a-f0-9]{32}$/.test(have)) return have;
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const pid = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(PID_KEY, pid);
    return pid;
  } catch {
    // Depolama kapalıysa (gizli mod) bu oturum için geçici anahtar
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
}

async function call<T>(op: string, init?: { body?: Record<string, unknown>; query?: Record<string, string> }): Promise<T> {
  const q = new URLSearchParams({ op, ...(init?.query ?? {}) });
  const res = await fetch(`/api/online?${q.toString()}`, {
    method: init?.body ? "POST" : "GET",
    headers: init?.body ? { "content-type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) {
    // Sunucunun kısa hata kodu ("room-gone", "room-full", "room-self"...) ya da HTTP durumu
    let code = String(res.status);
    try { const j = (await res.json()) as { error?: string }; if (j.error) code = j.error; } catch { /* gövde yok */ }
    throw new Error(code);
  }
  return (await res.json()) as T;
}

export const online = {
  join: (name: string, mode: OnlineMode) => call<JoinResponse>("join", { body: { pid: guestPid(), name, mode } }),
  status: (name: string, mode?: OnlineMode) =>
    call<JoinResponse>("status", { query: { pid: guestPid(), name, ...(mode ? { mode } : {}) } }),
  roomCreate: (name: string, cfg: RoomSettings, isPublic: boolean) =>
    call<{ status: "waiting"; code: string }>("room-create", { body: { pid: guestPid(), name, ...cfg, public: isPublic } }),
  roomsList: () => call<{ rooms: PublicRoom[] }>("rooms-list", { query: { pid: guestPid() } }),
  roomJoin: (name: string, code: string) => call<JoinResponse>("room-join", { body: { pid: guestPid(), name, code } }),
  leave: () => call<{ ok: boolean }>("leave", { body: { pid: guestPid() } }),
  /** Sekme kapanırken: oda/sıra anında kapatılır (yanıt beklenmez). */
  leaveBeacon: () => {
    try { navigator.sendBeacon?.("/api/online?op=leave", JSON.stringify({ pid: guestPid() })); } catch { /* tarayıcı desteklemiyor: 30 sn sonra kendiliğinden kapanır */ }
  },
  match: (id: string) => call<PublicMatch>("match", { query: { pid: guestPid(), id } }),
  move: (id: string, cell: number, answer: string) => call<MoveResponse>("move", { body: { pid: guestPid(), id, cell, answer } }),
  forfeit: (id: string) => call<unknown>("forfeit", { body: { pid: guestPid(), id } }),
};
