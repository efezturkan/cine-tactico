// Statik out/ sunucusu (Vercel'in temiz URL, rewrite ve header davranışını taklit eder)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.argv[2] || "../out");
const PORT = Number(process.argv[3] || 3114);
const VERCEL = JSON.parse(fs.readFileSync(path.resolve(ROOT, "../vercel.json"), "utf8"));
const GLOBAL_HEADERS = Object.fromEntries((VERCEL.headers?.[0]?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]));

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
};

let api = null;
async function loadApi() {
  if (!api) api = await import(path.resolve(ROOT, "../api/online.mjs") + "?t=" + Date.now());
  return api;
}

http.createServer(async (req, res) => {
  const urlStr = req.url || "/";
  if (urlStr.startsWith("/api/online")) {
    try {
      const mod = await loadApi();
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const r = new Request(`http://localhost:${PORT}${urlStr}`, {
        method: req.method,
        headers: req.headers,
        body: req.method === "POST" ? body : undefined,
      });
      const out = await (req.method === "POST" ? mod.POST : mod.GET)(r);
      res.writeHead(out.status, { ...GLOBAL_HEADERS, ...Object.fromEntries(out.headers) });
      return res.end(Buffer.from(await out.arrayBuffer()));
    } catch (e) {
      res.writeHead(500);
      return res.end(String(e));
    }
  }

  let p = decodeURIComponent(new URL(urlStr, `http://localhost:${PORT}`).pathname);
  const origPath = p;
  if (/^\/room(\/.*)?$/.test(p)) p = "/room"; // vercel.json: /room/:code -> /room
  const tryFile = (rel) => {
    for (const c of [rel, rel + ".html", path.join(rel, "index.html")]) {
      const f = path.join(ROOT, c);
      if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile()) return f;
    }
    return null;
  };
  let found = tryFile(p);
  if (!found && /^\/daily\/\d+$/.test(origPath)) {
    found = tryFile("/daily"); // vercel.json: /daily/:edition -> /daily
  }
  if (found) {
    const extra = {};
    if (origPath === "/room" || origPath.startsWith("/room/")) {
      extra["x-robots-tag"] = "noindex, nofollow, noai, noimageai";
    }
    res.writeHead(200, { ...GLOBAL_HEADERS, ...extra, "content-type": MIME[path.extname(found)] || "application/octet-stream" });
    return fs.createReadStream(found).pipe(res);
  }
  res.writeHead(404);
  res.end("404");
}).listen(PORT, () => console.log("serving", ROOT, PORT));
