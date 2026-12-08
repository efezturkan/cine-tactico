/**
 * İlerleme kalıcılığı: tek işlem mantığı, iki depo (bellek ve Postgres) için ortak.
 * Tüm sayılar sunucuda hesaplanır; istemci yalnız "maç bitti / görevi al / satın al" der.
 */
import {
  applyMatch, claimQuest, buyItem, equipItem, setShowcase, setFavorites, swapQuest, rollover, newProgress, tierOf,
  MIN_RANKED_MOVES, MIN_RANKED_DURATION_MS, RANKED_PAIR_DAILY_CAP,
  type PlayerProgress, type MatchSummary, type CosmeticSlot, type MatchOutcome, type DerivedMatchFacts,
} from "../../../core/progression";

export const REWARD_PAIR_DAILY_CAP = 6;

export interface ProgTx {
  /** Maç kimliği için işlem boyunca tek yazar (pg: advisory kilit) */
  lockMatch(matchId: string): Promise<void>;
  isActive(playerId: string, tokenVersion?: number): Promise<boolean>;
  /** Satırı kilitleyerek okur; yoksa null */
  load(playerId: string): Promise<PlayerProgress | null>;
  save(playerId: string, p: PlayerProgress): Promise<void>;
  hasEvent(matchId: string): Promise<boolean>;
  countPair(utcDay: string, pairKey: string): Promise<{ ranked: number; rewarded: number }>;
  insertEvent(e: { matchId: string; playerId: string; utcDay: string; pairKey: string; ranked: boolean; rewarded: boolean; now: number }): Promise<void>;
  insertRating(e: { matchId: string; playerId: string; before: number; after: number; reason: string; now: number }): Promise<void>;
}

export interface MatchProgressionArgs {
  matchId: string;
  queueType: "quick" | "room_private" | "room_public";
  utcDay: string;
  xId: string | null | undefined;
  oId: string | null | undefined;
  winner: "X" | "O" | "DRAW";
  validMoves: number;
  durationMs: number;
  endedBy: string;
  mode: string;
  now: number;
  /** Maç motorundan türetilen başarım olguları (taraf başına); yoksa yalnız sayaçsız olgular işlenir */
  facts?: { X: DerivedMatchFacts; O: DerivedMatchFacts };
}

export interface MatchProgressionResult {
  recorded: boolean;
  alreadyRecorded: boolean;
  ranked: boolean;
  rewarded: boolean;
  reason: string;
  summaries: Record<string, MatchSummary>;
}

const pairKeyOf = (a: string, b: string) => [a, b].sort().join(":");

export async function recordMatchProgression(tx: ProgTx, a: MatchProgressionArgs): Promise<MatchProgressionResult> {
  const none = (reason: string): MatchProgressionResult => ({ recorded: false, alreadyRecorded: false, ranked: false, rewarded: false, reason, summaries: {} });
  if (!a.xId || !a.oId || a.xId === a.oId) return none("no_players");
  if (a.endedBy === "aborted") return none("aborted");
  await tx.lockMatch(a.matchId);
  if (await tx.hasEvent(a.matchId)) return { ...none("duplicate"), alreadyRecorded: true };

  const ids = [a.xId, a.oId];
  const active = await Promise.all(ids.map((id) => tx.isActive(id)));
  const pairKey = pairKeyOf(a.xId, a.oId);
  const counts = await tx.countPair(a.utcDay, pairKey);
  const rewardedOk = counts.rewarded < REWARD_PAIR_DAILY_CAP;
  const ranked =
    a.queueType === "quick" && active[0] && active[1] && a.validMoves >= MIN_RANKED_MOVES &&
    a.durationMs >= MIN_RANKED_DURATION_MS && counts.ranked < RANKED_PAIR_DAILY_CAP && rewardedOk;

  // Kilit sırası: oyuncu kimliği sıralı (pg deadlock önleme)
  const sorted = [...ids].sort();
  const loaded = new Map<string, PlayerProgress>();
  for (const id of sorted) {
    if (!active[ids.indexOf(id)]) continue;
    loaded.set(id, rollover((await tx.load(id)) ?? newProgress(), id, a.now));
  }
  const mmrOf = (id: string) => loaded.get(id)?.mmr ?? 1200;
  const summaries: Record<string, MatchSummary> = {};
  const outcomeFor = (side: "X" | "O"): MatchOutcome => (a.winner === "DRAW" ? "draw" : a.winner === side ? "win" : "loss");
  const sides: ["X" | "O", string][] = [["X", a.xId], ["O", a.oId]];

  for (const [side, id] of sides) {
    const prev = loaded.get(id);
    if (!prev) continue;
    const oppId = side === "X" ? a.oId : a.xId;
    if (!rewardedOk) {
      // Çift günlük ödül tavanı: ödül ve puan yok, yalnız olay kaydı
      summaries[id] = { xp: 0, makara: 0, levelsGained: [], rankBefore: null, rankAfter: null, placementMatches: prev.mmrMatches, ranked: false, achievements: [] };
      await tx.insertEvent({ matchId: a.matchId, playerId: id, utcDay: a.utcDay, pairKey, ranked: false, rewarded: false, now: a.now });
      continue;
    }
    const r = applyMatch(prev, {
      playerId: id, nowMs: a.now, outcome: outcomeFor(side), oppMmr: mmrOf(oppId), ranked,
      validMoves: a.validMoves, reverse: a.mode === "REVERSE_CAST", room: a.queueType !== "quick",
      matchId: a.matchId, oppId, facts: a.facts?.[side],
    });
    await tx.save(id, r.state);
    await tx.insertEvent({ matchId: a.matchId, playerId: id, utcDay: a.utcDay, pairKey, ranked, rewarded: true, now: a.now });
    if (ranked) await tx.insertRating({ matchId: a.matchId, playerId: id, before: prev.mmr, after: r.state.mmr, reason: `ranked:${outcomeFor(side)}`, now: a.now });
    summaries[id] = r.summary;
  }
  return { recorded: true, alreadyRecorded: false, ranked: Boolean(ranked && rewardedOk), rewarded: rewardedOk, reason: rewardedOk ? (ranked ? "ranked" : "unranked") : "pair_reward_cap", summaries };
}

export async function readProgress(tx: Pick<ProgTx, "load">, playerId: string, now: number): Promise<PlayerProgress> {
  return rollover((await tx.load(playerId)) ?? newProgress(), playerId, now);
}

export type MutationResult<T> = { ok: true; value: T; state: PlayerProgress } | { ok: false; code: string };

export async function mutateProgress<T>(
  tx: ProgTx, playerId: string, tokenVersion: number, now: number,
  fn: (s: PlayerProgress) => { ok: true; state: PlayerProgress; value: T } | { ok: false; code: string },
): Promise<MutationResult<T>> {
  if (!(await tx.isActive(playerId, tokenVersion))) return { ok: false, code: "unauthorized" };
  const cur = rollover((await tx.load(playerId)) ?? newProgress(), playerId, now);
  const r = fn(cur);
  if (!r.ok) return r;
  await tx.save(playerId, r.state);
  return r;
}

export const claimOp = (questId: string, playerId: string, now: number) => (s: PlayerProgress) => {
  const r = claimQuest(s, playerId, questId, now);
  return r.ok ? ({ ok: true as const, state: r.state, value: { xp: r.xp, makara: r.makara, levelsGained: r.levelsGained, achievements: r.achievements } }) : ({ ok: false as const, code: r.code });
};
export const buyOp = (itemId: string, now = 0) => (s: PlayerProgress) => {
  const r = buyItem(s, itemId, now);
  return r.ok ? ({ ok: true as const, state: r.state, value: { achievements: r.achievements } }) : ({ ok: false as const, code: r.code });
};
export const equipOp = (slot: CosmeticSlot, itemId: string | null) => (s: PlayerProgress) => {
  const n = equipItem(s, itemId, slot);
  return n ? ({ ok: true as const, state: n, value: null }) : ({ ok: false as const, code: "not_owned" });
};
export { tierOf };
export const showcaseOp = (ids: string[]) => (s: PlayerProgress) => {
  const n = setShowcase(s, ids);
  return n ? ({ ok: true as const, state: n, value: null }) : ({ ok: false as const, code: "bad_showcase" });
};
export const swapOp = (questId: string, playerId: string, now: number) => (s: PlayerProgress) => {
  const r = swapQuest(s, playerId, questId, now);
  return r.ok ? ({ ok: true as const, state: r.state, value: { newId: r.newId } }) : ({ ok: false as const, code: r.code });
};
export const favoritesOp = (ids: string[]) => (s: PlayerProgress) => {
  const n = setFavorites(s, ids);
  return n ? ({ ok: true as const, state: n, value: null }) : ({ ok: false as const, code: "bad_favorites" });
};
