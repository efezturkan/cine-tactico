import { readFileSync } from "node:fs";
import { cultCopy } from "../web/webCopy";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

console.log("TR ARAYÜZÜNDE İNGİLİZCE SIZINTI YOK");

const tr = cultCopy("tr");
assert(tr.title === "Cult Skoru", "TR: kült puan başlığı 'Cult Skoru' (profil ve istatistik ekranıyla aynı)");
assert(tr.shareLine(72, tr.band("CULT")).startsWith("Cult Skoru 72"), "TR: paylaşım satırı 'Cult Skoru' ile başlar");
assert(cultCopy("en").title === "Cult Score", "EN: başlık 'Cult Score' kalır");

const share = readFileSync("src/components/DailyShareModal.tsx", "utf8");
assert(!/>\s*Story 9:16\s*</.test(share), "Günlük paylaşım kartı: 'Story 9:16' etiketi sabit İngilizce değil");
assert(/isEn \? "Story 9:16" : "Hikâye 9:16"/.test(share), "Günlük paylaşım kartı: EN 'Story 9:16', TR 'Hikâye 9:16'");

console.log("\nYETKİ ve ÖZELLİK TUTARLILIĞI (1.1.0: Apple ile giriş kapalı)");
const entOn = readFileSync("ios/entitlements/App.ios-online.entitlements", "utf8");
assert(!entOn.includes("com.apple.developer.applesignin"), "ios-online: kullanılmayan applesignin yetkisi pakette yok");
assert(entOn.includes("applinks:crosscutgame.vercel.app"), "ios-online: applinks yetkisi duruyor");

console.log(`\n${passed} geçti, ${failed} kaldı`);
if (failed > 0) process.exit(1);
