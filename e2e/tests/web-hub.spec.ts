import { test, expect } from "@playwright/test";

const TARGET_VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "mobile", width: 390, height: 844 },
] as const;

const ROUTES = ["/", "/classic", "/reverse", "/daily", "/archive", "/stats"] as const;

for (const vp of TARGET_VIEWPORTS) {
  for (const route of ROUTES) {
    test(`web shell clean ${vp.name} ${route}`, async ({ page }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => pageErrors.push(String(err)));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.addInitScript(() => {
        try {
          sessionStorage.setItem("crosscut_splash_seen", "1");
          localStorage.setItem("crosscut_rehber_v1", "görüldü");
        } catch {}
      });

      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(350);

      const audit = await page.evaluate(() => {
        const dx = document.documentElement.scrollWidth - window.innerWidth;
        const brokenImgs = [...document.querySelectorAll("img")].filter(
          (img) => !img.complete || img.naturalWidth === 0
        ).length;
        const text = document.body.innerText;
        return { dx, brokenImgs, text };
      });

      expect(audit.dx, "horizontal overflow").toBeLessThanOrEqual(1);
      expect(audit.brokenImgs, "broken images").toBe(0);
      expect(consoleErrors, "console errors").toEqual([]);
      expect(pageErrors, "page errors").toEqual([]);
      expect(audit.text).not.toMatch(/düelloya gir|canlı online düello/i);
    });
  }
}

test("web home: 2-column desktop hub, natural copy, muted by default, 503 auto-fallback to bot, room code uppercase", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    sessionStorage.setItem("crosscut_splash_seen", "1");
    localStorage.setItem("crosscut_rehber_v1", "görüldü");
  });

  await page.goto("/");
  await page.waitForLoadState("networkidle");

  // 2-column Play Hub visible
  await expect(page.getByTestId("desktop-home")).toBeVisible();
  await expect(page.getByTestId("desktop-daily-card")).toBeVisible();
  await expect(page.getByTestId("online-choose")).toBeVisible();

  // Muted by default on web
  await expect(page.getByTestId("web-nav-mute")).toHaveAttribute("aria-label", /sound|sesi/i);
  const mutedDefault = await page.evaluate(() => localStorage.getItem("crosscut_muted"));
  // Even before toggling, clicking toggle persists
  await page.getByTestId("web-nav-mute").click();
  const afterToggle1 = await page.evaluate(() => localStorage.getItem("crosscut_muted"));
  expect(afterToggle1).toBe("0");
  await page.getByTestId("web-nav-mute").click();
  const afterToggle2 = await page.evaluate(() => localStorage.getItem("crosscut_muted"));
  expect(afterToggle2).toBe("1");
  void mutedDefault;

  // Room code auto-uppercases and strips invalid chars
  const codeInput = page.getByTestId("online-code-input");
  await codeInput.fill("ab-34 cd");
  await expect(codeInput).toHaveValue("AB34CD");
  await expect(page.getByTestId("online-join-room")).toBeEnabled();

  // Typing in input does NOT trigger keyboard shortcut (e.g., pressing 'd' doesn't navigate to daily)
  await codeInput.fill("d");
  await expect(page.getByTestId("desktop-home")).toBeVisible();

  // /api/online 503 auto-fallback to Bot (Offline)
  await page.route("**/api/online**", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) })
  );
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("play-mode-offline")).toHaveAttribute("aria-pressed", "true", { timeout: 5000 });
  await expect(page.getByTestId("offline-fallback-note")).toBeVisible();
});

test("mobile 390x844 touch targets >= 44px on Play Hub", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    sessionStorage.setItem("crosscut_splash_seen", "1");
    localStorage.setItem("crosscut_rehber_v1", "görüldü");
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const heights = await page.evaluate(() => {
    const ids = [
      "daily-play-btn",
      "desktop-mode-CLASSIC",
      "desktop-mode-REVERSE_CAST",
      "play-mode-online",
      "play-mode-offline",
      "desktop-start-duel-btn",
      "online-quick",
      "online-create-room",
      "online-join-room",
    ];
    return ids.map((id) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      return { id, h: el ? el.getBoundingClientRect().height : 0 };
    });
  });

  for (const item of heights) {
    expect(item.h, `${item.id} touch height >= 44`).toBeGreaterThanOrEqual(44);
  }
});
