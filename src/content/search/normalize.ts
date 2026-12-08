/**
 * Arama ve karşılaştırma için tek normalizasyon kaynağı. Özgün metni değiştirmez.
 * Türkçe karakterler, yaygın Latin ligatürleri/aksanları, noktalama ve büyük-küçük harfi eşitler.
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

export const normalizeForSearch = normalizeCinemaString;
