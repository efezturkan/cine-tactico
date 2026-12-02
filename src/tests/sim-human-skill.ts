/**
 * İNSAN BECERİSİ SİMÜLASYONU (analiz aracı, gate'e bağlı değil): npx tsx src/tests/sim-human-skill.ts
 *
 * Ölçer: farklı oyuncu becerilerini temsil eden "insan modelleri", gerçek motor üzerinde her zorluğun
 * gerçek tahtasıyla (şeritler dahil) botlara karşı ne kadar kazanıyor.
 * SINIRLAR: İnsan modelleri bot hafıza modeliyle (şöhrete bağlı hatırlama olasılığı) kurulmuştur; gerçek
 * oyuncunun sezgisini, yorgunluğunu ve süre baskısını içermez. Oranlar adalet için bir BANT verir, gerçek
 * insan verisi yerine geçmez. Gerçek cihaz oynanışı ayrıca doğrulanmalıdır.
 */
import { generateSolvableBoard, generateReverseBoard, laneForDifficulty, ANCHOR_FAME } from "../data/generatedBoards";
import { findMatchingMovies, movieFame, type BotSkill, type GameBoard } from "../core";
import { simulateMatch, makeRng, type Agent } from "./sim-helpers";
import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";

const HUMANS: Record<string, Partial<BotSkill>> = {
  "Gündelik (gişe filmlerini bilir)": { recall: 0.7, cult: 0.02, attack: 0.7, defend: 0.5, informed: 0.4 },
  "Düzenli seyirci": { recall: 0.85, cult: 0.12, attack: 0.85, defend: 0.75, informed: 0.6 },
  "Sinefil": { recall: 0.97, cult: 0.5, attack: 0.95, defend: 0.9, informed: 0.85 },
};
const BOT_OLD_HARD: Partial<BotSkill> = { recall: 0.98, cult: 0.85, attack: 1, defend: 1, informed: 1 };
const N = 300;
const FILMS = MOVIES_DATABASE.filter(m => m.mediaType !== "SERIES");

function boardFor(mode: "CLASSIC" | "REVERSE", diff: "EASY" | "MEDIUM" | "HARD", i: number): GameBoard {
  for (let k = 0; k < 50; k++) {
    const seed = 100000 + i * 97 + k;
    const b = mode === "REVERSE" ? generateReverseBoard(seed) : generateSolvableBoard(seed, { lane: laneForDifficulty(diff) });
    if (b) return b;
  }
  throw new Error("tahta üretilemedi");
}

function run(mode: "CLASSIC" | "REVERSE", human: Partial<BotSkill>, bot: Agent, diff: "EASY" | "MEDIUM" | "HARD") {
  let h = 0, b = 0, zero = 0, cells = 0;
  for (let i = 0; i < N; i++) {
    const board = boardFor(mode, diff, i);
    if (mode === "CLASSIC") {
      for (const r of board.rows) for (const c of board.cols) {
        cells++;
        if (!findMatchingMovies(r, c, FILMS).some(m => movieFame(m) >= ANCHOR_FAME)) zero++;
      }
    }
    const humanFirst = i % 2 === 0;
    const hu: Agent = { kind: "BOT", difficulty: "MEDIUM", skill: human };
    const res = simulateMatch(board, humanFirst ? hu : bot, humanFirst ? bot : hu, makeRng(i * 31 + 7), "X");
    const humanSym = humanFirst ? "X" : "O";
    if (res.winner === humanSym) h++; else b++;
  }
  return { human: h / N, bot: b / N, zeroPerBoard: cells ? (zero / (cells / 9)) : NaN };
}

for (const mode of ["CLASSIC", "REVERSE"] as const) {
  console.log(`\n== ${mode === "CLASSIC" ? "KLASİK (şeritli tahta)" : "TERS KADRAJ (şeritsiz)"} ==  N=${N}/hücre`);
  for (const [name, skill] of Object.entries(HUMANS)) {
    const row: string[] = [];
    for (const diff of ["EASY", "MEDIUM", "HARD"] as const) {
      const r = run(mode, skill, { kind: "BOT", difficulty: diff }, diff);
      row.push(`${diff}: insan %${(r.human * 100).toFixed(0)}` + (mode === "CLASSIC" ? ` (çapasız ${r.zeroPerBoard.toFixed(2)}/tahta)` : ""));
    }
    console.log(`  ${name.padEnd(34)} ${row.join(" | ")}`);
  }
}
const before = run("CLASSIC", HUMANS["Düzenli seyirci"], { kind: "BOT", difficulty: "HARD", skill: BOT_OLD_HARD }, "HARD");
const after = run("CLASSIC", HUMANS["Düzenli seyirci"], { kind: "BOT", difficulty: "HARD" }, "HARD");
console.log(`\nZor bot (eski → yeni) karşısında Düzenli seyirci: %${(before.human * 100).toFixed(0)} → %${(after.human * 100).toFixed(0)}`);
