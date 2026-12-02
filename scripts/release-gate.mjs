#!/usr/bin/env node
/**
 * Crosscut (Cine-XOX) — Ömürlük Sürüm ve Kalite Kapısı (Release Gate)
 *
 * Kullanım:
 *   npm run gate           -> Şema + Bayrak/Gizlilik + tsc + lint + IP/Skill Guard + 44 Test Süiti
 *   npm run gate -- --fast -> Şema + Bayrak/Gizlilik + tsc + lint + IP/Skill Guard (hızlı ön kontrol)
 */

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const ROOT = process.cwd();
const isFast = process.argv.includes("--fast");

let failures = 0;

function pass(msg) {
  console.log(`  ✓ ${msg}`);
}

function fail(msg) {
  console.error(`  ✗ HATA: ${msg}`);
  failures++;
}

function warn(msg) {
  console.warn(`  ⚠ UYARI: ${msg}`);
}

console.log("==========================================================");
console.log("CROSSCUT RELEASE GATE — SÜRÜM VE GÜVENLİK DİSİPLİN KAPISI");
console.log("==========================================================\n");

// 1. Kanonik Dosya Şeması Kontrolü
console.log("▶ [Kapı 1/4] Kanonik Dosya Şeması, Paket Kimliği ve Gizlilik Uyumu");

const requiredFiles = [
  "AGENTS.md",
  "MASTER_SPECIFICATION_v3.md",
  "project.yaml",
  "docs/product/MVP_SCOPE.md",
  "docs/design/DESIGN.md",
  "docs/roadmap/VERSION_ROADMAP_AND_GATES.md",
  "docs/updates/v1.1.0/SECURITY_BATTERY_SCALE_AUDIT_NOTES.md",
  "public/_headers",
  "ios/App/App/PrivacyInfo.xcprivacy",
  "android/app/build.gradle",
  "src/config/flags.ts",
  "src/config/brand.ts",
];

for (const rel of requiredFiles) {
  if (fs.existsSync(path.join(ROOT, rel))) {
    pass(`Kanonik dosya mevcut: ${rel}`);
  } else {
    fail(`Eksik kanonik dosya: ${rel}`);
  }
}

// Paket kimliği (com.crosscutgame.app) hizalaması
const capConfig = fs.readFileSync(path.join(ROOT, "capacitor.config.ts"), "utf8");
const gradleConfig = fs.readFileSync(path.join(ROOT, "android/app/build.gradle"), "utf8");
if (capConfig.includes('appId: "com.crosscutgame.app"') && gradleConfig.includes('applicationId "com.crosscutgame.app"')) {
  pass("iOS/Capacitor ve Android uygulama kimliği hizalı (com.crosscutgame.app)");
} else {
  fail("capacitor.config.ts ve android/app/build.gradle uygulama kimliği (com.crosscutgame.app) uyuşmuyor!");
}

// Online bayrağı <-> Apple PrivacyInfo.xcprivacy kilit kontrolü
const flagsText = fs.readFileSync(path.join(ROOT, "src/config/flags.ts"), "utf8");
const privacyXml = fs.readFileSync(path.join(ROOT, "ios/App/App/PrivacyInfo.xcprivacy"), "utf8");
const onlineEnabled = /SHOW_ONLINE_ROOM:\s*true/.test(flagsText);
const collectsNoData = /<key>NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/.test(privacyXml);

if (onlineEnabled && collectsNoData) {
  fail(
    "SHOW_ONLINE_ROOM = true açılmış ama ios/App/App/PrivacyInfo.xcprivacy hâlâ 'veri toplanmıyor (<array/>)' diyor! App Store 5.1.1 ret riski."
  );
} else if (!onlineEnabled && !collectsNoData) {
  warn("SHOW_ONLINE_ROOM = false iken PrivacyInfo.xcprivacy içinde veri toplama beyanı var; sürüm kapsamını kontrol et.");
} else {
  pass(
    `Online bayrağı (SHOW_ONLINE_ROOM=${onlineEnabled}) ile iOS PrivacyInfo.xcprivacy birbiriyle tutarlı`
  );
}

// Dal bilgisi
try {
  const branch = execSync("git branch --show-current", { encoding: "utf8" }).trim();
  const dirty = execSync("git status --porcelain", { encoding: "utf8" }).trim();
  if (branch === "main" && dirty.length > 0) {
    warn("Şu an 'main' dalındasın ve commit edilmemiş değişiklikler var! v1.0 koruması için özellik dalı kullan.");
  } else {
    pass(`Aktif git dalı: ${branch || "(detached)"}`);
  }
} catch {
  warn("Git dal durumu okunamadı.");
}

if (failures > 0) {
  console.error(`\n❌ Şema ve gizlilik kapısında ${failures} hata bulundu. İşlem durduruldu.`);
  process.exit(1);
}

// 2. Statik Analiz & Lint
function runStep(label, cmd) {
  console.log(`\n▶ ${label}`);
  try {
    execSync(cmd, { stdio: "inherit", cwd: ROOT });
    pass(`${label} geçti`);
  } catch {
    fail(`${label} başarısız oldu (${cmd})`);
    process.exit(1);
  }
}

runStep("[Kapı 2/4] TypeScript Tip Kontrolü & ESLint", "npx tsc --noEmit && npm run lint");
runStep(
  "[Kapı 3/4] Temiz Oda Telif (IP) & Skill Güvenlik Taraması",
  "python3 .agents/skills/cine-ip-and-skill-guard/scripts/ip_and_skill_scanner.py"
);

if (!isFast) {
  runStep("[Kapı 4/4] Tam Oyun Motoru, Fuzz ve Paket Regresyon Testleri", "npm test");
} else {
  console.log("\n▶ [Kapı 4/4] --fast bayrağı aktif: yalnızca property-fuzz ve v1-release duman testi çalıştırılıyor");
  runStep(
    "[Kapı 4/4 Hızlı] Property-Fuzz & v1-Release Kontrolleri",
    "npx tsx src/tests/property-fuzz.test.ts && npx tsx src/tests/v1-release.test.ts"
  );
}

console.log("\n==========================================================");
console.log("✅ CROSSCUT RELEASE GATE TAMAMEN YEŞİL — SÜRÜM DİSİPLİNİ SAĞLANDI");
console.log("==========================================================");
