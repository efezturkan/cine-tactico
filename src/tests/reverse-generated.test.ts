import { generateReverseBoard } from "@/data/generatedBoards";
import { getSharedActors } from "@/core/engine/validator";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";

let failed = 0;
const t = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failed++;
};

function canFill9Distinct(cellOptions: string[][]): boolean {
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

const byTitle = new Map(MOVIES_DATABASE.map(m => [m.title.toLowerCase(), m]));

let built = 0;
let allShared = true;
let distinct = true;
let filmsOnly = true;
let hallDistinct9 = true;
for (let seed = 1; seed <= 200; seed++) {
  const b = generateReverseBoard(seed);
  if (!b) continue;
  built++;
  const titles = [...b.rows, ...b.cols].map(c => c.value.toLowerCase());
  if (new Set(titles).size !== 6) distinct = false;
  if (titles.some(title => byTitle.get(title)?.mediaType === "SERIES")) filmsOnly = false;
  const cellActors: string[][] = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const actors = getSharedActors(b.rows[r].value, b.cols[c].value);
      if (actors.length < 1) allShared = false;
      cellActors.push(actors);
    }
  if (!canFill9Distinct(cellActors)) hallDistinct9 = false;
}
t("most seeds yield boards (>=120 of 200; the rest fall back to preset boards)", built >= 120);
t("every cell has >=1 shared actor", allShared);
t("six distinct films per board", distinct);
t("no TV series in generated reverse boards", filmsOnly);
t("every board can be filled with 9 distinct actors (Hall condition)", hallDistinct9);
t("same seed gives same board", JSON.stringify(generateReverseBoard(42)) === JSON.stringify(generateReverseBoard(42)));
let b = generateReverseBoard(7);
for (let s = 8; !b && s < 60; s++) b = generateReverseBoard(s);
if (!b) throw new Error("no board");
t("board is REVERSE_CAST with 9 validCounts", b.boardMode === "REVERSE_CAST" && Object.keys(b.validCounts).length === 9);
if (failed) process.exit(1);
