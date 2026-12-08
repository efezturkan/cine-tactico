import { PLACEMENT_MATCHES, TIERS, visibleRank, type VisibleRank } from "./rating";
import { levelProgress, MAX_LEVEL } from "./rewards";
import { QUEST_BY_ID, type QuestState } from "./quests";
import { CATALOG, LEVEL_GIFTS, type CosmeticSlot } from "./shop";
import type { PlayerProgress } from "./state";
import { achievementView, earnedPoints, type AchRowView } from "./achievements";

export interface QuestView {
  id: string;
  tr: string;
  en: string;
  target: number;
  progress: number;
  claimed: boolean;
  xp: number;
  makara: number;
  weekly: boolean;
}

/** İstemciye giden ilerleme görünümü. Ham `mmr`, `mmrMatches` sızdırmaz. */
export interface ProgressView {
  rank: VisibleRank | null;
  placement: { done: number; total: number };
  level: { level: number; into: number; need: number; ratio: number; max: boolean };
  makara: number;
  streakFreezes: number;
  seasonId: number;
  quests: QuestView[];
  weekly: QuestView | null;
  owned: string[];
  equipped: Partial<Record<CosmeticSlot, string>>;
  shop: { id: string; slot: CosmeticSlot; price: number; minLevel: number; tr: string; en: string; earned: boolean }[];
  /** Seviye atlayınca ücretsiz gelen kozmetikler (yalnız görünüm; sunucu verir). */
  gifts: { level: number; id: string }[];
  /** Başarımlar: gizli ve kilitliyken ad/açıklama null (sızmaz). Ham sayaç ve rakip kimliği yok. */
  achievements: AchRowView[];
  /** Kazanılan Sinefil Puanı */
  points: number;
  showcase: string[];
  /** Bugün görev değiştirme hakkı var mı */
  canSwap: boolean;
  favorites: string[];
  /** Biten sezonlar (en yeni sonda) ve en son bitenin özeti */
  seasonHistory: SeasonRow[];
  lastSeason: (SeasonRow & { gift: string | null }) | null;
}

export interface SeasonRow { seasonId: number; tier: number; nameTr: string; nameEn: string }
const seasonRow = (h: { seasonId: number; tier: number }): SeasonRow => {
  const t = TIERS[Math.max(1, Math.min(6, h.tier)) - 1];
  return { seasonId: h.seasonId, tier: t.tier, nameTr: t.tr, nameEn: t.en };
};

const qv = (s: QuestState): QuestView | null => {
  const d = QUEST_BY_ID.get(s.id);
  return d ? { id: d.id, tr: d.tr, en: d.en, target: d.target, progress: s.progress, claimed: s.claimed, xp: d.xp, makara: d.makara, weekly: Boolean(d.weekly) } : null;
};

export function toProgressView(p: PlayerProgress): ProgressView {
  const lp = levelProgress(p.xp);
  return {
    rank: visibleRank(p.mmr, p.peakTier, p.mmrMatches),
    placement: { done: Math.min(PLACEMENT_MATCHES, p.mmrMatches), total: PLACEMENT_MATCHES },
    level: { ...lp, max: lp.level >= MAX_LEVEL },
    makara: p.makara,
    streakFreezes: p.streakFreezes,
    seasonId: p.seasonId,
    quests: p.quests.map(qv).filter((x): x is QuestView => x !== null),
    weekly: p.weekly ? qv(p.weekly) : null,
    owned: [...p.owned],
    equipped: { ...p.equipped },
    gifts: Object.entries(LEVEL_GIFTS).map(([level, id]) => ({ level: Number(level), id })).sort((a, b) => a.level - b.level),
    achievements: achievementView(p.ach),
    points: earnedPoints(p.ach),
    showcase: [...(p.showcase ?? [])],
    canSwap: p.swapDay !== p.day,
    favorites: [...(p.favorites ?? [])],
    seasonHistory: (p.history ?? []).map(seasonRow),
    lastSeason: p.lastSeason ? { ...seasonRow(p.lastSeason), gift: p.lastSeason.gift } : null,
    shop: CATALOG.map((i) => ({ id: i.id, slot: i.slot, price: i.price, minLevel: i.minLevel, tr: i.tr, en: i.en, earned: Boolean(i.earned) })),
  };
}
