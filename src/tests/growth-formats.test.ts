// Paket 3: organik buyume formatlari (hook-3x3, craft-log, ritual-1v1), TR/EN tasma-aksan-yasakli ifade dogrulamasi.
import fs from "node:fs";
import path from "node:path";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }
const root = process.cwd();
const read = (r: string) => fs.readFileSync(path.join(root, r), "utf8");
const exists = (r: string) => fs.existsSync(path.join(root, r));
const pngc = require("../../scripts/brand-png.cjs");

const T = JSON.parse(read("assets/brand/brand-tokens.json"));
const COPYJ = JSON.parse(read("assets/brand/brand-copy.json"));
const G = T.growth;
const SHORT: Record<string, string> = { signatureDark: "dark", editorialLight: "light", amberImpact: "impact" };

(async () => {
  console.log("PAKET 3: ORGANIK BUYUME FORMATLARI");
  // ---- Format matrisi tokenlardan turetilir ----
  const expected: Array<{ rel: string; fmt: string; item: string; pol: string; size: string; lang: string }> = [];
  for (const [fmt, def] of Object.entries<any>(G.formats)) for (const [item, pols] of Object.entries<any>(def.items)) for (const pol of pols) for (const size of Object.keys(G.sizes)) for (const lang of ["tr", "en"])
    expected.push({ rel: `${G.dir}/${fmt}/${item}-${SHORT[pol]}-${size}-${lang}.png`, fmt, item, pol, size, lang });
  assert(Object.keys(G.formats).join() === "hook-3x3,craft-log,ritual-1v1", "3 resmi format: hook-3x3, craft-log, ritual-1v1");
  assert(expected.length === 54, `format matrisi tam 54 dosya (${expected.length})`);
  let dimsOk = true, opaque = true;
  for (const e of expected) {
    if (!exists(e.rel)) { assert(false, `${e.rel} var`); continue; }
    const i = pngc.pngInfo(fs.readFileSync(path.join(root, e.rel)));
    if (i.w !== G.sizes[e.size].width || i.h !== G.sizes[e.size].height) { dimsOk = false; console.error(`    boyut: ${e.rel} ${i.w}x${i.h}`); }
    if (i.hasAlpha) opaque = false;
  }
  assert(dimsOk, "tum ciktilar tokendaki boyutta (feed 1080x1350, story 1080x1920, x 1600x900)");
  assert(opaque, "tum ciktilar opak RGB (alfa yok)");
  for (const fmt of Object.keys(G.formats)) for (const lang of ["tr", "en"]) {
    const n = expected.filter((e) => e.fmt === fmt && e.lang === lang).length;
    assert(n > 0 && n === expected.filter((e) => e.fmt === fmt && e.lang === (lang === "tr" ? "en" : "tr")).length, `${fmt}: ${lang.toUpperCase()} karsiligi eksiksiz (${n})`);
  }

  // ---- Story guvenli bolgeleri (ust 250 / alt 320) pikselden bos ----
  const near = (a: Uint8Array, p: number, q: number) => Math.abs(a[p] - a[q]) <= 2 && Math.abs(a[p + 1] - a[q + 1]) <= 2 && Math.abs(a[p + 2] - a[q + 2]) <= 2;
  let safeOk = true;
  for (const e of expected.filter((x) => x.size === "story")) {
    const d = pngc.decodePng(fs.readFileSync(path.join(root, e.rel))), s = G.sizes.story;
    for (const [y0, y1] of [[0, s.topSafe], [s.height - s.bottomSafe, s.height]]) for (let y = y0; y < y1; y++) { const o = y * d.w * 4; for (let x = 1; x < d.w; x++) if (!near(d.pixels, o, o + x * 4)) { safeOk = false; break; } }
  }
  assert(safeOk, "story ciktilarinda ust 250px ve alt 320px tamamen bos");

  // ---- Sert Matematik Kurali: skor x/9 = tam x dolu kare (PNG pikselinden sayilir) ----
  const man = JSON.parse(read(`${G.dir}/manifest.json`));
  assert(man.files.length === 54, "manifest 54 dosyayi listeler");
  const daily = man.files.filter((f: any) => f.score != null);
  assert(daily.length === 12 && new Set(daily.map((f: any) => f.score)).size === 2 && daily.some((f: any) => f.score === 9) && daily.some((f: any) => f.score === 7), "Gunun Kadraji sonuc gorselleri: 9/9 ve 7/9, her boyut ve dilde");
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const close = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) <= 6);
  let mathOk = true;
  for (const f of daily) {
    const d = pngc.decodePng(fs.readFileSync(path.join(root, f.file)));
    const hit = hex(f.hitColor), cell = hex(f.cellColor);
    let lit = 0, dim = 0;
    for (const c of f.cells) { const q = (c.y * d.w + c.x) * 4, px = [d.pixels[q], d.pixels[q + 1], d.pixels[q + 2]]; if (close(px, hit)) lit++; else if (close(px, cell)) dim++; }
    if (f.cells.length !== 9 || lit !== f.score || dim !== 9 - f.score || f.cells.filter((c: any) => c.lit).length !== f.score) { mathOk = false; console.error(`    ${f.file}: skor ${f.score}, pikselde dolu ${lit}, bos ${dim}`); }
  }
  assert(mathOk, "her sonuc gorselinde skor (x/9) = pikselde sayilan dolu kare sayisi (9/9 -> 9 kare, 7/9 -> 7 kare)");
  const g = read("scripts/brand-growth.mjs");
  assert(/LIT_ORDER = \[4, 0, 8, 2, 6, 1, 7, 3, 5\]/.test(g) && /indexOf\(i\) < score/.test(g), "mozaik kural tek yerden uretilir (LIT_ORDER, ilk `score` kare dolu)");

  // ---- Metin: TR ve EN kendi dilinde yazilir, yapi esit ----
  const sameKeys = (a: any, b: any) => JSON.stringify(Object.keys(a).sort()) === JSON.stringify(Object.keys(b).sort()) && (!Array.isArray(a.head) || a.head.length >= 1);
  let parity = true, notTranslation = true;
  for (const [fmt, items] of Object.entries<any>(COPYJ)) for (const [item, langs] of Object.entries<any>(items)) {
    if (!sameKeys(langs.tr, langs.en)) { parity = false; console.error(`    anahtar uyumsuz: ${fmt}/${item}`); }
    if (langs.tr.sub && langs.tr.sub === langs.en.sub) notTranslation = false;
  }
  assert(parity, "brand-copy.json: her formatta TR ve EN ayni alan setini tasir");
  assert(notTranslation, "TR ve EN alt satirlari birebir ayni degil (her dil kendi ritminde)");
  const maxL = T.typographyGuards.maxLinesHeadline;
  assert(Object.values<any>(COPYJ).flatMap((i: any) => Object.values<any>(i)).every((v: any) => !v.tr.head || (v.tr.head.length <= maxL && v.en.head.length <= maxL)), `her baslik en fazla ${maxL} satir (tokens typographyGuards.maxLinesHeadline)`);
  const trHeads = Object.values<any>(COPYJ).flatMap((i: any) => Object.values<any>(i)).filter((v: any) => v.tr.head);
  const longerTr = trHeads.filter((v: any) => v.tr.head.join(" ").length > v.en.head.join(" ").length).length;
  console.log(`  bilgi: ${longerTr}/${trHeads.length} baslikta TR, EN'den uzun`);

  // ---- Yasakli klise ve dogrulanmamis iddialar ----
  const phrases: string[] = G.forbiddenPhrases;
  assert(["ÜCRETSİZ!", "EN İYİ!", "HEMEN İNDİR!"].every((p) => phrases.includes(p)) && phrases.some((p) => /App Store'da/.test(p)) && phrases.some((p) => /oda bağlantısı|room link/i.test(p)), "yasakli ifade listesi: ÜCRETSİZ!, EN İYİ!, HEMEN İNDİR!, App Store'da, ozel oda baglantisi");
  const sources = ["assets/brand/brand-copy.json", "scripts/brand-growth.mjs", "scripts/brand-platforms.mjs", "scripts/build-social-kit.mjs", "src/config/og.ts"];
  const lc = (s: string) => s.toLocaleLowerCase("tr");
  const hits = sources.flatMap((f) => phrases.filter((p) => lc(read(f)).includes(lc(p))).map((p) => `${f}: ${p}`));
  assert(hits.length === 0, `sosyal ve mağaza metin kaynaklarinda yasakli ifade yok (${sources.length} dosya)${hits.length ? " -> " + hits.join(", ") : ""}`);
  assert(!/[\uD83C-\uDBFF][\uDC00-\uDFFF]|[☀-➿]/.test(read("assets/brand/brand-copy.json")), "kopya metinlerinde emoji yok");
  assert(!/line-height|satır aralığı|line height|\d\.\d+em|#[0-9A-Fa-f]{6}|\d\.\d+:1/i.test(JSON.stringify(COPYJ)), "paylasim metinlerinde muhendislik/test notu yok (aksan, kontrast, hex, oran): bunlar yalniz dahili QA");
  assert(!fs.readdirSync(path.join(root, G.dir, "craft-log")).some((f) => /wordmark|contrast|accent/.test(f)), "craft-log setinde eski teknik diyagram dosyalari yok");
  assert(!/⭐|★|\bNEW\b|\bYENİ!/.test(read("assets/brand/brand-copy.json")), "sahte rozet, yildiz veya YENI! seridi yok");

  // ---- Render: tasma, aksan ve skor korumalari canli mi? ----
  const rp = "../../scripts/brand-growth.mjs", rr = "../../scripts/brand-render.mjs";
  const GR = await import(rp), R = await import(rr);
  const b = process.platform === "darwin" ? await R.launch() : null;
  try {
    if (!b) { console.log("  SKIP: render checks need macOS system fonts (SF Pro); skipped on " + process.platform); } else {
    const grow = (s: string, f: number) => { const w = s.split(" "); let out = s; let i = 0; while (out.length < s.length * f) out += " " + w[i++ % w.length]; return out; };
    const orig = JSON.parse(JSON.stringify(GR.COPY));
    let stressOk = true;
    // TR basliklar EN'den uzun olabilir: gercek TR metni +20% uzatilinca tum boyut ve formatlarda sigmali
    for (const [fmt, def] of Object.entries<any>(G.formats)) for (const [item, pols] of Object.entries<any>(def.items)) for (const size of Object.keys(G.sizes)) {
      const tr = JSON.parse(JSON.stringify(orig[fmt][item].tr));
      if (tr.head) tr.head = tr.head.map((l: string) => grow(l, 1.2));
      if (tr.sub) tr.sub = grow(tr.sub, 1.2);
      try { await GR.renderGrowth(b, { fmt, item, pol: pols[0], size, lang: "tr", copy: tr }); } catch (e: any) { stressOk = false; console.error(`    +20% TR: ${fmt}/${item}/${size}: ${String(e.message).slice(0, 140)}`); }
      GR.COPY[fmt][item].tr = JSON.parse(JSON.stringify(orig[fmt][item].tr));
    }
    assert(stressOk, "TR metinler %20 uzun olsa da 3 format x 3 boyutta tasmadan, ust uste binmeden sigar (27 stres render)");
    // negatif: absurt uzun baslik uretimi durdurmali
    let stopped = false;
    try { await GR.renderGrowth(b, { fmt: "hook-3x3", item: "cross", pol: "signatureDark", size: "feed", lang: "tr", copy: { ...orig["hook-3x3"].cross.tr, head: [grow("Nolan × DiCaprio.", 4), "Hangi film?"] } }); } catch (e: any) { stopped = /too long|outside canvas|leaves safe/.test(String(e.message)); }
    GR.COPY["hook-3x3"].cross.tr = orig["hook-3x3"].cross.tr;
    assert(stopped, "negatif kontrol: 4 kat uzun baslik uretimi durdurur (tasma korumasi canli)");
    // TR aksan: dar satir araligi / ust pay eksikligi yakalanir
    const fam = `${R.FONT_STACK},system-ui`;
    const bad = (style: string) => `<!doctype html><meta charset="utf-8"><body style="margin:0;font-family:${fam}"><div class="t" data-c style="position:absolute;left:10px;top:10px;font-size:60px;${style}">İŞĞÜÖÇ</div>`;
    const accentErr = async (style: string) => { try { await R.renderPage(b, bad(style), 600, 200, { name: "accent" }); return ""; } catch (e: any) { return String(e.message); } };
    assert(/line-height below 1\.16/.test(await accentErr("line-height:1.1;padding-top:0.16em;padding-bottom:0.04em")), "negatif kontrol: TR metinde line-height < 1.16 yakalanir");
    assert(/top safe margin/.test(await accentErr("line-height:1.16;padding-top:0;padding-bottom:0.04em")), "negatif kontrol: TR metinde ust guvenli bosluk yoksa yakalanir");
    assert(/bottom safe margin/.test(await accentErr("line-height:1.16;padding-top:0.16em;padding-bottom:0")), "negatif kontrol: cengel payi (alt bosluk) yoksa yakalanir");
    assert((await accentErr("line-height:1.16;padding-top:0.16em;padding-bottom:0.04em")) === "", "olumlu kontrol: kurallara uyan TR metin gecer");
    // ust uste binme korumasi
    const two = `<!doctype html><meta charset="utf-8"><body style="margin:0;font-family:${fam}"><div class="t" data-c style="position:absolute;left:10px;top:10px;font-size:40px;line-height:1.16">Merhaba</div><div class="t" data-c style="position:absolute;left:30px;top:30px;font-size:40px;line-height:1.16">Dunya</div>`;
    let ov = false;
    try { await R.renderPage(b, two, 600, 200, { overlap: true, name: "ov" }); } catch (e: any) { ov = /overlap/.test(String(e.message)); }
    assert(ov, "negatif kontrol: ust uste binen metin bloklari yakalanir");
    // dogrudan piksel kaniti: aksanli glifler (İ noktasi, cengel) tuval icinde ve kesilmeden cizilir
    const spec = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000;font-family:${fam}"><div class="t" data-c style="position:absolute;left:40px;top:0;font-size:100px;line-height:1.16;padding-top:0.16em;padding-bottom:0.04em;color:#fff;font-weight:700">İŞĞÜÖÇ</div>`;
    const buf = await R.renderPage(b, spec, 600, 220, { name: "spec" });
    const d = pngc.decodePng(buf);
    const rows = (y: number) => { for (let x = 0; x < d.w; x++) if (d.pixels[(y * d.w + x) * 4] > 100) return true; return false; };
    let first = -1, last = -1;
    for (let y = 0; y < d.h; y++) if (rows(y)) { if (first < 0) first = y; last = y; }
    assert(first >= 8 && last <= d.h - 8, `aksan mürekkebi kesilmeden cizilir (ilk satir ${first}px, son satir ${last}px, tuval ${d.h}px)`);
    }
  } finally {
    await b?.close();
  }

  // ---- Orkestrator ve dokuman ----
  const orch = read("scripts/build-brand-system.mjs");
  assert(/growth: "brand-growth\.mjs"/.test(orch) && /platforms: "brand-platforms\.mjs"/.test(orch), "orkestrator growth asamasini tek komuta baglar");
  assert(/hook-3x3/.test(read("docs/brand/BRAND_SYSTEM.md")) && /ritual-1v1/.test(read("docs/brand/BRAND_SYSTEM.md")), "BRAND_SYSTEM.md uc formati belgeler");
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
