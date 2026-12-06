#!/usr/bin/env node
// iOS hedefine göre App Store gizlilik bildirimini yerine koyar: node scripts/ios-target.mjs ios-offline|ios-online
// Kaynaklar ios/privacy/ altındadır; depodaki varsayılan her zaman ios-offline'dır (1.0.x beyanı değişmez).
import { copyFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = process.argv[2];
if (target !== "ios-offline" && target !== "ios-online") {
  console.error("Kullanım: node scripts/ios-target.mjs ios-offline|ios-online");
  process.exit(1);
}
const src = join(root, "ios", "privacy", `PrivacyInfo.${target}.xcprivacy`);
if (!existsSync(src)) {
  console.error(`Bulunamadı: ${src}`);
  process.exit(1);
}
copyFileSync(src, join(root, "ios", "App", "App", "PrivacyInfo.xcprivacy"));
console.log(`PrivacyInfo.xcprivacy: ${target}`);
