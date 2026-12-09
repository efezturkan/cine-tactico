import { existsSync, readFileSync } from "node:fs";
import { notFoundCopy, resolveNotFoundLang } from "../lib/notFoundCopy";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

console.log("404 SAYFASI");
assert(resolveNotFoundLang("tr", "en-US") === "tr", "kayıtlı tr, tarayıcı en: tr");
assert(resolveNotFoundLang("en", "tr-TR") === "en", "kayıtlı en, tarayıcı tr: en");
assert(resolveNotFoundLang(null, "en-GB") === "en", "kayıt yok, tarayıcı en: en");
assert(resolveNotFoundLang(null, "tr-TR") === "tr", "kayıt yok, tarayıcı tr: tr");
assert(resolveNotFoundLang(null, undefined) === "tr", "hiçbir sinyal yok: tr (yasal sayfalarla aynı varsayılan)");
assert(resolveNotFoundLang("xx", "ar-SA") === "tr", "geçersiz kayıt ve başka dil: tr");
for (const l of ["tr", "en"] as const) {
  const c = notFoundCopy(l);
  assert(c.title.length > 3 && c.body.length > 10 && c.home.length > 3, `${l}: başlık, açıklama ve geri dönüş metni dolu`);
}
assert(notFoundCopy("tr").title !== notFoundCopy("en").title, "TR ve EN metinleri farklı");
assert(!/[\uD83C-\uD83E][\uDC00-\uDFFF]/.test(JSON.stringify([notFoundCopy("tr"), notFoundCopy("en")])), "emoji yok");

assert(existsSync("src/app/not-found.tsx"), "src/app/not-found.tsx var");
const src = existsSync("src/app/not-found.tsx") ? readFileSync("src/app/not-found.tsx", "utf8") : "";
assert(/href="\/"/.test(src), "ana sayfaya dönüş bağlantısı var");
assert(/min-h-\[44px\]/.test(src), "dönüş bağlantısı 44 px hedef");
assert(/documentElement\.lang/.test(src), "html lang seçilen dile ayarlanır");
assert(!/\/terms|\/delete-account|supabase/.test(src), "çevrimdışı iOS paketine çevrimiçi iz sokmaz");

console.log(`\n${passed} geçti, ${failed} kaldı`);
if (failed > 0) process.exit(1);
