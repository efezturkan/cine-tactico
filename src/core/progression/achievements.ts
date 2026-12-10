/**
 * Başarım motoru (saf, sunucu tarafı gerçeği). Sunucuya bağlanması F4'tür; bu dosya yalnız kuralı ve durumu tanımlar.
 * - Yalnız `rewarded` maçlar sayılır; aynı maç iki kez işlenmez.
 * - Ödül: Makara ve Sinefil Puanı, kimlik+basamak başına tek kez. XP yok (çifte sayım olmasın).
 * - Gizli başarımın adı ve açıklaması kilitliyken görünüme girmez.
 * - Hiçbir başarım oyunda avantaj vermez.
 */

export type AchCategory = "duel" | "online" | "rank" | "collection" | "hidden";
export type AchMetric =
  | "matches" | "wins" | "streakBest" | "flawless" | "foto" | "comeback" | "golden" | "rooms" | "rematchSeries"
  | "tier" | "level" | "owned" | "quests" | "lastSecond" | "sameOpp3" | "full";

export interface AchStep { at: number; makara: number; points: number }
export interface AchDef {
  id: string;
  category: AchCategory;
  metric: AchMetric;
  steps: readonly AchStep[];
  hidden?: boolean;
  tr: string;
  en: string;
  /** Açıklama; `{n}` o basamağın eşiğiyle değişir */
  descTr: string;
  descEn: string;
}

const ladder3 = (a: number, b: number, c: number): AchStep[] => [
  { at: a, makara: 20, points: 6 },
  { at: b, makara: 40, points: 14 },
  { at: c, makara: 80, points: 30 },
];
const single = (at = 1): AchStep[] => [{ at, makara: 50, points: 20 }];
const secret = (at = 1): AchStep[] => [{ at, makara: 100, points: 40 }];

export const ACHIEVEMENTS: readonly AchDef[] = [
  { id: "a_matches", category: "duel", metric: "matches", steps: ladder3(10, 50, 250), tr: "Perde açılışı", en: "Curtain up", descTr: "{n} ödüllü çevrimiçi düello oyna", descEn: "Play {n} rewarded online duels" },
  { id: "a_wins", category: "duel", metric: "wins", steps: ladder3(5, 25, 100), tr: "Kazanan", en: "Winner", descTr: "{n} çevrimiçi düello kazan", descEn: "Win {n} online duels" },
  { id: "a_streak", category: "duel", metric: "streakBest", steps: ladder3(3, 5, 10), tr: "Seri galibiyet", en: "Win streak", descTr: "Üst üste {n} çevrimiçi düello kazan", descEn: "Win {n} online duels in a row" },
  { id: "a_flawless", category: "duel", metric: "flawless", steps: ladder3(1, 5, 20), tr: "Temiz kesim", en: "Clean cut", descTr: "Hiç ıska yapmadan {n} düello kazan", descEn: "Win {n} duels without a single miss" },
  { id: "a_foto", category: "duel", metric: "foto", steps: ladder3(1, 5, 15), tr: "Foto finiş", en: "Photo finish", descTr: "Foto finişle karar verilen {n} düello kazan", descEn: "Win {n} duels decided by photo finish" },
  { id: "a_comeback", category: "duel", metric: "comeback", steps: ladder3(1, 5, 15), tr: "Geri dönüş", en: "Comeback", descTr: "Geriden gelerek {n} düello kazan", descEn: "Win {n} duels from behind" },
  { id: "a_golden", category: "duel", metric: "golden", steps: ladder3(1, 10, 30), tr: "Altın makara", en: "Golden reel", descTr: "Altın makara ile {n} hücre al", descEn: "Take {n} cells with the golden reel" },
  { id: "a_rooms", category: "online", metric: "rooms", steps: ladder3(1, 10, 50), tr: "Salon sahibi", en: "Host", descTr: "Özel salonda {n} maç oyna", descEn: "Play {n} private room matches" },
  { id: "a_rematch", category: "online", metric: "rematchSeries", steps: ladder3(1, 5, 20), tr: "Rövanş ustası", en: "Rematch master", descTr: "Rövanş serisini en az 2 farkla {n} kez kazan", descEn: "Win a rematch series by 2 or more, {n} times" },
  { id: "a_quests", category: "online", metric: "quests", steps: ladder3(10, 50, 200), tr: "Görev düzeni", en: "Quest routine", descTr: "{n} görev tamamla", descEn: "Complete {n} quests" },
  {
    id: "a_rank", category: "rank", metric: "tier",
    steps: [2, 3, 4, 5, 6].map((at, i) => ({ at, makara: 30 + i * 15, points: 8 + i * 4 })),
    tr: "Rütbe", en: "Rank", descTr: "Rütbe {n}. kademeye ulaş", descEn: "Reach rank tier {n}",
  },
  { id: "a_level", category: "rank", metric: "level", steps: ladder3(10, 25, 50), tr: "Seviye", en: "Level", descTr: "Seviye {n}'a ulaş", descEn: "Reach level {n}" },
  { id: "a_collection", category: "collection", metric: "owned", steps: ladder3(1, 5, 10), tr: "Koleksiyoner", en: "Collector", descTr: "{n} kozmetik edin", descEn: "Own {n} cosmetics" },
  { id: "h_last", category: "hidden", metric: "lastSecond", steps: secret(), hidden: true, tr: "Son kare", en: "Final frame", descTr: "Süre dolmadan son saniyede kazandıran hücreyi al", descEn: "Take the winning cell in the final second" },
  { id: "h_rival", category: "hidden", metric: "sameOpp3", steps: secret(), hidden: true, tr: "Üç kere aynı", en: "Three of a kind", descTr: "Aynı rakiple üst üste 3 maç oyna", descEn: "Play the same rival 3 times in a row" },
  { id: "h_full", category: "hidden", metric: "full", steps: secret(), hidden: true, tr: "Tam kadro", en: "Full cast", descTr: "Diğer tüm başarımların Altın basamağını tamamla", descEn: "Complete the top step of every other achievement" },
];

/** Başarım basamağı -> kazanılan kozmetik (yalnız unvan; satın alınamaz, avantaj vermez). Anahtar: `${başarım}:${basamak}`. */
export const ACH_ITEM_REWARDS: Readonly<Record<string, string>> = {
  "a_matches:3": "title_regular",
  "a_flawless:3": "title_flawless",
  "a_golden:3": "title_goldreel",
};

export const ACH_BY_ID: ReadonlyMap<string, AchDef> = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));

export interface AchState {
  counters: Record<string, number>;
  /** Kimlik → tamamlanan basamak sayısı */
  tiers: Record<string, number>;
  unlockedAt: Record<string, number>;
  lastMatchId: string;
  /** Aynı rakiple üst üste maç sayısı (rakip kimliği yalnız oyuncunun kendi satırında durur, görünüme girmez) */
  opp?: { id: string; run: number };
}
export const newAchState = (): AchState => ({ counters: {}, tiers: {}, unlockedAt: {}, lastMatchId: "" });

/** Maç motoru durumundan sunucuda türetilen olgular (web/online/server/matchFacts.ts). Yoksa sayaç artmaz. */
export interface DerivedMatchFacts {
  flawless?: boolean;
  foto?: boolean;
  comeback?: boolean;
  goldenCells?: number;
  lastSecond?: boolean;
  rematchSeriesWonBy2?: boolean;
}

export interface MatchFacts extends DerivedMatchFacts {
  kind: "match";
  matchId: string;
  nowMs: number;
  outcome: "win" | "loss" | "draw";
  /** Sunucunun ödül verdiği maç mı (çift günlük tavan dışında) */
  rewarded: boolean;
  room: boolean;
  /** Rakip kimliği verilirse "aynı rakip serisi" motor tarafından sayılır */
  oppId?: string;
  /** Doğrudan verilirse (testler) oppId yerine kullanılır */
  sameOppStreak?: number;
}
export type AchEvent =
  | MatchFacts
  | { kind: "quest"; nowMs: number }
  | { kind: "level"; level: number; nowMs: number }
  | { kind: "owned"; count: number; nowMs: number }
  | { kind: "tier"; tier: number; nowMs: number };

export interface Unlocked { id: string; step: number; makara: number; points: number }

const bump = (c: Record<string, number>, k: string, by = 1) => { c[k] = (c[k] ?? 0) + by; };
const raiseTo = (c: Record<string, number>, k: string, v: number) => { if (v > (c[k] ?? 0)) c[k] = v; };

function applyEvent(c: Record<string, number>, e: AchEvent): boolean {
  switch (e.kind) {
    case "match": {
      if (!e.rewarded) return false;
      bump(c, "matches");
      if (e.room) bump(c, "rooms");
      if (e.outcome === "win") {
        bump(c, "wins");
        bump(c, "streak");
        raiseTo(c, "streakBest", c.streak);
        if (e.flawless) bump(c, "flawless");
        if (e.foto) bump(c, "foto");
        if (e.comeback) bump(c, "comeback");
        if (e.lastSecond) bump(c, "lastSecond");
      } else if (e.outcome === "loss") {
        c.streak = 0;
      }
      if (e.goldenCells && e.goldenCells > 0) bump(c, "golden", e.goldenCells);
      if (e.sameOppStreak !== undefined && e.sameOppStreak >= 3) raiseTo(c, "sameOpp3", 1);
      if (e.rematchSeriesWonBy2) bump(c, "rematchSeries");
      return true;
    }
    case "quest": bump(c, "quests"); return true;
    case "level": raiseTo(c, "level", e.level); return true;
    case "owned": raiseTo(c, "owned", e.count); return true;
    case "tier": raiseTo(c, "tier", e.tier); return true;
  }
}

/** Rakip UUID'sini istemci/sunucu durumuna ham haliyle yazmamak için tek yönlü deterministik 64-bit özet. */
function hashOppId(raw: string): string {
  if (raw.startsWith("h:")) return raw;
  let h1 = 2166136261;
  let h2 = 3735928559;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 ^= (ch + i) & 0xff;
    h2 = Math.imul(h2, 2246822519);
  }
  return `h:${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

/** Olayı uygular; yeni açılan basamakları döndürür. Girdi durumu değişmez. */
export function evaluateAchievements(prev: AchState | undefined, e: AchEvent): { state: AchState; unlocked: Unlocked[] } {
  const base = prev ?? newAchState();
  const state: AchState = { counters: { ...base.counters }, tiers: { ...base.tiers }, unlockedAt: { ...base.unlockedAt }, lastMatchId: base.lastMatchId, ...(base.opp ? { opp: { ...base.opp } } : {}) };
  if (e.kind === "match") {
    if (!e.matchId || e.matchId === state.lastMatchId) return { state: base, unlocked: [] };
    state.lastMatchId = e.matchId;
    if (e.rewarded && e.oppId) {
      const oppKey = hashOppId(e.oppId);
      const samePrev = base.opp?.id === oppKey || base.opp?.id === e.oppId;
      const run = samePrev && base.opp ? base.opp.run + 1 : 1;
      state.opp = { id: oppKey, run };
      e = { ...e, sameOppStreak: run };
    }
  }
  if (!applyEvent(state.counters, e)) return { state, unlocked: [] };

  const unlocked: Unlocked[] = [];
  const scan = () => {
    for (const d of ACHIEVEMENTS) {
      if (d.metric === "full") continue;
      const value = state.counters[d.metric] ?? 0;
      let done = state.tiers[d.id] ?? 0;
      while (done < d.steps.length && value >= d.steps[done].at) {
        const s = d.steps[done];
        done++;
        unlocked.push({ id: d.id, step: done, makara: s.makara, points: s.points });
        state.unlockedAt[`${d.id}:${done}`] = e.nowMs;
      }
      state.tiers[d.id] = done;
    }
  };
  scan();
  // Meta: diğer tüm (gizli olmayan) başarımların son basamağı
  const full = ACH_BY_ID.get("h_full")!;
  if ((state.tiers[full.id] ?? 0) === 0 && ACHIEVEMENTS.filter((a) => a.id !== full.id && !a.hidden).every((a) => (state.tiers[a.id] ?? 0) >= a.steps.length)) {
    state.tiers[full.id] = 1;
    state.unlockedAt[`${full.id}:1`] = e.nowMs;
    unlocked.push({ id: full.id, step: 1, makara: full.steps[0].makara, points: full.steps[0].points });
  }
  return { state, unlocked };
}

/** Tüm başarımların tek seferlik toplam Makara'sı ve puanı (tanımlardan; test tavana bağlar) */
export const ACH_TOTAL_MAKARA = ACHIEVEMENTS.reduce((n, a) => n + a.steps.reduce((m, s) => m + s.makara, 0), 0);
export const ACH_TOTAL_POINTS = ACHIEVEMENTS.reduce((n, a) => n + a.steps.reduce((m, s) => m + s.points, 0), 0);

export const earnedPoints = (s: AchState | undefined): number => {
  if (!s) return 0;
  let p = 0;
  for (const a of ACHIEVEMENTS) for (let i = 0; i < Math.min(s.tiers[a.id] ?? 0, a.steps.length); i++) p += a.steps[i].points;
  return p;
};

export interface AchRowView {
  id: string;
  category: AchCategory;
  hidden: boolean;
  /** Gizli ve kilitliyken null (ad sızmaz) */
  tr: string | null;
  en: string | null;
  descTr: string | null;
  descEn: string | null;
  step: number;
  steps: number;
  /** Sıradaki basamak için ilerleme; tamamlandıysa null */
  next: { at: number; value: number } | null;
}

export function achievementView(s: AchState | undefined): AchRowView[] {
  const st = s ?? newAchState();
  return ACHIEVEMENTS.map((a) => {
    const done = Math.min(st.tiers[a.id] ?? 0, a.steps.length);
    const locked = Boolean(a.hidden) && done === 0;
    const ref = a.steps[Math.min(done, a.steps.length - 1)];
    const fill = (t: string) => t.replace("{n}", String(ref.at));
    return {
      id: a.id,
      category: a.category,
      hidden: Boolean(a.hidden),
      tr: locked ? null : a.tr,
      en: locked ? null : a.en,
      descTr: locked ? null : fill(a.descTr),
      descEn: locked ? null : fill(a.descEn),
      step: done,
      steps: a.steps.length,
      next: done >= a.steps.length ? null : { at: a.steps[done].at, value: Math.min(st.counters[a.metric] ?? 0, a.steps[done].at) },
    };
  });
}
