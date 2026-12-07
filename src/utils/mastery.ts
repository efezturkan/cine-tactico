import type { MatchRecord } from "@/types/profile";

/** Doğru cevaplarda makul süre sınırı (sn). Bunun dışı bozuk kayıt sayılır. */
const MAX_SECONDS = 120;
/** Ortalama için en az bu kadar cevap ve maç gerekir; azıyla sayı yanıltıcı olur. */
export const MASTERY_MIN_SAMPLES = 5;
export const MASTERY_MIN_MATCHES = 2;
/** Eğilim: en yeni 5 maç, kendinden önceki en çok 15 maçla karşılaştırılır; her iki tarafta en az 3 maç. */
const RECENT = 5;
const OLDER = 15;
const TREND_MIN_SIDE = 3;
/** Bundan küçük fark "sabit" sayılır (sn). */
export const MASTERY_STEADY_BAND = 0.3;

export interface Mastery {
  /** Doğru cevapların ortalama süresi (sn), 1 ondalık. */
  avgSeconds: number;
  samples: number;
  matches: number;
  /** Negatif = hızlanma. `null`: karşılaştırmaya yetecek maç yok. */
  trend: { deltaSeconds: number; recentMatches: number } | null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function mySeconds(rec: MatchRecord): number[] {
  const out: number[] = [];
  for (const c of rec.cells ?? []) {
    if (!c || c.isLockedNeutral || c.answeredBy !== "X") continue;
    const t = c.answerSeconds;
    if (typeof t === "number" && Number.isFinite(t) && t >= 0 && t <= MAX_SECONDS) out.push(t);
  }
  return out;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * Ustalık göstergesi: yerel maç geçmişinden (en yeni önce) oyuncunun kendi doğru cevaplarının ortalama süresi.
 * Eksik süre sıfır sayılmaz; yeterli veri yoksa `null` döner ve ekranda hiçbir şey gösterilmez.
 */
export function computeMastery(history: readonly MatchRecord[] | undefined): Mastery | null {
  const perMatch = (history ?? []).map(mySeconds).filter((s) => s.length > 0);
  const all = perMatch.flat();
  if (all.length < MASTERY_MIN_SAMPLES || perMatch.length < MASTERY_MIN_MATCHES) return null;

  const recent = perMatch.slice(0, RECENT);
  const older = perMatch.slice(RECENT, RECENT + OLDER);
  const trend =
    recent.length >= TREND_MIN_SIDE && older.length >= TREND_MIN_SIDE
      ? { deltaSeconds: round1(mean(recent.flat()) - mean(older.flat())), recentMatches: recent.length }
      : null;

  return { avgSeconds: round1(mean(all)), samples: all.length, matches: perMatch.length, trend };
}

/** Eğilim cümlesi için yön: "steady" bandın içi. */
export function masteryDirection(m: Mastery): "faster" | "slower" | "steady" | null {
  if (!m.trend) return null;
  if (Math.abs(m.trend.deltaSeconds) < MASTERY_STEADY_BAND) return "steady";
  return m.trend.deltaSeconds < 0 ? "faster" : "slower";
}
