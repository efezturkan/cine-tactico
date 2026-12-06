/**
 * Derleme hedefi: tek tanım (CommonJS: `next.config.js` de okur). Hedefler:
 * - `web`         : tarayıcı sürümü (masaüstü kabuğu, SEO, çevrimiçi + kimlik)
 * - `ios-offline` : App Store 1.0.x; ağ kodu yok, `release-gate` ham paketi bu hedef için sıkı tarar
 * - `ios-online`  : App Store 1.1.x; web ile aynı API'ye Bearer ile bağlanır, web kabuğu yok
 * - `ios-full`    : eski izinli ad, ayrı davranışı yoktur
 *
 * Kaynak kodda koşullar HER ZAMAN şu üç sabit ifadeden biriyle, doğrudan koşulun içinde yazılır:
 *   process.env.NEXT_PUBLIC_APP_TARGET === "web"         web kabuğu (yerleşim, SEO, kısayollar)
 *   process.env.NEXT_PUBLIC_APP_TARGET === "ios-online"  iOS çevrimiçi derlemesi
 *   process.env.NEXT_PUBLIC_HAS_ONLINE === "1"           çevrimiçi/kimlik yüzeyleri (web ya da ios-online)
 * Sabit ifade olmalıdır: webpack koşulu derleme zamanında çözüp ölü dalın `import`unu bile pakete almaz.
 * İçe aktarılan bir `const` bunu sağlamaz (denendi: `ios-offline` paketinde çevrimiçi kod kalıyor).
 * `NEXT_PUBLIC_HAS_ONLINE` değerini `next.config.js` bu dosyadan türetir; `ios-online.test.ts` tutarlılığı doğrular.
 */
const APP_TARGETS = ["web", "ios-offline", "ios-online", "ios-full"];
const DEFAULT_APP_TARGET = "ios-offline";

/** @param {string | undefined} raw */
function resolveAppTarget(raw) {
  return APP_TARGETS.includes(raw || "") ? raw : DEFAULT_APP_TARGET;
}

/** @param {string} target */
function targetHasOnline(target) {
  return target === "web" || target === "ios-online";
}

module.exports = { APP_TARGETS, DEFAULT_APP_TARGET, resolveAppTarget, targetHasOnline };
