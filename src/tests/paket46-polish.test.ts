import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FlameIcon, flameTier } from "../components/ui/FlameIcon";
import { REVERSE_PREVIEW } from "../components/DesktopHome";
import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";
import { SALON_PRESETS, DEFAULT_SALON_CONFIG, deviatesFromDefault } from "../utils/salonConfig";
import { haptic } from "../utils/haptics";
import { BrandLockup } from "../components/ui/BrandLockup";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }
const root = path.resolve(__dirname, "../..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");

console.log("1. MARKA LOCKUP");
const home = read("src/components/HomeScreen.tsx"), nav = read("src/web/components/WebTopNav.tsx");
assert(!home.includes("BRAND_WORDMARK") && !nav.includes("BRAND_WORDMARK"), "ham CROSS·CUT metni iOS ana ekran ve Web üst çubuktan kalktı");
assert(home.includes("<BrandLockup") && nav.includes("<BrandLockup"), "iOS ana ekran ve Web üst çubuk kilitli lockup kullanır");
const svg = read("public/brand-lockup.svg");
assert(svg === read("assets/brand/lockups/lockup-horizontal-dark.svg") && !/#E5252A|#FF3B30/i.test(svg), "public/brand-lockup.svg = kilitli yatay lockup, REC kırmızısı yok");
assert(renderToStaticMarkup(React.createElement(BrandLockup, { height: 28 })).includes('alt="Crosscut"'), "lockup erişilebilir ad taşır");

console.log("2. SERİ ROZETİ");
assert(flameTier(0) === "idle" && flameTier(1) === "base" && flameTier(2) === "base" && flameTier(3) === "warm" && flameTier(6) === "warm" && flameTier(7) === "glow" && flameTier(99) === "glow", "kademe sınırları 0 | 1-2 | 3-6 | 7+");
assert(flameTier(-4) === "idle" && flameTier(NaN) === "idle", "bozuk seri sönük");
const m = (n: number) => renderToStaticMarkup(React.createElement(FlameIcon, { streak: n }));
assert(m(0).includes('data-flame-tier="idle"') && m(2).includes('data-flame-tier="base"') && !m(2).includes("flame-breath"), "1-2 temiz kehribar, animasyon yok");
assert(m(7).includes("flame-breath") && !m(4).includes("flame-breath"), "yalnız 7+ nefes alır");
assert(/@keyframes flame-breath[^}]*opacity/.test(read("src/app/globals.css")) && /reduce[\s\S]{0,80}flame-breath/.test(read("src/app/globals.css")), "nefes yalnız opacity, Reduce Motion'da durur");
assert(renderToStaticMarkup(React.createElement(FlameIcon, { active: true })).includes('data-flame-tier="base"'), "eski active API geriye uyumlu");

console.log("3. MOD BARI VE ÖNİZLEME");
assert(/w-1\.5 h-1\.5 rounded-full/.test(home) && home.includes("tone: \"var(--c-xo-x)\"") && home.includes("--c-mode-teal") && home.includes("--c-mode-violet"), "6 px imza noktası: Klasik amber, Ters Kadraj turkuaz, Tematik lavanta");
assert(home.includes("rgb(${m.tone} / 0.5)") && home.includes("hero-top-edge"), "seçili kapsül moda özgü ince çerçeve + hero üst kenarı");
assert(/grid-cols-3/.test(home) && !/carousel|overflow-x-auto snap/.test(home), "3'lü yatay yerleşim korunur");
const titles = new Set(MOVIES_DATABASE.map((x) => x.title));
const six = [...REVERSE_PREVIEW.rows, ...REVERSE_PREVIEW.cols];
assert(six.length === 6 && new Set(six).size === 6 && six.every((t) => titles.has(t)), "Ters Kadraj önizleme: 6 farklı gerçek katalog filmi");
const dic = (t: string) => MOVIES_DATABASE.find((x) => x.title === t)?.cast?.some((c: any) => (typeof c === "string" ? c : c.name) === "Leonardo DiCaprio");
assert(six.every((t) => dic(t)), "Film × Film: 6 filmin hepsinin ortak oyuncusu var (Leonardo DiCaprio)");
assert(read("src/components/DesktopHome.tsx").includes('reverse={activeMode === "REVERSE_CAST"}'), "Ters Kadraj seçilince önizleme film adlarına döner");

console.log("4. GÜNÜN KADRAJI");
const dh = read("src/components/DesktopHome.tsx");
assert(home.includes("w-11 h-11") && home.includes("tabular-nums") && dh.includes("w-11 h-11") && !home.includes("border-xo-x/40 flex flex-col"), "44×44 mini takvim rozeti (iOS + masaüstü), eski sıkışık çerçeve yok");
assert(home.includes("Bugünün 9 karesi · Tek hak") && home.includes("Today's 9 cells · One shot"), "alt bilgi TR/EN");

console.log("5. SALON IŞIĞI");
assert(Object.values(SALON_PRESETS).every((p) => p.short.tr.length <= 8 && p.short.en.length <= 8) && SALON_PRESETS.gece_mavisi.short.tr === "Gece", "5 etiket tek satır: Gece mavisi → Gece");
assert(!deviatesFromDefault(DEFAULT_SALON_CONFIG) && deviatesFromDefault({ ...DEFAULT_SALON_CONFIG, dimness: 20 }) && deviatesFromDefault({ ...DEFAULT_SALON_CONFIG, preset: "analog" }), "Sıfırla yalnız varsayılandan sapınca etkin");
const sheet = read("src/components/SalonLightSheet.tsx");
assert(sheet.includes("bg-[#101014]/94") && sheet.includes("backdrop-blur-xl") && sheet.includes("w-9 h-1"), "panel opak cam + 36×4 tutamaç");
assert(!/uppercase/.test(sheet) && sheet.includes("tabular-nums") && !/tab === t\.id \? "bg-xo-x/.test(sheet), "ALL CAPS yok, yüzde tabular-nums, aktif sekme düz sarı değil");
assert(sheet.split("bg-xo-x text-canvas").length === 2, "kehribar yalnız Uygula butonunda");
assert(sheet.includes("Math.round(v / 5)") && sheet.includes("haptic.selection"), "her %5 adımda selection haptiği");
assert(typeof haptic.selection === "function", "haptic.selection tanımlı");
let thrown = false; haptic.selection().catch(() => { thrown = true; });
assert(!thrown, "web'de selection sessiz no-op");
const settings = read("src/components/SettingsModal.tsx");
assert(settings.indexOf("settings-salon-light") < settings.indexOf("soundEffects") && settings.includes("dict.settings.salonLight} · "), "Ayarlar'ın en üstünde 'Salon Işığı · <renk>'");
assert(!/showAdvanced && \([\s\S]{0,200}salonLight/.test(settings), "Gelişmiş altında Salon Işığı kalmadı");
const lens = read("src/components/ui/SalonLensButton.tsx");
assert(lens.includes("w-11 h-11") && lens.includes("min-w-[44px]") && home.includes("<SalonLensButton") && nav.includes("<SalonLensButton"), "mercek ikonu ≥44 px, iOS + Web üst çubukta");
// WCAG AA: ikincil metin (#98989D) ve ana metin panel zemininde (#101014 üstüne %94 siyah-mavi, en kötü: beyaz sayfa üstü)
const lum = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (fg: string, bg: string, a: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, "0")).join("");
const panelOnWhite = mix("#101014", "#FFFFFF", 0.94); // arka plan en açık olsa bile
assert(ratio("#98989D", "#101014") >= 4.5 && ratio("#F5F5F7", "#101014") >= 7, "AA: ikincil ≥4.5, ana metin ≥7 (panel zemini)");
assert(ratio("#98989D", panelOnWhite) >= 4.5, "AA: en açık arka planda bile panel ikincil metni ≥4.5");
const atm = read("src/components/SalonAtmosphere.tsx");
assert(!/animation|@keyframes/.test(atm) && atm.includes("transition"), "gren katmanı statik (animasyon yok), geçişler yumuşak");

console.log("6. NASIL OYNANIR");
const how = read("src/components/HowToPlayModal.tsx");
assert(how.includes("L. DiCaprio") && how.includes("C. Nolan") && how.includes("Inception") && how.includes('width: "72%"') && how.includes("anim-mini-win-pulse"), "Inception örneği, 12 sn çubuğu ve kazanma desenleri aynen");
const ul = how.slice(how.indexOf("<ul"), how.indexOf("</ul>"));
assert((ul.match(/<li>/g) ?? []).length === 5, "tam 5 kural satırı");
assert(/Yanlış \/ Süre dolumu/.test(ul) && /Ters Kadraj/.test(ul) && /Tematik & 8 Seçki/.test(ul) && /Günün Kadrajı/.test(ul) && /Altın Makara & Özel Salon 1v1/.test(ul) && /6 haneli kod/.test(ul), "TR kural başlıkları güncel");
assert(/Wrong \/ Timeout/.test(ul) && /Reverse Cut/.test(ul) && /Curated & 8 Collections/.test(ul) && /Golden Reel & Private Room 1v1/.test(ul) && /6-character code/.test(ul), "EN kural başlıkları güncel");

console.log(`\nPAKET 4.6 RESULT: ${passed}/${passed + failed} PASSED`);
if (failed) process.exit(1);
