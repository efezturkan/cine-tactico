#!/usr/bin/env node
/**
 * Web derlemesi sonrası: out/ içindeki gerçek sayfalardan sitemap.xml üretir.
 * Gelecek günlük sayfaları (henüz yayımlanmamış numaralar) sitemap'e girmez.
 * Yalnızca `npm run build:web` çalıştırır; iOS derlemesi bu dosyayı kullanmaz.
 */
import fs from "node:fs";
import path from "node:path";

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
  const m = u.match(/^\/daily\/(\d+)$/);
  return !m || Number(m[1]) <= edition;
}).sort();

const prio = (u) => (u === "/" ? "1.0" : /^\/daily\/\d+$/.test(u) ? "0.4" : "0.7");
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  keep.map((u) => `  <url><loc>${SITE}${u === "/" ? "/" : u}</loc><lastmod>${lastmod}</lastmod><priority>${prio(u)}</priority></url>`).join("\n") +
  `\n</urlset>\n`;
fs.writeFileSync(path.join(OUT, "sitemap.xml"), xml);
console.log(`sitemap.xml: ${keep.length} URL (günlük sayfalar #1..#${edition})`);
