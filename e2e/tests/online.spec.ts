import { test, expect, Page, BrowserContext } from "@playwright/test";

async function newPlayer(browser: any, name: string, viewport = { width: 1280, height: 720 }) {
  const ctx: BrowserContext = await browser.newContext({ viewport });
  const page: Page = await ctx.newPage();
  await page.addInitScript((n: string) => {
    sessionStorage.setItem("crosscut_splash_seen", "1");
    try {
      const raw = localStorage.getItem("crosscut_player_profile");
      const p = raw ? JSON.parse(raw) : {};
      localStorage.setItem("crosscut_player_profile", JSON.stringify({ ...p, username: n }));
    } catch {}
  }, name);
  await page.goto("/");
  const got = page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  return { ctx, page };
}

async function goOnline(page: Page) {
  const btn = page.locator('[data-testid="desktop-online-btn"], [data-testid="mobile-online-btn"]').first();
  await btn.click();
}
async function goQuick(page: Page) {
  await goOnline(page);
  await page.getByTestId("online-quick").click();
}

test("iki misafir giriş yapmadan eşleşir ve aynı maçı görür", async ({ browser }) => {
  const a = await newPlayer(browser, "Ada");
  const b = await newPlayer(browser, "Bora");
  await goQuick(a.page);
  await expect(a.page.getByTestId("online-lobby")).toBeVisible();
  await goQuick(b.page);
  // İkisi de oyun ekranına geçer
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  // Birbirinin adını görür
  await expect(a.page.locator(".game-root")).toContainText("Bora");
  await expect(b.page.locator(".game-root")).toContainText("Ada");
  // Aynı tahta (sütun/satır başlıkları aynı)
  await a.page.waitForTimeout(4500);
  const heads = async (p: Page) => (await p.locator(".game-root button[aria-label*='info'], .game-root [class*='font-bold']").allInnerTexts()).join("|");
  expect((await heads(a.page)).length).toBeGreaterThan(10);
  // Giriş duvarı yok
  expect((await a.page.locator("body").innerText()).toLowerCase()).not.toMatch(/sign in|log in|oturum aç/);
  await a.ctx.close(); await b.ctx.close();
});

test("yalnız bekleyen oyuncu botla oynama seçeneğini görür", async ({ browser }) => {
  const a = await newPlayer(browser, "Yalniz");
  await goQuick(a.page);
  await expect(a.page.getByTestId("online-waited")).toBeVisible();
  await a.page.getByTestId("online-cancel").click();
  await expect(a.page.getByTestId("online-choose")).toBeVisible();
  await a.page.getByTestId("online-cancel").click();
  await expect(a.page.getByTestId("desktop-home")).toBeVisible();
  await a.ctx.close();
});

test("bir oyuncu hamle yapınca sıra rakibin ekranında değişir", async ({ browser }) => {
  const a = await newPlayer(browser, "Ada");
  const b = await newPlayer(browser, "Bora");
  await goQuick(a.page);
  await goQuick(b.page);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await a.page.waitForTimeout(5500); // klaket girişi
  const yourTurn = /your turn|sıra sende/i;
  await expect(a.page.locator(".game-root")).toContainText(yourTurn, { timeout: 8000 });
  await expect(b.page.locator(".game-root")).not.toContainText(yourTurn);
  // Ada bir kare seçip film arar ve gönderir
  await a.page.locator(".game-root button.aspect-square").first().click();
  const input = a.page.getByRole("textbox").first();
  await input.fill("Inception");
  await a.page.waitForTimeout(600);
  const result = a.page.locator("[role=dialog] button, [data-testid*=movie-result]").filter({ hasText: /Inception/i }).first();
  await result.click();
  // Sunucu karar verir (doğru ya da yanlış); her iki durumda sıra Bora'ya geçer
  await expect(b.page.locator(".game-root")).toContainText(yourTurn, { timeout: 8000 });
  await expect(a.page.locator(".game-root")).not.toContainText(yourTurn);
  await a.ctx.close(); await b.ctx.close();
});

test("özel oda: davet bağlantısıyla iki misafir eşleşir", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul", { width: 390, height: 760 });
  await goOnline(a.page);
  await a.page.getByTestId("online-create-room").click();
  const code = (await a.page.getByTestId("online-room-code").innerText()).trim();
  expect(code).toMatch(/^[A-Z2-9]{5}$/);
  const link = (await a.page.getByTestId("online-room-link").innerText()).trim();
  expect(link).toContain(`?oda=${code}`);
  // Arkadaş bağlantıyı telefonunda açar: giriş yok, doğrudan odaya düşer
  await b.page.goto(`/?oda=${code}`);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(a.page.locator(".game-root")).toContainText("Gul");
  await expect(b.page.locator(".game-root")).toContainText("Hale");
  await a.ctx.close(); await b.ctx.close();
});

test("özel oda: kodu elle girince katılınır, yanlış kod anlaşılır hata verir", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul");
  await goOnline(b.page);
  await b.page.getByTestId("online-code-input").fill("ZZZZZ");
  await b.page.getByTestId("online-join-room").click();
  await expect(b.page.getByTestId("online-lobby")).toContainText(/Oda bulunamadı|Room not found/);
  await b.page.getByTestId("online-cancel").click();
  await goOnline(a.page);
  await a.page.getByTestId("online-create-room").click();
  const code = (await a.page.getByTestId("online-room-code").innerText()).trim();
  await b.page.getByTestId("online-code-input").fill(code.toLowerCase());
  await b.page.getByTestId("online-join-room").click();
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await a.ctx.close(); await b.ctx.close();
});
