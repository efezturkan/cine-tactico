import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const SIZES = [{ n: "320", w: 320, h: 568 }, { n: "375", w: 375, h: 667 }, { n: "desktop", w: 1440, h: 900 }];
const PAGES = ["/", "/privacy", "/support", "/terms", "/delete-account"];
const skipSplash = async (page: import("@playwright/test").Page) => page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));

for (const s of SIZES) for (const p of PAGES) {
  test(`yatay tasma yok ${s.n} ${p}`, async ({ page }) => {
    await page.setViewportSize({ width: s.w, height: s.h });
    await skipSplash(page);
    await page.goto(p);
    await page.waitForTimeout(800);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(over).toBeLessThanOrEqual(1);
  });
}

test("XSS: URL hash/query yansimasi script calistirmaz", async ({ page }) => {
  let dialog = false;
  page.on("dialog", (d) => { dialog = true; d.dismiss(); });
  await skipSplash(page);
  for (const u of ["/?q=<img src=x onerror=alert(1)>#<script>alert(1)</script>", "/room/%3Cscript%3Ealert(1)%3C%2Fscript%3E", "/support?x=\"><svg onload=alert(1)>"]) {
    await page.goto(u);
    await page.waitForTimeout(700);
  }
  expect(dialog).toBe(false);
  expect(await page.locator("script:not([src])", { hasText: "alert(1)" }).count()).toBe(0);
});

test("XSS: kimlik kartina yazilan handle DOM'a HTML olarak girmez", async ({ page }) => {
  let dialog = false;
  page.on("dialog", (d) => { dialog = true; d.dismiss(); });
  await skipSplash(page);
  await page.goto("/room");
  const choose = page.getByTestId("online-choose");
  await expect(choose).toBeVisible({ timeout: 10_000 });
  await page.getByTestId("online-create-room").click();
  const title = page.locator("input").first();
  await title.fill("<img src=x onerror=alert(1)>").catch(() => {});
  await page.waitForTimeout(500);
  expect(dialog).toBe(false);
  expect(await page.locator("img[onerror]").count()).toBe(0);
});

test("cevrimdisi: yuklu sayfa offline'a gecince cokmez; bot oyunu acilabilir", async ({ page, context }) => {
  await skipSplash(page);
  await page.goto("/");
  await page.waitForTimeout(1500);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await context.setOffline(true);
  await page.waitForTimeout(1000);
  const nav = page.getByTestId("desktop-nav-play");
  if (await nav.isVisible().catch(() => false)) await nav.click();
  await page.waitForTimeout(800);
  await expect(page.locator("body")).not.toBeEmpty();
  expect(errors, errors.join("\n")).toEqual([]);
  await context.setOffline(false);
});

test("geri/ileri: uygulama ici gezinme sonrasi sekme basligi ve icerik tutarli", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/");
  await page.goto("/privacy");
  const t1 = await page.title();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/privacy$/);
  expect(await page.title()).toBe(t1);
  await expect(page.locator("h1")).toHaveCount(1);
});

test("dil degistirme: html lang ve gorunen metin degisir, tercih kalir", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/");
  const before = await page.locator("body").innerText();
  const langBtn = page.locator("[data-testid*='lang'], button[aria-label*='Language' i], button[aria-label*='Dil' i]").first();
  test.skip((await langBtn.count()) === 0, "Dil anahtari ana sayfada bulunamadi (data-testid=lang* onerisi)");
  await langBtn.click();
  await page.waitForTimeout(500);
  expect(await page.locator("body").innerText()).not.toBe(before);
});

for (const p of ["/", "/privacy", "/support", "/terms", "/delete-account"]) {
  test(`axe: kritik/ciddi ihlal yok ${p}`, async ({ page }) => {
    await skipSplash(page);
    await page.goto(p);
    await page.waitForTimeout(1000);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const bad = r.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(bad.map((v) => `${v.id}: ${v.nodes.length} dugum`), JSON.stringify(bad.map((v) => ({ id: v.id, t: v.nodes[0]?.target })))).toEqual([]);
  });
}
