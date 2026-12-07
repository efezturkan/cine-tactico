import {
  parseRoute, routeToPath, routeToMode, modeToRoute, listStaticSlugs,
  editionToDateKey, currentEdition, getRouteMeta,
} from "../lib/webRoutes";
import { getDailyEditionNumber } from "../utils/dateUtils";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

console.log("WEB ROTALARI");

assert(parseRoute("/")?.name === "HOME" && parseRoute("")?.name === "HOME", "kök ve boş yol ana sayfa");
assert(parseRoute("/classic")?.name === "CLASSIC" && parseRoute("/classic/")?.name === "CLASSIC", "sondaki / yok sayılır");
assert(parseRoute("/reverse?x=1#y")?.name === "REVERSE", "sorgu ve parça yok sayılır");
for (const [p, n] of [["/concept", "CONCEPT"], ["/boards", "BOARDS"], ["/profile", "PROFILE"], ["/daily", "DAILY"], ["/archive", "ARCHIVE"], ["/stats", "STATS"]] as const) {
  assert(parseRoute(p)?.name === n, `${p} tanınır`);
}
assert(parseRoute("/daily/42")?.edition === 42, "/daily/42 numarayı verir");
assert(parseRoute("/daily/0") === null && parseRoute("/daily/abc") === null && parseRoute("/daily/-3") === null && parseRoute("/daily/1/2") === null, "geçersiz günlük yolları reddedilir");
assert(parseRoute("/nope") === null && parseRoute("/../etc") === null, "bilinmeyen yol null");

for (const p of ["/", "/classic", "/reverse", "/concept", "/boards", "/profile", "/daily", "/archive", "/stats", "/daily/7"]) {
  assert(routeToPath(parseRoute(p)!) === p, `${p} gidiş-dönüş tutarlı`);
}

assert(routeToMode({ name: "CLASSIC" }) === "CLASSIC" && routeToMode({ name: "REVERSE" }) === "REVERSE_CAST" && routeToMode({ name: "CONCEPT" }) === "CINE_CONCEPT" && routeToMode({ name: "STATS" }) === null, "yoldan mod eşlemesi");
assert(modeToRoute("SINEFIL").name === "CONCEPT" && modeToRoute("REVERSE_CAST").name === "REVERSE", "moddan yol eşlemesi");

// Günlük numara ↔ tarih: ana ekrandaki NO.xx ile aynı sayı
const launch = new Date(Date.UTC(2026, 10, 5));
assert(currentEdition(launch) === 1 && editionToDateKey(1) === "2026-11-05", "NO.1 = lansman günü 2026-11-05");
assert(editionToDateKey(28) === "2026-12-02", "NO.28 = 2026-12-02");
const sample = new Date(Date.UTC(2026, 11, 2, 23, 59));
assert(String(currentEdition(sample)) === getDailyEditionNumber(sample).replace(/^0+/, ""), "currentEdition, dateUtils ile aynı sayıyı verir");

const slugs = listStaticSlugs(5);
const flat = slugs.map(s => "/" + s.slug.join("/"));
assert(flat.includes("/") || slugs.some(s => s.slug.length === 0), "statik liste kökü içerir");
assert(["/classic", "/reverse", "/concept", "/boards", "/profile", "/daily", "/archive", "/stats", "/daily/1", "/daily/5"].every(p => flat.includes(p)), "statik liste tüm rotaları ve günlük 1..5'i içerir");
assert(!flat.includes("/daily/6") && new Set(flat).size === flat.length, "fazla ya da yinelenen yol yok");

for (const n of ["CLASSIC", "REVERSE", "CONCEPT", "BOARDS", "PROFILE", "ARCHIVE", "STATS", "DAILY"] as const) {
  const m = getRouteMeta({ name: n });
  assert(m.title.length > 10 && m.title.length <= 70 && m.description.length >= 60 && m.description.length <= 170, `${n} başlık ≤70, açıklama 60-170 karakter`);
}
const titles = new Set(["CLASSIC", "REVERSE", "CONCEPT", "BOARDS", "PROFILE", "ARCHIVE", "STATS", "DAILY"].map(n => getRouteMeta({ name: n as never }).title));
assert(titles.size === 8, "başlıklar benzersiz");

assert(parseRoute("/room")?.name === "ROOM" && !parseRoute("/room")?.code, "/room kodsuz oda sayfası");
assert(parseRoute("/room/k7m2pq")?.code === "K7M2PQ", "/room/KOD kodu büyük harfe çevirir");
assert(parseRoute("/room/AB") === null && parseRoute("/room/ABC123/x") === null, "geçersiz oda yolu tanınmaz");
assert(routeToPath({ name: "ROOM", code: "K7M2PQ" }) === "/room/K7M2PQ", "oda yolu geri çevrilir");
assert(parseRoute("/constructor") === null && parseRoute("/__proto__") === null && parseRoute("/toString") === null, "prototip anahtarları rota sayılmaz");
console.log(`\nWEB ROUTES RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
