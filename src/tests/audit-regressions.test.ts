import { createMatch, applyMove } from "../web/online/server/engine";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import { normalizeCinemaString } from "../core/engine/validator";
import { parseStoredProfile } from "../utils/profileStore";
import { loadDailyResult, DAILY_RESULT_KEY } from "../utils/dailyResult";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

console.log("DENETİM REGRESYONLARI");

// 1) Sunucu dizi cevabını kabul etmemeli (havuz FILM)
const ser = MOVIES_DATABASE.find((m) => m.mediaType === "SERIES")!;
const row: any = { type: "DIRECTOR", label: ser.director, value: ser.director };
const col: any = { type: "GENRE", label: ser.genres[0], value: ser.genres[0] };
const board: any = { id: "t", title: "t", boardMode: "CLASSIC", difficulty: "MEDIUM", rows: [row, row, row], cols: [col, col, col], validCounts: {} };
const st = createMatch({ id: "1", mode: "CLASSIC", board, x: { name: "a", authHash: "x" }, o: { name: "b", authHash: "o" }, now: 0 });
const r = applyMove(st, "X", 0, ser.id, 1000);
assert(r.ok === false && r.state.cells[0] === null, "sunucu DİZİ cevabını reddeder ve hücre boş kalır");

// 2) Latin harf normalizasyonu
const cases: [string, string][] = [["Ørjan", "orjan"], ["Łukasz", "lukasz"], ["Straße", "strasse"], ["Æon", "aeon"], ["Hafþór", "hafthor"], ["Sigurðsson", "sigurdsson"], ["İSTANBUL", "istanbul"], ["ıspanak", "ispanak"]];
for (const [i, o] of cases) assert(normalizeCinemaString(i) === o, `normalize ${i} → ${o}`);

// 3) Bozuk geçmiş kaydı elenir
const p = parseStoredProfile(JSON.stringify({ matchHistory: [{ id: "x" }, { id: "y", board: { title: "T" } }] }));
assert((p.matchHistory ?? []).length === 1, "board.title olmayan geçmiş kaydı elenir");

// 4) Takvimde olmayan tarih anahtarı
const mem: Record<string, string> = { [DAILY_RESULT_KEY]: JSON.stringify({ days: { "2026-02-31": { winner: "X", cells: [] } } }) };
const storage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; } };
assert(loadDailyResult(storage, "2026-02-31") === null, "2026-02-31 geçersiz tarih anahtarı yok sayılır");

console.log(`\nAUDIT REGRESSION RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
