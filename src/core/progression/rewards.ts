/** XP, seviye ve Makara kuralları. Saf fonksiyonlar; sayılar hipotezdir (docs/strategy/05 §9.4, §16). */
export const MAX_LEVEL = 50;
export const FULL_REWARD_MATCHES_PER_DAY = 10;
export const REDUCED_RATE = 0.25;
export const DAILY_MAKARA_FROM_MATCHES_CAP = 120;
export const MIN_REWARD_MOVES = 2;
const C = 30;
const EXP = 1.6;

/** Seviye L'ye ulaşmak için toplam XP (L=1 için 0). */
export const xpToReach = (level: number): number => (level <= 1 ? 0 : Math.round(C * Math.pow(level - 1, EXP)));

export function levelFromXp(xp: number): number {
  let lvl = 1;
  while (lvl < MAX_LEVEL && xp >= xpToReach(lvl + 1)) lvl++;
  return lvl;
}

export function levelProgress(xp: number): { level: number; into: number; need: number; ratio: number } {
  const level = levelFromXp(xp);
  if (level >= MAX_LEVEL) return { level, into: 0, need: 0, ratio: 1 };
  const base = xpToReach(level);
  const need = xpToReach(level + 1) - base;
  const into = xp - base;
  return { level, into, need, ratio: Math.max(0, Math.min(1, into / need)) };
}

export type MatchOutcome = "win" | "loss" | "draw";

export interface MatchReward {
  xp: number;
  makara: number;
}

/** Bir maçın taban ödülü (azalan getiri ve günlük Makara tavanı uygulanmadan önce). */
export function baseMatchReward(outcome: MatchOutcome, firstOfDay: boolean): MatchReward {
  let xp = 20;
  let makara = 5;
  if (outcome === "win") { xp += 10; makara += 5; }
  if (outcome === "draw") { xp += 4; makara += 2; }
  if (firstOfDay) { xp += 15; makara += 5; }
  return { xp, makara };
}

/** dayMatches: bugün bu maçtan ÖNCE ödül verilen maç sayısı. */
export function applyDiminishing(r: MatchReward, dayMatches: number): MatchReward {
  if (dayMatches < FULL_REWARD_MATCHES_PER_DAY) return r;
  return { xp: Math.round(r.xp * REDUCED_RATE), makara: Math.round(r.makara * REDUCED_RATE) };
}

export const LEVEL_UP_MAKARA = 25;
