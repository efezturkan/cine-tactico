/** @type {import('next').NextConfig} */
const nextConfig = {
  // Statik dışa aktarım yalnızca üretim derlemesinde; geliştirme sunucusu bu kısıtı istemez.
  output: process.env.NODE_ENV === "production" ? "export" : undefined,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  // Derleme hedefi: yalnızca izinli hedefler kabul edilir; aksi halde iOS güvenli varsayılan.
  env: {
    NEXT_PUBLIC_APP_TARGET: ["web", "ios-full", "ios-offline"].includes(process.env.NEXT_PUBLIC_APP_TARGET || "")
      ? process.env.NEXT_PUBLIC_APP_TARGET
      : "ios-offline",
    // App Store bağlantısı (iOS onayı gelince tek yerden açılır): yalnızca https://apps.apple.com/ ile başlayan değer kabul edilir.
    NEXT_PUBLIC_APP_STORE_URL: /^https:\/\/apps\.apple\.com\/[A-Za-z0-9\/_\-.?=&%]+$/.test(process.env.NEXT_PUBLIC_APP_STORE_URL || "") ? process.env.NEXT_PUBLIC_APP_STORE_URL : "",
  },
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
