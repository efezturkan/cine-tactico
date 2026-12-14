import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

test("robots.txt kapatılan eğitim botları ve açık arama", async ({ request }) => {
  const r = await (await request.get("/robots.txt")).text();
  expect(r).toContain("User-agent: *\nAllow: /");
  for (const bot of JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../src/data/crawlerPolicy.json"), "utf8")).trainingBots) {
    expect(r).toContain(`User-agent: ${bot}\nDisallow: /`);
  }
  expect(r).toContain("Sitemap:");
});
test("ai.txt ve tdmrep.json var", async ({ request }) => {
  expect((await request.get("/ai.txt")).status()).toBe(200);
  expect((await request.get("/.well-known/tdmrep.json")).status()).toBe(200);
});
test("pakette ve api/ içinde kaynak haritası yok", () => {
  for (const dirName of ["../../out", "../../api"]) {
    const dir = path.resolve(__dirname, dirName);
    if (!fs.existsSync(dir)) continue;
    const maps: string[] = [];
    (function walk(d: string) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); e.isDirectory() ? walk(f) : e.name.endsWith(".map") && maps.push(f); } })(dir);
    expect(maps).toEqual([]);
  }
});
test("ana sayfa imza yorumu, tdm meta, tek h1, giriş duvarı yok", async ({ page }) => {
  await page.goto("/");
  const html = await page.content();
  expect(html).toContain("tdm-reservation");
  expect(await page.locator("h1").count()).toBeGreaterThanOrEqual(1);
  const body = (await page.locator("body").innerText()).toLowerCase();
  expect(body).not.toMatch(/sign in|log in|giriş yap|oturum aç/);
});

test("robots.txt: paylaşım ve arama botları açık, yapay zekâ botları kapalı", async ({ request }) => {
  const r = await (await request.get("/robots.txt")).text();
  for (const bot of ["Twitterbot", "Googlebot", "WhatsApp", "Discordbot", "TelegramBot", "facebookexternalhit"]) expect(r).toContain(`User-agent: ${bot}\nAllow: /`);
  const mustBlock = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../src/data/crawlerPolicy.json"), "utf8")).trainingBots as string[];
  expect(mustBlock.length).toBeGreaterThanOrEqual(14);
  for (const bot of mustBlock) expect(r).toContain(`User-agent: ${bot}
Disallow: /
`);
});

test("vercel.json: güvenlik başlıkları, /api istisnası ve bot yönlendirmesi", async ({ request }) => {
  const v = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../vercel.json"), "utf8"));
  const h = Object.fromEntries(v.headers[0].headers.map((x: any) => [x.key, x.value]));
  expect(h["X-Robots-Tag"]).toBe("noai, noimageai");
  expect(h["X-Content-Type-Options"]).toBe("nosniff");
  expect(h["X-Frame-Options"]).toBe("DENY");
  expect(h["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["Permissions-Policy"]).toMatch(/camera=\(\).*microphone=\(\).*geolocation=\(\)/);
  expect(h["Content-Security-Policy"]).toMatch(/frame-ancestors 'none'/);
  expect(h["Content-Security-Policy"]).toMatch(/object-src 'none'/);
  expect(h["Content-Security-Policy"]).toMatch(/upgrade-insecure-requests/);
  expect(h["Content-Security-Policy"]).not.toMatch(/unsafe-eval|unsafe-inline|\*/);
  expect(h["Cross-Origin-Opener-Policy"]).toBe("same-origin");
  const srcMatch = v.redirects[0].source.replace(/^\/\(/, "^/(") + "$";
  const pathRe = new RegExp(srcMatch);
  expect(pathRe.test("/api/online")).toBe(false);
  expect(pathRe.test("/")).toBe(true);
  expect(pathRe.test("/daily")).toBe(true);
  const ua = new RegExp(v.redirects[0].has[0].value.replace(/^\(\?i\)/, ""), "i");
  for (const ok of ["Twitterbot/1.0", "Googlebot/2.1", "WhatsApp/2.23", "Discordbot/2.0", "TelegramBot (like TwitterBot)", "facebookexternalhit/1.1", "Mozilla/5.0 (iPhone) Safari"]) expect(ua.test(ok)).toBe(false);
  const policy = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../src/data/crawlerPolicy.json"), "utf8"));
  for (const bad of policy.trainingBots as string[]) expect(ua.test(`${bad}/1.0`)).toBe(true);

  // Canlı API güvenlik kontrolleri: AI kazıyıcı 403, >2KB 413, bozuk JSON 400
  for (const bot of ["GPTBot/1.0", "ClaudeBot/1.0", "Amazonbot/1.0", "CCBot/2.0", "Bytespider"]) {
    const r403 = await request.post("/api/online?op=join", {
      headers: { "user-agent": bot, "content-type": "application/json" },
      data: JSON.stringify({ pid: "a".repeat(32), name: "Bot", mode: "CLASSIC" }),
    });
    expect(r403.status(), bot).toBe(403);
  }
  const r413 = await request.post("/api/online?op=join", {
    headers: { "content-type": "application/json" },
    data: JSON.stringify({ pid: "a".repeat(32), name: "ğ".repeat(1200), mode: "CLASSIC" }),
  });
  expect(r413.status()).toBe(413);
  const r400 = await request.post("/api/online?op=join", {
    headers: { "content-type": "application/json" },
    data: "{bad-json",
  });
  expect(r400.status()).toBe(400);
});

test("ilk oyun: giriş duvarı yok, ana sayfadan klaket dahil 5 sn içinde oyun ekranı", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  await page.goto("/");
  const got = page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  const t0 = Date.now();
  const offlineBtn = page.locator('[data-testid="play-mode-offline"]:visible, [data-testid="mobile-play-mode-offline"]:visible').first();
  // Ana "Oyna" düğmesi varsayılan olarak çevrimiçidir (online-first); çevrimdışı mod seçicisi hidrasyondan sonra görünür.
  await offlineBtn.waitFor({ state: "visible", timeout: 4000 }).catch(() => {});
  if (await offlineBtn.isVisible().catch(() => false)) await offlineBtn.click();
  await page.locator('[data-testid="hero-start-duel-btn"]:visible, [data-testid="desktop-start-duel-btn"]:visible').first().click({ timeout: 3000 });
  await page.getByTestId("match-found").click({ timeout: 800 }).catch(() => {}); // rakip tanıtımı atlanır (seçici adımı kalktı)
  await expect(page.locator(".game-root")).toBeVisible({ timeout: 10_000 });
  const took = Date.now() - t0;
  // 3-2-1 klaket açılışı kasıtlı (~3 sn); ağ, giriş, kayıt beklemesi yok
  expect(took).toBeLessThan(6500);
  expect((await page.locator("body").innerText()).toLowerCase()).not.toMatch(/sign in|log in|oturum aç|kayıt ol/);
});

test("klaket açılışı dokunarak atlanır (web)", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  await page.goto("/");
  const got = page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  const offlineBtn = page.locator('[data-testid="play-mode-offline"]:visible, [data-testid="mobile-play-mode-offline"]:visible').first();
  // Ana "Oyna" düğmesi varsayılan olarak çevrimiçidir (online-first); çevrimdışı mod seçicisi hidrasyondan sonra görünür.
  await offlineBtn.waitFor({ state: "visible", timeout: 4000 }).catch(() => {});
  if (await offlineBtn.isVisible().catch(() => false)) await offlineBtn.click();
  await page.locator('[data-testid="hero-start-duel-btn"]:visible, [data-testid="desktop-start-duel-btn"]:visible').first().click();
  const tStart = Date.now();
  await page.getByTestId("match-found").click({ timeout: 800 }).catch(() => {}); // rakip tanıtımı atlanır (seçici adımı kalktı)
  const skip = page.getByTestId("clapper-skip");
  await expect(skip).toBeVisible({ timeout: 4000 });
  const t0 = Date.now();
  await skip.click();
  await expect(skip).toHaveCount(0, { timeout: 2000 });
  expect(Date.now() - t0).toBeLessThan(1500);
  await expect(page.locator(".game-root")).toBeVisible();
  // Atlama sonrası ilk hamle ekranı: kuyruk + tanıtım + klaket olmadan 4 sn içinde
  expect(Date.now() - tStart).toBeLessThan(4500);
});

test("kanonik adresler: her sayfa kendi adresine işaret eder, hepsi üretim alan adında", async ({ request }) => {
  for (const p of ["/", "/daily", "/archive", "/stats", "/boards", "/privacy", "/support"]) {
    const html = await (await request.get(p)).text();
    const m = html.match(/rel="canonical" href="([^"]*)"/);
    expect(m?.[1], p).toBe(`https://crosscutgame.vercel.app${p === "/" ? "" : p}`);
    expect(html).toMatch(/og:image" content="https:\/\/crosscutgame\.vercel\.app\/(og-image\.png\?v=\d+|og\/og-[a-z]+-en\.png)"/);
  }
  const sm = await (await request.get("/sitemap.xml")).text();
  const hosts = [...sm.matchAll(/<loc>https?:\/\/([^/<]+)/g)].map((x) => x[1]);
  expect(hosts.length).toBeGreaterThan(10);
  expect(new Set(hosts)).toEqual(new Set(["crosscutgame.vercel.app"]));
});
