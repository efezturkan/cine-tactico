import {
  Criterion,
  Movie,
  ContentPoolType,
  GameBoard,
  RarityTier,
  RARITY_TIERS,
  BASE_CELL_POINTS,
} from "../types";
import { ACTORS_DATABASE, MOVIES_DATABASE } from "@/content/adapters/gameCatalog";

export function matchesContentPool(movie: Movie, pool: ContentPoolType = "HYBRID"): boolean {
  if (pool === "HYBRID") return true;
  const isSeries = movie.mediaType === "SERIES";
  if (pool === "SERIES") return isSeries;
  return !isSeries;
}

export function isMovieMatchingCriterion(movie: Movie, criterion: Criterion): boolean {
  switch (criterion.type) {
    case "DIRECTOR":
      return movie.director.trim().toLowerCase() === criterion.value.trim().toLowerCase();

    case "ACTOR":
      return movie.cast.some(
        actor => actor.trim().toLowerCase() === criterion.value.trim().toLowerCase()
      );

    case "GENRE":
      return movie.genres.some(
        genre => genre.trim().toLowerCase() === criterion.value.trim().toLowerCase()
      );

    case "THEME":
      return Boolean(
        movie.themes &&
          movie.themes.some(
            t => t.trim().toUpperCase() === criterion.value.trim().toUpperCase()
          )
      );

    case "DECADE":
      if (criterion.value === "2010s+") return movie.year >= 2010;
      if (criterion.value === "2000s") return movie.year >= 2000 && movie.year < 2010;
      if (criterion.value === "1990s") return movie.year >= 1990 && movie.year < 2000;
      if (criterion.value === "1980s-") return movie.year < 1990;
      return false;

    case "AWARD":
      if (criterion.value === "OSCAR") return movie.hasOscar;
      if (criterion.value === "NO_OSCAR") return !movie.hasOscar;
      return false;

    case "FRANCHISE":
      if (!movie.franchise) return false;
      return movie.franchise.trim().toUpperCase() === criterion.value.trim().toUpperCase();

    default:
      return false;
  }
}

export function validateMove(
  movie: Movie,
  rowCriterion: Criterion,
  colCriterion: Criterion
): boolean {
  return (
    isMovieMatchingCriterion(movie, rowCriterion) &&
    isMovieMatchingCriterion(movie, colCriterion)
  );
}

/**
 * HÜCRE BAZLI EDİTORYAL VE GÖRELİ HAVUZ RARITY MOTORU:
 * MASTER_SPECIFICATION_v3.md ve DATA_GOVERNANCE.md standardı:
 * 1. Film başına sabit değer üretmez; ilgili hücre kesişimindeki geçerli havuz (N) üzerinden hesaplar.
 * 2. Anti-inflation: Yetersiz veri havuzunda (N < 3) asla "Legendary" üretmez (tavan: Rare +5).
 * 3. Yapay/uydurma popülerlik skorları yerine doğrulanmış ödül ve gişe verisiyle göreli sıralar.
 * 
 * Puan Tablosu:
 * - Common (+0) -> 10 Puan
 * - Uncommon (+2) -> 12 Puan
 * - Rare (+5) -> 15 Puan
 * - Epic (+8) -> 18 Puan
 * - Legendary (+12) -> 22 Puan
 */
export function calculateCellRarity(
  movie: Movie,
  validPool?: Movie[]
): {
  tier: RarityTier;
  bonus: number;
  totalPoints: number;
  rarityPercentile: number;
} {
  // 1. Havuz tabanlı dinamik hesaplama
  if (validPool && validPool.length > 0) {
    const totalValid = validPool.length;

    // Yetersiz Veri Havuzu Koruması (Anti-Inflation)
    if (totalValid < 3) {
      // 1 veya 2 filmli dar hücrelerde rastgele Legendary üretilmez; tavan seviye RARE'dir
      const isBlockbuster = movie.boxOfficeCategory === "BLOCKBUSTER";
      const tier: RarityTier = isBlockbuster ? "UNCOMMON" : "RARE";
      const tierMeta = RARITY_TIERS[tier];
      return {
        tier,
        bonus: tierMeta.bonus,
        totalPoints: BASE_CELL_POINTS + tierMeta.bonus,
        rarityPercentile: isBlockbuster ? 40 : 25,
      };
    }

    // Havuz içindeki filmleri nesnel gişe ve ödül bilinirliğine göre sırala
    const sortedPool = [...validPool].sort((a, b) => {
      const weightA = (a.boxOfficeCategory === "BLOCKBUSTER" ? 3 : 1) * (a.hasOscar ? 1.5 : 1) + (a.year >= 2000 ? 1 : 0);
      const weightB = (b.boxOfficeCategory === "BLOCKBUSTER" ? 3 : 1) * (b.hasOscar ? 1.5 : 1) + (b.year >= 2000 ? 1 : 0);
      return weightB - weightA;
    });

    const rank = sortedPool.findIndex(m => m.id === movie.id);
    const safeRank = rank >= 0 ? rank : Math.floor(totalValid / 2);
    const percentile = (safeRank / totalValid) * 100;

    let tier: RarityTier = "COMMON";
    if (percentile >= 90) tier = "LEGENDARY";
    else if (percentile >= 75) tier = "EPIC";
    else if (percentile >= 50) tier = "RARE";
    else if (percentile >= 25) tier = "UNCOMMON";
    else tier = "COMMON";

    const tierMeta = RARITY_TIERS[tier];
    return {
      tier,
      bonus: tierMeta.bonus,
      totalPoints: BASE_CELL_POINTS + tierMeta.bonus,
      rarityPercentile: Math.round(percentile),
    };
  }

  // 2. Havuzsuz yedek editoryal hesaplama (Geriye dönük uyumluluk)
  let obscurityScore = 50;
  if (movie.boxOfficeCategory === "INDIE") obscurityScore -= 25;
  if (movie.boxOfficeCategory === "BLOCKBUSTER") obscurityScore += 30;
  if (movie.year < 2000) obscurityScore -= 15;
  if (movie.year < 1990) obscurityScore -= 10;
  if (movie.hasOscar) obscurityScore += 10;

  const percentile = Math.min(95, Math.max(3, obscurityScore));

  let tier: RarityTier = "COMMON";
  if (percentile <= 8) tier = "LEGENDARY";
  else if (percentile <= 18) tier = "EPIC";
  else if (percentile <= 35) tier = "RARE";
  else if (percentile <= 55) tier = "UNCOMMON";
  else tier = "COMMON";

  const tierMeta = RARITY_TIERS[tier];
  return {
    tier,
    bonus: tierMeta.bonus,
    totalPoints: BASE_CELL_POINTS + tierMeta.bonus,
    rarityPercentile: percentile,
  };
}

// Geriye dönük uyumluluk için alias
export const calculateMovieRarity = calculateCellRarity;

/**
 * Standart Türkçe karakter, noktalama ve aksan duyarsız normalizasyon (DATA_GOVERNANCE.md standardı)
 */
export function normalizeCinemaString(input: string): string {
  if (!input) return "";
  return input
    .trim()
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/ß/g, "ss")
    .replace(/[æǽ]/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/[øǿ]/g, "o")
    .replace(/[łŀ]/g, "l")
    .replace(/[đð]/g, "d")
    .replace(/þ/g, "th")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Geriye dönük uyumluluk için alias
export const normalizeName = normalizeCinemaString;

/**
 * Kontrollü Levenshtein Mesafe Algoritması (Fuzzy-matching için)
 */
export function calculateLevenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  // O(min(m, n)) bellek kullanımı: dev girdilerde 2D matris bellek taşmasını önler
  const shortStr = m <= n ? a : b;
  const longStr = m <= n ? b : a;
  const cols = shortStr.length;
  const rows = longStr.length;

  let prev = new Array<number>(cols + 1);
  let curr = new Array<number>(cols + 1);
  for (let j = 0; j <= cols; j++) prev[j] = j;

  for (let i = 1; i <= rows; i++) {
    curr[0] = i;
    const ch = longStr[i - 1];
    for (let j = 1; j <= cols; j++) {
      const cost = ch === shortStr[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[cols];
}

/**
 * TERS KADRAJ (ORTAK OYUNCU) DOĞRULAYICISI:
 * Eşleşme Hiyerarşisi:
 * 1. Normalize tam eşleşme
 * 2. Tescilli alias kontrolü
 * 3. 6+ karakterde kontrollü 1 harf toleransı (Fuzzy)
 * Belirsiz / çakışan eşleşmeler otomatik reddedilir.
 */
export function validateActorIntersection(
  actorInput: string,
  movieA: Movie | string,
  movieB: Movie | string,
  database: Movie[] = MOVIES_DATABASE
): { isValid: boolean; matchedActor?: string } {
  const normalizedInput = normalizeCinemaString(actorInput);
  if (!normalizedInput || normalizedInput.length < 2) return { isValid: false };

  const shared = getSharedActors(movieA, movieB, database);
  if (shared.length === 0) return { isValid: false };

  // 1. AŞAMA: Normalize edilmiş tam eşleşme
  const exactMatch = shared.find(actor => normalizeCinemaString(actor) === normalizedInput);
  if (exactMatch) {
    return { isValid: true, matchedActor: exactMatch };
  }

  // 2. AŞAMA: Tescilli alias / takma ad eşleşmesi (ör. "RDJ" -> "Robert Downey Jr.")
  const sharedByNorm = new Map(shared.map(actor => [normalizeCinemaString(actor), actor] as const));
  const aliasMatches = new Set<string>();
  for (const record of ACTORS_DATABASE) {
    const canonical = sharedByNorm.get(normalizeCinemaString(record.primaryName));
    if (!canonical) continue;
    if (
      record.normalizedName === normalizedInput ||
      record.normalizedAliases.some(alias => alias === normalizedInput)
    ) {
      aliasMatches.add(canonical);
    }
  }
  if (aliasMatches.size === 1) {
    return { isValid: true, matchedActor: Array.from(aliasMatches)[0] };
  }

  // 3. AŞAMA: Tam bir ad parçası (örn: "DiCaprio" veya "Leonardo"), en az 3 harf.
  // Rastgele harf dizileri ("an", "ci") KABUL EDİLMEZ; yalnızca ismin bütün bir sözcüğü.
  const containsMatches =
    normalizedInput.length >= 3
      ? shared.filter(actor => normalizeCinemaString(actor).split(" ").includes(normalizedInput))
      : [];

  if (containsMatches.length === 1) {
    return { isValid: true, matchedActor: containsMatches[0] };
  }

  // 4. AŞAMA: Kontrollü Fuzzy Eşleşme (Yalnızca 6-128 karakterde 1 harf hatası toleransı)
  if (normalizedInput.length >= 6 && normalizedInput.length <= 128) {
    const fuzzyCandidates: string[] = [];
    for (const actor of shared) {
      const norm = normalizeCinemaString(actor);
      if (Math.abs(norm.length - normalizedInput.length) > 1) continue;
      if (calculateLevenshteinDistance(norm, normalizedInput) <= 1) {
        fuzzyCandidates.push(actor);
      }
    }

    // Belirsizlik kuralı: Tek ve kesin bir aday varsa kabul et
    if (fuzzyCandidates.length === 1) {
      return { isValid: true, matchedActor: fuzzyCandidates[0] };
    }
  }

  return { isValid: false };
}

export function getSharedActors(
  movieA: Movie | string,
  movieB: Movie | string,
  database: Movie[] = MOVIES_DATABASE
): string[] {
  const mA = resolveMovie(movieA, database);
  const mB = resolveMovie(movieB, database);
  if (!mA || !mB || !mA.cast || !mB.cast) return [];
  const castBSet = new Set(mB.cast.map(a => normalizeName(a)));
  return mA.cast.filter(actor => castBSet.has(normalizeName(actor)));
}

function resolveMovie(m: Movie | string, database: Movie[]): Movie | undefined {
  if (typeof m !== "string") return m;
  const q = m.toLowerCase();
  const byId = database.find(x => x.id === m);
  if (byId) return byId;
  // Başlık çakışmalarında (aynı adlı film + dizi) önce FİLM tercih edilir
  return (
    database.find(x => x.mediaType !== "SERIES" && x.title.toLowerCase() === q) ??
    database.find(x => x.title.toLowerCase() === q)
  );
}

/**
 * İki filmin ortak oyuncuları, "ne kadar tanınır" sırasıyla (başta oynayan = daha tanınır).
 * avgIndex: oyuncunun iki filmdeki ortalama kadro sırası (0 = baş rol).
 */
export function getSharedActorsRanked(
  movieA: Movie | string,
  movieB: Movie | string,
  database: Movie[] = MOVIES_DATABASE
): { actor: string; avgIndex: number }[] {
  const mA = resolveMovie(movieA, database);
  const mB = resolveMovie(movieB, database);
  if (!mA || !mB || !mA.cast || !mB.cast) return [];
  const idxB = new Map(mB.cast.map((a, i) => [normalizeName(a), i] as const));
  return mA.cast
    .map((actor, i) => {
      const j = idxB.get(normalizeName(actor));
      return j === undefined ? null : { actor, avgIndex: (i + j) / 2 };
    })
    .filter((x): x is { actor: string; avgIndex: number } => x !== null)
    .sort((a, b) => a.avgIndex - b.avgIndex);
}

/** Ters Kadraj cevabı için tanınırlık (0-1): baş rol ≈ 1, kadronun ucundaki oyuncu düşük. */
export function actorFame(avgIndex: number): number {
  return 1 / (1 + 0.3 * avgIndex);
}

/**
 * TERS KADRAJ RARITY: hücre havuzundaki (ortak oyuncular) tanınırlık sırasına göre,
 * film modundaki aynı tablo ve aynı anti-inflation kuralıyla (N<3 ise tavan Rare).
 */
export function calculateActorRarity(
  actor: string,
  movieA: Movie | string,
  movieB: Movie | string,
  database: Movie[] = MOVIES_DATABASE
): { tier: RarityTier; bonus: number; totalPoints: number } {
  const ranked = getSharedActorsRanked(movieA, movieB, database);
  const total = ranked.length;
  const rank = ranked.findIndex(r => normalizeName(r.actor) === normalizeName(actor));
  let tier: RarityTier = "COMMON";
  if (total < 3) {
    tier = "RARE";
  } else {
    const percentile = ((rank >= 0 ? rank : Math.floor(total / 2)) / total) * 100;
    if (percentile >= 90) tier = "LEGENDARY";
    else if (percentile >= 75) tier = "EPIC";
    else if (percentile >= 50) tier = "RARE";
    else if (percentile >= 25) tier = "UNCOMMON";
  }
  const meta = RARITY_TIERS[tier];
  return { tier, bonus: meta.bonus, totalPoints: BASE_CELL_POINTS + meta.bonus };
}

export function findMatchingMovies(
  rowCriterion: Criterion,
  colCriterion: Criterion,
  database: Movie[] = MOVIES_DATABASE,
  contentPool: ContentPoolType = "HYBRID"
): Movie[] {
  return database.filter(
    movie => matchesContentPool(movie, contentPool) && validateMove(movie, rowCriterion, colCriterion)
  );
}

export function validateBoardSolvability(
  board: GameBoard,
  minThreshold: number = 3,
  database: Movie[] = MOVIES_DATABASE,
  contentPool: ContentPoolType = "HYBRID"
): { isValid: boolean; failedCells: { row: string; col: string; count: number }[] } {
  const failedCells: { row: string; col: string; count: number }[] = [];

  for (const row of board.rows) {
    for (const col of board.cols) {
      const count = findMatchingMovies(row, col, database, contentPool).length;
      if (count < minThreshold) {
        failedCells.push({
          row: row.label,
          col: col.label,
          count,
        });
      }
    }
  }

  return {
    isValid: failedCells.length === 0,
    failedCells,
  };
}
