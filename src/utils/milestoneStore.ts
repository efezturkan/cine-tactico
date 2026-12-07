import { computeMilestones, freshMilestones, type MilestoneInput, type MilestoneState } from "@/core/progression/milestones";

const KEY = "crosscut.milestones.v1";

function load(): Set<string> | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return null;
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x): x is string => typeof x === "string")) : null;
  } catch { return null; }
}
function save(ids: Set<string>): void {
  try { window.localStorage.setItem(KEY, JSON.stringify(Array.from(ids))); } catch { /* özel mod */ }
}

/**
 * Durumu hesaplar, kazanılanları kalıcılaştırır. İlk çağrıda (kayıt yok) mevcut başarılar sessizce işlenir ve `fresh` boş döner.
 * `announce: false` ise yalnız okur (kartı çizmek duyuru tüketmez).
 */
export function reconcileMilestones(input: MilestoneInput, announce = true): { states: MilestoneState[]; fresh: string[] } {
  const seen = load();
  const states = computeMilestones(input, seen ?? new Set());
  const fresh = freshMilestones(seen, states);
  if (announce) {
    const next = new Set(seen ?? []);
    for (const s of states) if (s.done) next.add(s.id);
    if (seen === null || fresh.length > 0) save(next);
  }
  return { states, fresh };
}

export const MILESTONE_EVENT = "crosscut:milestones";

/** Yeni kazanılanları dinleyen bildirime haber verir (kartı çizmek ya da başka bir ekran hesaplasa da tek yerden duyurulur). */
export function announceMilestones(fresh: readonly string[]): void {
  if (fresh.length === 0 || typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string[]>(MILESTONE_EVENT, { detail: Array.from(fresh) }));
}

const EXTRA_KEY = "crosscut.milestones.extra.v1";
export const MILESTONE_EXTRA_EVENT = "crosscut:milestones-extra";

/** Çevrimiçi hesaptan gelen seviye ve koleksiyon sayısı. Sahne panelinin yazdığı son değer; çevrimdışıyken yoktur. */
export function readMilestoneExtra(): { level?: number; owned?: number } {
  try {
    const o = JSON.parse(window.localStorage.getItem(EXTRA_KEY) ?? "null");
    const level = Number.isInteger(o?.level) && o.level >= 1 ? (o.level as number) : undefined;
    const owned = Number.isInteger(o?.owned) && o.owned >= 0 ? (o.owned as number) : undefined;
    return { level, owned };
  } catch { return {}; }
}
export function writeMilestoneExtra(level: number, owned: number): void {
  try { window.localStorage.setItem(EXTRA_KEY, JSON.stringify({ level, owned })); } catch { /* özel mod */ }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MILESTONE_EXTRA_EVENT));
}

/** Kazanım sırasıyla kimlikler (kayıt eklenme sırasını korur). Kayıt yoksa boş. */
export function readEarnedOrder(): string[] {
  const seen = load();
  return seen ? Array.from(seen) : [];
}
