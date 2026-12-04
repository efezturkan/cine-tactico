import {
  sanitizeStoredProfile,
  parseStoredProfile,
  serializeProfile,
  isNewerSchema,
  PROFILE_SCHEMA_VERSION,
  applyProfileMigrations,
  generatePlayerTag,
  PLAYER_TAG_RE,
} from "../utils/profileStore";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("YEREL PROFİL KAYDI: BOZUK VERİYE DAYANIKLI");

const good = { username: "Efe", wins: 3, losses: 2, dailyStreak: 4, lastStreakDateUtc: "2026-11-24", lastFiveMatches: ["W", "L", "W"] };
const ok = sanitizeStoredProfile(good);
assert(ok.wins === 3 && ok.dailyStreak === 4 && ok.username === "Efe", "sağlam kayıt aynen alınır");

const evil = sanitizeStoredProfile({ wins: "abc", losses: -5, draws: NaN, dailyStreak: 2.9, username: "   ", lastStreakDateUtc: "yarın", lastFiveMatches: ["W", "X", 7, "L"], matchHistory: "x", powerups: [1], isPro: "yes" });
assert(evil.wins === undefined && evil.losses === undefined && evil.draws === undefined, "yanlış türde ya da negatif sayılar alınmaz (NaN ekrana gelmez)");
assert(evil.dailyStreak === 2, "ondalık tamsayıya iner");
assert(evil.username === undefined && evil.lastStreakDateUtc === undefined, "boş ad ve bozuk tarih alınmaz");
assert(JSON.stringify(evil.lastFiveMatches) === JSON.stringify(["W", "L"]), "diziler yalnızca geçerli öğeleri tutar");
assert(evil.matchHistory === undefined, "yanlış türdeki yapı alanları alınmaz");

const long = sanitizeStoredProfile({ username: "A".repeat(200) });
assert(long.username?.length === 24, "kullanıcı adı 24 karakterle sınırlı");

// Prototip kirletme ve bilinmeyen alanlar
const polluted = sanitizeStoredProfile(JSON.parse('{"__proto__":{"admin":true},"constructor":{"x":1},"hack":1,"wins":1}'));
assert(({} as Record<string, unknown>).admin === undefined && !("hack" in polluted) && polluted.wins === 1, "bilinmeyen alanlar ve __proto__ alınmaz");

// Biçim dayanıklılığı
assert(Object.keys(parseStoredProfile("{bozuk json")).length === 0, "bozuk JSON çökertmez, varsayılanlar kullanılır");
assert(Object.keys(parseStoredProfile(null)).length === 0 && Object.keys(parseStoredProfile("[1,2]")).length === 0 && Object.keys(parseStoredProfile("\"x\"")).length === 0, "boş, dizi ya da düz metin kayıt yok sayılır");
const newer = JSON.stringify({ wins: 9, schemaVersion: PROFILE_SCHEMA_VERSION + 1 });
assert(Object.keys(parseStoredProfile(newer)).length === 0, "daha yeni sürümün kaydı yarım yüklenmez (reddedilir)");

// Gidiş-dönüş
const full = { username: "Efe", wins: 5, dailyStreak: 2, lastFiveMatches: ["W"] } as never;
const rt = parseStoredProfile(serializeProfile(full));
assert(rt.wins === 5 && rt.dailyStreak === 2 && rt.username === "Efe", "yaz-oku gidiş dönüşü alanları korur");
assert(JSON.parse(serializeProfile(full)).schemaVersion === PROFILE_SCHEMA_VERSION, "yazılan kayıt sürüm damgalıdır");

assert(isNewerSchema(newer) && !isNewerSchema(serializeProfile(full)) && !isNewerSchema(null) && !isNewerSchema("{bozuk"), "daha yeni sürüm kaydı tanınır (üzerine yazılmaz)");

// Göç zinciri: adımlar sırayla uygulanır, sürüm damgası her adımda artar, eksik adımda kayıt bozulmadan kalır
const steps = {
  1: (d: Record<string, unknown>) => ({ ...d, level2: true }),
  2: (d: Record<string, unknown>) => ({ ...d, level3: true }),
};
const migrated = applyProfileMigrations({ schemaVersion: 1, wins: 4 }, steps, 3);
assert(migrated.level2 === true && migrated.level3 === true && migrated.schemaVersion === 3 && migrated.wins === 4, "göç zinciri v1 -> v2 -> v3 sırayla çalışır ve alanları korur");
const noStep = applyProfileMigrations({ schemaVersion: 1, wins: 4 }, {}, 3);
assert(noStep.wins === 4 && noStep.schemaVersion === 1, "eksik göç adımında kayıt olduğu gibi kalır (çökmez)");
const stamp = applyProfileMigrations({ wins: 1 }, steps, 2);
assert(stamp.level2 === true && stamp.schemaVersion === 2, "sürüm damgasız kayıt v1 sayılır");
assert(parseStoredProfile(serializeProfile({ ...sanitizeStoredProfile({ wins: 2 }) } as never)).wins === 2, "bugünkü sürümde okuma-yazma gidiş dönüşü değişmez");

// v1 -> v2 Gerçek Şema Göçü: guestName + silinemez CC-XXXXXX etiketi
const v1Legacy = JSON.stringify({ schemaVersion: 1, username: "Sinefil #3095", wins: 7, dailyStreak: 4 });
const v2Migrated = parseStoredProfile(v1Legacy);
assert(v2Migrated.guestName === "Sinefil" && v2Migrated.username === "Sinefil", "v1 varsayılan #3095 eki ayrılır ve guestName='Sinefil' olur");
assert(typeof v2Migrated.playerTag === "string" && PLAYER_TAG_RE.test(v2Migrated.playerTag), "v1->v2 göçünde kalıcı CC-XXXXXX playerTag üretilir");
assert(v2Migrated.wins === 7 && v2Migrated.dailyStreak === 4, "v1->v2 göçünde galibiyet ve seri korunur");

const v1Custom = JSON.stringify({ schemaVersion: 1, username: "KubrickFan", wins: 2 });
const v2Custom = parseStoredProfile(v1Custom);
assert(v2Custom.guestName === "KubrickFan" && v2Custom.username === "KubrickFan" && PLAYER_TAG_RE.test(v2Custom.playerTag ?? ""), "özel isim v1->v2 göçünde bozulmaz ve playerTag eklenir");

const tagSample = generatePlayerTag(() => 0.15);
assert(PLAYER_TAG_RE.test(tagSample), "generatePlayerTag geçerli CC-XXXXXX üretir");

console.log(`\nPROFILE STORE RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
