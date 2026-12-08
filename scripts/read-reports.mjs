// Şikâyet kuyruğunu okur (salt okunur). 24 saat sözü için günde bir bak.
// Kullanım:
//   vercel env pull .env.vercel --environment=production
//   set -a && . ./.env.vercel && set +a && node scripts/read-reports.mjs
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
if (!url || !token) {
  console.error("KV_REST_API_URL / KV_REST_API_TOKEN yok. Önce `vercel env pull .env.vercel --environment=production`.");
  process.exit(1);
}
const res = await fetch(url, {
  method: "POST",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify(["LRANGE", "reports", "0", "-1"]),
});
if (!res.ok) {
  console.error(`Redis yanıtı ${res.status}`);
  process.exit(1);
}
const { result } = await res.json();
const rows = (result ?? []).map((r) => JSON.parse(r)).sort((a, b) => b.t - a.t);
if (rows.length === 0) console.log("Bekleyen şikâyet yok.");
for (const r of rows) {
  console.log(`${new Date(r.t).toISOString()}  ${r.reason.padEnd(8)}  ${r.mode.padEnd(12)}  @${r.reportedName}  maç=${r.matchId}`);
}
