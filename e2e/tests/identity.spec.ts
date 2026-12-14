import { test, expect } from "@playwright/test";

let ipSeq = 100;
const nextIp = () => `10.55.1.${(++ipSeq % 240) + 10}`;
const runTag = Math.floor(100 + Math.random() * 899);

test("ilk ziyarette pop-up yok, GET /api/identity?op=me misafir oluşturmaz", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    extraHTTPHeaders: { "x-forwarded-for": nextIp() },
  });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  const mePromise = page.waitForResponse((r) => r.url().includes("/api/identity?op=me"));
  await page.goto("/");
  const meRes = await mePromise;
  expect(meRes.status()).toBe(200);
  const meJson = await meRes.json();
  expect(meJson.authenticated).toBe(false);
  expect(await page.getByTestId("quick-identity-card").count()).toBe(0);
  expect(errors).toEqual([]);
  await ctx.close();
});

test("ilk Online girişte Hızlı Kimlik Kartı, ASCII kontrolü, bekleme odası QR/maske ve profil silme", async ({ browser }) => {
  const customHandle = `CineTest_${runTag}`;
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    extraHTTPHeaders: { "x-forwarded-for": nextIp() },
  });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  await page.goto("/");
  const got = page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();

  await page.getByTestId("desktop-nav-online").click();
  await expect(page.getByTestId("quick-identity-card")).toBeVisible({ timeout: 8000 });

  // Yeni Öneri çalışır
  const initialVal = await page.getByTestId("quick-identity-input").inputValue();
  await page.getByTestId("quick-identity-suggest").click();
  await expect(page.getByTestId("quick-identity-input")).not.toHaveValue(initialVal, { timeout: 4000 });

  // Türkçe / non-ASCII karakter reddedilir
  await page.getByTestId("quick-identity-input").fill("EfeŞahin");
  await expect(page.getByTestId("quick-identity-continue")).toBeDisabled();

  // Geçerli benzersiz ASCII @handle onaylanır
  await page.getByTestId("quick-identity-input").fill(customHandle);
  await expect(page.getByTestId("quick-identity-continue")).toBeEnabled({ timeout: 5000 });
  await page.getByTestId("quick-identity-continue").click();
  await expect(page.getByTestId("quick-identity-card")).toBeHidden({ timeout: 5000 });
  await expect(page.getByTestId("online-nick-display")).toContainText(`@${customHandle}`);

  // Tam davet URL'si yapıştırmada 6 haneli kodu ayıklar
  const codeInp = page.getByTestId("online-code-input");
  await codeInp.fill("https://crosscutgame.vercel.app/room/7K9P2A");
  await expect(codeInp).toHaveValue("7K9P2A");

  // Oda kur: 2 koltuklu kart ve yayıncı maske düğmesi görünür
  await page.getByTestId("online-create-room").click();
  await page.getByTestId("online-room-create-go").click();
  await expect(page.getByTestId("online-room-seats")).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId("online-room-seats")).toContainText(`@${customHandle}`);
  // QR bilerek kaldırıldı (6da0c7b): davet bağlantısı online-room-link ile verilir.
  const realCode = (await page.getByTestId("online-room-code").innerText()).trim();
  expect(realCode).toMatch(/^[A-Z2-9]{6}$/);

  await page.getByTestId("online-mask-toggle").click();
  await expect(page.getByTestId("online-room-code")).toHaveText("●●●●●●");

  // Sayfa yenilenince bekleyen oda ve kimlik korunur
  await page.reload();
  await expect(page.getByTestId("online-room-code")).toHaveText(realCode, { timeout: 10_000 });
  await page.getByTestId("online-cancel").click();

  // Sinefil Kartı (/profile): @handle, public_code ve hesap silme
  await page.getByTestId("desktop-nav-profile").click();
  await expect(page.getByTestId("claimed-identity-card")).toContainText(`@${customHandle}`);
  await expect(page.getByTestId("profile-copy-code-btn")).toBeVisible();

  await page.getByTestId("claim-manage-toggle").click();
  await page.getByTestId("claim-delete-start-btn").click();
  await page.getByTestId("claim-delete-word").fill("DELETE");
  await page.getByTestId("claim-delete-confirm-btn").click();
  await expect.poll(async () => page.evaluate(async () => {
    const r = await fetch("/api/identity?op=me", { credentials: "same-origin" });
    return (await r.json()).authenticated;
  }), { timeout: 10_000 }).toBe(false);
  const meAfterDelete = await page.evaluate(async () => {
    const r = await fetch("/api/identity?op=me", { credentials: "same-origin" });
    return r.json();
  });
  expect(meAfterDelete.authenticated).toBe(false);
  expect(errors).toEqual([]);
  await ctx.close();
});

for (const vp of [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "tablet-820", width: 820, height: 1180 },
  { name: "mobile-390", width: 390, height: 844 },
]) {
  test(`kimlik & lobi görünümünde taşma ve hata yok (${vp.name})`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      extraHTTPHeaders: { "x-forwarded-for": nextIp() },
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
    await page.goto("/room");
    await expect(page.getByTestId("online-choose")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId("quick-identity-card")).toBeVisible({ timeout: 8000 });
    const noHScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    expect(noHScroll).toBe(true);
    expect(errors).toEqual([]);
    await ctx.close();
  });
}

test("kimlik servisi 503 dönerse: ana sayfa, Online girişi ve Profil çökmez, kullanıcıya dürüst mesaj çıkar", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, extraHTTPHeaders: { "x-forwarded-for": nextIp() } });
  const page = await ctx.newPage();
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  await page.route("**/api/identity**", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "IDENTITY_UNAVAILABLE" }) })
  );
  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  await page.goto("/");
  const got = page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  await expect(page.getByTestId("desktop-nav-online")).toBeVisible();

  await page.getByTestId("desktop-nav-online").click();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId("quick-identity-card")).toBeVisible();
  await page.getByTestId("quick-identity-continue").click();
  await expect(page.getByTestId("quick-identity-card")).toContainText(/temporarily unavailable|geçici olarak kapalı/i, { timeout: 5000 });
  await expect(page.getByTestId("quick-identity-card")).not.toContainText(/Connection error|Bağlantı hatası/);
  // Uygulama yaşıyor: üst menü hâlâ var, beyaz ekran yok
  await expect(page.getByTestId("desktop-nav-online")).toBeVisible();

  await page.getByTestId("desktop-nav-profile").click();
  await page.waitForTimeout(1000);
  await expect(page.getByTestId("desktop-nav-profile")).toBeVisible();
  expect(pageErrors).toEqual([]);
  await ctx.close();
});

test("kimlik servisi 429 (hız sınırı) dönerse kullanıcı 'çok fazla deneme' mesajını görür, 'Bağlantı hatası' değil", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, extraHTTPHeaders: { "x-forwarded-for": nextIp() } });
  const page = await ctx.newPage();
  await page.route("**/api/identity?op=session", (route) =>
    route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ error: "rate" }) })
  );
  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  await page.goto("/");
  const got = page.getByRole("button", { name: /got it|anladım/i });
  if (await got.first().isVisible().catch(() => false)) await got.first().click();
  await page.getByTestId("desktop-nav-online").click();
  await expect(page.getByTestId("quick-identity-card")).toBeVisible();
  await page.getByTestId("quick-identity-continue").click();
  await expect(page.getByTestId("quick-identity-card")).toContainText(/Too many attempts|çok fazla deneme/i, { timeout: 5000 });
  await expect(page.getByTestId("quick-identity-card")).not.toContainText(/Connection error|Bağlantı hatası/);
  await ctx.close();
});

test("geç gelen eski handle kontrolü, sonradan yazılan geçersiz ismi 'Uygun' yapmaz", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => sessionStorage.setItem("crosscut_splash_seen", "1"));
  // handle-check yanıtını bilerek geciktir: istek uçuştayken kullanıcı geçersiz isim yazar.
  await page.route("**/api/identity?op=handle-check*", async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ available: true, canonical: "x" }) });
  });
  await page.goto("/");
  await page.getByTestId("desktop-nav-online").click();
  const input = page.getByTestId("quick-identity-input");
  await expect(page.getByTestId("quick-identity-card")).toBeVisible({ timeout: 8000 });
  await input.fill("ValidName77");
  await page.waitForTimeout(500); // 220 ms bekleme geçti, istek yolda
  await input.fill("EfeŞahin");
  await page.waitForTimeout(2200); // eski yanıt şimdi döner
  await expect(page.getByTestId("quick-identity-continue")).toBeDisabled();
  await expect(page.getByTestId("quick-identity-status")).not.toContainText(/Uygun|Available/);
  await ctx.close();
});
