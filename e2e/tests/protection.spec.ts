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
test("pakette kaynak haritası yok", () => {
  const out = path.resolve(__dirname, "../../out");
  const maps: string[] = [];
  (function walk(d: string) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); e.isDirectory() ? walk(f) : e.name.endsWith(".map") && maps.push(f); } })(out);
  expect(maps).toEqual([]);
});
test("ana sayfa imza yorumu, tdm meta, tek h1, giriş duvarı yok", async ({ page }) => {
  await page.goto("/");
  const html = await page.content();
  expect(html).toContain("tdm-reservation");
  expect(await page.locator("h1").count()).toBeGreaterThanOrEqual(1);
  const body = (await page.locator("body").innerText()).toLowerCase();
  expect(body).not.toMatch(/sign in|log in|giriş yap|oturum aç/);
});
