/**
 * Sinefil Kartı kilometre taşları. Saf ve yerel: sunucu durumu, para ya da Neon tablosu gerektirmez.
 * Ödül tanınmadır (kartta bir işaret); Makara/XP vermez, bu yüzden "kasmak" için bir sebep oluşturmaz.
 */
export type MilestoneFamily = "matches" | "wins" | "streak" | "combo" | "level" | "collection";

export interface MilestoneInput {
  matches: number;
  wins: number;
  /** Günün Kadrajı serisi (güncel) */
  streak: number;
  /** En yüksek kombo */
  combo: number;
  /** Yalnız çevrimiçi hesapta bilinir */
  level?: number;
  owned?: number;
}

export interface MilestoneDef {
  id: string;
  family: MilestoneFamily;
  target: number;
  tr: string;
  en: string;
}

const fam = (family: MilestoneFamily, targets: number[], tr: (n: number) => string, en: (n: number) => string): MilestoneDef[] =>
  targets.map((t) => ({ id: `${family}_${t}`, family, target: t, tr: tr(t), en: en(t) }));

export const MILESTONES: readonly MilestoneDef[] = [
  ...fam("matches", [1, 10, 50, 100, 250], (n) => (n === 1 ? "İlk düello" : `${n} düello`), (n) => (n === 1 ? "First duel" : `${n} duels`)),
  ...fam("wins", [1, 10, 25, 50, 100], (n) => (n === 1 ? "İlk galibiyet" : `${n} galibiyet`), (n) => (n === 1 ? "First win" : `${n} wins`)),
  ...fam("streak", [3, 7, 14, 30], (n) => `${n} gün seri`, (n) => `${n}-day streak`),
  ...fam("combo", [3, 5], (n) => `${n}'lü kombo`, (n) => `${n}-hit combo`),
  ...fam("level", [5, 10, 20, 30, 50], (n) => `Seviye ${n}`, (n) => `Level ${n}`),
  ...fam("collection", [1, 5, 10], (n) => (n === 1 ? "İlk kozmetik" : `${n} kozmetik`), (n) => (n === 1 ? "First cosmetic" : `${n} cosmetics`)),
];

export const FAMILY_LABEL: Record<MilestoneFamily, { tr: string; en: string }> = {
  matches: { tr: "Düello", en: "Duels" },
  wins: { tr: "Galibiyet", en: "Wins" },
  streak: { tr: "Günün Kadrajı", en: "Daily Reel" },
  combo: { tr: "Kombo", en: "Combo" },
  level: { tr: "Seviye", en: "Level" },
  collection: { tr: "Koleksiyon", en: "Collection" },
};

export interface MilestoneState extends MilestoneDef {
  value: number;
  /** Bir kez kazanılan geri alınmaz (seri bozulsa da kalır) */
  done: boolean;
}

function valueOf(family: MilestoneFamily, i: MilestoneInput): number | null {
  switch (family) {
    case "matches": return i.matches;
    case "wins": return i.wins;
    case "streak": return i.streak;
    case "combo": return i.combo;
    case "level": return i.level ?? null;
    case "collection": return i.owned ?? null;
  }
}

/**
 * `earned`: bu cihazda daha önce kazanılmış kimlikler (kalıcı). Değer bilinmeyen ailelerde (çevrimdışı: seviye, koleksiyon)
 * kilometre taşı hiç listelenmez; böylece çevrimdışı oyuncu hiçbir zaman "boş" ve ulaşılamaz hedef görmez.
 */
export function computeMilestones(input: MilestoneInput, earned: ReadonlySet<string> = new Set()): MilestoneState[] {
  const out: MilestoneState[] = [];
  for (const d of MILESTONES) {
    const v = valueOf(d.family, input);
    if (v === null && !earned.has(d.id)) continue;
    const value = Math.max(0, v ?? d.target);
    out.push({ ...d, value, done: earned.has(d.id) || value >= d.target });
  }
  return out;
}

/** Yeni kazanılan kimlikler. `seen` yoksa (ilk açılış) sessizce tohumlanır: kimse eski başarılarla boğulmaz. */
export function freshMilestones(seen: ReadonlySet<string> | null, states: readonly MilestoneState[]): string[] {
  if (seen === null) return [];
  return states.filter((s) => s.done && !seen.has(s.id)).map((s) => s.id);
}

/** Ailesinde sıradaki hedef: bitmemişler arasında en yakın olan (oran). Hepsi bitmişse null. */
export function nextMilestone(states: readonly MilestoneState[]): MilestoneState | null {
  let best: MilestoneState | null = null;
  let bestRatio = -1;
  const seenFamily = new Set<MilestoneFamily>();
  for (const s of states) {
    if (s.done || seenFamily.has(s.family)) continue;
    seenFamily.add(s.family); // aile içinde ilk bitmemiş = o ailenin sıradaki basamağı
    const ratio = Math.min(1, s.value / s.target);
    if (ratio > bestRatio) { best = s; bestRatio = ratio; }
  }
  return best;
}
