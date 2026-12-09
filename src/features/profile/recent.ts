export type RecentOutcome = "W" | "L" | "D";

/** Son 5 düello listesi: en yeni sonuç sona eklenir, en eski düşer. Bot, günlük ve online aynı kuralı kullanır. */
export function pushRecent(list: readonly RecentOutcome[] | undefined, outcome: RecentOutcome): RecentOutcome[] {
  return [...(list ?? []), outcome].slice(-5);
}
