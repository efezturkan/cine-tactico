/* F10: Dört Favori Film. Yalnız metin (afiş yok), en çok 4, tekrarsız, biçim sunucuda doğrulanır. */
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FavoritesPanel } from "../web/identity/client/FavoritesPanel";
import { setFavorites, newProgress, toProgressView } from "../core/progression";
import { memoryIdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { memoryStore } from "../web/online/server/store";
import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const ids = MOVIES_DATABASE.slice(0, 5).map((m) => m.id);

const src = readFileSync("src/web/identity/client/FavoritesPanel.tsx", "utf8");
ok("panel: afiş/görsel yok (img, poster, url yok)", !/<img|poster|https?:\/\//i.test(src));
ok("panel: #hex ve sahte italik yok", !/#[0-9a-fA-F]{6}\b/.test(src) && !/\bitalic\b/.test(src));

const base = newProgress();
ok("4 film kabul", setFavorites(base, ids.slice(0, 4))?.favorites?.length === 4);
ok("5 film reddedilir", setFavorites(base, ids) === null);
ok("tekrar reddedilir", setFavorites(base, [ids[0], ids[0]]) === null);
ok("bozuk kimlik reddedilir", setFavorites(base, ["a b"]) === null && setFavorites(base, ["<script>"]) === null && setFavorites(base, ["x".repeat(49)]) === null);
ok("boş liste temizler", setFavorites({ ...base, favorites: [ids[0]] }, [])?.favorites?.length === 0);

const v = toProgressView({ ...base, favorites: [ids[0], ids[1]] });
const html = renderToStaticMarkup(React.createElement(FavoritesPanel, { p: v, isEn: false, busy: false, onSave: () => {} }));
ok("render: iki film adı ve yılı, iki boş yuva", html.includes(MOVIES_DATABASE[0].title.replace(/&/g, "&amp;").slice(0, 5)) && (html.match(/Film ekle/g) ?? []).length === 2);
ok("render: bilinmeyen kimlik görünmez, çökmez", !renderToStaticMarkup(React.createElement(FavoritesPanel, { p: { ...v, favorites: ["yok_boyle_film"] }, isEn: true, busy: false, onSave: () => {} })).includes("yok_boyle_film"));

async function server() {
  const db = memoryIdentityDb(() => NOW);
  const store = memoryStore();
  const mk = (body: unknown, cookie = "") => handleIdentity(
    new Request("https://crosscut.test/api/identity?op=favorites-set", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.5.5.5", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }),
    { db, store, secret: "test-session-secret-0123456789abcdef", now: NOW },
  );
  const s = await handleIdentity(new Request("https://crosscut.test/api/identity?op=session", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.5.5.5" }, body: JSON.stringify({ client_nonce: "nonce_fav_000000001" }) }), { db, store, secret: "test-session-secret-0123456789abcdef", now: NOW });
  const cookie = (s.headers.get("set-cookie") || "").match(/(cc_sid=[^;]+)/)![1];
  ok("uç: oturumsuz 401", (await mk({ ids: [] })).status === 401);
  ok("uç: 5 film ve bozuk girdi 400", (await mk({ ids }, cookie)).status === 400 && (await mk({ ids: "x" }, cookie)).status === 400 && (await mk({ ids: ["a b"] }, cookie)).status === 400);
  ok("uç: tekrar 409", (await mk({ ids: [ids[0], ids[0]] }, cookie)).status === 409);
  const r = await mk({ ids: ids.slice(0, 3) }, cookie);
  const b = (await r.json()) as any;
  ok("uç: 200 ve görünümde sıralı kimlikler", r.status === 200 && JSON.stringify(b.progress.favorites) === JSON.stringify(ids.slice(0, 3)));
}
server().then(() => { console.log(fail ? `\n${fail} kaldı` : "\nHEPSİ GEÇTİ"); if (fail) process.exit(1); });
