import { PLACEMENT_MATCHES, visibleRank, type VisibleRank } from "./rating";
import { levelFromXp } from "./rewards";
import type { PlayerProgress } from "./state";

/** Sıralama tablosuna giren, hesap bağlamış ve profili herkese açık bir oyuncunun ham satırı (yalnız sunucuda). */
export interface LeaderboardCandidate {
  playerId: string;
  handle: string;
  publicCode: string;
  avatarId: string;
  progress: PlayerProgress;
}

/** İstemciye giden satır. Ham puan (`mmr`) ASLA taşınmaz; yalnız sıra, görünür rütbe ve seviye. */
export interface LeaderboardEntry {
  position: number;
  handle: string;
  publicCode: string;
  avatarId: string;
  level: number;
  rank: VisibleRank;
  /** Takılı kozmetikler (yalnız görünüm) */
  equipped: Partial<Record<"frame" | "theme" | "title" | "seal", string>>;
  you?: boolean;
}

export interface LeaderboardView {
  entries: LeaderboardEntry[];
  /** Çağıran oyuncu tabloda ise kendi satırı (ilk `limit` dışında olabilir) */
  me: LeaderboardEntry | null;
  total: number;
}

/** Herkes tüm listeyi taramasın: yalnız ilk 10 görünür, oyuncu kendi sırasını ayrıca görür. */
export const LEADERBOARD_DEFAULT_LIMIT = 10;
export const LEADERBOARD_MAX_LIMIT = 10;

/**
 * Adaylardan sıralı görünüm kurar. Yalnız yerleştirmeyi bitirmiş oyuncular girer (görünür rütbesi vardır).
 * Sıralama gizli puana göredir; eşitlikte tecrübeli (çok XP) önce, sonra kod sırası: tekrarlanabilir.
 */
export function buildLeaderboard(cands: LeaderboardCandidate[], limit: number, viewerId?: string): LeaderboardView {
  const lim = Math.max(1, Math.min(LEADERBOARD_MAX_LIMIT, Math.floor(limit) || LEADERBOARD_DEFAULT_LIMIT));
  const eligible = cands.filter((c) => c.progress.mmrMatches >= PLACEMENT_MATCHES);
  eligible.sort((a, b) => b.progress.mmr - a.progress.mmr || b.progress.xp - a.progress.xp || (a.publicCode < b.publicCode ? -1 : 1));
  const rows: LeaderboardEntry[] = [];
  eligible.forEach((c, i) => {
    const rank = visibleRank(c.progress.mmr, c.progress.peakTier, c.progress.mmrMatches);
    if (!rank) return;
    rows.push({
      position: i + 1,
      handle: c.handle,
      publicCode: c.publicCode,
      avatarId: c.avatarId,
      level: levelFromXp(c.progress.xp),
      rank,
      equipped: { ...c.progress.equipped },
      ...(viewerId && c.playerId === viewerId ? { you: true } : {}),
    });
  });
  const me = viewerId ? rows.find((r) => r.you) ?? null : null;
  return { entries: rows.slice(0, lim), me, total: rows.length };
}
