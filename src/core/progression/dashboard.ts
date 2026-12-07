import { TIERS, visibleRank, type VisibleRank } from "./rating";
import { levelProgress } from "./rewards";
import type { PlayerProgress } from "./state";

export type ResultKind = "win" | "loss" | "draw";

export interface DashboardCareer {
  matches: number;
  wins: number;
  dailyStreak: number;
}

/** Gösterge paneli görünümü. Ham puan (`mmr`) ve eşikler ASLA taşınmaz: yalnız görünür rütbe ve ilerleme. */
export interface DashboardView {
  rank: VisibleRank | null;
  /** Yerleştirme bitmediyse n/3 */
  placement: { done: number; total: number };
  /** Bir sonraki rütbe adı (6. kademede null). Puan eşiği verilmez. */
  nextRank: { nameTr: string; nameEn: string } | null;
  /** Ulaşılan en yüksek görünür kademe (yerleştirme bitmediyse null) */
  peak: { tier: number; nameTr: string; nameEn: string } | null;
  level: { level: number; ratio: number; into: number; need: number; max: boolean };
  /** Son dereceli sonuçlar, en yeni önce (en çok 10) */
  recent: ResultKind[];
  career: { matches: number; wins: number; winRate: number | null; dailyStreak: number };
  quests: { done: number; total: number };
  seasonId: number;
}

export const RECENT_RESULTS = 10;

export function parseResult(reason: string): ResultKind | null {
  const m = /^ranked:(win|loss|draw)$/.exec(reason);
  return m ? (m[1] as ResultKind) : null;
}

export function buildDashboard(p: PlayerProgress, career: DashboardCareer, recent: ResultKind[]): DashboardView {
  const rank = visibleRank(p.mmr, p.peakTier, p.mmrMatches);
  const lp = levelProgress(p.xp);
  const peakDef = rank ? TIERS[Math.max(rank.tier, Math.min(6, Math.max(1, Math.round(p.peakTier)))) - 1] : null;
  const next = rank && rank.tier < 6 ? TIERS[rank.tier] : null;
  const all = [...p.quests, ...(p.weekly ? [p.weekly] : [])];
  return {
    rank,
    placement: { done: Math.min(3, p.mmrMatches), total: 3 },
    nextRank: next ? { nameTr: next.tr, nameEn: next.en } : null,
    peak: peakDef ? { tier: peakDef.tier, nameTr: peakDef.tr, nameEn: peakDef.en } : null,
    level: { level: lp.level, ratio: lp.ratio, into: lp.into, need: lp.need, max: lp.need === 0 },
    recent: recent.slice(0, RECENT_RESULTS),
    career: {
      matches: career.matches,
      wins: career.wins,
      winRate: career.matches > 0 ? Math.round((career.wins / career.matches) * 100) : null,
      dailyStreak: career.dailyStreak,
    },
    quests: { done: all.filter((q) => q.claimed).length, total: all.length },
    seasonId: p.seasonId,
  };
}
