import { mergeIdentityIntoProfile, PLAYER_TAG_RE } from "../utils/profileStore";
import { fmtOnline, getOnlineDict } from "../web/i18n/onlineDict";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("KİMLİK ↔ YEREL PROFİL: TEK OYUNCU KODU VE OKUNUR ÖZET");

const prev = { username: "Sinefil", guestName: "Sinefil", playerTag: "CC-74E33N", avatarId: "avatar_a", favoriteDirector: "", dailyStreak: 2 };
const ident = { publicCode: "CC-5QS79M", handle: "LensSage", avatarId: "avatar_b", favoriteDirector: null as string | null, dailyStreak: 5 };

// Ana kural: sunucu kodu varsa ekranda tek kod olur
const merged = mergeIdentityIntoProfile(prev, ident);
assert(merged.playerTag === "CC-5QS79M", "sunucu publicCode yerel playerTag'in yerine geçer (iki farklı kod görünmez)");
assert(merged.username === "LensSage" && merged.avatarId === "avatar_b", "ad ve avatar sunucudan gelir");
assert(merged.dailyStreak === 5, "seri yüksek olan korunur");
assert(mergeIdentityIntoProfile(prev, { ...ident, dailyStreak: 0 }).dailyStreak === 2, "sunucu serisi düşükse yerel seri silinmez");

// Düşmanca girdiler
assert(mergeIdentityIntoProfile(prev, { ...ident, publicCode: "" }).playerTag === "CC-74E33N", "boş publicCode yerel etiketi silmez");
assert(mergeIdentityIntoProfile(prev, { ...ident, publicCode: "cc-74e33n" }).playerTag === "CC-74E33N", "biçimi bozuk (küçük harf) kod alınmaz");
assert(mergeIdentityIntoProfile(prev, { ...ident, publicCode: "CC-0OIl1!" }).playerTag === "CC-74E33N", "yasak karakterli kod alınmaz");
assert(mergeIdentityIntoProfile(prev, { ...ident, publicCode: "<script>" }).playerTag === "CC-74E33N", "enjeksiyon benzeri kod alınmaz");
assert(PLAYER_TAG_RE.test(mergeIdentityIntoProfile(prev, ident).playerTag ?? ""), "sonuç her zaman geçerli CC-XXXXXX biçimindedir");
assert(mergeIdentityIntoProfile({ ...prev, playerTag: undefined }, ident).playerTag === "CC-5QS79M", "yerel etiketi hiç olmayan profil sunucu kodunu alır");
const frozen = Object.freeze({ ...prev });
assert(mergeIdentityIntoProfile(frozen, ident) !== frozen && frozen.playerTag === "CC-74E33N", "girdi nesnesi değiştirilmez");
assert(mergeIdentityIntoProfile(merged, ident).playerTag === merged.playerTag, "iki kez uygulamak sonucu değiştirmez (idempotent)");
assert(mergeIdentityIntoProfile(prev, { ...ident, favoriteDirector: "Kubrick" }).favoriteDirector === "Kubrick", "sunucuda favori yönetmen varsa alınır");
assert(mergeIdentityIntoProfile(prev, ident).favoriteDirector === "", "sunucuda yoksa yerel favori silinmez");

// Hesap kartındaki özet: kısaltma yok, her iki dilde okunur cümle
for (const isEn of [false, true]) {
  const tpl = getOnlineDict(isEn).claim.summary;
  const text = fmtOnline(tpl, { matches: 12, wins: 7, streak: 3 });
  assert(!/\{\w+\}/.test(text), `${isEn ? "EN" : "TR"}: özet yer tutucu kalmadan dolar`);
  assert(/12/.test(text) && /7/.test(text) && /3/.test(text), `${isEn ? "EN" : "TR"}: üç sayı da görünür`);
  assert(!/\d\s?[MWS]\b/.test(text), `${isEn ? "EN" : "TR"}: tek harfli kısaltma (M/W/S) yok`);
}
assert(fmtOnline(getOnlineDict(false).claim.summary, { matches: 1, wins: 0, streak: 0 }) === "1 maç · 0 galibiyet · 0 gün seri", "TR özet tam metni");

console.log(`\nIDENTITY PROFILE SYNC RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
