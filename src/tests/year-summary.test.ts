/* F11: Sinefil Yılı. Yerel geçmişten, yeterli maç yoksa gösterilmez, film/rakip adı taşımaz. */
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { computeYearSummary, YEAR_MIN_MATCHES } from "../utils/year";
import { YearCard } from "../features/profile/components/YearCard";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };
const at = (y: number, m: number, d: number) => new Date(y, m, d, 12, 0, 0).getTime();
const rec = (ts: number, outcome: "VICTORY" | "DEFEAT" | "DRAW", mode = "CLASSIC", sec?: number) => ({
  id: String(ts), timestamp: ts, outcome, mode, modeLabel: "", opponent: { name: "Gizli Rakip", avatarId: "a" }, scoreRarity: 0, totalArcadeScore: 0, board: {} as any,
  cells: sec === undefined ? [] : [{ answeredBy: "X", answerSeconds: sec }, { answeredBy: "X", answerSeconds: sec }],
}) as any;

ok("geçmiş yok ya da az: özet yok", computeYearSummary(undefined, 2026) === null && computeYearSummary([rec(at(2026, 0, 1), "VICTORY")], 2026) === null && YEAR_MIN_MATCHES === 5);
const h = [
  rec(at(2026, 0, 3), "VICTORY", "CLASSIC", 5), rec(at(2026, 0, 4), "VICTORY", "CLASSIC", 7), rec(at(2026, 0, 5), "DEFEAT", "REVERSE_CAST", 6),
  rec(at(2026, 2, 1), "VICTORY", "CLASSIC", 8), rec(at(2026, 2, 2), "VICTORY", "CLASSIC"), rec(at(2026, 2, 3), "VICTORY", "CLASSIC"), rec(at(2026, 2, 4), "DRAW", "REVERSE_CAST"),
  rec(at(2025, 5, 1), "VICTORY"), rec(at(2025, 5, 2), "VICTORY"),
];
const s = computeYearSummary(h, 2026)!;
ok("yalnız o yılın maçları sayılır", s.matches === 7 && computeYearSummary(h, 2025) === null);
ok("galibiyet, beraberlik, yenilgi ve oran", s.wins === 5 && s.draws === 1 && s.losses === 1 && s.winRate === 71);
ok("en uzun seri takvim sırasıyla (sırasız girilse de)", s.bestStreak === 3 && computeYearSummary([...h].reverse(), 2026)!.bestStreak === 3);
ok("aylık dağılım ve en yoğun ay (Mart)", s.perMonth[0] === 3 && s.perMonth[2] === 4 && s.busiestMonth === 2 && s.perMonth.reduce((a, b) => a + b, 0) === 7);
ok("en çok oynanan mod", s.favoriteMode === "CLASSIC");
ok("cevap hızı: yeterli veri varken sayı", s.avgSeconds === 6.5);
ok("cevap hızı: veri yoksa null (uydurma yok)", computeYearSummary(h.filter((x) => x.cells.length === 0 || true).map((x) => ({ ...x, cells: [] })), 2026)!.avgSeconds === null);

const html = renderToStaticMarkup(React.createElement(YearCard, { history: h, isEn: false, year: 2026 }));
ok("kart: özet ve paylaş düğmesi", html.includes("Sinefil Yılı 2026") && html.includes("year-share") && html.includes(">7<"));
ok("kart: rakip adı veya film adı sızmaz", !html.includes("Gizli Rakip"));
ok("kart: veri azsa hiçbir şey çizmez", renderToStaticMarkup(React.createElement(YearCard, { history: h.slice(0, 3), isEn: true, year: 2026 })) === "");
const canvasSrc = readFileSync("src/utils/yearCardCanvas.ts", "utf8");
ok("PNG kartı: rakip/film alanı kullanmaz", !/opponent|movie|title\b/.test(canvasSrc.replace(/title: /g, "")));
console.log(fail ? `\n${fail} kaldı` : "\nHEPSİ GEÇTİ"); if (fail) process.exit(1);
