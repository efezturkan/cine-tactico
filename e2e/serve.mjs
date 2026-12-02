// Statik out/ sunucusu (Vercel'in temiz URL davranışını taklit eder: /archive -> archive.html)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const ROOT = path.resolve(process.argv[2] || "../out");
const PORT = Number(process.argv[3] || 3114);
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg" };
let api = null;
async function loadApi() { if (!api) api = await import(path.resolve(ROOT, "../api/online.mjs") + "?t=" + Date.now()); return api; }
http.createServer(async (req, res) => {
  if (req.url.startsWith("/api/online")) {
    try {
      const mod = await loadApi();
      const chunks = []; for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const r = new Request("http://localhost" + req.url, { method: req.method, headers: req.headers, body: req.method === "POST" ? body : undefined });
      const out = await (req.method === "POST" ? mod.POST : mod.GET)(r);
      res.writeHead(out.status, Object.fromEntries(out.headers));
      return res.end(Buffer.from(await out.arrayBuffer()));
    } catch (e) { res.writeHead(500); return res.end(String(e)); }
  }
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (/^\/room\/[A-Za-z0-9]{6}$/.test(p)) p = "/room"; // vercel.json: /room/:code -> /room
  const cands = [p, p + ".html", path.join(p, "index.html")];
  for (const c of cands) {
    const f = path.join(ROOT, c);
    if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile()) {
      res.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" });
      return fs.createReadStream(f).pipe(res);
    }
  }
  res.writeHead(404); res.end("404");
}).listen(PORT, () => console.log("serving", ROOT, PORT));
