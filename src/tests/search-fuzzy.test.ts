import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";
import { rankMoviesForQuery, fuzzyMoviesForQuery } from "../content/search/movieTitle";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("FİLM ARAMA: YAZIM HATASI TOLERANSI VE DEVAM FİLMİ NUMARALARI");

const films = MOVIES_DATABASE.filter(m => m.mediaType !== "SERIES");
const top = (q: string) => rankMoviesForQuery(films, q).slice(0, 5).map(m => m.title);

// Yazım hatası: yalnızca boş sonuçta devreye girer
assert(top("Incepton").includes("Inception"), "'Incepton' → Inception (1 harf eksik)");
assert(top("Inceptoin").includes("Inception"), "'Inceptoin' → Inception (harf yer değiştirme)");
assert(top("Interstelar").includes("Interstellar"), "'Interstelar' → Interstellar");
assert(top("Gladyator").length === 0 || top("Gladyator").includes("Gladiator"), "'Gladyator' ya Gladiator döner ya da boş (rastgele film önermez)");
assert(top("xqzvw").length === 0, "anlamsız sorgu boş döner");
assert(fuzzyMoviesForQuery(films, "abc").length === 0, "3 harften kısa sorgu bulanık aranmaz");

// Normal arama bozulmadı: tam eşleşme bulanık yola düşmez
assert(top("Inception")[0] === "Inception", "tam başlık hâlâ ilk sırada");
assert(top("dark knight").includes("The Dark Knight"), "'dark knight' → The Dark Knight");
assert(top("baslangic").includes("Inception"), "aksansız Türkçe ad ('baslangic') → Inception");

// Devam filmi numaraları
assert(top("godfather 2").includes("The Godfather Part II"), "'godfather 2' → The Godfather Part II");
assert(top("godfather ii").includes("The Godfather Part II"), "'godfather ii' → The Godfather Part II");
assert(top("godfather part two").includes("The Godfather Part II"), "'godfather part two' → The Godfather Part II");
assert(top("seven").includes("Se7en"), "'seven' → Se7en (takma ad)");

// Sahte pozitif koruması: bulanık sonuç en fazla 5 aday
assert(fuzzyMoviesForQuery(films, "Incepton").length <= 5, "bulanık sonuç en fazla 5 aday");

console.log(`\nSEARCH FUZZY RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
