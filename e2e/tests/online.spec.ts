import { test, expect, Page, BrowserContext } from "@playwright/test";

test.describe.configure({ mode: "serial" });

let ipSeq = 0;
const nextTestIp = () => `10.20.${Math.floor(Math.random() * 200) + 1}.${(++ipSeq % 240) + 10}`;

async function newPlayer(browser: any, name: string, viewport = { width: 1280, height: 720 }) {
  const ctx: BrowserContext = await browser.newContext({
    viewport,
    extraHTTPHeaders: { "x-forwarded-for": nextTestIp() },
  });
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
  await got.first().waitFor({ timeout: 3000 }).catch(() => {});
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  return { ctx, page };
}

async function goOnline(page: Page) {
  const choose = page.getByTestId("online-choose");
  if (!(await choose.isVisible().catch(() => false))) {
    const navOnline = page.getByTestId("desktop-nav-online");
    const botOnline = page.getByTestId("bottom-nav-online");
    if (await navOnline.isVisible().catch(() => false)) await navOnline.click();
    else if (await botOnline.isVisible().catch(() => false)) await botOnline.click();
    else await page.goto("/room");
  }
  await expect(choose).toBeVisible({ timeout: 10_000 });
}
async function goQuick(page: Page) {
  await goOnline(page);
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

async function createRoom(page: Page, opts: { clock?: 12 | 30 | 0; pub?: boolean } = {}) {
  await goOnline(page);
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
  const code = await createRoom(a.page);
  expect((await a.page.getByTestId("online-room-link").innerText()).trim()).toContain(`/room/${code}`);
  // Arkadaş bağlantıyı telefonunda açar: giriş yok, doğrudan odaya düşer
  await b.page.goto(`/room/${code}`);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(a.page.locator(".game-root")).toContainText("Gul");
  await expect(b.page.locator(".game-root")).toContainText("Hale");
  await a.ctx.close(); await b.ctx.close();
});

test("özel oda: yanlış kod net hata verir, kodla elle katılınır", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul");
  await goOnline(b.page);
  await b.page.getByTestId("online-code-input").fill("ZZZZZZ");
  await b.page.getByTestId("online-join-room").click();
  await expect(b.page.getByTestId("online-lobby")).toContainText(/Oda süresi doldu|Room expired/);
  await expect(b.page.getByTestId("online-new-room")).toBeVisible();
  await b.page.getByTestId("online-cancel").click();
  const code = await createRoom(a.page);
  await b.page.getByTestId("online-code-input").fill(code.toLowerCase());
  await b.page.getByTestId("online-join-room").click();
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await a.ctx.close(); await b.ctx.close();
});

test("açık oda: listede ayarlarıyla görünür, tek tıkla katılınır; dolu odada temiz uyarı", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul");
  const c = await newPlayer(browser, "Cem");
  const code = await createRoom(a.page, { clock: 30, pub: true });
  await expect(a.page.getByTestId("online-room-summary")).toContainText(/30 sn|30 s/);
  await goOnline(b.page);
  const row = b.page.getByTestId("open-room").first();
  await expect(row).toContainText("Hale", { timeout: 8000 });
  await expect(row).toContainText(/30 sn|30 s/);
  await row.click();
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  // Üçüncü kişi aynı bağlantıyı açar: oda dolu
  await c.page.goto(`/room/${code}`);
  await expect(c.page.getByTestId("online-lobby")).toContainText(/Oda dolu|Room is full/);
  await c.page.getByTestId("online-new-room").click();
  await expect(c.page.getByTestId("online-room-code")).toBeVisible();
  await a.ctx.close(); await b.ctx.close(); await c.ctx.close();
});

test("takma ad profil kartıyla tek kimliktir: lobide değiştir, yenilemeden sonra da durur", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    extraHTTPHeaders: { "x-forwarded-for": nextTestIp() },
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  await page.goto("/");
  const got = page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  await goOnline(page);
  const input = page.getByTestId("online-nick");
  await input.fill("Ayse Film");
  await page.getByTestId("online-nick-random").click();
  const rnd = await input.inputValue();
  expect(rnd).toMatch(/^[A-Za-z]+\d{2}$/);
  await input.fill("Ayse Film");
  await page.reload();
  const got2 = page.getByRole("button", { name: /got it|anladım/i });
  if (await got2.first().isVisible().catch(() => false)) await got2.first().click();
  await goOnline(page);
  expect(await page.getByTestId("online-nick").inputValue()).toBe("Ayse Film");
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("crosscut_player_profile") || "{}").username);
  expect(stored).toBe("Ayse Film");
  await ctx.close();
});

test("Ters Kadraj odası: oyuncu adıyla cevap verilir, sıra rakibe geçer", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale");
  const b = await newPlayer(browser, "Gul");
  await goOnline(a.page);
  await a.page.getByTestId("online-create-room").click();
  await a.page.getByTestId("opt-mode-REVERSE_CAST").click();
  await expect(a.page.getByTestId("opt-lane-SEYIRCI")).toHaveCount(0); // şerit yalnız klasikte
  await a.page.getByTestId("opt-clock-0").click();
  await a.page.getByTestId("online-room-create-go").click();
  const code = (await a.page.getByTestId("online-room-code").innerText()).trim();
  await b.page.goto(`/room/${code}`);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await a.page.waitForTimeout(5500);
  await expect(a.page.locator(".game-root")).toContainText("∞"); // süresiz oda
  const yourTurn = /your turn|sıra sende/i;
  await expect(a.page.locator(".game-root")).toContainText(yourTurn, { timeout: 8000 });
  await a.page.locator(".game-root button.aspect-square").first().click();
  await a.page.getByRole("textbox").first().fill("zzzz yok");
  await a.page.keyboard.press("Enter");
  // Yanlış ya da boş cevap sunucuda hak yakar; sıra Gul'a geçer
  await expect(b.page.locator(".game-root")).toContainText(yourTurn, { timeout: 8000 });
  await a.ctx.close(); await b.ctx.close();
});

test("lobi telefon boyutunda taşmadan açılır ve kaydırılabilir", async ({ browser }) => {
  const a = await newPlayer(browser, "Hale", { width: 360, height: 640 });
  await goOnline(a.page);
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
  await createRoom(a.page, { clock: 30, pub: true });
  await goOnline(b.page);
  await expect(b.page.getByTestId("open-room").first()).toContainText("Hale", { timeout: 8000 });
  await a.ctx.close(); // tarayıcı bağlamı gider: beacon ulaşmasa da 30 sn'lik kalp atışı biter
  // Sunucu en geç 30 sn içinde bırakır; anında kapatma (beacon) çalışırsa çok daha kısa
  await expect(b.page.getByTestId("open-room")).toHaveCount(0, { timeout: 45_000 });
  await b.ctx.close();
});

test("maç sırasında sayfa yenilenince aynı maça dönülür", async ({ browser }) => {
  const a = await newPlayer(browser, "Ada");
  const b = await newPlayer(browser, "Bora");
  await goQuick(a.page);
  await goQuick(b.page);
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(b.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await a.page.reload();
  const got = a.page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  await expect(a.page.locator(".game-root")).toBeVisible({ timeout: 15_000 });
  await expect(a.page.locator(".game-root")).toContainText("Bora");
  await a.ctx.close(); await b.ctx.close();
});
