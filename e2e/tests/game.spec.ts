import { test, expect, Page } from "@playwright/test";
import { VIEWPORTS } from "./viewports";

async function dismissHowTo(page: Page) {
  const got = page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
}

// Günlük kadraj: giriş yok, tahta ekrana sığar, kaydırma yok, tüm tahta görünür alanda.
for (const vp of VIEWPORTS) {
  test(`oyun ekranı sığar ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript(() => { try { sessionStorage.setItem("crosscut_splash_seen", "1"); } catch {} });
    await page.goto("/daily/3");
    await page.waitForLoadState("networkidle");
    await dismissHowTo(page);
    // Giriş sayacı (klaket) bitince arena görünür
    const root = page.locator(".game-root");
    await expect(root).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(5000);
    await dismissHowTo(page);
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const d = document.documentElement;
      const cells = [...document.querySelectorAll('.game-root button[aria-label*=" × "]')].map((e) => e.getBoundingClientRect());
      const bottom = Math.max(0, ...cells.map((r) => r.bottom));
      const top = Math.min(1e9, ...cells.map((r) => r.top));
      return { dy: d.scrollHeight - innerHeight, dx: d.scrollWidth - innerWidth, bottom, top, h: innerHeight, n: cells.length };
    });
    expect(m.n).toBeGreaterThanOrEqual(9);
    expect(m.dx).toBeLessThanOrEqual(1);
    expect(m.dy).toBeLessThanOrEqual(1);
    expect(m.top).toBeGreaterThanOrEqual(0);
    expect(m.bottom).toBeLessThanOrEqual(m.h + 1);
  });
}
