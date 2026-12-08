#!/usr/bin/env node
/**
 * Web derlemesi sonrası: out/ içindeki gerçek sayfalardan sitemap.xml üretir.
 * Gelecek günlük sayfaları (henüz yayımlanmamış numaralar) sitemap'e girmez.
 * Yalnızca `npm run build:web` çalıştırır; iOS derlemesi bu dosyayı kullanmaz.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const OUT = path.join(process.cwd(), "out");
const SITE = "https://crosscutgame.vercel.app";
const LAUNCH = Date.UTC(2026, 10, 5);
const now = new Date();
const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
const edition = Math.max(1, Math.floor((today - LAUNCH) / 86_400_000) + 1);
const lastmod = now.toISOString().slice(0, 10);

const SKIP = new Set(["404", "_not-found"]);
const urls = [];
(function walk(dir, rel) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith("_") || e.name === "avatars") continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, rel + "/" + e.name);
    else if (e.name === "index.html") urls.push(rel || "/");
    else if (e.name.endsWith(".html") && !SKIP.has(e.name.slice(0, -5))) urls.push(rel + "/" + e.name.slice(0, -5));
  }
})(OUT, "");

const keep = [...new Set(urls)].filter((u) => {
  if (u === "/room") return false; // özel oda sayfası dizine girmez
  const m = u.match(/^\/daily\/(\d+)$/);
  return !m || Number(m[1]) <= edition;
}).sort();

const prio = (u) => (u === "/" ? "1.0" : /^\/daily\/\d+$/.test(u) ? "0.4" : "0.7");
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  keep.map((u) => `  <url><loc>${SITE}${u === "/" ? "/" : u}</loc><lastmod>${lastmod}</lastmod><priority>${prio(u)}</priority></url>`).join("\n") +
  `\n</urlset>\n`;
fs.writeFileSync(path.join(OUT, "sitemap.xml"), xml);
console.log(`sitemap.xml: ${keep.length} URL (günlük sayfalar #1..#${edition})`);

// ── Sertleştirme (yalnızca web): kaynak haritası yok, yapay zekâ eğitim tarayıcılarına kapı, iz bırakan imza ──
const maps = [];
(function findMaps(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) findMaps(full);
    else if (e.name.endsWith(".map")) maps.push(full);
  }
})(OUT);
if (maps.length) {
  console.error(`HATA: out/ içinde kaynak haritası var (${maps.length}). Yayın durduruldu.`);
  process.exit(1);
}

// Eğitim amaçlı tarayıcılar kapalı; Googlebot, Bingbot ve arama/atıf ajanları genel sayfaları ve llms.txt'yi okuyabilir, özel odalar ve API kapalıdır.
const POLICY = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src/data/crawlerPolicy.json"), "utf8"));
const TRAINING_BOTS = POLICY.trainingBots;
const OPEN_BOTS = [...(POLICY.allowedBots || []), ...(POLICY.searchAiBots || [])];
// Kendi grubu olan bot "*" kuralını okumaz; bu yüzden /api/, /room ve /r/ kapalılığı burada da yazılır.
const ALLOWED = OPEN_BOTS.map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /api/\nDisallow: /room\nDisallow: /r/\n`).join("\n");
const robots = `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /room\nDisallow: /r/\n\n` + ALLOWED + "\n" + TRAINING_BOTS.map((b) => `User-agent: ${b}\nDisallow: /\n`).join("\n") + `\nSitemap: ${SITE}/sitemap.xml\n`;
fs.writeFileSync(path.join(OUT, "robots.txt"), robots);

const CANARY = "crosscut-xover-9f3c";
fs.writeFileSync(path.join(OUT, "ai.txt"),
  `# Crosscut: AI use policy\nTraining: disallowed\nText and data mining: reserved (TDM-Reservation: 1)\nSearch and answer engines: citation with link allowed\nContact: ${SITE}/support\nProvenance: ${CANARY}\n`);
fs.writeFileSync(path.join(OUT, "llms.txt"),
  `# Crosscut\n\n> Crosscut is a free tactical 3x3 movie trivia duel for Web and iOS where each square is the intersection of two cinema clues and every turn has a 12-second shot clock.\n\nNo login required to play. Play ranked 1v1 online duels, instant private or public rooms via shareable invite links, the shared Daily Reel puzzle (one board per UTC day), or offline bot duels. Free forever with zero ads and zero pay-to-win. Optional online play uses an anonymous guest identity with optional email OTP or Apple sign-in; solo and Daily Reel modes keep data on your device. Available in English and Turkish.\n\n- [Home](${SITE}/)\n- [Daily Reel](${SITE}/daily)\n- [Archive](${SITE}/archive)\n- [Stats](${SITE}/stats)\n- [Privacy](${SITE}/privacy)\n- [Terms](${SITE}/terms)\n- [Delete account](${SITE}/delete-account)\n- [Support](${SITE}/support)\n- [AI Policy](${SITE}/ai.txt)\n`);
fs.mkdirSync(path.join(OUT, ".well-known"), { recursive: true });
fs.writeFileSync(path.join(OUT, ".well-known", "tdmrep.json"), JSON.stringify([{ location: "/", "tdm-reservation": 1, "tdm-policy": `${SITE}/ai.txt` }], null, 2) + "\n");

const hdr = path.join(OUT, "_headers");
if (fs.existsSync(hdr)) {
  let h = fs.readFileSync(hdr, "utf8");
  if (!h.includes("TDM-Reservation")) h = h.replace("/*\n", "/*\n  X-Robots-Tag: noai, noimageai\n  TDM-Reservation: 1\n");
  fs.writeFileSync(hdr, h);
}

// Her sayfaya görünmez imza yorumu (kullanıcıya görünmez, kopyayı kanıtlar; içerik gizleme değildir).
let stamped = 0;
(function stamp(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) stamp(full);
    else if (e.name.endsWith(".html")) {
      const html = fs.readFileSync(full, "utf8");
      if (!html.includes(CANARY)) {
        fs.writeFileSync(full, `${html}\n<!-- Crosscut original work, 2026. Reuse of text, portraits or icon needs permission. Provenance ${CANARY}. -->`);
        stamped++;
      }
    }
  }
})(OUT);
console.log(`sertleştirme: .map yok, robots.txt (${TRAINING_BOTS.length} eğitim botu kapalı), ai.txt, tdmrep.json, ${stamped} sayfa imzalandı`);

// ── CSP: satır içi betikler için sayfa başına SHA-256 özeti ('unsafe-inline' yok). Başlık yalnızca sayfadan bağımsız yönergeleri taşır. ──
// Meta CSP, birden çok CSP'nin kesişimi kuralıyla başlıktaki CSP ile birlikte uygulanır; bu yüzden başlıkta script-src/default-src YOKTUR.
const INLINE_SCRIPT = /<script(?![^>]*\bsrc\s*=)([^>]*)>([\s\S]*?)<\/script>/gi;
const inlineHashes = (html) => {
  const set = new Set();
  for (const m of html.matchAll(INLINE_SCRIPT)) {
    const attrs = m[1] || "";
    const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1]?.toLowerCase();
    if (type && type !== "text/javascript" && type !== "module") continue; // ld+json / json veri bloğu çalıştırılmaz
    set.add(`'sha256-${crypto.createHash("sha256").update(m[2], "utf8").digest("base64")}'`);
  }
  return [...set];
};
let cspPages = 0, cspHashes = 0;
(function injectCsp(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) injectCsp(full);
    else if (e.name.endsWith(".html")) {
      let html = fs.readFileSync(full, "utf8");
      if (html.includes('http-equiv="Content-Security-Policy"')) continue;
      const hashes = inlineHashes(html);
      const policy = [
        "default-src 'self'",
        `script-src 'self'${hashes.length ? " " + hashes.join(" ") : ""}`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "frame-src 'none'",
        "manifest-src 'self'",
        "worker-src 'self'",
        "object-src 'none'",
      ].join("; ");
      const withMeta = html.replace(/<head[^>]*>/i, (h) => `${h}<meta http-equiv="Content-Security-Policy" content="${policy}">`);
      if (withMeta === html) { console.error(`HATA: <head> yok, CSP eklenemedi: ${full}`); process.exit(1); }
      fs.writeFileSync(full, withMeta);
      cspPages++; cspHashes += hashes.length;
    }
  }
})(OUT);
// Doğrulama: her satır içi betiğin özeti kendi sayfasının meta CSP'sinde olmalı; aksi halde sayfa tarayıcıda çalışmaz.
(function verifyCsp(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) verifyCsp(full);
    else if (e.name.endsWith(".html")) {
      const html = fs.readFileSync(full, "utf8");
      const meta = /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html)?.[1] ?? "";
      if (/unsafe-inline[^;]*;?/.test(/script-src[^;]*/.exec(meta)?.[0] ?? "")) { console.error(`HATA: script-src unsafe-inline içeriyor: ${full}`); process.exit(1); }
      for (const h of inlineHashes(html)) if (!meta.includes(h)) { console.error(`HATA: CSP özeti eksik (${h.slice(0, 22)}…): ${full}`); process.exit(1); }
    }
  }
})(OUT);
console.log(`CSP: ${cspPages} sayfaya meta CSP, ${cspHashes} satır içi betik özeti, unsafe-inline yok`);
