import { test, expect } from "@playwright/test";

const TARGET_VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "mobile", width: 390, height: 844 },
] as const;

const ROUTES = ["/", "/classic", "/reverse", "/concept", "/boards", "/daily", "/archive", "/stats", "/room"] as const;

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
        return { dx, brokenImgs };
      });

      expect(audit.dx, "horizontal overflow").toBeLessThanOrEqual(1);
      expect(audit.brokenImgs, "broken images").toBe(0);
      expect(consoleErrors, "console errors").toEqual([]);
      expect(pageErrors, "page errors").toEqual([]);
    });
  }
}

test("desktop home: clean cinema stage, 3 modes, WebTopNav, mute persistence, 503 auto-fallback", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    sessionStorage.setItem("crosscut_splash_seen", "1");
    localStorage.setItem("crosscut_rehber_v1", "görüldü");
  });

  await page.goto("/");
  await page.waitForLoadState("networkidle");

  // Desktop stage + 3 modes + Daily ticket; NO room form clutter on /
  await expect(page.getByTestId("desktop-home")).toBeVisible();
  await expect(page.getByTestId("desktop-daily-card")).toBeVisible();
  await expect(page.getByTestId("desktop-mode-CLASSIC")).toBeVisible();
  await expect(page.getByTestId("desktop-mode-REVERSE_CAST")).toBeVisible();
  await expect(page.getByTestId("desktop-mode-CINE_CONCEPT")).toBeVisible();
  await expect(page.getByTestId("online-choose")).toHaveCount(0);

  // Unified 4-link desktop nav
  await expect(page.getByTestId("desktop-nav-play")).toBeVisible();
  await expect(page.getByTestId("desktop-nav-boards")).toBeVisible();
  await expect(page.getByTestId("desktop-nav-online")).toBeVisible();
  await expect(page.getByTestId("desktop-nav-profile")).toBeVisible();

  // Cinephile Concept disables online toggle cleanly
  await page.getByTestId("desktop-mode-CINE_CONCEPT").click();
  await expect(page.getByTestId("play-mode-online")).toBeDisabled();
  await expect(page.getByTestId("play-mode-offline")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("desktop-mode-CLASSIC").click();

  // Muted by default on web and toggling persists
  await expect(page.getByTestId("web-nav-mute")).toHaveAttribute("aria-label", /sound|sesi/i);
  await page.getByTestId("web-nav-mute").click();
  expect(await page.evaluate(() => localStorage.getItem("crosscut_muted"))).toBe("0");
  await page.getByTestId("web-nav-mute").click();
  expect(await page.evaluate(() => localStorage.getItem("crosscut_muted"))).toBe("1");

  // /api/online 503 auto-fallback to Bot (Offline)
  await page.route("**/api/online**", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) })
  );
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("play-mode-offline")).toHaveAttribute("aria-pressed", "true", { timeout: 5000 });
  await expect(page.getByTestId("offline-fallback-note")).toBeVisible();
});

test("online rooms (/room): code sanitize, no shortcut leak, >= 44px mobile targets", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    sessionStorage.setItem("crosscut_splash_seen", "1");
    localStorage.setItem("crosscut_rehber_v1", "görüldü");
  });

  await page.goto("/room");
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("online-choose")).toBeVisible();
  await page.getByTestId("lobby-quick-REVERSE_CAST").click();
  await expect(page.getByTestId("lobby-quick-REVERSE_CAST")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("lobby-quick-CLASSIC").click();

  const codeInput = page.getByTestId("online-code-input");
  await codeInput.fill("ab-34 cd");
  await expect(codeInput).toHaveValue("AB34CD");
  await expect(page.getByTestId("online-join-room")).toBeEnabled();

  await codeInput.fill("d");
  await expect(page.getByTestId("online-choose")).toBeVisible();

  const heights = await page.evaluate(() => {
    const ids = ["online-quick", "online-create-room", "online-join-room", "bottom-nav-home", "bottom-nav-online"];
    return ids.map((id) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      return { id, h: el ? el.getBoundingClientRect().height : 0 };
    });
  });
  for (const item of heights) {
    expect(item.h, `${item.id} touch height >= 44`).toBeGreaterThanOrEqual(44);
  }
});

for (const vp of [
  { name: "390x844", width: 390, height: 844 },
  { name: "320x568", width: 320, height: 568 },
]) {
  test(`mobile ${vp.name} home matches app HomeScreen + 4-tab BottomNav`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript(() => {
      sessionStorage.setItem("crosscut_splash_seen", "1");
      localStorage.setItem("crosscut_rehber_v1", "görüldü");
    });

    await page.goto("/");
    await page.waitForLoadState("networkidle");

    await expect(page.getByTestId("hero-start-duel-btn")).toBeVisible();
    await expect(page.getByTestId("mode-card-CLASSIC")).toBeVisible();
    await expect(page.getByTestId("mode-card-REVERSE_CAST")).toBeVisible();
    await expect(page.getByTestId("mode-card-CINE_CONCEPT")).toBeVisible();
    await expect(page.getByTestId("bottom-nav-home")).toBeVisible();
    await expect(page.getByTestId("bottom-nav-boards")).toBeVisible();
    await expect(page.getByTestId("bottom-nav-online")).toBeVisible();
    await expect(page.getByTestId("bottom-nav-profile")).toBeVisible();
    await expect(page.getByTestId("desktop-home")).toBeHidden();
    await expect(page.getByTestId("desktop-nav-play")).toBeHidden();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, "mobile horizontal overflow").toBeLessThanOrEqual(1);
  });
}

test("uygulama içi gezinmede sekme başlığı rotayla eşleşir", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const got = page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  await page.getByTestId("desktop-nav-profile").click();
  await expect(page).toHaveTitle(/Cinephile Card/);
  await page.getByTestId("desktop-nav-boards").click();
  await expect(page).toHaveTitle(/boards and modes/i);
});
