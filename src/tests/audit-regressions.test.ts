import { readFileSync } from "node:fs";
import { createMatch, applyMove, toPublic } from "../web/online/server/engine";
import { handle as handleOnline } from "../web/online/server/handler";
import { memoryStore } from "../web/online/server/store";
import { memoryIdentityDb } from "../web/identity/server/db";
import { parseBootstrap } from "../web/online/client/bootstrap";
import { evaluateGate } from "../web/online/client/onlineGate";
import { findMatchingMovies } from "../core";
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

// 5) Shadow flag (< 400 ms insan-dışı üst üste doğru hamle) yalnız sunucuda kalır, toPublic'e sızmaz
const filmBoard = PRESET_BOARDS.find((b) => b.boardMode === "CLASSIC") ?? board;
const matchMovie0 = findMatchingMovies(filmBoard.rows[0], filmBoard.cols[0], undefined, "FILM")[0];
const matchMovie1 = findMatchingMovies(filmBoard.rows[0], filmBoard.cols[1], undefined, "FILM").find((m) => m.id !== matchMovie0.id)!;
const matchMovie2 = findMatchingMovies(filmBoard.rows[0], filmBoard.cols[2], undefined, "FILM").find((m) => m.id !== matchMovie0.id && m.id !== matchMovie1.id)!;
let sf = createMatch({ id: "sf1", mode: "CLASSIC", board: filmBoard, x: { name: "a", authHash: "x" }, o: { name: "b", authHash: "o" }, now: 1000 });
sf = applyMove(sf, "X", 0, matchMovie0.id, 1100).state;
assert(sf.stats?.fastMoves?.X === 1 && !sf.stats?.shadowFlagged, "tek <400ms hamlede henüz shadowFlagged yok");
sf = applyMove(sf, "O", 1, matchMovie1.id, 2500).state;
sf = applyMove(sf, "X", 2, matchMovie2.id, 2600).state;
assert(sf.stats?.fastMoves?.X === 2 && sf.stats?.shadowFlagged === true, "2 kez <400ms hamlede sunucu shadowFlagged=true işaretler");
const pubView = JSON.stringify(toPublic(sf, "X", 3000));
assert(!pubView.includes("shadowFlagged") && !pubView.includes("fastMoves"), "shadow flag istemciye sızmaz");

// 6) Granüler online_enabled kill-switch + GEO bot yönlendirme ayrımı
const bootOff = parseBootstrap({ api_base_url: "https://crosscutgame.vercel.app/api", online_enabled: false });
assert(bootOff?.onlineEnabled === false, "bootstrap online_enabled=false ayrıştırılır");
assert(
  Boolean(bootOff) && evaluateGate({ gated: true, appVersion: "1.1.0", bootstrap: bootOff!, store: undefined }).kind === "maintenance",
  "online_enabled=false yalnızca online akışı durdurur"
);
const vj = JSON.parse(readFileSync("vercel.json", "utf8")) as { redirects: Array<{ source: string; has: Array<{ value: string }> }> };
const redir = vj.redirects[0];
assert(
  redir.source.includes("llms") && !redir.has[0].value.includes("PerplexityBot") && redir.has[0].value.includes("GPTBot"),
  "GEO: arama/atıf ajanları açık, eğitim botları engelli, llms.txt istisnada"
);

// 7) Maç sonu progression yazım hatasında 1 kez yeniden deneme
async function checkRetry() {
  const db = memoryIdentityDb(() => 5000);
  const store = memoryStore(() => 5000);
  let tries = 0;
  const orig = db.recordMatchProgression.bind(db);
  db.recordMatchProgression = async (args) => {
    tries++;
    if (tries === 1) throw new Error("transient-db");
    return orig(args);
  };
  const h = async (op: string, method: "GET" | "POST", body?: unknown, pid = "aa".repeat(16)) =>
    handleOnline(
      new Request(`https://crosscut.test/api/online?op=${op}`, {
        method,
        headers: { "content-type": "application/json", "x-forwarded-for": "10.8.0.1" },
        body: body ? JSON.stringify(body) : undefined,
      }),
      store,
      5000,
      { dailyMatches: 99 },
      { identityDb: db, allowLegacyPid: true }
    );
  const s1 = await db.createOrReuseGuestSession({ nonceHash: "nh1", ipHash: "h1", ttlMs: 10_000, now: 5000 });
  const s2 = await db.createOrReuseGuestSession({ nonceHash: "nh2", ipHash: "h2", ttlMs: 10_000, now: 5000 });
  if (s1.status === "conflict" || s2.status === "conflict") throw new Error("unexpected conflict");
  const m = createMatch({
    id: "0123456789abcdef",
    mode: "CLASSIC",
    board: filmBoard,
    x: { name: "X", authHash: "hx", playerId: s1.player.id },
    o: { name: "O", authHash: "ho", playerId: s2.player.id },
    now: 5000,
  });
  // Basit: doğrudan forfeit ile bitiş yazımı tetikle
  await store.set(`m:${m.id}`, JSON.stringify({ ...m, auth: { X: "00".repeat(32), O: "11".repeat(32) } }), 600);
  const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");
  const pidX = "aa".repeat(16);
  const hx = await sha(pidX);
  await store.set(`m:${m.id}`, JSON.stringify({ ...m, auth: { X: hx, O: "11".repeat(32) } }), 600);
  const res = await h("forfeit", "POST", { pid: pidX, id: m.id }, pidX);
  assert(res.status === 200 && tries === 2, `maç sonu DB yazımı ilk hatada 1 kez yeniden denendi (tries=${tries})`);
}

import { PRESET_BOARDS } from "../data/boards";
checkRetry().then(() => {
  console.log(`\nAUDIT REGRESSION RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed > 0) process.exit(1);
});
