import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import { BRAND_NAME, SITE_URL, ENTITY_SENTENCE } from "@/config/brand";
import "./globals.css";
import { SalonAtmosphere } from "@/components/SalonAtmosphere";

const WebAnalytics =
  process.env.NEXT_PUBLIC_APP_TARGET === "web"
    ? dynamic(() => import("@/web/components/WebAnalytics").then((m) => m.WebAnalytics), { ssr: false })
    : () => null;

// Yazı tipi: sistem yazı tipi (iOS'ta SF Pro). Gömülü font dosyası ve indirme yok; yığın globals.css `--font-sans`.

// Web hedefi: aynı oyun, tarayıcı için metin. iOS hedefinde bu dal derlemeden ayıklanır.
const WEB_ENTITY_SENTENCE =
  "Crosscut is a free movie trivia game you can play in any browser, on phone or computer, where each square of a 3x3 grid is the crossing of two film clues.";
const TITLE = (process.env.NEXT_PUBLIC_APP_TARGET === "web")
  ? `${BRAND_NAME}: Free movie trivia game in your browser | Tarayıcıda sinema trivia`
  : `${BRAND_NAME}: A 12-second movie duel for iPhone | 12 saniyelik sinema düellosu`;
const DESCRIPTION = (process.env.NEXT_PUBLIC_APP_TARGET === "web")
  ? "Play Crosscut free in your browser: live 12-second 1v1 online movie duels, private rooms with friends, Daily Reel, and offline bot matches. Crosscut, tarayıcıda ücretsiz sinema düellosu: iki ipucu, tek film, 12 saniye."
  : "Crosscut is a free movie trivia duel. Name a film that fits two clues in 12 seconds, duel online or against bots, and play the shared Daily Reel puzzle. Crosscut, ücretsiz sinema düellosu: iki ipucu, tek film, 12 saniye.";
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
    images: [{ url: "/og-image.png?v=103", width: 1200, height: 630, alt: `${BRAND_NAME}: Two clues. One film.` }],
    locale: "en_US",
    alternateLocale: ["tr_TR"],
  },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? WEB_ENTITY_SENTENCE : ENTITY_SENTENCE, images: ["/og-image.png?v=103"] },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: BRAND_NAME,
  },
};

// Yapılandırılmış veri (SEO/GEO): yalnızca doğru olanlar. Puan/yorum, indirme bağlantısı ve sameAs, gerçekleşince eklenecek.
const APP_JSON_LD = {
  "@type": (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? ["WebApplication", "VideoGame"] : ["SoftwareApplication", "VideoGame"],
  name: BRAND_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/og-image.png?v=103`,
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

const FAQ_JSON_LD = {
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "How do you play Crosscut?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Pick any square on the 3x3 grid and name a film that matches both its row and column clues within 12 seconds. Claim three in a row, column, or diagonal to win.",
      },
    },
    {
      "@type": "Question",
      name: "Is Crosscut free and playable with friends?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Crosscut is free with no ads or pay-to-win. You can duel in quick ranked matches, share an instant private room link with a friend, solve the daily puzzle, or play offline against bots.",
      },
    },
  ],
};

const JSON_LD = (process.env.NEXT_PUBLIC_APP_TARGET === "web")
  ? { "@context": "https://schema.org", "@graph": [APP_JSON_LD, FAQ_JSON_LD] }
  : { "@context": "https://schema.org", ...APP_JSON_LD };

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Web: yakınlaştırma erişilebilirlik için açık. iOS paketinde sabit kalır.
  maximumScale: (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? 5 : 1,
  userScalable: (process.env.NEXT_PUBLIC_APP_TARGET === "web"),
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={{ backgroundColor: "#000000", colorScheme: "dark" }}>
      <body
        className={`bg-canvas text-fg antialiased min-h-screen${(process.env.NEXT_PUBLIC_APP_TARGET === "web") ? " relative isolate" : ""}`}
        style={{ backgroundColor: "#000000", colorScheme: "dark" }}
      >
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        {children}
        <SalonAtmosphere />
        {process.env.NEXT_PUBLIC_APP_TARGET === "web" && <WebAnalytics />}
      </body>
    </html>
  );
}
