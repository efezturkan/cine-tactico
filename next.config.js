/** @type {import('next').NextConfig} */
const nextConfig = {
  // Statik dışa aktarım yalnızca üretim derlemesinde; geliştirme sunucusu bu kısıtı istemez.
  output: process.env.NODE_ENV === "production" ? "export" : undefined,
  reactStrictMode: true,
  // Çevrimiçi katman varsayılan olarak pakete girmez; yalnızca açıkça "1" verilirse derlenir.
  env: {
    NEXT_PUBLIC_ENABLE_ONLINE: process.env.NEXT_PUBLIC_ENABLE_ONLINE === "1" ? "1" : "0",
    // Derleme hedefi: yalnızca "web" açıkça verilirse masaüstü kabuğu pakete girer; aksi halde iOS güvenli varsayılan.
    NEXT_PUBLIC_APP_TARGET: process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "web" : "ios-offline",
    // App Store bağlantısı (iOS onayı gelince tek yerden açılır): yalnızca https://apps.apple.com/ ile başlayan değer kabul edilir.
    NEXT_PUBLIC_APP_STORE_URL: /^https:\/\/apps\.apple\.com\/[A-Za-z0-9\/_\-.?=&%]+$/.test(process.env.NEXT_PUBLIC_APP_STORE_URL || "") ? process.env.NEXT_PUBLIC_APP_STORE_URL : "",
  },
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
