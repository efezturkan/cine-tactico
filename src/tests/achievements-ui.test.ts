/* F5: başarım ekranı. Vitrin kuralları sunucuda; madalyon token'lı; gizli ad görünüme girmez. */
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AchMedal, AchievementsPanel } from "../web/identity/client/AchievementsPanel";
import { memoryIdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { memoryStore } from "../web/online/server/store";
import { toProgressView, newProgress, setShowcase, ACHIEVEMENTS, type PlayerProgress } from "../core/progression";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };

const src = readFileSync("src/web/identity/client/AchievementsPanel.tsx", "utf8");
ok("panel: #hex yok", !/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")));
ok("panel: sahte italik yok", !/\bitalic\b/.test(src));

const cats = ["duel", "online", "rank", "collection", "hidden"] as const;
for (const c of cats) for (const step of [0, 1, 2, 3]) {
  const html = renderToStaticMarkup(React.createElement(AchMedal, { category: c, step, steps: 3 }));
  ok(`madalyon ${c}/${step}: svg, hex yok`, html.startsWith("<svg") && !/#[0-9a-fA-F]{3,6}\b/.test(html));
}
ok("kilitli madalyon kesikli, açık madalyon dolu", renderToStaticMarkup(React.createElement(AchMedal, { category: "duel", step: 0, steps: 3 })).includes("stroke-dasharray") && !renderToStaticMarkup(React.createElement(AchMedal, { category: "duel", step: 1, steps: 3 })).includes("stroke-dasharray"));

const base: PlayerProgress = { ...newProgress(), ach: { counters: { matches: 10 }, tiers: { a_matches: 1 }, unlockedAt: {}, lastMatchId: "x" } };
const view = toProgressView(base);
const raw = JSON.stringify(view);
const hidden = ACHIEVEMENTS.filter((a) => a.hidden).flatMap((a) => [a.tr, a.en, a.descTr, a.descEn]);
ok("görünüm: gizli kilitli ad/açıklama yok", hidden.every((h) => !raw.includes(h)));
ok("görünüm: 16 başarım, puan 6", view.achievements.length === ACHIEVEMENTS.length && view.points === 6);

const html = renderToStaticMarkup(React.createElement(AchievementsPanel, { p: view, isEn: false, busy: false, onShowcase: () => {} }));
ok("panel kapalıyken yalnız özet (açılan/toplam, puan)", html.includes("1/16") && html.includes("6 puan"));

// Vitrin kuralları
ok("vitrin: açılmamış başarım reddedilir", setShowcase(base, ["a_wins"]) === null);
ok("vitrin: bilinmeyen kimlik reddedilir", setShowcase(base, ["nope"]) === null);
ok("vitrin: açılmış başarım kabul", JSON.stringify(setShowcase(base, ["a_matches"])?.showcase) === '["a_matches"]');
ok("vitrin: tekrar ve 3'ten fazlası reddedilir", setShowcase(base, ["a_matches", "a_matches"]) === null && setShowcase(base, ["a", "b", "c", "d"]) === null);
ok("vitrin: boş liste vitrini temizler", setShowcase({ ...base, showcase: ["a_matches"] }, [])?.showcase?.length === 0);

async function server() {
  const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
  const db = memoryIdentityDb(() => NOW);
  const store = memoryStore();
  const mk = (op: string, body: unknown, cookie = "") => handleIdentity(
    new Request(`https://crosscut.test/api/identity?op=${op}`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.7.7.7", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }),
    { db, store, secret: "test-session-secret-0123456789abcdef", now: NOW },
  );
  const s = await mk("session", { client_nonce: "nonce_ach_ui_00000001" });
  const cookie = (s.headers.get("set-cookie") || "").match(/(cc_sid=[^;]+)/)![1];
  const pid = ((await s.json()) as any).player.id as string;
  ok("vitrin ucu: oturumsuz 401", (await mk("ach-showcase", { ids: [] })).status === 401);
  ok("vitrin ucu: bozuk girdi 400", (await mk("ach-showcase", { ids: "x" }, cookie)).status === 400 && (await mk("ach-showcase", { ids: ["A B"] }, cookie)).status === 400);
  const r = await mk("ach-showcase", { ids: ["a_wins"] }, cookie);
  ok("vitrin ucu: açılmamış başarım 409", r.status === 409);
  // Bir başarım aç (iki ödüllü maç + 10 maç yerine doğrudan yalnız-sunucu yolu: 10 maç)
  const other = await mk("session", { client_nonce: "nonce_ach_ui_00000002" });
  const oid = ((await other.json()) as any).player.id as string;
  for (let i = 0; i < 6; i++) await db.recordMatchProgression({ matchId: `ui-${i}`, queueType: "quick", utcDay: "2026-12-08", xId: pid, oId: oid, winner: "X", validMoves: 7, durationMs: 90_000, endedBy: "line", mode: "CLASSIC", now: NOW });
  const w = (await db.getProgress({ playerId: pid, now: NOW })).ach;
  ok("ön koşul: 5 galibiyetle a_wins basamak 1", (w?.tiers.a_wins ?? 0) >= 1);
  const r2 = await mk("ach-showcase", { ids: ["a_wins"] }, cookie);
  const b2 = (await r2.json()) as any;
  ok("vitrin ucu: açılmış başarım 200 ve görünümde", r2.status === 200 && b2.progress.showcase[0] === "a_wins");
}
server().then(() => { console.log(fail ? `\n${fail} kaldı` : "\nHEPSİ GEÇTİ"); if (fail) process.exit(1); });
