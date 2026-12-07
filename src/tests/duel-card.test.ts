// Düello görsel kartı: spoilersiz, doğru renk ve skor, her iki oran, kısa metin
let passed = 0, failed = 0;
const assert = (c: boolean, m: string) => { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } };

const texts: string[] = [];
const fills: string[] = [];
const rects: number[][] = [];
let lastFill = "";
const ctx: any = {
  set fillStyle(v: string) { lastFill = v; }, get fillStyle() { return lastFill; },
  set font(_v: string) {}, set textAlign(_v: string) {},
  fillRect() {}, beginPath() {},
  roundRect(...a: number[]) { rects.push(a); }, fill() { fills.push(lastFill); },
  fillText(t: string) { texts.push(t); },
};
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, toDataURL: () => "data:image/png;base64,AAAA", toBlob: (cb: (b: Blob) => void) => cb(new Blob(["x"])) }) };

import { renderDuelCard } from "../utils/duelCardCanvas";
import { duelOutcomeLabel, buildDuelSharePayload } from "../utils/dailyShare";

const cell = (by: "X" | "O", neutral = false) => ({ answeredBy: by, isLockedNeutral: neutral, movieId: "SECRET_FILM", movie: { title: "Gizli Film Adı" } }) as any;
const cells = [cell("X"), cell("X"), cell("O"), null, cell("X"), cell("O"), cell("O", true), null, cell("X")];

(async () => {
  console.log("DÜELLO KARTI");
  const sq = await renderDuelCard({ aspect: "square", cells, winner: "X", boardTitle: "Klasik Düello", opponentName: "Rakip", shareUrl: "https://crosscutgame.vercel.app", locale: "tr" });
  assert(sq.width === 1080 && sq.height === 1080, "kare kart 1080x1080");
  assert(rects.length === 9, "dokuz kare çizilir");
  const owned = fills.slice(0, 9);
  assert(owned.filter((c) => c === "#FF9F0A").length === 4 && owned.filter((c) => c === "#38BDF8").length === 2, "X dört, O iki kare (nötr kilitli sayılmaz)");
  assert(texts.includes("4–2"), "skor 4–2");
  assert(texts.includes(duelOutcomeLabel("X", false)), "sonuç cümlesi metin paylaşımıyla aynı");
  assert(!texts.join("|").includes("Gizli") && !texts.join("|").includes("SECRET"), "film adı ya da kimliği karta yazılmaz");
  assert(texts.includes("vs Rakip") && texts.some((t) => t === "crosscutgame.vercel.app"), "rakip ve bağlantı (https olmadan)");
  assert(sq.filename === "crosscut-duel-square.png" && sq.base64 === "AAAA", "dosya adı ve base64");

  texts.length = 0; rects.length = 0; fills.length = 0;
  const st = await renderDuelCard({ aspect: "story", cells, winner: "DRAW", boardTitle: "T", shareUrl: "https://x.test", locale: "en" });
  assert(st.height === 1920 && texts.includes("Tied duel") && !texts.some((t) => t.startsWith("vs")), "hikâye 1080x1920, beraberlik, rakipsiz");

  const payload = buildDuelSharePayload({ cells, winner: "O", boardTitle: "T", locale: "tr", siteUrl: "https://x.test" });
  assert(payload.text.includes(duelOutcomeLabel("O", false)), "metin paylaşımı etiketi korunur (refaktör bozmadı)");
  console.log(`\nDUEL CARD RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed) process.exit(1);
})();
