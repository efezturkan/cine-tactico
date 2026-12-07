import { test, expect } from "@playwright/test";

// Sayfa içi CSP (satır içi betik özetleri) gerçek tarayıcıda ihlal üretmemeli ve 'unsafe-inline' içermemeli.
const PAGES = ["/", "/boards", "/daily", "/archive", "/stats", "/profile", "/privacy", "/terms", "/support", "/delete-account"];

for (const path of PAGES) {
  test(`CSP ihlali yok ve script-src unsafe-inline içermez: ${path}`, async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __csp: string[] }).__csp = [];
      document.addEventListener("securitypolicyviolation", (e) => {
        (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
      });
    });
    const consoleCsp: string[] = [];
    page.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) consoleCsp.push(m.text()); });
    const res = await page.goto(path, { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    const meta = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    expect(meta).toBeTruthy();
    const scriptSrc = /script-src[^;]*/.exec(meta!)?.[0] ?? "";
    expect(scriptSrc).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
    expect(meta).toMatch(/object-src 'none'/);
    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(consoleCsp).toEqual([]);
  });
}

test("hidrasyon CSP altında çalışır: ana sayfa etkileşimli", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("main, [role=main], #__next").first()).toBeVisible();
  expect(await page.locator("button").count()).toBeGreaterThan(3);
});
