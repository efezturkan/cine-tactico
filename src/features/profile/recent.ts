export type RecentOutcome = "W" | "L" | "D";

/** Son 5 düello listesi: en yeni sonuç sona eklenir, en eski düşer. Bot, günlük ve online aynı kuralı kullanır. */
export function pushRecent(list: readonly RecentOutcome[] | undefined, outcome: RecentOutcome): RecentOutcome[] {
  return [...(list ?? []), outcome].slice(-5);
}

export const RECENT_SLOTS = 5;
export type RecentSlot = RecentOutcome | null;

/** Her zaman tam 5 kronolojik slot: soldan sağa eski → yeni; henüz oynanmamış slot `null` (sağda boş). 5'ten fazla maçta son 5. Bozuk değer boş sayılır. */
export function buildRecentSlots(list: readonly unknown[] | undefined | null): RecentSlot[] {
  const valid = (Array.isArray(list) ? list : []).filter((x): x is RecentOutcome => x === "W" || x === "L" || x === "D").slice(-RECENT_SLOTS);
  return [...valid, ...Array<RecentSlot>(RECENT_SLOTS - valid.length).fill(null)];
}
