/** TERS KADRAJ ÜRETİCİ ÇEŞİTLİLİK ANALİZİ (analiz aracı): npx tsx src/tests/analysis-reverse-diversity.ts */
import { generateReverseBoard } from "../data/generatedBoards";
import { getSharedActors } from "../core";
import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";

const byTitle = new Map(MOVIES_DATABASE.map(m => [m.title, m]));
const N = 600;
let boards = 0, sameFranchise2 = 0, maxFran = 0, noDistinctFill = 0, cellsOneOption = 0, cells = 0, totalOptions = 0;
let sameTitleStem = 0, sameDirector3 = 0;
const franCount = new Map<string, number>();
const actorBoards = new Map<string, number>();

function canFill(opts: string[][]): boolean {
  const owner = new Map<string, number>();
  const tryA = (c: number, seen: Set<string>): boolean => {
    for (const a of opts[c]) {
      if (seen.has(a)) continue; seen.add(a);
      const cur = owner.get(a);
      if (cur === undefined || tryA(cur, seen)) { owner.set(a, c); return true; }
    }
    return false;
  };
  return opts.every((_, c) => tryA(c, new Set()));
}

for (let i = 0; i < N; i++) {
  const b = generateReverseBoard(900000 + i * 23);
  if (!b) continue;
  boards++;
  const films = [...b.rows, ...b.cols].map(c => byTitle.get(c.value)).filter(Boolean) as typeof MOVIES_DATABASE;
  const fr = new Map<string, number>();
  for (const f of films) if (f.franchise && f.franchise !== "OTHER") fr.set(f.franchise, (fr.get(f.franchise) ?? 0) + 1);
  const mx = Math.max(0, ...Array.from(fr.values()));
  if (mx >= 2) sameFranchise2++;
  maxFran = Math.max(maxFran, mx);
  fr.forEach((n, k) => franCount.set(k, (franCount.get(k) ?? 0) + (n >= 2 ? 1 : 0)));
  const stems = films.map(f => f.title.split(/[:\-–]/)[0].trim().toLowerCase());
  if (new Set(stems).size < stems.length) sameTitleStem++;
  const dirs = new Map<string, number>();
  for (const f of films) dirs.set(f.director, (dirs.get(f.director) ?? 0) + 1);
  if (Math.max(...Array.from(dirs.values())) >= 3) sameDirector3++;
  const opts: string[][] = [];
  for (const r of b.rows) for (const c of b.cols) opts.push(getSharedActors(r.value, c.value));
  opts.forEach(o => { cells++; totalOptions += o.length; if (o.length <= 1) cellsOneOption++; o.forEach(a => actorBoards.set(a, (actorBoards.get(a) ?? 0) + 1)); });
  if (!canFill(opts)) noDistinctFill++;
}
const pc = (a: number, n: number) => `${((100 * a) / n).toFixed(1)}%`;
console.log(`Ters Kadraj tahtası: ${boards}`);
console.log(`Aynı seriden >=2 film aynı tahtada: ${sameFranchise2} (${pc(sameFranchise2, boards)}); en çok aynı seriden: ${maxFran}`);
console.log(`Başlık kökü tekrarı (ör. "Avengers"): ${sameTitleStem} (${pc(sameTitleStem, boards)}); aynı yönetmenden >=3 film: ${sameDirector3} (${pc(sameDirector3, boards)})`);
console.log(`Hücre başına ortalama cevap: ${(totalOptions / cells).toFixed(2)}; tek (ya da hiç) cevaplı hücre: ${cellsOneOption} (${pc(cellsOneOption, cells)})`);
console.log(`9 hücreyi 9 FARKLI oyuncuyla doldurmak imkânsız olan tahta (no-repeat kuralı sonrası kilitlenme riski): ${noDistinctFill} (${pc(noDistinctFill, boards)})`);
console.log("En sık tekrarlanan seriler:", Array.from(franCount.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k}:${v}`).join(", "));
console.log("En sık cevap oyuncuları (tahta sayısı):", Array.from(actorBoards.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k}:${v}`).join(", "));
