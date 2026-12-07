import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve(process.env.OUT_DIR || path.join(__dirname, "../../out"));
const ROUTES = ["/", "/boards", "/daily", "/archive", "/stats", "/profile", "/privacy", "/terms", "/support", "/delete-account", "/room", "/classic", "/reverse", "/concept"];

test.describe("cerez / depolama (onay oncesi)", () => {
  for (const r of ROUTES) {
    test(`ilk yuklemede cerez yok, kimlik saklanmaz: ${r}`, async ({ browser }) => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      const apiCalls: string[] = [];
      page.on("request", (q) => { if (q.url().includes("/api/")) apiCalls.push(`${q.method()} ${new URL(q.url()).search}`); });
      await page.goto(r);
      await page.waitForTimeout(1500);
      expect(await ctx.cookies(), "Set-Cookie ilk ziyarette olmamali").toEqual([]);
      expect(await page.evaluate(() => document.cookie)).toBe("");
      // GET op=me misafir olusturmaz: POST/session cagrisi yok
      expect(apiCalls.filter((c) => c.startsWith("POST"))).toEqual([]);
      await ctx.close();
    });
  }
});

test.describe("yasal sayfalar", () => {
  for (const [r, re] of [["/privacy", /gizlilik|privacy/i], ["/terms", /şartlar|terms|kullanım/i], ["/support", /destek|support/i], ["/delete-account", /sil|delete/i]] as const) {
    test(`${r} 200, tek h1, icerik dolu, iletisim/silme yolu`, async ({ page }) => {
      const res = await page.goto(r);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.locator("h1").innerText()).toMatch(re);
      expect((await page.locator("main, body").first().innerText()).length).toBeGreaterThan(400);
    });
  }
  test("gizlilik sayfasi hesap silme sayfasina baglanir", async ({ page }) => {
    await page.goto("/privacy");
    expect(await page.locator("a[href*='delete-account']").count()).toBeGreaterThan(0);
  });
});

test.describe("guvenlik basliklari", () => {
  const required: Record<string, RegExp> = {
    "content-security-policy": /frame-ancestors 'none'.*object-src 'none'/,
    "x-frame-options": /^DENY$/i,
    "x-content-type-options": /^nosniff$/i,
    "strict-transport-security": /max-age=\d{7,}/,
    "referrer-policy": /strict-origin/,
    "permissions-policy": /camera=\(\)/,
  };
  const htmlRoutes = fs.readdirSync(OUT).filter((f) => f.endsWith(".html") && f !== "404.html").map((f) => (f === "index.html" ? "/" : "/" + f.replace(/\.html$/, "")));
  test("out/ icindeki her HTML rota icin zorunlu basliklar", async ({ request }) => {
    expect(htmlRoutes.length).toBeGreaterThan(8);
    for (const r of [...htmlRoutes, "/room/ABC234", "/daily/1"]) {
      const res = await request.get(r);
      expect(res.status(), r).toBe(200);
      for (const [k, re] of Object.entries(required)) expect(res.headers()[k], `${r} ${k}`).toMatch(re);
    }
  });
  test("API yanitlarinda da guvenlik basliklari var", async ({ request }) => {
    const res = await request.get("/api/identity?op=me");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  });
});
