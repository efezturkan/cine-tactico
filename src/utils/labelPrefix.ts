/**
 * Aynı seriden filmler (ör. "Harry Potter and the ...") tahtada hep aynı ön ekle başlar ve
 * kısaltılınca birbirinden ayırt edilemez. Ortak kelime ön eki (en az 2 kelime) her etiketin
 * kalanı boş değilse atılır: "Harry Potter and the Half-Blood Prince" -> "Half-Blood Prince".
 */
export function commonWordPrefixLength(labels: string[]): number {
  if (labels.length < 2) return 0;
  const words = labels.map((l) => l.trim().split(/\s+/));
  const min = Math.min(...words.map((w) => w.length));
  let n = 0;
  while (n < min - 1 && words.every((w) => w[n].toLowerCase() === words[0][n].toLowerCase())) n++;
  return n >= 2 ? n : 0;
}

export function stripCommonPrefix(label: string, prefixWords: number): string {
  if (!prefixWords) return label;
  const rest = label.trim().split(/\s+/).slice(prefixWords).join(" ");
  return rest || label;
}
