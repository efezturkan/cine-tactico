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
const getJson = async (p, h = {}) => {
  const res = await get(p, h);
  let body = null;
  try { body = await res.json(); } catch {}
  return { status: res.status, body };
};
for (const p of ["/", "/archive", "/stats", "/daily", "/privacy", "/support", "/terms", "/delete-account", "/v1/bootstrap", "/robots.txt", "/sitemap.xml"])
  await check(`GET ${p} 200`, async () => (await get(p)).status === 200 || `status ${(await get(p)).status}`);
await check("GET / Smart App Banner ve App Store linki içeriyor", async () => {
  const html = await (await get("/")).text();
  const expectedUrl = process.env.NEXT_PUBLIC_APP_STORE_URL?.trim() || "apps.apple.com/app/id6840294898";
  return (html.includes("apple-itunes-app") && html.includes(expectedUrl)) || "Smart App Banner veya App Store linki eksik";
});
await check("/api/online?op=ping 200 ok:true", async () => {
  const { status, body } = await getJson("/api/online?op=ping");
  return (status === 200 && body?.ok === true) || `status ${status} body=${JSON.stringify(body)}`;
});
await check("/api/online?op=rooms-list 200 rooms[]", async () => {
  const { status, body } = await getJson("/api/online?op=rooms-list");
  return (status === 200 && Array.isArray(body?.rooms)) || `status ${status} body=${JSON.stringify(body)}`;
});
await check("/api/identity?op=me 200 authenticated:false", async () => {
  const { status, body } = await getJson("/api/identity?op=me");
  return (status === 200 && body?.authenticated === false) || `status ${status} body=${JSON.stringify(body)}`;
});
await check("/api/identity?op=handle-check&handle=Picture 200 (Neon canlı + pic fix)", async () => {
  const { status, body } = await getJson("/api/identity?op=handle-check&handle=Picture");
  return (status === 200 && typeof body?.available === "boolean" && body?.code !== "profanity") || `status ${status} body=${JSON.stringify(body)}`;
});
await check("bot UA /api'de 403", async () => (await get("/api/online?op=rooms-list", { "user-agent": "curl/8.0" })).status === 403 || "bot engeli yok");
await check("güvenlik başlıkları", async () => { const h = (await get("/")).headers; return (h.get("strict-transport-security") && h.get("x-frame-options") === "DENY" && h.get("content-security-policy")) ? true : "başlık eksik"; });
const sm = await (await get("/sitemap.xml")).text();
await check("sitemap bugünkü günlük sayfayı içeriyor", async () => {
  const launch = Date.UTC(2026, 10, 5); const n = Math.floor((Date.now() - launch) / 864e5) + 1;
  return sm.includes(`/daily/${n}<`) || `/daily/${n} yok (yeniden derleme gerekli)`;
});
console.log(fail ? `\n${fail} kontrol BAŞARISIZ` : "\nTüm kontroller geçti");
process.exit(fail ? 1 : 0);
