#!/usr/bin/env node
// Yayın sonrası kanıt: sayfalar, API işlevleri, bot politikası, başlıklar. Çıkış kodu 0 = hepsi geçti.
const site = (process.argv[2] || "https://crosscutgame.vercel.app").replace(/\/$/, "");
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
let fail = 0;
const check = async (name, fn) => {
  try { const r = await fn(); if (r !== true) throw new Error(String(r)); console.log("  ✓", name); }
  catch (e) { fail++; console.log("  ✗", name, "→", e.message); }
};
const get = (p, h = {}) => fetch(site + p, { headers: { "user-agent": UA, ...h }, redirect: "manual" });
for (const p of ["/", "/archive", "/stats", "/daily", "/privacy", "/support", "/robots.txt", "/sitemap.xml"])
  await check(`GET ${p} 200`, async () => (await get(p)).status === 200 || `status ${(await get(p)).status}`);
await check("/api/online fonksiyonu var (404 değil)", async () => { const s = (await get("/api/online?op=rooms-list")).status; return s !== 404 || "404: api/ yayına girmemiş"; });
await check("/api/identity fonksiyonu var (404 değil)", async () => { const s = (await get("/api/identity?op=me")).status; return s !== 404 || "404: api/ yayına girmemiş"; });
await check("bot UA /api'de 403", async () => (await get("/api/online?op=rooms-list", { "user-agent": "curl/8.0" })).status === 403 || "bot engeli yok");
await check("güvenlik başlıkları", async () => { const h = (await get("/")).headers; return (h.get("strict-transport-security") && h.get("x-frame-options") === "DENY" && h.get("content-security-policy")) ? true : "başlık eksik"; });
const sm = await (await get("/sitemap.xml")).text();
await check("sitemap bugünkü günlük sayfayı içeriyor", async () => {
  const launch = Date.UTC(2026, 10, 5); const n = Math.floor((Date.now() - launch) / 864e5) + 1;
  return sm.includes(`/daily/${n}<`) || `/daily/${n} yok (yeniden derleme gerekli)`;
});
console.log(fail ? `\n${fail} kontrol BAŞARISIZ` : "\nTüm kontroller geçti");
process.exit(fail ? 1 : 0);
