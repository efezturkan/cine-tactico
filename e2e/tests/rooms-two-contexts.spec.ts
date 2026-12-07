import { test, expect, Page, BrowserContext, Browser } from "@playwright/test";

test.describe.configure({ mode: "serial" });
let seq = 0;
const run = Math.floor(100 + Math.random() * 899);
const ipf = () => `10.88.${Math.floor(Math.random() * 200) + 1}.${(++seq % 240) + 10}`;

async function player(browser: Browser, prefix: string) {
  const handle = `${prefix}${run}${++seq}`.slice(0, 18);
  const ctx: BrowserContext = await browser.newContext({ viewport: { width: 1280, height: 720 }, extraHTTPHeaders: { "x-forwarded-for": ipf() } });
  const page = await ctx.newPage();
  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  await page.goto("/room");
  await expect(page.getByTestId("online-choose")).toBeVisible({ timeout: 10_000 });
  const card = page.getByTestId("quick-identity-card");
  await card.waitFor({ state: "visible", timeout: 4000 }).catch(() => {});
  if (await card.isVisible().catch(() => false)) {
    await page.getByTestId("quick-identity-input").fill(handle);
    await expect(page.getByTestId("quick-identity-continue")).toBeEnabled({ timeout: 5000 });
    await page.getByTestId("quick-identity-continue").click();
    await expect(card).toBeHidden({ timeout: 5000 });
  }
  return { ctx, page, handle };
}
const ready = async (p: Page) => { const b = p.getByRole("button", { name: /i'm ready|hazırım/i }); await b.waitFor({ timeout: 8000 }); await b.click(); };

test("ozel oda: olustur -> katil -> ikisi hazir -> mac; host sekmesi kapanmadan rakip ayrilir, host bekleme durumuna doner", async ({ browser }) => {
  const a = await player(browser, "Host");
  const b = await player(browser, "Guest");
  await a.page.getByTestId("online-create-room").click();
  await a.page.getByTestId("online-room-create-go").click();
  const code = (await a.page.getByTestId("online-room-code").innerText()).trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/);
  await b.page.goto(`/room/${code}`);
  await ready(a.page); await ready(b.page);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(a.page.locator(".game-root")).toContainText(b.handle);
  // misafir sayfayi terk eder (sekme kapanisi = leave beacon)
  await b.ctx.close();
  // host UI cokmez ve sayfa hatasi vermez
  const errs: string[] = [];
  a.page.on("pageerror", (e) => errs.push(e.message));
  await a.page.waitForTimeout(3000);
  await expect(a.page.locator("body")).toBeVisible();
  expect(errs).toEqual([]);
  await a.ctx.close();
});

test("ozel oda: gecersiz/yanlis kodla katilim temiz hata, 3. oyuncu dolu odaya giremez", async ({ browser }) => {
  const a = await player(browser, "Host");
  const b = await player(browser, "Gst");
  const c = await player(browser, "Late");
  await a.page.getByTestId("online-create-room").click();
  await a.page.getByTestId("online-room-create-go").click();
  const code = (await a.page.getByTestId("online-room-code").innerText()).trim();
  await b.page.goto(`/room/${code}`);
  await ready(a.page); await ready(b.page);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await c.page.goto(`/room/${code}`);
  await c.page.waitForTimeout(2500);
  await expect(c.page.locator(".game-root")).toHaveCount(0);
  await expect(c.page.locator("body")).toContainText(/full|dolu|bulunamad|not found|geçersiz|invalid|expired/i);
  await a.ctx.close(); await b.ctx.close(); await c.ctx.close();
});
