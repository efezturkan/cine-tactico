import { test, expect, Page, BrowserContext } from "@playwright/test";

test.describe.configure({ mode: "serial" });

let ipSeq = 0;
let nickSeq = 0;
const runId = Math.floor(100 + Math.random() * 899);
const nextTestIp = () => `10.20.${Math.floor(Math.random() * 200) + 1}.${(++ipSeq % 240) + 10}`;
const uniqueHandle = (prefix: string) => `${prefix}${runId}${++nickSeq}`.slice(0, 18);

async function newPlayer(browser: any, namePrefix: string, viewport = { width: 1280, height: 720 }) {
  const handle = uniqueHandle(namePrefix);
  const ctx: BrowserContext = await browser.newContext({
    viewport,
    extraHTTPHeaders: { "x-forwarded-for": nextTestIp() },
  });
  const page: Page = await ctx.newPage();
  await page.addInitScript(() => {
    sessionStorage.setItem("crosscut_splash_seen", "1");
  });
  await page.goto("/");
  const got = page.getByRole("button", { name: /got it|anladım/i });
  await got.first().waitFor({ timeout: 3000 }).catch(() => {});
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  return { ctx, page, handle };
}

async function confirmQuickIdentity(page: Page, handle?: string) {
  const card = page.getByTestId("quick-identity-card");
  await card.waitFor({ state: "visible", timeout: 4000 }).catch(() => {});
  if (await card.isVisible().catch(() => false)) {
    if (handle) {
      const inp = page.getByTestId("quick-identity-input");
      await inp.fill(handle);
      await expect(page.getByTestId("quick-identity-continue")).toBeEnabled({ timeout: 5000 });
    }
    await page.getByTestId("quick-identity-continue").click();
    await expect(card).toBeHidden({ timeout: 5000 });
  }
}

async function readyUp(...pages: Page[]) {
  for (const pg of pages) {
    const ready = pg.getByRole("button", { name: /i'm ready|hazırım/i });
    await ready.waitFor({ timeout: 8000 }).then(() => ready.click()).catch(() => {});
  }
}

async function goOnline(page: Page, handle?: string) {
  const choose = page.getByTestId("online-choose");
  if (!(await choose.isVisible().catch(() => false))) {
    const navOnline = page.getByTestId("desktop-nav-online");
    const botOnline = page.getByTestId("bottom-nav-online");
    if (await navOnline.isVisible().catch(() => false)) await navOnline.click();
    else if (await botOnline.isVisible().catch(() => false)) await botOnline.click();
    else await page.goto("/room");
  }
  await expect(choose).toBeVisible({ timeout: 10_000 });
  if (handle) await confirmQuickIdentity(page, handle);
}

async function goQuick(page: Page, handle?: string) {
  await goOnline(page, handle);
  const quick = page.getByTestId("online-quick");
  if (await quick.isVisible().catch(() => false)) {
    await quick.click();
  } else {
    await page.getByTestId("desktop-start-duel-btn").click();
  }
}

test("iki misafir giriş yapmadan eşleşir ve aynı maçı görür", async ({ browser }) => {
  const a = await newPlayer(browser, "Ada");
  const b = await newPlayer(browser, "Bora");
  await goQuick(a.page, a.handle);
  await expect(a.page.getByTestId("online-lobby")).toBeVisible();
  await goQuick(b.page, b.handle);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(a.page.locator(".game-root")).toContainText(b.handle);
  await expect(b.page.locator(".game-root")).toContainText(a.handle);
  await a.page.waitForTimeout(4500);
  const heads = async (p: Page) => (await p.locator(".game-root button[aria-label*='info'], .game-root [class*='font-bold']").allInnerTexts()).join("|");
  expect((await heads(a.page)).length).toBeGreaterThan(10);
  expect((await a.page.locator("body").innerText()).toLowerCase()).not.toMatch(/sign in|log in|oturum aç/);
  await a.ctx.close(); await b.ctx.close();
});

test("yalnız bekleyen oyuncu botla oynama seçeneğini görür", async ({ browser }) => {
  const a = await newPlayer(browser, "Yalniz");
  await goQuick(a.page, a.handle);
  await expect(a.page.getByTestId("online-waited")).toBeVisible();
  await expect(a.page.getByTestId("online-play-bot")).toBeVisible();
  await a.page.getByTestId("online-cancel").click();
  await expect(a.page.getByTestId("online-choose")).toBeVisible();
  await a.page.getByTestId("desktop-nav-play").click();
  await expect(a.page.getByTestId("desktop-home")).toBeVisible();
  await a.ctx.close();
});

test("bir oyuncu hamle yapınca sıra rakibin ekranında değişir", async ({ browser }) => {
  const a = await newPlayer(browser, "Ada");
  const b = await newPlayer(browser, "Bora");
  await goQuick(a.page, a.handle);
  await goQuick(b.page, b.handle);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await a.page.waitForTimeout(5500);
  const yourTurn = /your turn|sıra sende/i;
  await expect(a.page.locator(".game-root")).toContainText(yourTurn, { timeout: 8000 });
  await expect(b.page.locator(".game-root")).not.toContainText(yourTurn);
  await a.page.locator(".game-root button[aria-label$=\"Empty cell\"], .game-root button[aria-label$=\"Boş kare\"]").first().click();
  const input = a.page.getByRole("textbox").first();
  await input.fill("Inception");
  await a.page.waitForTimeout(600);
  const result = a.page.locator("[role=dialog] button, [data-testid*=movie-result]").filter({ hasText: /Inception/i }).first();
  // Eşleşme rastgele modda açılır: film modunda sonuç tıklanır, Ters Kadraj'da (oyuncu adı aranır) geçerli oyuncu seçilir
  if (await result.waitFor({ timeout: 2000 }).then(() => true).catch(() => false)) {
    await result.click();
  } else {
    await input.fill("Vin Diesel");
    const actorBtn = a.page.locator("[role=dialog] button").filter({ hasText: /Vin Diesel/i }).first();
    await actorBtn.waitFor({ timeout: 3000 });
    await a.page.keyboard.press("Enter");
  }
  await expect(b.page.locator(".game-root")).toContainText(yourTurn, { timeout: 8000 });
  await expect(a.page.locator(".game-root")).not.toContainText(yourTurn);
  await a.ctx.close(); await b.ctx.close();
});

async function createRoom(page: Page, handle: string, opts: { clock?: 12 | 30 | 0; pub?: boolean } = {}) {
  await goOnline(page, handle);
  await page.getByTestId("online-create-room").click();
  if (opts.clock !== undefined) await page.getByTestId(`opt-clock-${opts.clock}`).click();
  if (opts.pub) await page.getByTestId("opt-public").check();
  await page.getByTestId("online-room-create-go").click();
  const code = (await page.getByTestId("online-room-code").innerText()).trim();
  expect(code).toMatch(/^[A-Z2-9]{6}$/);
  return code;
}

test("özel oda: /room/KOD bağlantısıyla iki misafir eşleşir", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul", { width: 390, height: 760 });
  const code = await createRoom(a.page, a.handle);
  expect((await a.page.getByTestId("online-room-link").innerText()).trim()).toContain(`/room/${code}`);
  await b.page.goto(`/room/${code}`);
  await confirmQuickIdentity(b.page, b.handle);
  await readyUp(a.page, b.page);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toContainText(a.handle);
  await a.ctx.close(); await b.ctx.close();
});

test("özel oda: yanlış kod net hata verir, kodla elle katılınır", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul");
  await goOnline(b.page, b.handle);
  await b.page.getByTestId("online-code-input").fill("ZZZZZZ");
  await b.page.getByTestId("online-join-room").click();
  await expect(b.page.getByTestId("online-lobby")).toContainText(/Oda süresi doldu|Room expired/);
  await expect(b.page.getByTestId("online-new-room")).toBeVisible();
  await b.page.getByTestId("online-cancel").click();
  const code = await createRoom(a.page, a.handle);
  await b.page.getByTestId("online-code-input").fill(code.toLowerCase());
  await b.page.getByTestId("online-join-room").click();
  await readyUp(a.page, b.page);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await a.ctx.close(); await b.ctx.close();
});

test("açık oda: listede ayarlarıyla görünür, tek tıkla katılınır; dolu odada temiz uyarı", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul");
  const c = await newPlayer(browser, "Cem");
  const code = await createRoom(a.page, a.handle, { clock: 30, pub: true });
  await expect(a.page.getByTestId("online-room-summary")).toContainText(/30 sn|30 s/);
  await goOnline(b.page, b.handle);
  const row = b.page.getByTestId("open-room").first();
  await expect(row).toContainText(a.handle, { timeout: 8000 });
  await expect(row).toContainText(/30 sn|30 s/);
  await row.click();
  await readyUp(a.page, b.page);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await c.page.goto(`/room/${code}`);
  await expect(c.page.getByTestId("online-lobby")).toContainText(/Oda dolu|Room is full/);
  await c.page.getByTestId("online-new-room").click();
  await expect(c.page.getByTestId("online-room-code")).toBeVisible();
  await a.ctx.close(); await b.ctx.close(); await c.ctx.close();
});

test("sunucu kimliği (@handle) yenilemeden sonra da korunur", async ({ browser }) => {
  const p = await newPlayer(browser, "AyseFilm");
  await goOnline(p.page, p.handle);
  await expect(p.page.getByTestId("online-nick-display")).toContainText(`@${p.handle}`);
  await p.page.reload();
  const got2 = p.page.getByRole("button", { name: /got it|anladım/i });
  if (await got2.first().isVisible().catch(() => false)) await got2.first().click();
  await goOnline(p.page);
  await expect(p.page.getByTestId("online-nick-display")).toContainText(`@${p.handle}`);
  await p.ctx.close();
});

test("Ters Kadraj odası: oyuncu adıyla cevap verilir, sıra rakibe geçer", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul");
  await goOnline(a.page, a.handle);
  await a.page.getByTestId("online-create-room").click();
  await a.page.getByTestId("opt-mode-REVERSE_CAST").click();
  await expect(a.page.getByTestId("opt-lane-SEYIRCI")).toHaveCount(0);
  await a.page.getByTestId("opt-clock-0").click();
  await a.page.getByTestId("online-room-create-go").click();
  const code = (await a.page.getByTestId("online-room-code").innerText()).trim();
  await b.page.goto(`/room/${code}`);
  await confirmQuickIdentity(b.page, b.handle);
  await readyUp(a.page, b.page);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await a.page.waitForTimeout(5500);
  await expect(a.page.locator(".game-root")).toContainText("∞");
  const yourTurn = /your turn|sıra sende/i;
  await expect(a.page.locator(".game-root")).toContainText(yourTurn, { timeout: 8000 });
  await a.page.locator(".game-root button[aria-label$=\"Empty cell\"], .game-root button[aria-label$=\"Boş kare\"]").first().click();
  const actorBox = a.page.getByRole("textbox").first();
  await actorBox.fill("zzzz yok");
  await a.page.keyboard.press("Enter");
  await expect(a.page.getByText(/Pick an actor from the list|Listeden bir oyuncu seç/i)).toBeVisible();
  await actorBox.fill("Vin Diesel");
  await a.page.keyboard.press("Enter");
  await expect(b.page.locator(".game-root")).toContainText(yourTurn, { timeout: 8000 });
  await a.ctx.close(); await b.ctx.close();
});

test("lobi telefon boyutunda taşmadan açılır ve kaydırılabilir", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale", { width: 360, height: 640 });
  await goOnline(a.page, a.handle);
  await a.page.getByTestId("online-create-room").click();
  const noHScroll = await a.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  expect(noHScroll).toBe(true);
  await a.page.getByTestId("online-room-create-go").scrollIntoViewIfNeeded();
  await expect(a.page.getByTestId("online-room-create-go")).toBeVisible();
  await a.ctx.close();
});

test("odayı kurup sekmeyi kapatınca oda açık listeden kalkar (takılı kalmaz)", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul");
  await createRoom(a.page, a.handle, { clock: 30, pub: true });
  await goOnline(b.page, b.handle);
  await expect(b.page.getByTestId("open-room").first()).toContainText(a.handle, { timeout: 8000 });
  await a.ctx.close();
  await expect(b.page.getByTestId("open-room")).toHaveCount(0, { timeout: 45_000 });
  await b.ctx.close();
});

test("maç sırasında sayfa yenilenince aynı maça dönülür", async ({ browser }) => {
  const a = await newPlayer(browser, "Ada");
  const b = await newPlayer(browser, "Bora");
  await goQuick(a.page, a.handle);
  await goQuick(b.page, b.handle);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await a.page.reload();
  const got = a.page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(a.page.locator(".game-root")).toContainText(b.handle);
  await a.ctx.close(); await b.ctx.close();
});
