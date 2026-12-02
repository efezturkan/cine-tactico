/**
 * Cult Skoru (yalnızca web): oyuncunun aldığı karelerin nadirlik kademelerinin ortalaması, 0-100.
 * Yüksek skor = daha az bilinen doğru film. Motordaki `rarityTier` (hücre havuzuna göre) kullanılır; yeni veri toplamaz.
 * Karelerin sahibi X (oyuncu) olanlar sayılır; kilitli sahipsiz kareler sayılmaz.
 */
import type { CellAnswer, RarityTier } from "@/core";

const WEIGHT: Record<RarityTier, number> = { COMMON: 0, UNCOMMON: 1, RARE: 2, EPIC: 3, LEGENDARY: 4 };
const MAX_WEIGHT = 4;

/** `rarityScore` kare puanıdır (10..22): kademe kayıtlı değilse bundan çıkarılır. */
function tierFromPoints(points: number | undefined): RarityTier {
  if (points === undefined) return "COMMON";
  if (points >= 22) return "LEGENDARY";
  if (points >= 18) return "EPIC";
  if (points >= 15) return "RARE";
  if (points >= 12) return "UNCOMMON";
  return "COMMON";
}

export function cellTier(cell: CellAnswer | null | undefined): RarityTier | null {
  if (!cell || cell.isLockedNeutral || cell.answeredBy !== "X") return null;
  return cell.rarityTier ?? tierFromPoints(cell.rarityScore);
}

export type CultBand = "MAINSTREAM" | "REGULAR" | "DEEP_CUT" | "CULT" | "LEGEND";

export function cultBand(score: number): CultBand {
  if (score >= 80) return "LEGEND";
  if (score >= 60) return "CULT";
  if (score >= 40) return "DEEP_CUT";
  if (score >= 20) return "REGULAR";
  return "MAINSTREAM";
}

export interface CultSummary {
  /** 0-100, tam sayı. Hiç kare yoksa 0. */
  score: number;
  /** Skora giren kare sayısı. */
  owned: number;
  band: CultBand;
  /** En nadir kare; kare yoksa null. */
  rarest: RarityTier | null;
}

export function computeCultScore(cells: readonly (CellAnswer | null)[]): CultSummary {
  let sum = 0;
  let owned = 0;
  let rarest: RarityTier | null = null;
  for (const c of cells) {
    const t = cellTier(c);
    if (!t) continue;
    owned++;
    sum += WEIGHT[t];
    if (rarest === null || WEIGHT[t] > WEIGHT[rarest]) rarest = t;
  }
  const score = owned === 0 ? 0 : Math.round((100 * sum) / (MAX_WEIGHT * owned));
  return { score, owned, band: cultBand(score), rarest };
}
