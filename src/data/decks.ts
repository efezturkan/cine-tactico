import { movieFame, type Criterion, type GameBoard, type Movie } from "@/core";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import { isMovieMatchingCriterion } from "@/core/engine/validator";
import { calculateBoardValidCounts } from "@/core/engine/board-generator";
import { makeSeededRng } from "@/utils/seededRng";
import { isCanonDirector } from "@/content/canon";
import { PRESET_BOARDS } from "./boards";
import {
  AWARDS,
  DECADES,
  GENRE_LABELS,
  ACTOR_ROW_BILLING_TOP,
  canFillWithDistinctMovies,
  generateReverseBoard,
  intersect,
  isAnchorMovie,
  pickDistinct,
  pickWeightedDistinct,
  surname,
} from "./generatedBoards";

/**
 * SEÇKİLER (8 dinamik deck): her maçta `deckId + seed` ile katalogdan taze 3×3 üretilir.
 * Üretici saf ve belirleyicidir (Math.random yok, sıralama sabit): aynı `deckId + seed` Web, iOS ve sunucuda birebir aynı tahtayı verir.
 * Zorluk tabanı: Popüler Gişe her hücrede ≥5, Festival ≥3, Arşiv ≥2 farklı film; 9 hücreye 9 FARKLI film atanabilir (bipartite eşleşme).
 */
export type DeckId = "blockbusters" | "auteur" | "stars" | "reverse" | "mindbenders" | "scifi" | "crime" | "winter";
export type DeckLane = "CAYLAK" | "SEYIRCI" | "SINEFIL";
export type DeckMode = "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT";

/** Zorluk şeridi başına hücre başına en az geçerli film. Hiçbir hücre 2'nin altında olamaz. */
export const DECK_MIN_CELL: Record<DeckLane, number> = { CAYLAK: 5, SEYIRCI: 3, SINEFIL: 2 };
export const DECK_HARD_FLOOR = 2;

export interface DeckDef {
  id: DeckId;
  tr: string;
  en: string;
  /** Kartın altındaki tek satır */
  hintTr: string;
  hintEn: string;
  mode: DeckMode;
  lane: DeckLane;
  /** Sol kenar vurgusu (marka kehribarı ailesi dışında yalnız ince şerit) */
  accent: string;
  /** Süreli seçki: bootstrap `seasonal_deck` bayrağıyla açılıp kapanır */
  seasonal?: boolean;
}

export const DECKS: readonly DeckDef[] = [
  { id: "blockbusters", tr: "Gişe & Efsaneler", en: "Blockbusters", hintTr: "Herkesin bildiği filmler", hintEn: "The films everyone knows", mode: "CLASSIC", lane: "CAYLAK", accent: "#FF9F0A" },
  { id: "auteur", tr: "Auteur Düellosu", en: "Auteur Duel", hintTr: "Usta yönetmenlerin filmografisi", hintEn: "Master directors' filmographies", mode: "CLASSIC", lane: "SINEFIL", accent: "#C8A97E" },
  { id: "stars", tr: "Yıldızlar Geçidi", en: "Star Power", hintTr: "Başrolleriyle hatırlananlar", hintEn: "Remembered by their leads", mode: "CLASSIC", lane: "SEYIRCI", accent: "#E5B94D" },
  { id: "reverse", tr: "Ters Kadraj", en: "Reverse Cut", hintTr: "İki filmin ortak oyuncusu", hintEn: "The actor two films share", mode: "REVERSE_CAST", lane: "SINEFIL", accent: "#8FB8C9" },
  { id: "mindbenders", tr: "Zihin Bükücüler", en: "Mindbenders", hintTr: "Ters köşe, soygun, doğrusal olmayan kurgu", hintEn: "Twists, heists, non-linear plots", mode: "CINE_CONCEPT", lane: "SINEFIL", accent: "#B79CD6" },
  { id: "scifi", tr: "Bilimkurgu & Uzay", en: "Sci-Fi & Space", hintTr: "Uzay, zaman, yapay zekâ", hintEn: "Space, time, artificial minds", mode: "CINE_CONCEPT", lane: "SEYIRCI", accent: "#6FA8DC" },
  { id: "crime", tr: "Suç & Yeraltı", en: "Crime & Underworld", hintTr: "Noir, intikam, hayatta kalma", hintEn: "Noir, revenge, survival", mode: "CINE_CONCEPT", lane: "SEYIRCI", accent: "#C75B5B" },
  { id: "winter", tr: "Kış & Yılbaşı Gösterimi", en: "Winter Screening", hintTr: "Sıcak, ailece izlenen filmler", hintEn: "Warm films for the holiday week", mode: "CINE_CONCEPT", lane: "SEYIRCI", accent: "#9DB4C0", seasonal: true },
];
export const DECK_IDS: readonly DeckId[] = DECKS.map((d) => d.id);
export const DECK_BY_ID: ReadonlyMap<DeckId, DeckDef> = new Map(DECKS.map((d) => [d.id, d]));
export const isDeckId = (x: unknown): x is DeckId => typeof x === "string" && DECK_BY_ID.has(x as DeckId);

/** Seçkinin geçerli tohumu: 31 bit pozitif tamsayı. */
export const normalizeSeed = (s: unknown): number => {
  const n = typeof s === "number" && Number.isFinite(s) ? Math.floor(Math.abs(s)) : 0;
  return n % 2_147_483_647;
};
export const randomSeed = (): number => Math.floor(Math.random() * 2_147_483_646) + 1;

interface Spec {
  /** Tahtanın kurulacağı film evreni (katalog filmleri; diziler yok) */
  universe: (m: Movie) => boolean;
  rows: "DIRECTOR" | "ACTOR" | "PEOPLE" | "THEME";
  /** Satır olabilmek için evrende en az bu kadar film */
  rowMinFilms: number;
  rowThemes?: readonly string[];
  colGenres?: readonly string[];
  colThemes?: readonly string[];
  colDecades?: boolean;
  colAwards?: boolean;
  /** Kanon yönetmenleri öncelikli */
  canonRows?: boolean;
}

const HOLIDAY_GENRES = new Set(["Family", "Animation", "Musical", "Fantasy", "Romance"]);
const SPEC: Record<Exclude<DeckId, "reverse">, Spec> = {
  blockbusters: { universe: (m) => movieFame(m) >= 0.55, rows: "PEOPLE", rowMinFilms: 6, colGenres: ["Action", "Adventure", "Drama", "Comedy", "Thriller"], colDecades: true, colAwards: true },
  auteur: { universe: () => true, rows: "DIRECTOR", rowMinFilms: 5, canonRows: true, colGenres: ["Drama", "Thriller", "Crime", "Sci-Fi", "Action", "Adventure", "Mystery"], colDecades: true, colAwards: true },
  stars: { universe: () => true, rows: "ACTOR", rowMinFilms: 6, colGenres: ["Drama", "Action", "Thriller", "Comedy", "Adventure", "Crime", "Sci-Fi", "Fantasy"], colDecades: true, colAwards: true },
  mindbenders: { universe: () => true, rows: "THEME", rowMinFilms: 6, rowThemes: ["PLOT_TWIST", "NEO_NOIR", "WHODUNNIT", "NON_LINEAR", "HEIST", "SINGLE_LOCATION"], colGenres: ["Thriller", "Mystery", "Crime", "Drama"], colDecades: true, colAwards: true },
  scifi: { universe: (m) => m.genres.includes("Sci-Fi") || (m.themes ?? []).some((t) => ["SPACE", "TIME_TRAVEL", "AI", "DYSTOPIA"].includes(t)), rows: "PEOPLE", rowMinFilms: 4, colGenres: ["Sci-Fi", "Action", "Adventure", "Thriller", "Drama"], colThemes: ["SPACE", "DYSTOPIA", "SURVIVAL", "TIME_TRAVEL", "AI"], colDecades: true, colAwards: true },
  crime: { universe: (m) => m.genres.includes("Crime") || m.genres.includes("Thriller") || (m.themes ?? []).some((t) => ["NEO_NOIR", "HEIST", "REVENGE"].includes(t)), rows: "PEOPLE", rowMinFilms: 4, colGenres: ["Crime", "Thriller", "Drama", "Action", "Mystery"], colThemes: ["NEO_NOIR", "HEIST", "REVENGE", "SURVIVAL"], colDecades: true, colAwards: true },
  winter: { universe: (m) => m.genres.some((g) => HOLIDAY_GENRES.has(g)), rows: "PEOPLE", rowMinFilms: 4, colGenres: ["Family", "Fantasy", "Animation", "Musical", "Romance", "Comedy", "Adventure"], colDecades: true, colAwards: true },
};

const FILMS: readonly Movie[] = MOVIES_DATABASE.filter((m) => m.mediaType !== "SERIES");
const keyOf = (c: Criterion) => `${c.type}:${c.value}`;

/** Mevcut tahtalardaki çevrilebilir THEME ölçütleri (etiketler criteria sözlüğünde tanımlı) */
let themeCriteria: Map<string, Criterion> | null = null;
function themeCriterion(value: string): Criterion | null {
  if (!themeCriteria) {
    themeCriteria = new Map();
    for (const b of PRESET_BOARDS) for (const c of [...b.rows, ...b.cols]) if (c.type === "THEME" && !themeCriteria.has(c.value)) themeCriteria.set(c.value, { type: "THEME", label: c.label, value: c.value });
  }
  return themeCriteria.get(value) ?? null;
}

interface Pool { rows: Criterion[]; cols: Criterion[]; sets: Map<string, Set<string>>; weight: Map<string, number>; anchors: Set<string> }
const poolCache = new Map<DeckId, Pool>();

function buildPool(id: Exclude<DeckId, "reverse">): Pool {
  const spec = SPEC[id];
  const films = FILMS.filter(spec.universe);
  const count = (xs: string[]) => { const m = new Map<string, number>(); for (const x of xs) if (x) m.set(x, (m.get(x) ?? 0) + 1); return m; };
  const rows: Criterion[] = [];
  const weight = new Map<string, number>();
  if (spec.rows === "DIRECTOR" || spec.rows === "PEOPLE") {
    for (const [name, n] of Array.from(count(films.map((m) => m.director)).entries())) if (n >= spec.rowMinFilms) rows.push({ type: "DIRECTOR", label: name, value: name });
  }
  if (spec.rows === "ACTOR" || spec.rows === "PEOPLE") {
    for (const [name, n] of Array.from(count(films.flatMap((m) => m.cast.slice(0, ACTOR_ROW_BILLING_TOP))).entries())) if (n >= spec.rowMinFilms) rows.push({ type: "ACTOR", label: name, value: name });
  }
  if (spec.rows === "THEME") for (const t of spec.rowThemes ?? []) { const c = themeCriterion(t); if (c) rows.push(c); }
  const cols: Criterion[] = [];
  const genreCounts = count(films.flatMap((m) => m.genres));
  for (const g of spec.colGenres ?? []) if ((genreCounts.get(g) ?? 0) >= 20) cols.push({ type: "GENRE", label: GENRE_LABELS[g] ?? g, value: g });
  for (const t of spec.colThemes ?? []) { const c = themeCriterion(t); if (c) cols.push(c); }
  if (spec.colDecades) cols.push(...DECADES);
  if (spec.colAwards) cols.push(...AWARDS);
  const sets = new Map<string, Set<string>>();
  for (const c of [...rows, ...cols]) sets.set(keyOf(c), new Set(films.filter((m) => isMovieMatchingCriterion(m, c)).map((m) => m.id)));
  if (spec.canonRows) for (const r of rows) if (r.type === "DIRECTOR" && isCanonDirector(r.value as string)) weight.set(keyOf(r), 5);
  return { rows, cols, sets, weight, anchors: new Set(films.filter(isAnchorMovie).map((m) => m.id)) };
}
const poolOf = (id: Exclude<DeckId, "reverse">): Pool => { let p = poolCache.get(id); if (!p) { p = buildPool(id); poolCache.set(id, p); } return p; };

/** Tohumdan türetilen deneme sayısı: üretici asla null dönmez (yeterli kesişim bulunana kadar belirleyici biçimde dener). */
const MAX_ATTEMPTS = 4000;

function buildClassicLike(def: DeckDef, seed: number): GameBoard | null {
  const id = def.id as Exclude<DeckId, "reverse">;
  const { rows: rowPool, cols: colPool, sets, weight } = poolOf(id);
  const min = DECK_MIN_CELL[def.lane];
  const rng = makeSeededRng(seed);
  const overlap = (r: Criterion, c: Criterion) => intersect(sets.get(keyOf(r))!, sets.get(keyOf(c))!);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const cols = pickDistinct(colPool, 3, rng);
    if (cols.length < 3 || new Set(cols.map((c) => c.type)).size < 2) continue;
    const eligible = rowPool.filter((r) => cols.every((c) => overlap(r, c).length >= min));
    if (eligible.length < 3) continue;
    for (let tries = 0; tries < 6; tries++) {
      const rows = pickWeightedDistinct(eligible, 3, rng, (r) => weight.get(keyOf(r)) ?? 1);
      const cells = rows.flatMap((r) => cols.map((c) => overlap(r, c)));
      if (!canFillWithDistinctMovies(cells)) continue;
      const board: GameBoard = {
        id: `deck_${def.id}_${seed}`,
        title: rows.map((r) => (r.type === "THEME" ? r.label.replace(/\s*\(.*\)$/, "") : surname(r.label))).join(" · "),
        difficulty: def.lane === "CAYLAK" ? "EASY" : def.lane === "SINEFIL" ? "HARD" : "MEDIUM",
        boardMode: def.mode,
        rows: rows.map((r, i) => ({ ...r, id: `d${seed}_r${i}` })),
        cols: cols.map((c, i) => ({ ...c, id: `d${seed}_c${i}` })),
        validCounts: {},
      };
      board.validCounts = calculateBoardValidCounts(board);
      return board;
    }
  }
  return null;
}

/**
 * Seçkiden taze 3×3. Aynı `deckId + seed` her platformda aynı tahtayı verir; rövanşta yeni tohum yeni tahta getirir.
 * Tahta başlığı seçkinin adı değil satır başlıklarıdır; seçki kimliği `id` içinde taşınır (`deck_<id>_<seed>`).
 */
export function generateDeckBoard(deckId: DeckId, seed: number): GameBoard {
  const def = DECK_BY_ID.get(deckId);
  if (!def) throw new Error(`unknown deck: ${String(deckId)}`);
  const base = normalizeSeed(seed);
  // Aynı tohum başarısız olursa (çok nadir) belirleyici türev tohumlarla devam: sonuç yine her platformda aynıdır.
  for (let k = 0; k < 40; k++) {
    const s = k === 0 ? base : normalizeSeed(base + k * 7919);
    if (def.id === "reverse") {
      const b = generateReverseBoard(s, 2, 18);
      if (b) return { ...b, id: `deck_reverse_${base}`, difficulty: "HARD" };
    } else {
      const b = buildClassicLike(def, s);
      if (b) return { ...b, id: `deck_${def.id}_${base}` };
    }
  }
  throw new Error(`deck ${deckId} could not build a board for seed ${base}`);
}

/** Tahta kimliğinden seçkiyi geri okur (`deck_<id>_<seed>`); seçki dışı tahtada null. */
export function deckOfBoardId(boardId: string): { deckId: DeckId; seed: number } | null {
  const m = /^deck_([a-z]+)_(\d+)$/.exec(boardId);
  return m && isDeckId(m[1]) ? { deckId: m[1], seed: Number(m[2]) } : null;
}

/** Seçkinin katalog havuzu: evren film sayısı, satır ve sütun adayları (rapor ve test için). */
export function deckPoolStats(deckId: DeckId): { films: number; rows: number; cols: number } {
  if (deckId === "reverse") return { films: FILMS.filter((m) => (m.cast?.length ?? 0) >= 5).length, rows: 0, cols: 0 };
  const p = poolOf(deckId as Exclude<DeckId, "reverse">);
  return { films: FILMS.filter(SPEC[deckId as Exclude<DeckId, "reverse">].universe).length, rows: p.rows.length, cols: p.cols.length };
}
