// Sistemik kapanış regresyonu: ilk kare dil, HIG 44px, görünür h1, güvenli alan boşluğu, terim sızıntısı.
import { readFileSync } from "node:fs";

let passed = 0, failed = 0;
const assert = (c: boolean, m: string) => { if (c) passed++; else { failed++; console.error("FAIL:", m); } };
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

// 1. İlk kare dil: sunucu varsayılanı html lang ile aynı, kayıtlı dil boyamadan ÖNCE (layout effect) uygulanır
const lang = read("src/i18n/LanguageContext.tsx");
const layout = read("src/app/layout.tsx");
assert(/DEFAULT_SSR_LOCALE: Locale = "en"/.test(lang), "SSR varsayılan dil en");
assert(/<html lang="en"/.test(layout), "layout html lang=en SSR varsayılanıyla aynı");
assert(/useIsoLayoutEffect\(\(\) => \{/.test(lang) && /useLayoutEffect : useEffect/.test(lang), "kayıtlı dil useLayoutEffect ile ilk boyamadan önce okunur");
assert(/document\.documentElement\.lang = resolved/.test(lang) && /document\.documentElement\.lang = newLocale/.test(lang), "html lang aktif dille eşlenir (ilk yükleme + değişim)");
assert(!/useState<Locale>\("tr"\)/.test(lang), "başlangıç state'i tr'ye sabit değil");

// 2. Apple HIG 44pt: hızlı kimlik kartı kontrolleri
const qic = read("src/web/identity/client/QuickIdentityCard.tsx");
assert(!/className="[^"]*\bh-(9|10)\b[^"]*"/.test(qic), "QuickIdentityCard: h-9/h-10 kontrol yok (>=44px = h-11)");
assert((qic.match(/\bh-11\b/g) || []).length >= 3, "QuickIdentityCard: input, Suggest ve Continue h-11");

// 3. Her görünümde tam 1 görünür h1 (web mobil kabuğu dahil): koşullu <p> yok
const home = read("src/components/HomeScreen.tsx");
assert(/<h1 className="flex justify-center" translate="no"><BrandLockup/.test(home), "mobil kabuk her hedefte h1 taşır");
assert(!/<p className="flex justify-center" translate="no"><BrandLockup/.test(home), "web mobil kabukta h1 yerine p yok");
assert(/data-testid="desktop-hero-title"/.test(read("src/components/DesktopHome.tsx")) && /<h1[\s\S]{0,60}data-testid="desktop-hero-title"/.test(read("src/components/DesktopHome.tsx")), "masaüstü kabuğu kendi h1'ini taşır");

// 4. Yatay/dar ekran: alt çubuk için güvenli alan dahil alt boşluk
assert((home.match(/env\(safe-area-inset-bottom\)/g) || []).length >= 3, "HomeScreen: üç yükseklik kademesinde safe-area alt boşluğu");

// 5. Terim bütünlüğü: kullanıcıya görünen koddan eski/sızan etiketler
const leaks = ["Cinephile Concept", "CROSS·CUT", "Tahtalar"];
for (const f of ["src/components/HomeScreen.tsx", "src/components/DesktopHome.tsx", "src/components/GameSelectScreen.tsx"]) {
  const s = read(f);
  for (const l of leaks) assert(!s.includes(l), `${f}: sızıntı "${l}" yok`);
}

console.log(`SYSTEMIC FIXES RESULT: ${passed}/${passed + failed} PASSED`);
if (failed) process.exit(1);
