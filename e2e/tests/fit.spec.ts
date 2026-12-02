import { test, expect } from "@playwright/test";
import { VIEWPORTS, PAGES } from "./viewports";

// Her sayfa her boyutta: belge taşması yok (kaydırma çubuğu yok) ve yatay taşma yok.
// Hukuk/destek sayfaları metin sayfasıdır: dikey kaydırma serbest, yatay taşma yasak.
const TEXT_PAGES = new Set(["/privacy", "/support"]);

for (const vp of VIEWPORTS) {
  for (const route of PAGES) {
    test(`fit ${vp.name} ${route}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.addInitScript(() => { try { sessionStorage.setItem("crosscut_splash_seen", "1"); } catch {} });
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(400);
      const m = await page.evaluate(() => {
        const d = document.documentElement;
        return { dy: d.scrollHeight - innerHeight, dx: d.scrollWidth - innerWidth };
      });
      expect(m.dx, "yatay taşma").toBeLessThanOrEqual(1);
      if (!TEXT_PAGES.has(route)) expect(m.dy, "dikey taşma").toBeLessThanOrEqual(1);
    });
  }
}
