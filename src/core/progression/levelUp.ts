import { LEVEL_UP_MAKARA } from "./rewards";

export interface LevelUpMoment {
  from: number;
  to: number;
  /** Atlanan her seviye için Makara. */
  makara: number;
  /** Bu aralıkta açılan mağaza kalemleri (kimlik, ad). */
  unlocked: { id: string; tr: string; en: string }[];
  /** Bu aralıkta ücretsiz gelen hediyeler (satın almadan sahip olunur). */
  gifts: { id: string; tr: string; en: string }[];
}

/**
 * Görülen son seviye ile güncel seviyeyi karşılaştırır.
 * `seen` yoksa (ilk açılış, yeni cihaz) kutlama yok: sessizce kaydedilir.
 * Seviye düşmüşse (sezon sıfırı, veri düzeltmesi) kutlama yok.
 */
export function levelUpMoment(
  seen: number | null,
  current: number,
  shop: { id: string; minLevel: number; tr: string; en: string }[],
  gifts: { level: number; id: string }[] = [],
): LevelUpMoment | null {
  if (seen === null || !Number.isFinite(seen) || current <= seen) return null;
  return {
    from: seen,
    to: current,
    makara: (current - seen) * LEVEL_UP_MAKARA,
    unlocked: shop.filter((i) => i.minLevel > seen && i.minLevel <= current).map(({ id, tr, en }) => ({ id, tr, en })),
    gifts: gifts
      .filter((g) => g.level > seen && g.level <= current)
      .map((g) => shop.find((i) => i.id === g.id))
      .filter((i): i is NonNullable<typeof i> => Boolean(i))
      .map(({ id, tr, en }) => ({ id, tr, en })),
  };
}
