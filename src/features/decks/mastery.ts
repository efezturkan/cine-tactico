import { DECK_IDS, isDeckId, type DeckId } from "@/data/decks";

/**
 * Seçki ustalığı (yalnız bu cihazda): Bronz 3 galibiyet, Gümüş 10 galibiyet, Altın = kusursuz 9/9 galibiyet.
 * Kayıt `crosscut_deck_mastery_v1` anahtarında; bozuk veri sıfır sayılır, aynı maç iki kez sayılmaz.
 */
export const MASTERY_KEY = "crosscut_deck_mastery_v1";
export const BRONZE_WINS = 3;
export const SILVER_WINS = 10;
export type MasteryTier = "none" | "bronze" | "silver" | "gold";
export interface DeckRecord { wins: number; perfect: number }
export interface MasteryBook { records: Partial<Record<DeckId, DeckRecord>>; seen: string[] }

const n = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 1e6 ? Math.floor(v) : 0);

export function tierFor(r: DeckRecord | undefined): MasteryTier {
  if (!r) return "none";
  if (r.perfect >= 1) return "gold";
  if (r.wins >= SILVER_WINS) return "silver";
  if (r.wins >= BRONZE_WINS) return "bronze";
  return "none";
}

/** Bir sonraki basamağa kalan: kusursuz galibiyet tek seferliktir (need 1), diğerleri galibiyet sayısıdır. */
export function nextStep(r: DeckRecord | undefined): { next: Exclude<MasteryTier, "none"> | null; have: number; need: number } {
  const wins = r?.wins ?? 0;
  const t = tierFor(r);
  if (t === "gold") return { next: null, have: 1, need: 1 };
  if (wins < BRONZE_WINS) return { next: "bronze", have: wins, need: BRONZE_WINS };
  if (wins < SILVER_WINS) return { next: "silver", have: wins, need: SILVER_WINS };
  return { next: "gold", have: 0, need: 1 };
}

export function parseMastery(raw: unknown): MasteryBook {
  const out: MasteryBook = { records: {}, seen: [] };
  if (!raw || typeof raw !== "object") return out;
  const o = raw as { records?: unknown; seen?: unknown };
  if (o.records && typeof o.records === "object") {
    for (const id of DECK_IDS) {
      const r = (o.records as Record<string, { wins?: unknown; perfect?: unknown }>)[id];
      if (r && typeof r === "object") out.records[id] = { wins: n(r.wins), perfect: n(r.perfect) };
    }
  }
  if (Array.isArray(o.seen)) out.seen = o.seen.filter((s): s is string => typeof s === "string").slice(-30);
  return out;
}

type Store = Pick<Storage, "getItem" | "setItem">;
const defaultStore = (): Store | undefined => (typeof localStorage !== "undefined" ? localStorage : undefined);

export function loadMastery(store: Store | undefined = defaultStore()): MasteryBook {
  try {
    const raw = store?.getItem(MASTERY_KEY);
    return parseMastery(raw ? JSON.parse(raw) : null);
  } catch {
    return parseMastery(null);
  }
}

/** Biten seçki maçını yazar. `matchKey` aynı maçın ikinci kez sayılmasını önler. Kayıp ve beraberlik ilerletmez. */
export function recordDeckResult(
  deckId: unknown,
  result: { matchKey: string; won: boolean; perfect: boolean },
  store: Store | undefined = defaultStore(),
): MasteryBook {
  const book = loadMastery(store);
  if (!isDeckId(deckId) || !result.matchKey || book.seen.includes(result.matchKey)) return book;
  const prev = book.records[deckId] ?? { wins: 0, perfect: 0 };
  const next: MasteryBook = {
    records: { ...book.records, [deckId]: result.won ? { wins: prev.wins + 1, perfect: prev.perfect + (result.perfect ? 1 : 0) } : prev },
    seen: [...book.seen, result.matchKey].slice(-30),
  };
  try { store?.setItem(MASTERY_KEY, JSON.stringify(next)); } catch { /* depolama kapalı: bu oturumla sınırlı */ }
  return next;
}
