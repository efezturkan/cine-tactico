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
  },
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
