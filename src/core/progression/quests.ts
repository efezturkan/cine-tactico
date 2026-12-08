/** Günlük (3) ve haftalık (1) görevler. Sunucu üretir ve sayar; istemci yalnız gösterir ve "al" der. */
export type QuestKind = "play" | "win" | "reverse" | "room" | "ranked";
export interface QuestDef {
  id: string;
  kind: QuestKind;
  target: number;
  xp: number;
  makara: number;
  weekly?: boolean;
  tr: string;
  en: string;
}

export const DAILY_QUESTS: readonly QuestDef[] = [
  { id: "d_play2", kind: "play", target: 2, xp: 30, makara: 10, tr: "2 maç oyna", en: "Play 2 matches" },
  { id: "d_play4", kind: "play", target: 4, xp: 50, makara: 15, tr: "4 maç oyna", en: "Play 4 matches" },
  { id: "d_win1", kind: "win", target: 1, xp: 30, makara: 10, tr: "Bir maç kazan", en: "Win a match" },
  { id: "d_win2", kind: "win", target: 2, xp: 50, makara: 15, tr: "2 maç kazan", en: "Win 2 matches" },
  { id: "d_rev1", kind: "reverse", target: 1, xp: 30, makara: 10, tr: "Ters Kadraj oyna", en: "Play Reverse Frame" },
  { id: "d_room1", kind: "room", target: 1, xp: 30, makara: 10, tr: "Odada bir maç oyna", en: "Play a room match" },
  { id: "d_rank1", kind: "ranked", target: 1, xp: 30, makara: 10, tr: "Hızlı eşleşmede oyna", en: "Play Quick Match" },
  { id: "d_rank2", kind: "ranked", target: 2, xp: 50, makara: 15, tr: "Hızlı eşleşmede 2 maç", en: "Play 2 Quick Matches" },
  { id: "d_rev2", kind: "reverse", target: 2, xp: 50, makara: 15, tr: "2 Ters Kadraj oyna", en: "Play 2 Reverse Frame" },
  { id: "d_room2", kind: "room", target: 2, xp: 50, makara: 15, tr: "Odada 2 maç oyna", en: "Play 2 room matches" },
];
export const WEEKLY_QUESTS: readonly QuestDef[] = [
  { id: "w_play12", kind: "play", target: 12, xp: 150, makara: 50, weekly: true, tr: "Bu hafta 12 maç oyna", en: "Play 12 matches this week" },
  { id: "w_win6", kind: "win", target: 6, xp: 150, makara: 50, weekly: true, tr: "Bu hafta 6 maç kazan", en: "Win 6 matches this week" },
  { id: "w_room3", kind: "play", target: 3, xp: 150, makara: 50, weekly: true, tr: "Bu hafta 3 online maç oyna", en: "Play 3 online matches this week" },
  { id: "w_rev4", kind: "reverse", target: 4, xp: 150, makara: 50, weekly: true, tr: "Bu hafta 4 Ters Kadraj oyna", en: "Play 4 Reverse Frame this week" },
  { id: "w_rank6", kind: "ranked", target: 6, xp: 150, makara: 50, weekly: true, tr: "Bu hafta hızlı eşleşmede 6 maç", en: "Play 6 Quick Matches this week" },
];

export interface QuestState {
  id: string;
  progress: number;
  claimed: boolean;
}

export const QUEST_BY_ID: ReadonlyMap<string, QuestDef> = new Map([...DAILY_QUESTS, ...WEEKLY_QUESTS].map((q) => [q.id, q]));

function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Aynı (oyuncu, gün) için hep aynı 3 görev; çakışan tür tekrarlanmaz. */
export function pickDailyQuests(playerId: string, dayKey: string): QuestState[] {
  const pool = [...DAILY_QUESTS];
  const out: QuestState[] = [];
  let h = hash32(`${playerId}|${dayKey}`);
  const usedKinds = new Set<QuestKind>();
  while (out.length < 3 && pool.length > 0) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const i = h % pool.length;
    const q = pool[i];
    pool.splice(i, 1);
    if (usedKinds.has(q.kind) && pool.some((p) => !usedKinds.has(p.kind))) continue;
    usedKinds.add(q.kind);
    out.push({ id: q.id, progress: 0, claimed: false });
  }
  return out;
}

export function pickWeeklyQuest(playerId: string, weekKey: string): QuestState {
  const q = WEEKLY_QUESTS[hash32(`${playerId}|${weekKey}`) % WEEKLY_QUESTS.length];
  return { id: q.id, progress: 0, claimed: false };
}

/** ISO benzeri hafta anahtarı: haftanın Pazartesi'sinin UTC tarihi (YYYY-MM-DD). */
export function weekKeyOf(nowMs: number): string {
  const d = new Date(nowMs);
  const dow = (d.getUTCDay() + 6) % 7; // Pzt=0
  const mon = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow);
  return new Date(mon).toISOString().slice(0, 10);
}

export interface QuestEvent {
  /** Tamamlanan maç; kazandı mı */
  won: boolean;
  reverse: boolean;
  room: boolean;
  ranked: boolean;
}

export function advanceQuests(list: readonly QuestState[], ev: QuestEvent): QuestState[] {
  return list.map((s) => {
    const def = QUEST_BY_ID.get(s.id);
    if (!def || s.claimed || s.progress >= def.target) return s;
    const hit =
      def.kind === "play" ||
      (def.kind === "win" && ev.won) ||
      (def.kind === "reverse" && ev.reverse) ||
      (def.kind === "room" && ev.room) ||
      (def.kind === "ranked" && ev.ranked);
    return hit ? { ...s, progress: Math.min(def.target, s.progress + 1) } : s;
  });
}
