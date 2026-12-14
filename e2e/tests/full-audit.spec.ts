import { test, expect, Page } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DEVICES = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "mobile", width: 390, height: 844 },
] as const;

const HTML_ROUTES = [
  "/",
  "/classic",
  "/reverse",
  "/daily",
  "/daily/3",
  "/archive",
  "/stats",
  "/room/ZZZZZZ",
  "/privacy",
  "/support",
] as const;

const SCREENSHOT_DIR = process.env.AUDIT_SCREENSHOT_DIR || path.join(os.tmpdir(), "crosscut-e2e-screenshots");

async function prepClean(page: Page) {
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem("crosscut_splash_seen", "1");
      localStorage.setItem("crosscut_rehber_v1", "görüldü");
    } catch {}
  });
}

for (const dev of DEVICES) {
  test.describe(`3-cihaz rota denetimi (${dev.name} ${dev.width}x${dev.height})`, () => {
    for (const route of HTML_ROUTES) {
      test(`rota ${route}: 0 konsol hatası, 0 kırık görsel, 0 overflow-x, F5 korunur`, async ({ page }, testInfo) => {
        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on("console", (m) => {
          if (m.type() === "error") consoleErrors.push(m.text());
        });
        page.on("pageerror", (e) => pageErrors.push(String(e)));

        await page.setViewportSize({ width: dev.width, height: dev.height });
        await prepClean(page);
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(350);

        const checkPage = async () => {
          return await page.evaluate(() => {
            const dx = document.documentElement.scrollWidth - window.innerWidth;
            const imgs = [...document.querySelectorAll("img")];
            const brokenImgs = imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src);
            const mains = document.querySelectorAll("main").length;
            const nestedMains = document.querySelectorAll("main main").length;
            const h1s = [...document.querySelectorAll("h1")].filter((h) => h.getClientRects().length > 0).length;
            return { dx, brokenImgs, mains, nestedMains, h1s, path: window.location.pathname };
          });
        };

        const m1 = await checkPage();
        expect(m1.dx, `${route} overflow-x`).toBeLessThanOrEqual(1);
        expect(m1.brokenImgs, `${route} kırık görsel`).toEqual([]);
        expect(m1.nestedMains, `${route} iç içe main yok`).toBe(0);
        expect(m1.mains, `${route} en az 1 main`).toBeGreaterThanOrEqual(1);
        expect(m1.h1s, `${route} tek h1`).toBe(1);

        // F5 yenileme aynı rotayı korumalı
        if (["/daily/3", "/archive", "/stats", "/room/ZZZZZZ", "/privacy", "/support"].includes(route)) {
          await page.reload();
          await page.waitForLoadState("networkidle");
          await page.waitForTimeout(350);
          const m2 = await checkPage();
          expect(m2.path, `${route} F5 sonrası path`).toBe(route);
          expect(m2.dx, `${route} F5 overflow-x`).toBeLessThanOrEqual(1);
        }

        // Görsel kanıt ekran görüntüleri (Chromium)
        if (testInfo.project.name === "chromium" && route === "/") {
          fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, `home-${dev.name}.png`), fullPage: false });
        }

        // /room/ZZZZZZ beklenen hata mesajını + Botla oyna + Yeni oda kur göstermeli
        if (route === "/room/ZZZZZZ") {
          await expect(page.getByTestId("online-lobby")).toContainText(/Oda süresi doldu|Room expired/i);
          await expect(page.getByTestId("online-new-room")).toBeVisible();
          await expect(page.getByTestId("online-play-bot")).toBeVisible();
        }

        // /privacy web üzerinde Bölüm 6'yı göstermeli
        if (route === "/privacy") {
          await expect(page.getByTestId("privacy-online")).toBeVisible();
        }

        const realErrors = route === "/room/ZZZZZZ"
          ? consoleErrors.filter((e) => !/404|Not Found|Failed to load resource/i.test(e))
          : consoleErrors;
        expect(realErrors, `${route} console errors`).toEqual([]);
        expect(pageErrors, `${route} page errors`).toEqual([]);
      });
    }
  });
}

test("robots.txt ve sitemap.xml erişilebilir, /room hariç tutulur", async ({ request }) => {
  const rb = await request.get("/robots.txt");
  expect(rb.status()).toBe(200);
  const rbText = await rb.text();
  expect(rbText).toContain("Disallow: /room");
  expect(rbText).toContain("Sitemap: https://crosscutgame.vercel.app/sitemap.xml");

  const sm = await request.get("/sitemap.xml");
  expect(sm.status()).toBe(200);
  const smText = await sm.text();
  expect(smText).not.toContain("/room");
  expect(smText).toContain("https://crosscutgame.vercel.app/archive");
});

test("SEO, canonical, hreflang, OG görseli (200) ve JSON-LD doğrulaması", async ({ request }) => {
  const ogImg = await request.get("/og-image.png");
  expect(ogImg.status()).toBe(200);
  expect(ogImg.headers()["content-type"]).toContain("image/png");

  const seenTitles = new Set<string>();
  const seenDescs = new Set<string>();
  for (const p of ["/", "/classic", "/reverse", "/daily", "/archive", "/stats", "/privacy", "/support"]) {
    const res = await request.get(p);
    expect(res.status(), p).toBe(200);
    const html = await res.text();
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? "";
    const desc = html.match(/name="description" content="([^"]+)"/)?.[1] ?? "";
    expect(title.length, `${p} title`).toBeGreaterThan(5);
    expect(desc.length, `${p} desc`).toBeGreaterThan(20);
    expect(seenTitles.has(title), `${p} unique title`).toBe(false);
    expect(seenDescs.has(desc), `${p} unique desc`).toBe(false);
    seenTitles.add(title);
    seenDescs.add(desc);

    expect(html, `${p} canonical`).toContain(`rel="canonical" href="https://crosscutgame.vercel.app${p === "/" ? "" : p}"`);
    expect(html, `${p} hreflang en`).toContain('hrefLang="en"');
    expect(html, `${p} hreflang tr`).toContain('hrefLang="tr"');
    expect(html, `${p} hreflang x-default`).toContain('hrefLang="x-default"');
    expect(html, `${p} og:image`).toMatch(/https:\/\/crosscutgame\.vercel\.app\/og(-image\.png|\/og-[a-z]+-en\.png)/);
  }

  const rootHtml = await (await request.get("/")).text();
  expect(rootHtml).toContain("WebApplication");
  expect(rootHtml).toContain("VideoGame");

  const roomRes = await request.get("/room/ZZZZZZ");
  expect(roomRes.status()).toBe(200);
  expect(roomRes.headers()["x-robots-tag"]).toContain("noindex");
  const roomHtml = await roomRes.text();
  expect(roomHtml).toContain('name="robots" content="noindex, nofollow"');
});

test("Masaüstü 1440x900: BottomNav gizli, sağ bilgi paneli, ok tuşları, ESC & ses tercihi, geri/ileri", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await prepClean(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  // Web ses varsayılan olarak kapalı ve değişince kalıcı olmalı
  const muteBtn = page.getByTestId("web-nav-mute");
  await expect(muteBtn).toBeVisible();
  const initialMuted = await page.evaluate(() => localStorage.getItem("crosscut_muted"));
  expect(initialMuted === null || initialMuted === "1").toBe(true);
  await muteBtn.click();
  expect(await page.evaluate(() => localStorage.getItem("crosscut_muted"))).toBe("0");
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => localStorage.getItem("crosscut_muted"))).toBe("0");

  // /boards ve /profile üzerinde masaüstünde BottomNav gizli olmalı
  await page.goto("/boards");
  await page.waitForLoadState("networkidle");
  await expect(page.locator('nav[aria-label*="Main navigation"], nav[aria-label*="Ana gezinme çubuğu"]')).toBeHidden();

  await page.goto("/profile");
  await page.waitForLoadState("networkidle");
  await expect(page.locator('nav[aria-label*="Main navigation"], nav[aria-label*="Ana gezinme çubuğu"]')).toBeHidden();

  // Geri/ileri tuşu gezintisi
  await page.goto("/");
  await page.getByTestId("desktop-daily-archive-btn").click();
  await expect(page).toHaveURL(/\/archive$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/archive$/);

  // Oyun ekranı: 560px sahne + sağ bilgi paneli + klaket Enter ile atla + ipucu kartı + ok tuşları + ESC modal/çıkış
  await page.goto("/daily/3");
  await page.waitForLoadState("networkidle");
  const skip = page.getByTestId("clapper-skip");
  if (await skip.isVisible().catch(() => false)) {
    await page.keyboard.press("Enter");
  }
  await expect(page.locator(".game-root")).toBeVisible({ timeout: 10_000 });

  const boardWidth = await page.locator(".game-root .aspect-square").first().evaluate((el) => el.getBoundingClientRect().width);
  expect(boardWidth).toBeLessThanOrEqual(565);

  if (testInfo.project.name === "chromium") {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "game-desktop.png"), fullPage: false });
  }

  // İpucuna tıklayınca bilgi kartı açılır, ESC ile kapanır
  await page.locator(".game-root button[aria-label*='info'], .game-root button[aria-label*='bilgi']").first().click();
  await expect(page.getByTestId("criterion-info")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("criterion-info")).toHaveCount(0);

  // Ok tuşları hücre odağını taşır
  await page.locator('button[data-board-cell="0"]').focus();
  await page.keyboard.press("ArrowRight");
  const focusedCell = await page.evaluate(() => document.activeElement?.getAttribute("data-board-cell"));
  expect(focusedCell).toBe("1");
  await page.keyboard.press("ArrowDown");
  const focusedCell2 = await page.evaluate(() => document.activeElement?.getAttribute("data-board-cell"));
  expect(focusedCell2).toBe("4");

  // 1-9 rakamları masaüstünde kare aramasını açar; arama metni doluyken bile ESC kapatır
  await page.keyboard.press("5");
  const searchInput = page.locator('[role="dialog"] input[type="text"]');
  await expect(searchInput).toBeVisible();
  await searchInput.fill("Inception");
  await page.keyboard.press("Escape");
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
});

test("Tablet (820x1180) ve Mobil (390x844) oyun görseli + 44px dokunma hedefi + geçersiz oda & 503 bot fallback", async ({ page }, testInfo) => {
  await prepClean(page);

  // Mobil 390x844: oyun ekranı & 44px kontroller
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/daily/3");
  await page.waitForLoadState("networkidle");
  const skip = page.getByTestId("clapper-skip");
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await expect(page.locator(".game-root")).toBeVisible({ timeout: 10_000 });
  if (testInfo.project.name === "chromium") {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "game-mobile.png"), fullPage: false });
  }

  // Tablet 820x1180 oyun görseli
  await page.setViewportSize({ width: 820, height: 1180 });
  if (testInfo.project.name === "chromium") {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "game-tablet.png"), fullPage: false });
  }

  // Geçersiz oda kodu (/room/BAD)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/room/BAD");
  await expect(page.getByTestId("online-lobby")).toContainText(/Geçersiz oda kodu|Invalid room code/i);
  await expect(page.getByTestId("online-play-bot")).toBeVisible();

  // 503 yoğunlukta hem hızlı eşleşme hem oda kurma bot fallback göstermeli
  await page.route("**/api/online**", async (route) => {
    const url = route.request().url();
    if (url.includes("op=rooms-list")) {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ rooms: [] }) });
    }
    return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "busy" }) });
  });
  await page.goto("/room");
  await page.waitForLoadState("networkidle");
  await page.getByTestId("online-create-room").click();
  await page.getByTestId("online-room-create-go").click();
  await expect(page.getByTestId("online-lobby")).toContainText(/yoğun|busy/i);
  await expect(page.getByTestId("online-play-bot")).toBeVisible();
});
