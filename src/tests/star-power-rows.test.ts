import { generateSolvableBoard, ACTOR_ROW_MIN_FILMS, ACTOR_ROW_BILLING_TOP } from "../data/generatedBoards";
import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("STAR POWER: OYUNCU SATIR BAŞLIĞI ANCAK İLK 3 KADRODA YETERLİ FİLMDE OLURSA");

const lead = new Map<string, number>();
for (const m of MOVIES_DATABASE) for (const a of m.cast.slice(0, ACTOR_ROW_BILLING_TOP)) lead.set(a, (lead.get(a) ?? 0) + 1);

let boards = 0, bad: string[] = [];
for (let seed = 1; seed <= 150; seed++) {
  const b = generateSolvableBoard(seed, {} as never);
  if (!b) continue;
  boards++;
  for (const r of b.rows) if (r.type === "ACTOR" && (lead.get(r.value) ?? 0) < ACTOR_ROW_MIN_FILMS) bad.push(r.value);
}
assert(boards >= 100, `yeterli tahta üretildi (${boards})`);
assert(bad.length === 0, `hiçbir oyuncu satırı figüran değil (ihlal: ${bad.slice(0, 5).join(", ") || "yok"})`);
assert((lead.get("Kenny Baker") ?? 0) < ACTOR_ROW_MIN_FILMS, "Kenny Baker satır adayı değil");

console.log(`\nSTAR POWER RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
