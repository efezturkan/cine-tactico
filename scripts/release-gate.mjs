#!/usr/bin/env node
/**
 * Crosscut — Ömürlük Sürüm ve Kalite Kapısı (Release Gate)
 *
 * Kullanım:
 *   npm run gate           -> Şema + gizlilik + temiz depo + tsc + lint + IP taraması + testler + paket taraması
 *   npm run gate -- --fast -> Şema + gizlilik + temiz depo + tsc + lint + IP taraması (hızlı ön kontrol)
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
console.log("▶ [Kapı 1/6] Kanonik Dosya Şeması, Paket Kimliği ve Gizlilik Uyumu");

const requiredFiles = [
  "MASTER_SPECIFICATION_v3.md",
  "project.yaml",
  "docs/product/MVP_SCOPE.md",
  "docs/design/DESIGN.md",
  "docs/roadmap/VERSION_ROADMAP_AND_GATES.md",
  "docs/updates/v1.1.0/SECURITY_BATTERY_SCALE_AUDIT_NOTES.md",
  "public/_headers",
  "ios/App/App/PrivacyInfo.xcprivacy",
  "android/app/build.gradle",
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

// 1.0.1 çevrimdışı sürüm: veri toplama veya izleme yok ("Data Not Collected" + Tracking=false)
const privacyXml = fs.readFileSync(path.join(ROOT, "ios/App/App/PrivacyInfo.xcprivacy"), "utf8");
if (
  /<key>NSPrivacyCollectedDataTypes<\/key>\s*<array\s*\/>/.test(privacyXml) &&
  /<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(privacyXml)
) {
  pass("PrivacyInfo.xcprivacy: veri toplama yok (Data Not Collected) ve takip yok (Tracking=false)");
} else {
  fail("PrivacyInfo.xcprivacy içinde NSPrivacyCollectedDataTypes boş <array/> değil veya NSPrivacyTracking <false/> değil");
}
for (const rel of ["src/backend", "src/config/flags.ts", "src/features/multiplayer/online.ts"]) {
  if (fs.existsSync(path.join(ROOT, rel))) fail(`Çevrimdışı sürümde bulunmaması gereken yol var: ${rel}`);
  else pass(`Yok (beklenen): ${rel}`);
}
const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
if (JSON.stringify({ ...pkgJson.dependencies, ...pkgJson.devDependencies }).includes("supabase")) {
  fail("package.json içinde supabase bağımlılığı var");
} else {
  pass("package.json içinde supabase bağımlılığı yok");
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

// Temiz depo: yalnızca sahibin izi (araç adı, Co-Authored-By, yabancı yazar yok)
try {
  execSync("node scripts/check-clean.mjs", { stdio: "inherit", cwd: ROOT });
  pass("Temiz depo kontrolü geçti");
} catch {
  fail("Temiz depo kontrolü başarısız (yukarıdaki izleri temizle)");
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

runStep("[Kapı 2/6] TypeScript Tip Kontrolü & ESLint", "npx tsc --noEmit && npm run lint");
runStep(
  "[Kapı 3/6] Temiz Oda Telif (IP) Taraması",
  "python3 scripts/ip-scan.py"
);

if (!isFast) {
  // Ağ gerektirir; denetim çalışamazsa kapı kapanır. Kabul edilen advisory'ler scripts/audit-baseline.json içinde gerekçeli.
  runStep("[Kapı 3b/6] Bağımlılık Güvenliği (npm audit: yeni yüksek/kritik açık yok)", "node scripts/audit-gate.mjs");
  runStep("[Kapı 4/6] Tam Oyun Motoru, Fuzz ve Paket Regresyon Testleri", "npm run build:ios && npm test");
  // Gerçek derlenmiş paket: atlanamaz. out/ yoksa derler, sonra ham paketi tarar (--strict: out/ yoksa HATA)
  // Çevrimiçi iOS (1.1.x): kendi izinli listesi (yalnızca bizim sunucu, Google girişi/web kabuğu yok). Son derleme ios-offline kalır.
  runStep("[Kapı 5/6] ios-online Paket Taraması (izinli sunucu listesi)", "npm run build:ios-online && npx tsx src/tests/release-bundle.test.ts --strict --target=ios-online");
  runStep("[Kapı 6/6] ios-offline Paket Taraması (gizli/kapalı özellik ve çevrimiçi iz yok)", "npm run build:ios && npx tsx src/tests/release-bundle.test.ts --strict");
} else {
  console.log("\n▶ [Kapı 4/6] --fast bayrağı aktif: yalnızca property-fuzz ve v1-release duman testi çalıştırılıyor");
  runStep(
    "[Kapı 4/4 Hızlı] Property-Fuzz & v1-Release Kontrolleri",
    "npx tsx src/tests/property-fuzz.test.ts && npx tsx src/tests/v1-release.test.ts"
  );
}

console.log("\n==========================================================");
console.log("✅ CROSSCUT RELEASE GATE TAMAMEN YEŞİL — SÜRÜM DİSİPLİNİ SAĞLANDI");
console.log("==========================================================");
