import { sanitizeStoredProfile, parseStoredProfile, serializeProfile, isNewerSchema, PROFILE_SCHEMA_VERSION, applyProfileMigrations } from "../utils/profileStore";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("YEREL PROFİL KAYDI: BOZUK VERİYE DAYANIKLI");

const good = { username: "Efe", wins: 3, losses: 2, reelsBalance: 355, dailyStreak: 4, lastStreakDateUtc: "2026-11-24", lastFiveMatches: ["W", "L", "W"], unlockedAvatars: ["a", "b"] };
const ok = sanitizeStoredProfile(good);
assert(ok.wins === 3 && ok.reelsBalance === 355 && ok.dailyStreak === 4 && ok.username === "Efe", "sağlam kayıt aynen alınır");

const evil = sanitizeStoredProfile({ wins: "abc", losses: -5, draws: NaN, reelsBalance: 1e30, dailyStreak: 2.9, username: "   ", lastStreakDateUtc: "yarın", lastFiveMatches: ["W", "X", 7, "L"], unlockedAvatars: [1, "ok"], matchHistory: "x", powerups: [1], isPro: "yes" });
assert(evil.wins === undefined && evil.losses === undefined && evil.draws === undefined, "yanlış türde ya da negatif sayılar alınmaz (NaN ekrana gelmez)");
assert(evil.reelsBalance === 1_000_000_000, "devasa sayı makul üst sınıra çekilir");
assert(evil.dailyStreak === 2, "ondalık tamsayıya iner");
assert(evil.username === undefined && evil.lastStreakDateUtc === undefined, "boş ad ve bozuk tarih alınmaz");
assert(JSON.stringify(evil.lastFiveMatches) === JSON.stringify(["W", "L"]) && JSON.stringify(evil.unlockedAvatars) === JSON.stringify(["ok"]), "diziler yalnızca geçerli öğeleri tutar");
assert(evil.matchHistory === undefined && evil.powerups === undefined && evil.isPro === undefined, "yanlış türdeki yapı alanları alınmaz");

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
const full = { username: "Efe", wins: 5, dailyStreak: 2, reelsBalance: 100, lastFiveMatches: ["W"], unlockedAvatars: [] } as never;
const rt = parseStoredProfile(serializeProfile(full));
assert(rt.wins === 5 && rt.dailyStreak === 2 && rt.reelsBalance === 100 && rt.username === "Efe", "yaz-oku gidiş dönüşü alanları korur");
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

// Gerçek zincir: v1 kaydı okununca en uzun seri mevcut seriden doldurulur, yeni kayıt v2 damgalıdır
assert(PROFILE_SCHEMA_VERSION === 2, "şema sürümü 2 (bestStreak)");
const v1 = JSON.stringify({ wins: 3, dailyStreak: 5, schemaVersion: 1 });
assert(parseStoredProfile(v1).bestStreak === 5, "v1 kaydı okununca bestStreak = mevcut seri (5)");
assert(parseStoredProfile(JSON.stringify({ wins: 1 })).bestStreak === 0, "sürüm damgasız ve serisiz kayıtta bestStreak 0");
assert(parseStoredProfile(JSON.stringify({ dailyStreak: 2, bestStreak: 9, schemaVersion: 2 })).bestStreak === 9, "v2 kaydında bestStreak korunur");

console.log(`\nPROFILE STORE RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);
