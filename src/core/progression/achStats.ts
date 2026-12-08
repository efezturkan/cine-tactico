import { ACHIEVEMENTS } from "./achievements";

/** Yüzde göstermek için gereken en az oyuncu sayısı; azıyla oran yanıltıcı ve kişiyi ele verir. */
export const ACH_STATS_MIN_PLAYERS = 200;

export interface TierCount { id: string; tier: number; n: number }

/** İstemciye giden nadirlik: `pct[id][i]` = i+1. basamağa ulaşan oyuncuların yüzdesi (tam sayı, var olan en az %1). */
export interface AchStatsView {
  players: number;
  pct: Record<string, number[]>;
}

/**
 * Sayımlardan nadirlik görünümü kurur. Yeterli oyuncu yoksa null (ekranda hiçbir şey çizilmez).
 * Gizli başarımlar dışarıda kalır: kimliği ve oranı önceden görünmez.
 * `tierCounts`: başarım başına, o başarımda TAM olarak o basamakta olan oyuncu sayısı; basamak ≥ k olanlar toplanır.
 */
export function buildAchStats(players: number, tierCounts: readonly TierCount[]): AchStatsView | null {
  if (!Number.isFinite(players) || players < ACH_STATS_MIN_PLAYERS) return null;
  const pct: Record<string, number[]> = {};
  for (const d of ACHIEVEMENTS) {
    if (d.hidden) continue;
    const rows = tierCounts.filter((c) => c.id === d.id);
    pct[d.id] = d.steps.map((_, i) => {
      const reached = rows.filter((c) => c.tier >= i + 1).reduce((s, c) => s + Math.max(0, c.n), 0);
      if (reached <= 0) return 0;
      return Math.min(100, Math.max(1, Math.round((reached / players) * 100)));
    });
  }
  return { players, pct };
}
