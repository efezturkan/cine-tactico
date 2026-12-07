import type { Metadata } from "next";
import { BRAND_NAME, SITE_URL } from "@/config/brand";

const TITLE = `Support & FAQ | ${BRAND_NAME}`;
const DESC = "Support, contact details, and frequently asked questions for Crosscut (Web and iOS movie trivia duel).";

// Web hedefinde sayfanın kendi kanonik adresi ve başlığı olur (yoksa ana sayfaya işaret ederdi). iOS paketi aynı kalır.
export const metadata: Metadata =
  process.env.NEXT_PUBLIC_APP_TARGET === "web"
    ? {
        title: TITLE,
        description: DESC,
        alternates: {
          canonical: "/support",
          languages: { en: "/support?lang=en", tr: "/support?lang=tr", "x-default": "/support" },
        },
        openGraph: {
          type: "website",
          siteName: BRAND_NAME,
          title: TITLE,
          description: DESC,
          url: `${SITE_URL}/support`,
          locale: "en_US",
          alternateLocale: ["tr_TR"],
          images: [{ url: "/og-image.png?v=103", width: 1200, height: 630, alt: `${BRAND_NAME}: Two clues. One film.` }],
        },
        twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: ["/og-image.png?v=103"] },
      }
    : {};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
