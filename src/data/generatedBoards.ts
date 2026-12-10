import { commonWordPrefixLength, stripCommonPrefix } from "@/utils/labelPrefix";
import { Criterion, GameBoard, BotDifficulty, Movie, movieFame } from "@/core";
import { isMovieMatchingCriterion } from "@/core/engine/validator";
import { calculateBoardValidCounts } from "@/core/engine/board-generator";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import { makeSeededRng } from "@/utils/seededRng";
import { isCanonDirector } from "@/content/canon";

/**
 * KATALOGTAN OTOMATİK TAHTA ÜRETİMİ
 * Her hücresinde en az `minAnswers` geçerli cevabı olan, 9 hücreye 9 farklı filmin
 * aynı anda yerleştirilebildiği (Hall koşulu) 3×3 tahtalar üretir. Aynı tohum aynı tahtayı verir
 * (Günün Kadrajı için dünya genelinde tek tahta).
 */

export const GENRE_LABELS: Record<string, string> = {
  Drama: "Dram",
  Action: "Aksiyon",
  Adventure: "Macera",
  "Sci-Fi": "Bilim Kurgu",
  Comedy: "Komedi",
  Thriller: "Gerilim",
  Fantasy: "Fantastik",
  Crime: "Suç (Crime)",
  Romance: "Romantik",
  Mystery: "Gizem",
  Horror: "Korku",
};

export const DECADES: Criterion[] = [
  { type: "DECADE", label: "2010 Sonrası", value: "2010s+" },
  { type: "DECADE", label: "2000'ler", value: "2000s" },
  { type: "DECADE", label: "90'lar", value: "1990s" },
  { type: "DECADE", label: "80'ler ve Öncesi", value: "1980s-" },
];

export const AWARDS: Criterion[] = [
  { type: "AWARD", label: "Oscar Kazandı", value: "OSCAR" },
  { type: "AWARD", label: "Oscar Kazanmadı", value: "NO_OSCAR" },
];

interface CriteriaPools {
  /** Satır olabilecek oyuncu/yönetmenin ilk-3 kadro film sayısı (şeritler satır eşiğini buradan okur) */
  rowStrength: Map<string, number>;
  /** Çapa (genel izleyicinin bildiği) film kimlikleri */
  anchors: Set<string>;
  rows: Criterion[];
  cols: Criterion[];
  sets: Map<string, Set<string>>;
  /** Satır seçim ağırlığı: kanon yönetmenleri ve kanon filmlerinde oynayan oyuncular daha sık çıkar (varsayılan 1) */
  rowWeight: Map<string, number>;
}

let poolCache: CriteriaPools | null = null;

function keyOf(c: Criterion): string {
  return `${c.type}:${c.value}`;
}

/** Satır kriteri eşikleri: en az bu kadar yapımı olan yönetmen/oyuncu satır olabilir. */
export const DIRECTOR_ROW_MIN_FILMS = 5;
export const ACTOR_ROW_MIN_FILMS = 5;
/** "Star Power": oyuncu satır olacaksa filmin ilk bu kadar kadro sırasında olmalı (figüran satır başlığı olmaz). */
export const ACTOR_ROW_BILLING_TOP = 3;

/**
 * ZORLUK ŞERİTLERİ: bot düğmesi yalnızca rakibin hafızasını değil, TAHTAYI da belirler.
 * "Çapa" cevap: genel izleyicinin bildiği film (movieFame >= ANCHOR_FAME: gişe filmi ya da Oscar'lı yeni film).
 * - CAYLAK: her hücrede en az 2 çapa. Yalnızca çok bilinen oyuncu/yönetmen satır olur.
 * - SEYIRCI: her hücrede en az 1 çapa. (Günün Kadrajı da bu şerittir.)
 * - SINEFIL: en az 3 "derin" hücre (<= 1 çapa) vardır, ama en çok 2 hücre tamamen çapasızdır (tahta adil kalır); her hücrenin >= minAnswers cevabı olur.
 */
export type DifficultyLane = "CAYLAK" | "SEYIRCI" | "SINEFIL";
export const ANCHOR_FAME = 0.85;
/** Kanon ağırlıkları (satır seçimi): kanon yönetmeni ve kanon filmlerinde baş rol alan oyuncu daha sık satır olur. */
/** Kanon filmleri (NYT/BBC listeleri) tanıdık sayılır: çapa olmaları kolaylaşır. Bot hafıza modeli (movieFame) değişmez. */
export const canonFameBonus = (m: Movie): number => (m.canonLists ? (m.canonLists >= 2 ? 0.2 : 0.1) : 0);
export const isAnchorMovie = (m: Movie): boolean => movieFame(m) + canonFameBonus(m) >= ANCHOR_FAME;
export const CANON_DIRECTOR_WEIGHT = 5;
export const CANON_ACTOR_WEIGHT = 3;
export const LANE_RULES: Record<DifficultyLane, { anchorMin: number; deepCellsMin: number; zeroCellsMax: number; rowFilmsMin: number }> = {
  CAYLAK: { anchorMin: 2, deepCellsMin: 0, zeroCellsMax: 0, rowFilmsMin: 8 },
  SEYIRCI: { anchorMin: 1, deepCellsMin: 0, zeroCellsMax: 0, rowFilmsMin: 5 },
  SINEFIL: { anchorMin: 0, deepCellsMin: 3, zeroCellsMax: 2, rowFilmsMin: 5 },
};
export function laneForDifficulty(d: BotDifficulty): DifficultyLane {
  return d === "EASY" ? "CAYLAK" : d === "HARD" ? "SINEFIL" : "SEYIRCI";
}

function buildPools(): CriteriaPools {
  // Film modları varsayılan olarak yalnızca film havuzunu kullanır: dizi cevabı hücreyi "çözülebilir" gösterip oyuncuyu yanıltmasın.
  const FILMS = MOVIES_DATABASE.filter(m => m.mediaType !== "SERIES");
  const count = (xs: string[]) => {
    const m = new Map<string, number>();
    for (const x of xs) if (x) m.set(x, (m.get(x) ?? 0) + 1);
    return m;
  };
  const directors = Array.from(count(FILMS.map(m => m.director)).entries()).filter(([, n]) => n >= DIRECTOR_ROW_MIN_FILMS);
  const actors = Array.from(count(FILMS.flatMap(m => m.cast.slice(0, ACTOR_ROW_BILLING_TOP))).entries()).filter(([, n]) => n >= ACTOR_ROW_MIN_FILMS);

  const rows: Criterion[] = [
    ...directors.map(([name]): Criterion => ({ type: "DIRECTOR", label: name, value: name })),
    ...actors.map(([name]): Criterion => ({ type: "ACTOR", label: name, value: name })),
  ];
  const genreCounts = count(MOVIES_DATABASE.flatMap(m => m.genres));
  const cols: Criterion[] = [
    ...Object.entries(GENRE_LABELS)
      .filter(([g]) => (genreCounts.get(g) ?? 0) >= 40)
      .map(([g, label]): Criterion => ({ type: "GENRE", label, value: g })),
    ...DECADES,
    ...AWARDS,
  ];

  const sets = new Map<string, Set<string>>();
  for (const c of [...rows, ...cols]) {
    sets.set(keyOf(c), new Set(FILMS.filter(m => isMovieMatchingCriterion(m, c)).map(m => m.id)));
  }
  const rowStrength = new Map<string, number>();
  for (const [name, n] of directors) rowStrength.set(`DIRECTOR:${name}`, n);
  for (const [name, n] of actors) rowStrength.set(`ACTOR:${name}`, n);
  // Kanon filmleri (NYT/BBC listeleri) tanıdık sayılır: çapa havuzuna girmeleri kolaylaşır. Bot hafıza modeli (movieFame) değişmez.
  const anchors = new Set(FILMS.filter(isAnchorMovie).map(m => m.id));
  const rowWeight = new Map<string, number>();
  const canonBilled = count(FILMS.filter(m => (m.canonLists ?? 0) > 0).flatMap(m => m.cast.slice(0, ACTOR_ROW_BILLING_TOP)));
  for (const r of rows) {
    if (r.type === "DIRECTOR" && isCanonDirector(r.value as string)) rowWeight.set(keyOf(r), CANON_DIRECTOR_WEIGHT);
    else if (r.type === "ACTOR" && (canonBilled.get(r.value as string) ?? 0) >= 2) rowWeight.set(keyOf(r), CANON_ACTOR_WEIGHT);
  }
  return { rows, cols, sets, rowStrength, anchors, rowWeight };
}

function getPools(): CriteriaPools {
  if (!poolCache) poolCache = buildPools();
  return poolCache;
}

export function intersect(a: Set<string>, b: Set<string>): string[] {
  const out: string[] = [];
  a.forEach(id => b.has(id) && out.push(id));
  return out;
}

/** 9 hücreye 9 farklı film atanabiliyor mu? (en çok eşleşme / artırıcı yol) */
export function canFillWithDistinctMovies(cellOptions: string[][]): boolean {
  const owner = new Map<string, number>();
  const tryAssign = (cell: number, seen: Set<string>): boolean => {
    for (const id of cellOptions[cell]) {
      if (seen.has(id)) continue;
      seen.add(id);
      const cur = owner.get(id);
      if (cur === undefined || tryAssign(cur, seen)) {
        owner.set(id, cell);
        return true;
      }
    }
    return false;
  };
  for (let c = 0; c < cellOptions.length; c++) {
    if (!tryAssign(c, new Set())) return false;
  }
  return true;
}

/** Ağırlıklı, tekrarsız seçim (aynı tohum aynı sonucu verir). */
export function pickWeightedDistinct<T>(pool: T[], n: number, rng: () => number, weightOf: (x: T) => number): T[] {
  const copy = [...pool];
  const out: T[] = [];
  while (out.length < n && copy.length > 0) {
    const total = copy.reduce((s, x) => s + weightOf(x), 0);
    let roll = rng() * total;
    let idx = 0;
    for (; idx < copy.length - 1; idx++) {
      roll -= weightOf(copy[idx]);
      if (roll < 0) break;
    }
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

export function pickDistinct<T>(pool: T[], n: number, rng: () => number): T[] {
  const copy = [...pool];
  const out: T[] = [];
  while (out.length < n && copy.length > 0) out.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]);
  return out;
}

/** "Robert Downey Jr." -> "Downey"; "Christopher Nolan" -> "Nolan" */
export function surname(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  while (parts.length > 1 && /^(jr\.?|sr\.?|ii|iii|iv)$/i.test(parts[parts.length - 1])) parts.pop();
  return parts[parts.length - 1];
}

export interface GeneratedBoardOptions {
  minAnswers?: number;
  /** Zorluk şeridi: tahta seçimini ve cevap dağılımını gerçekten değiştirir (bkz. LANE_RULES) */
  lane?: DifficultyLane;
  /** Seans alt başlığı için mod etiketi */
  difficulty?: GameBoard["difficulty"];
  /** Kanon ağırlığı (varsayılan açık). Yalnızca ölçüm/test için kapatılır. */
  canon?: boolean;
}

/** Aynı `seed` her zaman aynı tahtayı döner. Uygun tahta bulunamazsa null (çağıran güvenli tahtaya düşer). */
export function generateSolvableBoard(seed: number, opts: GeneratedBoardOptions = {}): GameBoard | null {
  const minAnswers = opts.minAnswers ?? 3;
  const { rows: rowPoolAll, cols: colPool, sets, rowStrength, anchors, rowWeight } = getPools();
  const rule = opts.lane ? LANE_RULES[opts.lane] : null;
  const rowPool = rule ? rowPoolAll.filter(r => (rowStrength.get(keyOf(r)) ?? 0) >= rule.rowFilmsMin) : rowPoolAll;
  const anchorCount = (ids: string[]) => ids.reduce((n, id) => n + (anchors.has(id) ? 1 : 0), 0);
  const rng = makeSeededRng(seed);

  const overlap = (r: Criterion, c: Criterion) => intersect(sets.get(keyOf(r))!, sets.get(keyOf(c))!);

  for (let attempt = 0; attempt < 400; attempt++) {
    // Önce 3 sütun seçilir, sonra her sütunda yeterli cevabı olan satırlar aday olur (rastgele deneme yerine eleme)
    const cols = pickDistinct(colPool, 3, rng);
    // Aynı türden üç sütun (örn. üç tür) tahtayı tekdüze yapar: en az iki farklı tür
    if (new Set(cols.map(c => c.type)).size < 2) continue;
    const eligible = rowPool.filter(r =>
      cols.every(c => {
        const ids = overlap(r, c);
        return ids.length >= minAnswers && (!rule || anchorCount(ids) >= rule.anchorMin);
      })
    );
    if (eligible.length < 3) continue;

    let cellOptions: string[][] = [];
    let rows: Criterion[] = [];
    let solved = false;
    for (let tries = 0; tries < 8 && !solved; tries++) {
      rows = pickWeightedDistinct(eligible, 3, rng, r => opts.canon === false ? 1 : rowWeight.get(keyOf(r)) ?? 1);
      cellOptions = rows.flatMap(r => cols.map(c => overlap(r, c)));
      solved = canFillWithDistinctMovies(cellOptions);
      if (solved && rule) {
        solved =
          cellOptions.filter(ids => anchorCount(ids) <= 1).length >= rule.deepCellsMin &&
          cellOptions.filter(ids => anchorCount(ids) === 0).length <= rule.zeroCellsMax;
      }
    }
    if (!solved) continue;

    const board: GameBoard = {
      id: `gen_${seed}`,
      // Soyadlar: dilden bağımsız, her dilde doğru görünür ve başlık satırına sığar
      title: rows.map(r => surname(r.label)).join(" · "),
      difficulty: opts.difficulty ?? "MEDIUM",
      boardMode: "CLASSIC",
      rows: rows.map((r, i) => ({ ...r, id: `g${seed}_r${i}` })),
      cols: cols.map((c, i) => ({ ...c, id: `g${seed}_c${i}` })),
      validCounts: {},
    };
    board.validCounts = calculateBoardValidCounts(board);
    return board;
  }
  return null;
}

/**
 * TERS KADRAJ (ortak oyuncu) için katalogtan tahta üretimi.
 * 3 satır filmi ile 3 sütun filmi seçilir; her satır-sütun çiftinin en az `minShared` ortak oyuncusu vardır; 9 hücrenin toplam cevap sayısı en az `minTotal` olur (çoğu hücrede birden fazla doğru cevap).
 * Satır ve sütun filmleri birbirinden farklıdır, başlıklar katalogda tektir (cevap araması başlıkla yapılır).
 * Aynı `seed` aynı tahtayı verir.
 */
let reversePoolCache: {
  films: typeof MOVIES_DATABASE;
  byActor: Map<string, number[]>;
  hubs: number[];
  strongNeighbors: number[][];
} | null = null;

function getReversePool() {
  if (reversePoolCache) return reversePoolCache;
  // Ters Kadraj yalnızca sinema filmlerinden oluşur (dizi başlığı satır/sütun olamaz).
  const onlyFilms = MOVIES_DATABASE.filter(m => m.mediaType !== "SERIES");
  const titleCount = new Map<string, number>();
  for (const m of onlyFilms) {
    const t = m.title.toLowerCase();
    titleCount.set(t, (titleCount.get(t) ?? 0) + 1);
  }
  const films = onlyFilms.filter(m => (m.cast?.length ?? 0) >= 5 && titleCount.get(m.title.toLowerCase()) === 1);
  const byActor = new Map<string, number[]>();
  films.forEach((m, i) => m.cast.forEach(a => byActor.set(a, [...(byActor.get(a) ?? []), i])));
  // Sütun filmi adayları: en az ≥2 ortak oyuncusu olan güçlü komşuları yüksek filmler.
  // 9 hücreye 9 farklı aktör (Hall koşulu) ancak yoğun kesişim kümelerinde güvenilir bulunur.
  const strongNeighbors: number[][] = films.map((m, i) => {
    const hits = new Map<number, number>();
    m.cast.forEach(a => (byActor.get(a) ?? []).forEach(j => j !== i && hits.set(j, (hits.get(j) ?? 0) + 1)));
    return Array.from(hits.entries()).filter(([, n]) => n >= 2).map(([j]) => j);
  });
  const hubs = strongNeighbors
    .map((ns, i) => ({ i, d: ns.length }))
    .filter(x => x.d >= 4)
    .sort((a, b) => b.d - a.d)
    .map(x => x.i);
  reversePoolCache = { films, byActor, hubs, strongNeighbors };
  return reversePoolCache;
}

export function generateReverseBoard(seed: number, minShared = 1, minTotal = 14): GameBoard | null {
  const { films, byActor, hubs, strongNeighbors } = getReversePool();
  if (hubs.length < 3) return null;
  const rng = makeSeededRng(seed);
  const castSets = films.map(f => new Set(f.cast));
  const sharedActors = (a: number, b: number): string[] =>
    films[a].cast.filter(x => castSets[b].has(x));

  for (let attempt = 0; attempt < 600; attempt++) {
    // 1 merkez film seç, diğer 2 sütunu onun güçlü komşularından (veya yoğun hub havuzundan) al
    const anchor = hubs[Math.floor(rng() * hubs.length)];
    const nbrs = strongNeighbors[anchor];
    const cols =
      nbrs.length >= 2 && rng() < 0.85
        ? [anchor, ...pickDistinct(nbrs, 2, rng)]
        : pickDistinct(hubs, 3, rng);

    // Sütun filmlerinin hepsiyle yeterli ortak oyuncusu olan adaylar
    const counts = new Map<number, number>();
    for (const c of cols) {
      const seen = new Set<number>();
      films[c].cast.forEach(a => (byActor.get(a) ?? []).forEach(i => seen.add(i)));
      seen.forEach(i => counts.set(i, (counts.get(i) ?? 0) + 1));
    }
    const eligible = Array.from(counts.entries())
      .filter(([i, n]) => n === 3 && !cols.includes(i) && cols.every(c => sharedActors(i, c).length >= minShared))
      .map(([i]) => i);
    if (eligible.length < 3) continue;

    let rows: number[] = [];
    let solved = false;
    for (let tries = 0; tries < 10 && !solved; tries++) {
      rows = pickDistinct(eligible, 3, rng);
      const cellActors = rows.flatMap(r => cols.map(c => sharedActors(r, c)));
      const total = cellActors.reduce((a, xs) => a + xs.length, 0);
      // Hall koşulu: bir aktör tahtada en fazla bir kez kullanılabildiği için 9 hücreye 9 farklı aktör atanabilmeli.
      if (total >= minTotal && canFillWithDistinctMovies(cellActors)) {
        solved = true;
      }
    }
    if (!solved) continue;

    const board: GameBoard = {
      id: `genrev_${seed}`,
      title: (() => {
        const names = rows.map(r => films[r].title);
        const n = commonWordPrefixLength(names);
        return names.map(t => stripCommonPrefix(t, n)).join(" · ");
      })(),
      difficulty: "MEDIUM",
      boardMode: "REVERSE_CAST",
      rows: rows.map((f, i) => ({ id: `gr${seed}_r${i}`, type: "MOVIE_INTERSECTION", label: films[f].title, value: films[f].title })),
      cols: cols.map((f, i) => ({ id: `gr${seed}_c${i}`, type: "MOVIE_INTERSECTION", label: films[f].title, value: films[f].title })),
      validCounts: {},
    };
    board.validCounts = calculateBoardValidCounts(board);
    const vc = Object.values(board.validCounts);
    if (vc.every(n => n >= minShared) && vc.reduce((a, b) => a + b, 0) >= minTotal) return board;
  }
  return null;
}
