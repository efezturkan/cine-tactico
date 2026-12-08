import {
  START_MMR, PLACEMENT_MATCHES, MIN_RANKED_MOVES, ratingDelta, tierOf, visibleRank, seasonIdAt, softReset, type VisibleRank,
} from "./rating";
import {
  levelFromXp, baseMatchReward, applyDiminishing, DAILY_MAKARA_FROM_MATCHES_CAP, LEVEL_UP_MAKARA, MIN_REWARD_MOVES,
  type MatchOutcome,
} from "./rewards";
import {
  QUEST_BY_ID, DAILY_QUESTS, pickDailyQuests, pickWeeklyQuest, weekKeyOf, advanceQuests, type QuestState, type QuestEvent,
} from "./quests";
import { ITEM_BY_ID, LEVEL_GIFTS, type CosmeticSlot } from "./shop";
import { evaluateAchievements, ACH_BY_ID, ACH_ITEM_REWARDS, type AchState, type AchEvent, type DerivedMatchFacts, type Unlocked } from "./achievements";

export interface PlayerProgress {
  mmr: number;
  mmrMatches: number;
  peakTier: number;
  xp: number;
  makara: number;
  streakFreezes: number;
  seasonId: number;
  day: string;
  dayMatches: number;
  dayMakara: number;
  weekKey: string;
  quests: QuestState[];
  weekly: QuestState | null;
  owned: string[];
  equipped: Partial<Record<CosmeticSlot, string>>;
  /** Başarım durumu. Eski satırlarda yoktur; ilk olayda oluşur (şema değişikliği gerekmez). */
  ach?: AchState;
  /** Profil vitrini: en çok 3 başarım kimliği (yalnız en az 1 basamağı açılmış olanlar). */
  showcase?: string[];
  /** Görev değiştirme hakkının kullanıldığı UTC günü (günde bir kez) */
  swapDay?: string;
  /** Dört Favori Film: yalnız film kimlikleri (en çok 4). Metin kartı olarak gösterilir; afiş yok. */
  favorites?: string[];
  /** Biten sezonların son kademesi (yalnız yerleştirmesini bitirenler), en çok 12 */
  history?: { seasonId: number; tier: number }[];
  /** En son biten sezonun özeti; istemci bir kez gösterir (görüldü bilgisi yerelde) */
  lastSeason?: { seasonId: number; tier: number; gift: string | null };
}

export const MAX_FREEZES = 2;
const dayKeyOf = (nowMs: number) => new Date(nowMs).toISOString().slice(0, 10);

export function newProgress(): PlayerProgress {
  return {
    mmr: START_MMR, mmrMatches: 0, peakTier: tierOf(START_MMR), xp: 0, makara: 0, streakFreezes: 0,
    seasonId: 0, day: "", dayMatches: 0, dayMakara: 0, weekKey: "", quests: [], weekly: null, owned: [], equipped: {},
  };
}

/** Sezon/gün/hafta geçişlerini uygular (tembel: okuma ve yazmadan önce çağrılır). Girdiyi değiştirmez. */
export function rollover(p: PlayerProgress, playerId: string, nowMs: number): PlayerProgress {
  const s: PlayerProgress = { ...p, quests: [...p.quests], owned: [...p.owned], equipped: { ...p.equipped } };
  const season = seasonIdAt(nowMs);
  if (s.seasonId === 0) {
    s.seasonId = season;
  } else if (season > s.seasonId) {
    const tierEnd = tierOf(s.mmr);
    if (s.mmrMatches >= PLACEMENT_MATCHES) {
      const gift = `title_s${s.seasonId}_t${tierEnd}`;
      if (!s.owned.includes(gift)) s.owned.push(gift);
      s.history = [...(s.history ?? []), { seasonId: s.seasonId, tier: tierEnd }].slice(-12);
      s.lastSeason = { seasonId: s.seasonId, tier: tierEnd, gift };
    }
    s.mmr = softReset(s.mmr);
    s.peakTier = tierOf(s.mmr);
    s.seasonId = season;
  }
  const day = dayKeyOf(nowMs);
  if (s.day !== day) {
    s.day = day; s.dayMatches = 0; s.dayMakara = 0;
    s.quests = pickDailyQuests(playerId, day);
  }
  const wk = weekKeyOf(nowMs);
  if (s.weekKey !== wk) { s.weekKey = wk; s.weekly = pickWeeklyQuest(playerId, wk); }
  return s;
}

function grantXp(s: PlayerProgress, xp: number): number[] {
  const before = levelFromXp(s.xp);
  s.xp += Math.max(0, Math.round(xp));
  const after = levelFromXp(s.xp);
  const gained: number[] = [];
  for (let l = before + 1; l <= after; l++) {
    gained.push(l);
    s.makara += LEVEL_UP_MAKARA;
    const gift = LEVEL_GIFTS[l];
    if (gift) {
      if (!s.owned.includes(gift)) s.owned.push(gift);
      else s.makara += ITEM_BY_ID.get(gift)?.price ?? 0;
    }
  }
  return gained;
}

/**
 * Başarım olaylarını sırayla uygular ve açılan basamakların Makara'sını verir.
 * XP vermez ve günlük maç Makara tavanına dahil olmaz (tek seferlik, kimlik+basamak başına bir kez).
 * Girdiyi değiştirmez.
 */
export function awardAchievements(prev: PlayerProgress, events: AchEvent[]): { state: PlayerProgress; unlocked: Unlocked[] } {
  let ach = prev.ach;
  let makara = prev.makara;
  let owned = prev.owned;
  const unlocked: Unlocked[] = [];
  const queue = [...events];
  for (let i = 0; i < queue.length; i++) {
    const e = queue[i];
    const r = evaluateAchievements(ach, e);
    ach = r.state;
    let gained = false;
    for (const u of r.unlocked) {
      makara += u.makara;
      unlocked.push(u);
      const item = ACH_ITEM_REWARDS[`${u.id}:${u.step}`];
      if (item && !owned.includes(item)) { owned = [...owned, item]; gained = true; }
    }
    // Kazanılan kozmetik koleksiyon sayısını da artırır
    if (gained) queue.push({ kind: "owned", count: owned.length, nowMs: e.nowMs });
  }
  if (!ach) return { state: prev, unlocked };
  return { state: { ...prev, ach, makara, owned }, unlocked };
}

/** Seviye, kozmetik sayısı ve (yerleştirme bittiyse) rütbe anlık görüntüsü. Yerleştirmede rütbe çıkarılmaz: gizli Elo sızmaz. */
function snapshotEvents(s: PlayerProgress, nowMs: number): AchEvent[] {
  const ev: AchEvent[] = [
    { kind: "level", level: levelFromXp(s.xp), nowMs },
    { kind: "owned", count: s.owned.length, nowMs },
  ];
  if (s.mmrMatches >= PLACEMENT_MATCHES) ev.push({ kind: "tier", tier: s.peakTier, nowMs });
  return ev;
}

export interface MatchContext {
  playerId: string;
  nowMs: number;
  outcome: MatchOutcome;
  oppMmr: number;
  /** İki gerçek insan, sunucu-otoriteli hızlı eşleşme ve kötüye kullanım kapılarından geçti */
  ranked: boolean;
  validMoves: number;
  reverse: boolean;
  room: boolean;
  /** Başarımlar için: maç kimliği (yoksa başarım işlenmez) ve rakip kimliği */
  matchId?: string;
  oppId?: string;
  facts?: DerivedMatchFacts;
}

export interface MatchSummary {
  xp: number;
  makara: number;
  levelsGained: number[];
  rankBefore: VisibleRank | null;
  rankAfter: VisibleRank | null;
  placementMatches: number;
  ranked: boolean;
  /** Bu maçta açılan başarım basamakları (yalnız açılanlar; gizli olanın adı ancak açılınca görünür) */
  achievements: Unlocked[];
}

/** Bir maçın sonucunu bir oyuncuya uygular. Çıktıdaki özet ham puan içermez. */
export function applyMatch(prev: PlayerProgress, c: MatchContext): { state: PlayerProgress; summary: MatchSummary } {
  const s = rollover(prev, c.playerId, c.nowMs);
  const rankBefore = visibleRank(s.mmr, s.peakTier, s.mmrMatches);
  let xp = 0;
  let makara = 0;
  const levelsGained: number[] = [];
  const rewarded = c.validMoves >= MIN_REWARD_MOVES;

  if (rewarded) {
    const base = applyDiminishing(baseMatchReward(c.outcome, s.dayMatches === 0), s.dayMatches);
    const room = Math.max(0, DAILY_MAKARA_FROM_MATCHES_CAP - s.dayMakara);
    makara = Math.min(base.makara, room);
    xp = base.xp;
    s.dayMatches += 1;
    s.dayMakara += makara;
    s.makara += makara;
    levelsGained.push(...grantXp(s, xp));
    const ev: QuestEvent = { won: c.outcome === "win", reverse: c.reverse, room: c.room, ranked: c.ranked };
    s.quests = advanceQuests(s.quests, ev);
    if (s.weekly) s.weekly = advanceQuests([s.weekly], ev)[0];
  }

  if (c.ranked && c.validMoves >= MIN_RANKED_MOVES) {
    const score = c.outcome === "win" ? 1 : c.outcome === "draw" ? 0.5 : 0;
    s.mmr = Math.max(0, s.mmr + ratingDelta(s.mmr, c.oppMmr, score, s.mmrMatches));
    s.mmrMatches += 1;
    s.peakTier = Math.max(s.peakTier, tierOf(s.mmr));
  }
  let state = s;
  let achievements: Unlocked[] = [];
  if (rewarded && c.matchId) {
    const a = awardAchievements(s, [
      { kind: "match", matchId: c.matchId, nowMs: c.nowMs, outcome: c.outcome, rewarded: true, room: c.room, oppId: c.oppId, ...(c.facts ?? {}) },
      ...snapshotEvents(s, c.nowMs),
    ]);
    state = a.state;
    achievements = a.unlocked;
  }
  const rankAfter = visibleRank(state.mmr, state.peakTier, state.mmrMatches);
  return { state, summary: { xp, makara, levelsGained, rankBefore, rankAfter, placementMatches: state.mmrMatches, ranked: c.ranked, achievements } };
}

export type ClaimResult =
  | { ok: true; state: PlayerProgress; xp: number; makara: number; levelsGained: number[]; achievements: Unlocked[] }
  | { ok: false; code: "not_found" | "not_done" | "claimed" };

/** Görev ödülü. Tek kullanım: claimed bayrağı sunucuda kalıcıdır. */
export function claimQuest(prev: PlayerProgress, playerId: string, questId: string, nowMs: number): ClaimResult {
  const s = rollover(prev, playerId, nowMs);
  const def = QUEST_BY_ID.get(questId);
  const slot = def?.weekly ? s.weekly : s.quests.find((q) => q.id === questId) ?? null;
  if (!def || !slot || slot.id !== questId) return { ok: false, code: "not_found" };
  if (slot.claimed) return { ok: false, code: "claimed" };
  if (slot.progress < def.target) return { ok: false, code: "not_done" };
  if (def.weekly) s.weekly = { ...slot, claimed: true };
  else s.quests = s.quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q));
  s.makara += def.makara;
  const levelsGained = grantXp(s, def.xp);
  if (def.weekly) s.streakFreezes = Math.min(MAX_FREEZES, s.streakFreezes + 1);
  const a = awardAchievements(s, [{ kind: "quest", nowMs }, ...snapshotEvents(s, nowMs)]);
  return { ok: true, state: a.state, xp: def.xp, makara: def.makara, levelsGained, achievements: a.unlocked };
}

export type BuyResult =
  | { ok: true; state: PlayerProgress; achievements: Unlocked[] }
  | { ok: false; code: "unknown_item" | "owned" | "level" | "funds" | "earned" };

export function buyItem(prev: PlayerProgress, itemId: string, nowMs = 0): BuyResult {
  const item = ITEM_BY_ID.get(itemId);
  if (!item) return { ok: false, code: "unknown_item" };
  if (item.earned) return { ok: false, code: "earned" };
  if (prev.owned.includes(itemId)) return { ok: false, code: "owned" };
  if (levelFromXp(prev.xp) < item.minLevel) return { ok: false, code: "level" };
  if (prev.makara < item.price) return { ok: false, code: "funds" };
  const bought: PlayerProgress = { ...prev, makara: prev.makara - item.price, owned: [...prev.owned, itemId] };
  const a = awardAchievements(bought, [{ kind: "owned", count: bought.owned.length, nowMs }]);
  return { ok: true, state: a.state, achievements: a.unlocked };
}

export function equipItem(prev: PlayerProgress, itemId: string | null, slot: CosmeticSlot): PlayerProgress | null {
  if (itemId === null) { const eq = { ...prev.equipped }; delete eq[slot]; return { ...prev, equipped: eq }; }
  const seasonTitle = /^title_s\d+_t[1-6]$/.test(itemId);
  const item = ITEM_BY_ID.get(itemId);
  const okSlot = seasonTitle ? slot === "title" : item?.slot === slot;
  if ((!item && !seasonTitle) || !okSlot || !prev.owned.includes(itemId)) return null;
  return { ...prev, equipped: { ...prev.equipped, [slot]: itemId } };
}

export const SHOWCASE_MAX = 3;

/** Vitrin: yalnız bilinen ve en az bir basamağı açılmış başarımlar, tekrarsız, en çok 3. Aksi halde reddedilir. */
export function setShowcase(prev: PlayerProgress, ids: string[]): PlayerProgress | null {
  if (ids.length > SHOWCASE_MAX || new Set(ids).size !== ids.length) return null;
  for (const id of ids) {
    if (!ACH_BY_ID.has(id) || (prev.ach?.tiers[id] ?? 0) < 1) return null;
  }
  return { ...prev, showcase: [...ids] };
}

export type SwapResult =
  | { ok: true; state: PlayerProgress; newId: string }
  | { ok: false; code: "not_found" | "used" | "started" | "none" };

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * Günlük görev değiştirme: günde bir kez, yalnız başlanmamış (ilerleme 0) ve alınmamış günlük görev.
 * Yeni görev mevcut günlük görevlerden farklı olur, tercihen diğerlerinin türünden de farklı. Haftalık görev değişmez.
 * Aynı (oyuncu, gün, görev) için sonuç sabittir; yeniden yükleyerek farklı görev çekilemez.
 */
export function swapQuest(prev: PlayerProgress, playerId: string, questId: string, nowMs: number): SwapResult {
  const s = rollover(prev, playerId, nowMs);
  if (s.swapDay === s.day) return { ok: false, code: "used" };
  const idx = s.quests.findIndex((q) => q.id === questId);
  if (idx < 0) return { ok: false, code: "not_found" };
  if (s.quests[idx].claimed || s.quests[idx].progress > 0) return { ok: false, code: "started" };
  const taken = new Set(s.quests.map((q) => q.id));
  const otherKinds = new Set(s.quests.filter((_, i) => i !== idx).map((q) => QUEST_BY_ID.get(q.id)?.kind));
  const free = DAILY_QUESTS.filter((d) => !taken.has(d.id));
  const fresh = free.filter((d) => !otherKinds.has(d.kind));
  const pool = fresh.length > 0 ? fresh : free;
  if (pool.length === 0) return { ok: false, code: "none" };
  const pick = pool[hashStr(`${playerId}|${s.day}|${questId}`) % pool.length];
  const quests = s.quests.map((q, i) => (i === idx ? { id: pick.id, progress: 0, claimed: false } : q));
  return { ok: true, state: { ...s, quests, swapDay: s.day }, newId: pick.id };
}

export const FAVORITES_MAX = 4;
const MOVIE_ID_RE = /^[A-Za-z0-9_-]{1,48}$/;

/** Dört Favori Film: biçim doğrulanır, tekrar ve 4'ten fazlası reddedilir. Kimliğin gerçek bir film olduğunu istemci kataloğu çözer. */
export function setFavorites(prev: PlayerProgress, ids: string[]): PlayerProgress | null {
  if (ids.length > FAVORITES_MAX || new Set(ids).size !== ids.length) return null;
  if (!ids.every((id) => MOVIE_ID_RE.test(id))) return null;
  return { ...prev, favorites: [...ids] };
}
