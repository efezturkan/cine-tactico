import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import { BRAND_NAME, SITE_URL, ENTITY_SENTENCE } from "@/config/brand";
import { Inter, Newsreader, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { SalonAtmosphere } from "@/components/SalonAtmosphere";

const WebAnalytics =
  process.env.NEXT_PUBLIC_APP_TARGET === "web"
    ? dynamic(() => import("@/web/components/WebAnalytics").then((m) => m.WebAnalytics), { ssr: false })
    : () => null;

// Yazı tipleri derleme sırasında indirilip uygulamaya gömülür (çevrimdışı çalışır, çalışma anında ağ isteği yok).
// latin-ext: Türkçe karakterler (ğ, ş, İ, ı) için gerekli.
const fontSans = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-sans", display: "swap" });
const fontSerif = Newsreader({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
  adjustFontFallback: false,
});
const fontDisplay = Barlow_Condensed({
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

// Web hedefi: aynı oyun, tarayıcı için metin. iOS hedefinde bu dal derlemeden ayıklanır.
const WEB_ENTITY_SENTENCE =
  "Crosscut is a free movie trivia game you can play in any browser, on phone or computer, where each square of a 3x3 grid is the crossing of two film clues.";
const TITLE = (process.env.NEXT_PUBLIC_APP_TARGET === "web")
  ? `${BRAND_NAME}: Free movie trivia game in your browser | Tarayıcıda sinema trivia`
  : `${BRAND_NAME}: A 12-second movie duel for iPhone | 12 saniyelik sinema düellosu`;
const DESCRIPTION = (process.env.NEXT_PUBLIC_APP_TARGET === "web")
  ? "Play Crosscut free in your browser on phone or computer: name a film that fits two clues, beat the bot in 12 seconds, and play one shared Daily Reel puzzle. Crosscut, tarayıcıda ücretsiz film bilgi oyunu: iki ipucunun kesiştiği filmi bul."
  : "Crosscut is a free offline movie trivia game. Name a film that fits two clues, beat bots in 12 seconds, and play one shared Daily Reel puzzle. Crosscut, ücretsiz çevrimdışı film bilgi oyunu: iki ipucunun kesiştiği filmi bul.";
const OG_TITLE = (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? `${BRAND_NAME}: Free movie trivia game` : `${BRAND_NAME}: A 12-second movie duel for iPhone`;

const WEB_APP_STORE_ID = (process.env.NEXT_PUBLIC_APP_TARGET === "web")
  ? (process.env.NEXT_PUBLIC_APP_STORE_ID?.trim() || "6840294898")
  : "";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: BRAND_NAME,
  other: (process.env.NEXT_PUBLIC_APP_TARGET === "web")
    ? {
        "tdm-reservation": "1",
        ...(WEB_APP_STORE_ID ? { "apple-itunes-app": `app-id=${WEB_APP_STORE_ID}` } : {}),
      }
    : undefined,
  manifest: "/manifest.json",
  alternates: (process.env.NEXT_PUBLIC_APP_TARGET === "web")
    ? { canonical: "/", languages: { en: "/?lang=en", tr: "/?lang=tr", "x-default": "/" } }
    : { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: BRAND_NAME,
    title: OG_TITLE,
    description: (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? WEB_ENTITY_SENTENCE : ENTITY_SENTENCE,
    url: SITE_URL,
    images: [{ url: "/og-image.png?v=102", width: 1200, height: 630, alt: `${BRAND_NAME}: Two clues. One film.` }],
    locale: "en_US",
    alternateLocale: ["tr_TR"],
  },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? WEB_ENTITY_SENTENCE : ENTITY_SENTENCE, images: ["/og-image.png?v=102"] },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: BRAND_NAME,
  },
};

// Yapılandırılmış veri (SEO/GEO): yalnızca doğru olanlar. Puan/yorum, indirme bağlantısı ve sameAs, gerçekleşince eklenecek.
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? ["WebApplication", "VideoGame"] : ["SoftwareApplication", "VideoGame"],
  name: BRAND_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/og-image.png?v=102`,
  description: (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? WEB_ENTITY_SENTENCE : ENTITY_SENTENCE,
  applicationCategory: "GameApplication",
  ...(process.env.NEXT_PUBLIC_APP_TARGET === "web" ? { browserRequirements: "Requires JavaScript" } : {}),
  operatingSystem: (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? "Any (web browser)" : "iOS",
  gamePlatform: (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? "Web browser" : "iOS",
  genre: ["Trivia", "Puzzle", "Strategy"],
  inLanguage: ["en", "tr"],
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Web: yakınlaştırma erişilebilirlik için açık. iOS paketinde sabit kalır.
  maximumScale: (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? 5 : 1,
  userScalable: (process.env.NEXT_PUBLIC_APP_TARGET === "web"),
  viewportFit: "cover",
  themeColor: "#0B0D12",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fontSans.variable} ${fontSerif.variable} ${fontDisplay.variable}`} style={{ backgroundColor: "#0B0D12", colorScheme: "dark" }}>
      <body
        className={`bg-[#0B0D12] text-[#E8E6E1] antialiased min-h-screen${(process.env.NEXT_PUBLIC_APP_TARGET === "web") ? " relative isolate" : ""}`}
        style={{ backgroundColor: "#0B0D12", colorScheme: "dark" }}
      >
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        {children}
        <SalonAtmosphere />
        {process.env.NEXT_PUBLIC_APP_TARGET === "web" && <WebAnalytics />}
      </body>
    </html>
  );
}
