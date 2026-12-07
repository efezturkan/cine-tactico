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

/**
 * Karışık tahtalarda (ör. üç Harry Potter filmi + "The King's Speech") tüm etiketlerin ortak öneki yoktur,
 * ama seri filmleri yine kırpılınca ayırt edilemez. Etiketler ilk iki kelimeye göre gruplanır; yalnızca
 * en az iki üyeli bir grubun kendi ortak öneki atılır. Tek kalan etiket olduğu gibi kalır.
 */
export function stripSeriesPrefixes(labels: string[]): Map<string, string> {
  const groups = new Map<string, string[]>();
  for (const label of labels) {
    const key = label.trim().split(/\s+/).slice(0, 2).join(" ").toLowerCase();
    const g = groups.get(key);
    if (g) { if (!g.includes(label)) g.push(label); } else groups.set(key, [label]);
  }
  const out = new Map<string, string>();
  Array.from(groups.values()).forEach((members) => {
    const n = commonWordPrefixLength(members);
    members.forEach((m) => out.set(m, stripCommonPrefix(m, n)));
  });
  return out;
}
