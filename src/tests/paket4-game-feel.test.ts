import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { liveDailyStreak, resolveDailyStreak, nextDailyStreak } from "../core/engine/dailyTier";
import { buildRecentSlots, RECENT_SLOTS } from "../features/profile/recent";
import { RecentDuels } from "../features/profile/components/RecentDuels";
import { FlameIcon, FLAME_ACTIVE, FLAME_IDLE } from "../components/ui/FlameIcon";
import { ReelIcon } from "../components/ui/ReelIcon";
import { profileStreak } from "../features/profile/streak";
import { levelFromXp, levelProgress, xpToReach, baseMatchReward, applyDiminishing, MAX_LEVEL } from "../core/progression/rewards";
import { ratingDelta, expectedScore, START_MMR } from "../core/progression/rating";
import { CATALOG } from "../core/progression/shop";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

console.log("SERİ: TEK KAYNAK");
assert(liveDailyStreak(5, "2026-12-09", "2026-12-10") === 5, "dün oynandı: seri canlı");
assert(liveDailyStreak(5, "2026-12-10", "2026-12-10") === 5, "bugün oynandı: seri canlı");
assert(liveDailyStreak(5, "2026-12-07", "2026-12-10") === 0, "2+ gün atlandı: seri sönük (0)");
assert(liveDailyStreak(5, "2026-12-12", "2026-12-10") === 5, "saat geri alındı: seri korunur");
assert(liveDailyStreak(NaN, "2026-12-10", "2026-12-10") === 0 && liveDailyStreak(-3, "2026-12-10", "2026-12-10") === 0, "NaN/negatif seri 0");
assert(liveDailyStreak(3.9, "2026-12-10", "2026-12-10") === 3, "kesirli seri tabana iner");
assert(liveDailyStreak(4, undefined, "2026-12-10") === 4 && liveDailyStreak(0, undefined, "2026-12-10") === 0, "tarihsiz eski kayıtta sayı korunur (geriye uyumlu)");
assert(resolveDailyStreak({ streak: 2, lastDateKey: "2026-12-10" }, { streak: 7, lastDateKey: "2026-12-09" }, "2026-12-10") === 7, "yerel ve sunucudan büyük canlı seri seçilir");
assert(resolveDailyStreak({ streak: 9, lastDateKey: "2026-12-01" }, { streak: 3, lastDateKey: "2026-12-10" }, "2026-12-10") === 3, "sönük yerel seri sunucuyu ezmez");
assert(profileStreak({ dailyStreak: 4, lastStreakDateUtc: "2026-12-09" }, new Date("2026-12-10T12:00:00Z")) === 4, "profileStreak aynı kuralı uygular");
assert(profileStreak({ dailyStreak: 4, lastStreakDateUtc: "2026-12-01" }, new Date("2026-12-10T12:00:00Z")) === 0, "profileStreak eski seriyi sıfırlar");
assert(nextDailyStreak(4, "2026-12-09", "2026-12-10") === 5, "ardışık gün seriyi artırır (kayıt tarafı değişmedi)");

console.log("SON 5 DÜELLO: HER ZAMAN 5 SLOT");
const shape = (l: unknown[] | undefined) => buildRecentSlots(l).map((x) => x ?? "-").join("");
assert(shape([]) === "-----" && shape(undefined) === "-----", "0 maç: 5 boş slot");
assert(shape(["W"]) === "W----", "1 maç: 1 dolu + 4 boş");
assert(shape(["W", "L", "D"]) === "WLD--", "3 maç: kronolojik, boşlar sağda");
assert(shape(["W", "L", "D", "W", "L"]) === "WLDWL", "5 maç: tam dolu");
assert(shape(["L", "W", "L", "D", "W", "L", "W"]) === "LDWLW", "5+ maç: son 5, eskiden yeniye");
assert(shape(["W", "x", 3, null, "L"] as unknown[]) === "WL---", "bozuk değerler boş sayılır");
assert(buildRecentSlots(["W"]).length === RECENT_SLOTS, "uzunluk her zaman 5");

const html = (r: unknown[]) => renderToStaticMarkup(React.createElement(RecentDuels, { results: r, isEn: false }));
for (const n of [0, 1, 3, 5, 8]) {
  const h = html(Array(n).fill("W"));
  assert((h.match(/data-slot=/g) ?? []).length === 5, `${n} maç: DOM'da tam 5 slot`);
}
const mix = html(["W", "L", "D"]);
assert(/data-slot="W"/.test(mix) && /data-slot="L"/.test(mix) && /data-slot="D"/.test(mix) && /data-slot="empty"/.test(mix), "W/L/D/boş dört ayrı durum");
assert(/<circle[^>]*fill="#FF9F0A"/.test(mix) && /<circle[^>]*fill="none"[^>]*stroke/.test(mix) && /<rect/.test(mix), "şekil ayrımı: dolu daire, halka, çizgi (renk körü güvenli)");
assert(mix.includes("Galibiyet") && mix.includes("Mağlubiyet") && mix.includes("Beraberlik") && mix.includes("Henüz oynanmadı"), "TR erişilebilir etiketler");
assert(renderToStaticMarkup(React.createElement(RecentDuels, { results: ["W"], isEn: true })).includes("Not played yet"), "EN etiketler");

console.log("İKONLAR");
const flameOn = renderToStaticMarkup(React.createElement(FlameIcon, { active: true }));
const flameOff = renderToStaticMarkup(React.createElement(FlameIcon, { active: false }));
assert(flameOn.includes(FLAME_ACTIVE) && FLAME_ACTIVE === "#FF9F0A", "aktif alev #FF9F0A");
assert(flameOff.includes(FLAME_IDLE) && !flameOff.includes(FLAME_ACTIVE), "sönük alev nötr gri");
assert(renderToStaticMarkup(React.createElement(ReelIcon, {})).includes("data-reel"), "ReelIcon çizilir");
const walk = (d: string, out: string[] = []): string[] => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p, out); else if (/\.(tsx?|css)$/.test(f.name)) out.push(p); } return out; };
const files = walk(path.join(__dirname, ".."));
const src = files.filter((f) => !f.includes(`${path.sep}tests${path.sep}`));
assert(src.every((f) => !fs.readFileSync(f, "utf8").includes("⊙")), "UI kodunda ⊙ yok");
assert(src.every((f) => !/import\s*\{[^}]*\bFlame\b[^}]*\}\s*from\s*"lucide-react"/.test(fs.readFileSync(f, "utf8"))), "lucide Flame kalmadı; tek FlameIcon");
assert(!/lucide-react/.test(fs.readFileSync(path.join(__dirname, "../web/identity/client/MakaraIcon.tsx"), "utf8")), "MakaraIcon lucide kullanmaz");
for (const f of ["components/HomeScreen.tsx", "web/components/WebTopNav.tsx", "features/profile/components/ProfileModal.tsx"]) {
  assert(fs.readFileSync(path.join(__dirname, "..", f), "utf8").includes("FlameIcon"), `${f} FlameIcon kullanır`);
}
for (const f of ["web/identity/client/SahnePanel.tsx", "web/identity/client/ShopPanel.tsx", "web/identity/client/LevelUpHost.tsx", "web/online/client/OnlineGame.tsx"]) {
  assert(fs.readFileSync(path.join(__dirname, "..", f), "utf8").includes("MakaraIcon"), `${f} MakaraIcon kullanır`);
}

console.log("EKONOMİ: DEĞİŞMEZLER");
let ok = true;
for (let xp = 0; xp <= xpToReach(MAX_LEVEL) + 1000; xp += 37) { const l = levelFromXp(xp), p = levelProgress(xp); if (!(l >= 1 && l <= MAX_LEVEL && Number.isFinite(p.ratio) && p.ratio >= 0 && p.ratio <= 1 && p.into >= 0)) { ok = false; break; } }
assert(ok, "XP taraması: seviye 1..50, oran 0..1, NaN/Infinity yok");
let mono = true; for (let l = 2; l <= MAX_LEVEL; l++) if (xpToReach(l) <= xpToReach(l - 1)) mono = false;
assert(mono, "XP eşikleri kesin artan");
assert(levelFromXp(xpToReach(10)) === 10 && levelFromXp(xpToReach(10) - 1) === 9, "eşik sınırı: tam eşikte seviye atlanır");
for (const o of ["win", "loss", "draw"] as const) for (const f of [true, false]) {
  const r = baseMatchReward(o, f), d = applyDiminishing(r, 99);
  assert(r.xp > 0 && r.makara > 0 && d.xp >= 0 && d.makara >= 0 && d.xp <= r.xp && Number.isFinite(d.xp + d.makara), `ödül ${o}/${f ? "ilk" : "sonraki"}: pozitif, azalan getiri artırmaz`);
}
assert(baseMatchReward("win", false).xp > baseMatchReward("draw", false).xp && baseMatchReward("draw", false).xp > baseMatchReward("loss", false).xp, "galibiyet > beraberlik > yenilgi (XP)");
for (const n of [0, 5, 15, 40]) {
  const w = ratingDelta(START_MMR, START_MMR, 1, n), l = ratingDelta(START_MMR, START_MMR, 0, n), d = ratingDelta(START_MMR, START_MMR, 0.5, n);
  assert(w > 0 && l < 0 && d === 0 && Math.abs(w + l) <= 1, `ELO eşit rakip, ${n} maç: +${w}/${l}/${d}, sıfır toplamlı`);
}
assert(ratingDelta(1000, 2000, 0, 50) >= -1 && ratingDelta(2000, 1000, 1, 50) <= 1, "çok güçlü/zayıf rakipte değişim ~0");
assert([0, 1e6, -1e6].every((x) => Number.isFinite(expectedScore(START_MMR, START_MMR + x))), "expectedScore uç değerlerde sonlu");
assert(CATALOG.every((i) => Number.isInteger(i.price) && i.price >= 0 && Number.isInteger(i.minLevel) && i.minLevel >= 1 && i.minLevel <= MAX_LEVEL), "mağaza fiyat/seviye tamsayı ve aralıkta");
assert(new Set(CATALOG.map((i) => i.id)).size === CATALOG.length, "mağaza kimlikleri benzersiz");

console.log("SES VE HAPTİK");
const root = path.join(__dirname, "../..");
assert(/setCategory\(\.ambient[^)]*\.mixWithOthers/.test(fs.readFileSync(path.join(root, "ios/App/App/AppDelegate.swift"), "utf8")), "iOS: AVAudioSession ambient + mixWithOthers (müzik kesilmez)");
const tokens = JSON.parse(fs.readFileSync(path.join(root, "assets/brand/brand-tokens.json"), "utf8")).sound;
assert(tokens.session === "ambient" && tokens.mixWithOthers === true && tokens.interruptsOtherAudio === false, "brand-tokens ses oturumu ambient/mix");
const hapticSrc = fs.readFileSync(path.join(__dirname, "../utils/haptics.ts"), "utf8");
for (const k of ["light", "medium", "success", "error", "victory", "loss", "levelUp", "purchase", "wrong"]) assert(new RegExp(`\\b${k}:`).test(hapticSrc), `haptic.${k} tanımlı`);
const session = fs.readFileSync(path.join(__dirname, "../features/gameplay/hooks/useGameSession.ts"), "utf8");
assert(/audio\.playDefeat\(\);\s*haptic\.loss\(\)/.test(session), "duelLose: yenilgi sesi + orta haptik (token ile uyumlu)");
assert(/audio\.playVictory\(\);\s*haptic\.victory\(\)/.test(session), "duelWin: zafer sesi + haptik");

(async () => {
  const store = new Map<string, string>();
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = {}; g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
  const calls: unknown[] = [];
  Object.defineProperty(globalThis, "navigator", { value: { vibrate: (p: unknown) => { calls.push(p); return true; } }, configurable: true });
  const { haptic, setHapticEnabled } = await import("../utils/haptics");
  let threw = false;
  try { for (const k of Object.keys(haptic) as (keyof typeof haptic)[]) await haptic[k](); } catch { threw = true; }
  assert(!threw && calls.length > 0, "web: tüm haptik olayları istisnasız çalışır");
  const before = calls.length; setHapticEnabled(false); await haptic.success(); await haptic.victory();
  assert(calls.length === before, "haptik kapalıyken hiçbir titreşim gitmez");
  setHapticEnabled(true); await haptic.loss();
  assert(calls.length === before + 1, "haptik açılınca tekrar çalışır");
  Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
  let t2 = false; try { await haptic.light(); await haptic.victory(); } catch { t2 = true; }
  assert(!t2, "desteksiz ortamda sessizce no-op (fırlatmaz)");

  console.log(`\n${passed} geçti, ${failed} kaldı`);
  if (failed > 0) process.exit(1);
})();
