/**
 * Gizli beceri puanı (Elo) ve görünen rank. Saf fonksiyonlar, G/Ç yok.
 * Tüm sayılar başlangıç hipotezidir (docs/strategy/05 §9, §16); ölçümle ayarlanır.
 */
export const START_MMR = 1200;
export const PLACEMENT_MATCHES = 3;
export const MIN_RANKED_MOVES = 4;
export const MIN_RANKED_DURATION_MS = 20_000;
export const RANKED_PAIR_DAILY_CAP = 3;
const SCALE = 400;

export function expectedScore(rating: number, opponent: number): number {
  return 1 / (1 + Math.pow(10, (opponent - rating) / SCALE));
}

/** İlk 10 maç K=40, 11-30 K=24, sonra K=16. */
export function kFactor(matchesPlayed: number): number {
  if (matchesPlayed < 10) return 40;
  if (matchesPlayed < 30) return 24;
  return 16;
}

/** score: galibiyet 1, beraberlik 0.5, yenilgi 0. Tamsayı değişim döner. */
export function ratingDelta(rating: number, opponent: number, score: 0 | 0.5 | 1, matchesPlayed: number): number {
  return Math.round(kFactor(matchesPlayed) * (score - expectedScore(rating, opponent)));
}

export interface RankTier {
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  tr: string;
  en: string;
  min: number;
}
export const TIERS: readonly RankTier[] = [
  { tier: 1, tr: "Bilet Kontrolörü", en: "Ticket Taker", min: -Infinity },
  { tier: 2, tr: "Klaket Asistanı", en: "Clapper Assistant", min: 1100 },
  { tier: 3, tr: "Bağımsız Sinemacı", en: "Indie Filmmaker", min: 1200 },
  { tier: 4, tr: "Festival Jürisi", en: "Festival Juror", min: 1300 },
  { tier: 5, tr: "Usta Yönetmen", en: "Master Director", min: 1400 },
  { tier: 6, tr: "Kanon", en: "Icon", min: 1500 },
];

export function tierOf(mmr: number): RankTier["tier"] {
  let t: RankTier["tier"] = 1;
  for (const x of TIERS) if (mmr >= x.min) t = x.tier;
  return t;
}

export interface VisibleRank {
  tier: RankTier["tier"];
  nameTr: string;
  nameEn: string;
  /** 3 = III (alt), 2 = II, 1 = I (üst); 6. kademede 1 */
  division: 1 | 2 | 3;
  /** Bölüm içi ilerleme 0..1 (çubuk için); ham puan sızmaz */
  progress: number;
}

/**
 * Görünen rank. Kademe tabanı: ulaşılan en yüksek kademenin altına rozet düşmez (gizli puan düşmeye devam eder).
 * Yerleştirme bitmeden null (arayüz "Seçmeler n/3" gösterir).
 */
export function visibleRank(mmr: number, peakTier: number, placementMatches: number): VisibleRank | null {
  if (placementMatches < PLACEMENT_MATCHES) return null;
  const real = tierOf(mmr);
  const tier = Math.max(real, Math.min(6, Math.max(1, Math.round(peakTier)))) as RankTier["tier"];
  const def = TIERS[tier - 1];
  if (tier !== real) {
    // Taban korumasında: bölüm III, ilerleme 0
    return { tier, nameTr: def.tr, nameEn: def.en, division: tier === 6 ? 1 : 3, progress: 0 };
  }
  if (tier === 6) return { tier, nameTr: def.tr, nameEn: def.en, division: 1, progress: Math.min(1, (mmr - 1500) / 100) };
  const lo = tier === 1 ? 1000 : def.min;
  const span = 100;
  const pos = Math.max(0, Math.min(span - 1, mmr - lo));
  const third = span / 3;
  const idx = Math.min(2, Math.floor(pos / third)); // 0,1,2
  const division = (3 - idx) as 1 | 2 | 3;
  const progress = Math.max(0, Math.min(1, (pos - idx * third) / third));
  return { tier, nameTr: def.tr, nameEn: def.en, division, progress };
}

/** Eşleşme bandı: ±100, bekledikçe 5 sn'de +50 genişler; üst sınır yok (bot yedeği ayrı devreye girer). */
export function matchBand(waitedMs: number): number {
  const steps = Math.floor(Math.max(0, waitedMs) / 5000);
  return 100 + 50 * steps;
}
export const isWithinBand = (a: number, b: number, waitedMs: number) => Math.abs(a - b) <= matchBand(waitedMs);

// ── Sezon (8 hafta, yumuşak sıfırlama) ───────────────────────────────────────
const SEASON_EPOCH_UTC_DAY = Date.UTC(2026, 11, 7) / 86_400_000; // 7 Aralık 2026 Pazartesi
export const SEASON_DAYS = 56;
export function seasonIdAt(nowMs: number): number {
  const day = Math.floor(nowMs / 86_400_000);
  return Math.max(1, Math.floor((day - SEASON_EPOCH_UTC_DAY) / SEASON_DAYS) + 1);
}
export const softReset = (mmr: number) => Math.round(START_MMR + 0.75 * (mmr - START_MMR));
