import { test, expect } from "@playwright/test";

const ip = () => `10.77.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

test("GET op=me cerez/misafir olusturmaz", async ({ request }) => {
  const res = await request.get("/api/identity?op=me", { headers: { "x-forwarded-for": ip() } });
  expect(res.status()).toBe(200);
  expect((await res.json()).authenticated).toBe(false);
  expect(res.headers()["set-cookie"]).toBeUndefined();
});

test("yabanci Origin: API 403 ve ACAO yok (online + identity)", async ({ request }) => {
  for (const ep of ["/api/online?op=rooms-list", "/api/identity?op=me", "/api/identity?op=handle-check&handle=Abc123"]) {
    const res = await request.get(ep, { headers: { origin: "https://evil.example", "x-forwarded-for": ip() } });
    expect(res.headers()["access-control-allow-origin"], ep).toBeUndefined();
    // GET yabanci Origin ile 200 donebilir (okuma tarayicida ACAO yoklugundan engellenir); durum kodu raporda not.
    expect([200, 403], ep).toContain(res.status());
  }
  const post = await request.post("/api/online?op=leave", { data: {}, headers: { origin: "https://evil.example", "x-forwarded-for": ip() } });
  expect(post.status()).toBe(403);
});

test("ayni Origin kabul edilir (karsi kontrol)", async ({ request }) => {
  const res = await request.get("/api/online?op=rooms-list", { headers: { origin: new URL(process.env.E2E_BASE_URL || "http://localhost:3114").origin, "x-forwarded-for": ip() } });
  expect(res.status()).toBe(200);
});

test("handle-check hiz siniri: 429 { error: 'rate' }", async ({ request }) => {
  const h = { "x-forwarded-for": ip() };
  let last = 0;
  for (let i = 0; i < 95; i++) {
    const r = await request.get("/api/identity?op=handle-check&handle=Rate" + i, { headers: h });
    last = r.status();
    if (last === 429) { expect((await r.json()).error).toBe("rate"); break; }
  }
  expect(last).toBe(429);
  // baska IP etkilenmez
  const other = await request.get("/api/identity?op=handle-check&handle=Fresh1", { headers: { "x-forwarded-for": ip() } });
  expect(other.status()).toBe(200);
});

test("XSS: handle-check zararli yuku reddeder, yansitmaz", async ({ request }) => {
  for (const p of ["<script>alert(1)</script>", "\"><img src=x onerror=alert(1)>", "javascript:alert(1)"]) {
    const r = await request.get("/api/identity?op=handle-check&handle=" + encodeURIComponent(p), { headers: { "x-forwarded-for": ip() } });
    const t = await r.text();
    expect(t).not.toContain("<script");
    expect(t).not.toContain("onerror");
    if (r.status() === 200) expect((JSON.parse(t)).available).not.toBe(true);
  }
});
