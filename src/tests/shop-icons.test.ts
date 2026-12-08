import { existsSync, readFileSync } from "node:fs";
import { CATALOG } from "../core/progression/shop";
import { newProgress, buyItem, equipItem } from "../core/progression";
import { ICON_NAME, iconNameFor, faviconFor } from "../features/profile/cosmetics/appIcon";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };

const icons = CATALOG.filter((i) => i.slot === "icon");
ok("mağazada 4 ikon öğesi var", icons.length === 4);
ok("her ikon öğesinin iOS adı var", icons.every((i) => Boolean(ICON_NAME[i.id])));
ok("eşleme yalnız katalogdaki ikonları içerir", Object.keys(ICON_NAME).every((k) => icons.some((i) => i.id === k)));

const swift = readFileSync("ios/App/App/SceneDelegate.swift", "utf8");
const pbx = readFileSync("ios/App/App.xcodeproj/project.pbxproj", "utf8");
for (const i of icons) {
  const n = ICON_NAME[i.id];
  ok(`${i.id}: appiconset + 1024 PNG`, existsSync(`ios/App/App/Assets.xcassets/${n}.appiconset/Contents.json`) && existsSync(`ios/App/App/Assets.xcassets/${n}.appiconset/${n}-1024.png`));
  ok(`${i.id}: Swift izin listesinde`, swift.includes(`"${n}"`));
  ok(`${i.id}: Xcode ALTERNATE_APPICON_NAMES içinde`, pbx.split("ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES").length === 3 && pbx.includes(n));
  ok(`${i.id}: web sekme simgesi dosyası var`, existsSync(`public${faviconFor(i.id)}`));
}
ok("ikon yoksa varsayılan (null)", iconNameFor(undefined) === null && iconNameFor("frame_gold") === null && faviconFor("frame_gold") === null);

// Mağaza kuralları ikon yuvası için de geçerli
let s = { ...newProgress(), makara: 500, xp: 3000 };
const b = buyItem(s, "icon_gold");
ok("ikon satın alınır, Makara düşer", b.ok && b.state.makara === 100 + b.achievements.reduce((n, u) => n + u.makara, 0));
if (b.ok) {
  ok("yanlış yuvaya takılamaz", equipItem(b.state, "icon_gold", "frame") === null);
  const e = equipItem(b.state, "icon_gold", "icon");
  ok("doğru yuvaya takılır", e !== null && e.equipped.icon === "icon_gold");
  ok("çıkarılınca varsayılana döner", equipItem(e!, null, "icon")!.equipped.icon === undefined);
}
ok("seviye şartı", !buyItem({ ...newProgress(), makara: 999, xp: 0 }, "icon_tech").ok);
if (fail) { console.log(`${fail} kaldı`); process.exit(1); }
console.log("hepsi geçti");
