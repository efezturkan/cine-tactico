const { resolveAppTarget, targetHasOnline } = require("./src/config/appTarget");

const APP_TARGET = resolveAppTarget(process.env.NEXT_PUBLIC_APP_TARGET);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Statik dışa aktarım yalnızca üretim derlemesinde; geliştirme sunucusu bu kısıtı istemez.
  output: process.env.NODE_ENV === "production" ? "export" : undefined,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  // Derleme hedefi: yalnızca izinli hedefler kabul edilir; aksi halde iOS güvenli varsayılan.
  env: {
    NEXT_PUBLIC_APP_TARGET: APP_TARGET,
    // Çevrimiçi/kimlik yüzeyleri: kaynakta `process.env.NEXT_PUBLIC_HAS_ONLINE === "1"` biçiminde yazılır (bkz. appTarget.js)
    NEXT_PUBLIC_HAS_ONLINE: targetHasOnline(APP_TARGET) ? "1" : "0",
    // Asgari sürüm denetimi (bootstrap) için uygulamanın kendi sürümü
    NEXT_PUBLIC_APP_VERSION: require("./package.json").version,
    // App Store bağlantısı (iOS onayı gelince tek yerden açılır): yalnızca https://apps.apple.com/ ile başlayan değer kabul edilir.
    NEXT_PUBLIC_APP_STORE_URL: /^https:\/\/apps\.apple\.com\/[A-Za-z0-9\/_\-.?=&%]+$/.test(process.env.NEXT_PUBLIC_APP_STORE_URL || "") ? process.env.NEXT_PUBLIC_APP_STORE_URL : "",
  },
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
