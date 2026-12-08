/* DESIGN 2.1/2.2: kozmetik çiziminde #hex, ışıma/gölge, sahte italik yok; hediye kalemleri fiyatından değersiz değil. */
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CATALOG, LEVEL_GIFTS, ITEM_BY_ID } from "../core/progression/shop";
import { FrameRing, SealBadge, themeStyle } from "../features/profile/cosmetics/CosmeticArt";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };

const FILES = [
  "src/features/profile/cosmetics/CosmeticArt.tsx",
  "src/features/profile/cosmetics/OpponentTitle.tsx",
  "src/web/identity/client/ShopPanel.tsx",
  "src/features/profile/components/MilestoneCard.tsx",
];
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
for (const f of FILES) {
  const src = strip(readFileSync(f, "utf8"));
  ok(`${f}: #hex yok`, !/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])/.test(src.replace(/&#\d+;/g, "")));
  ok(`${f}: sahte italik yok`, !/\bitalic\b/.test(src));
  ok(`${f}: ışıma/gölge yok`, !/boxShadow:\s*f\.glow|glow:|shadow-\[0_0_/.test(src));
}
const gifts = Object.entries(LEVEL_GIFTS).map(([l, id]) => ({ level: Number(l), item: ITEM_BY_ID.get(id)! }));
ok("her hediye katalogda", gifts.every((g) => g.item !== undefined));
ok("hediye fiyatı seviyeyle artar (hediye değersiz değil)", gifts.every((g, i) => i === 0 || g.item.price >= gifts[i - 1].item.price));
ok("ilk hediye 100 Makara'lık değil", gifts[0].item.price > 100);
ok("hediyeler tekrarsız", new Set(gifts.map((g) => g.item.id)).size === gifts.length);
ok("hediye kalemleri yuvalara yayılır (en az 4 yuva)", new Set(gifts.map((g) => g.item.slot)).size >= 4);
ok("katalog kimlikleri tekrarsız", new Set(CATALOG.map((i) => i.id)).size === CATALOG.length);
// Her katalog çerçevesi ve mührü gerçekten bir çizim üretir; ışıma/yer tutucu yok
for (const it of CATALOG.filter((i) => i.slot === "frame")) {
  const html = renderToStaticMarkup(React.createElement(FrameRing, { frameId: it.id }));
  ok(`${it.id}: çerçeve SVG çizer`, html.includes("<svg") && html.includes(`data-cosmetic-frame="${it.id}"`));
  ok(`${it.id}: çerçevede ışıma/gölge filtresi yok`, !/filter|box-shadow|drop-shadow/i.test(html));
}
for (const it of CATALOG.filter((i) => i.slot === "seal")) {
  const html = renderToStaticMarkup(React.createElement(SealBadge, { sealId: it.id, size: 24 }));
  ok(`${it.id}: mühür SVG çizer`, html.includes("<svg") && html.includes(`data-cosmetic-seal="${it.id}"`));
}
ok("bilinmeyen çerçeve/mühür hiçbir şey çizmez", renderToStaticMarkup(React.createElement(FrameRing, { frameId: "frame_yok" })) === "" && renderToStaticMarkup(React.createElement(SealBadge, { sealId: "seal_yok" })) === "");
for (const it of CATALOG.filter((i) => i.slot === "theme")) {
  const st = themeStyle(it.id);
  ok(`${it.id}: tema stili var ve renkler token'dan`, !!st && JSON.stringify(st).includes("var(--c-") && !/#[0-9a-f]{3,6}/i.test(JSON.stringify(st)));
}
console.log(fail ? `\n${fail} KALDI` : "\nhepsi geçti");
process.exit(fail ? 1 : 0);
