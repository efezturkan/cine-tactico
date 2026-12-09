"use client";
/**
 * Online maç sonuçları: yalnızca bu cihazda (localStorage), istatistik sayfası için.
 * Aynı maç iki kez sayılmaz (yenileme/devam sonrası da).
 */
const KEY = "crosscut_online_record";
export interface OnlineRecord { played: number; wins: number; losses: number; draws: number; seen: string[] }
const EMPTY: OnlineRecord = { played: 0, wins: 0, losses: 0, draws: 0, seen: [] };

export function loadOnlineRecord(): OnlineRecord {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null") as Partial<OnlineRecord> | null;
    if (!raw) return { ...EMPTY };
    const n = (v: unknown) => (typeof v === "number" && v >= 0 && v < 1e6 ? Math.floor(v) : 0);
    return { played: n(raw.played), wins: n(raw.wins), losses: n(raw.losses), draws: n(raw.draws), seen: Array.isArray(raw.seen) ? raw.seen.filter((s) => typeof s === "string").slice(-20) : [] };
  } catch {
    return { ...EMPTY };
  }
}

type Outcome = "W" | "L" | "D";
const listeners = new Set<(o: Outcome) => void>();
/** Yeni sayılan her online maç sonucunu bildirir (profil "Son 5 düello" için). Dönen işlev aboneliği bırakır. */
export function onOnlineResult(cb: (o: Outcome) => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function recordOnlineResult(matchId: string, result: "WIN" | "LOSS" | "DRAW"): OnlineRecord {
  const r = loadOnlineRecord();
  if (r.seen.includes(matchId)) return r;
  const next: OnlineRecord = {
    played: r.played + 1,
    wins: r.wins + (result === "WIN" ? 1 : 0),
    losses: r.losses + (result === "LOSS" ? 1 : 0),
    draws: r.draws + (result === "DRAW" ? 1 : 0),
    seen: [...r.seen, matchId].slice(-20),
  };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* depolama kapalı */ }
  const o: Outcome = result === "WIN" ? "W" : result === "LOSS" ? "L" : "D";
  listeners.forEach((cb) => cb(o));
  return next;
}

const ACTIVE_KEY = "crosscut_active_match";
/** Sekme yenilenirse süren maça geri dönülür (oturum boyunca). */
export const activeMatch = {
  get(): string | null {
    try { const v = sessionStorage.getItem(ACTIVE_KEY); return v && /^[a-f0-9]{16}$/.test(v) ? v : null; } catch { return null; }
  },
  set(id: string) { try { sessionStorage.setItem(ACTIVE_KEY, id); } catch { /* depolama kapalı */ } },
  clear() { try { sessionStorage.removeItem(ACTIVE_KEY); } catch { /* depolama kapalı */ } },
};
