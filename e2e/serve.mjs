// Statik out/ sunucusu (Vercel'in temiz URL, rewrite ve header davranışını taklit eder)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

// Yerel test: çevrimiçi ve kimlik API'leri aynı oturum sırrını kullansın (üretimde Vercel ortam değişkeni verir).
// DATABASE_URL/REDIS_URL verilmediği için bellek içi depo kullanılır; gerçek veriye dokunulmaz.
// e2e yüzlerce maç açar; üretimdeki günlük kotalar (birim testlerde ayrıca sınanır) burada yükseltilir.
process.env.ONLINE_DAILY_MATCH_CAP ??= "100000";
process.env.ONLINE_DAILY_PER_PLAYER_CAP ??= "100000";
process.env.SESSION_SECRET ??= "e2e-local-session-secret-0123456789abcdef";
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

const apiCache = new Map();
async function loadApi(name) {
  if (!apiCache.has(name)) {
    apiCache.set(name, await import(path.resolve(ROOT, `../api/${name}.mjs`) + "?t=" + Date.now()));
  }
  return apiCache.get(name);
}

http.createServer(async (req, res) => {
  const urlStr = req.url || "/";
  if (urlStr.startsWith("/api/online") || urlStr.startsWith("/api/identity")) {
    try {
      const apiName = urlStr.startsWith("/api/identity") ? "identity" : "online";
      const mod = await loadApi(apiName);
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const r = new Request(`http://localhost:${PORT}${urlStr}`, {
        method: req.method,
        headers: req.headers,
        body: req.method === "POST" ? body : undefined,
      });
      const out = await (req.method === "POST" ? mod.POST : mod.GET)(r);
      const headers = { ...GLOBAL_HEADERS, ...Object.fromEntries(out.headers) };
      const setCookies = typeof out.headers.getSetCookie === "function" ? out.headers.getSetCookie() : [];
      if (setCookies.length > 0) headers["set-cookie"] = setCookies;
      res.writeHead(out.status, headers);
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
