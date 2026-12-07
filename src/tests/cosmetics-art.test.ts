import { CATALOG } from "../core/progression/shop";
import { themeStyle, titleText } from "../features/profile/cosmetics/CosmeticArt";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };

ok("her tema öğesi bir stil üretir", CATALOG.filter((i) => i.slot === "theme").every((i) => themeStyle(i.id) !== undefined));
ok("tema yoksa stil yok", themeStyle(undefined) === undefined);
const labels = Object.fromEntries(CATALOG.map((i) => [i.id, { id: i.id, tr: i.tr, en: i.en }]));
ok("katalog unvanı TR", titleText("title_cast", labels, false) === "Başrol adayı");
ok("katalog unvanı EN", titleText("title_cast", labels, true) === "Lead contender");
ok("sezon unvanı", titleText("title_s3_t4", labels, false) === "Sezon 3 · Festival Jürisi");
ok("bilinmeyen unvan null", titleText("title_xx", labels, false) === null);
if (fail) { console.log(`${fail} kaldı`); process.exit(1); }
console.log("hepsi geçti");
