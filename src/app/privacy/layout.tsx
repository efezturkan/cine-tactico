import type { Metadata } from "next";
import { BRAND_NAME, SITE_URL } from "@/config/brand";

const TITLE = `Privacy Policy | ${BRAND_NAME}`;
const DESC = "Crosscut privacy policy: no accounts, no ads, no behavioral analytics. Local-only storage on iOS and optional temporary guest rooms on Web.";

// Web hedefinde sayfanın kendi kanonik adresi ve başlığı olur (yoksa ana sayfaya işaret ederdi). iOS paketi aynı kalır.
export const metadata: Metadata =
  process.env.NEXT_PUBLIC_APP_TARGET === "web"
    ? {
        title: TITLE,
        description: DESC,
        alternates: {
          canonical: "/privacy",
          languages: { en: "/privacy?lang=en", tr: "/privacy?lang=tr", "x-default": "/privacy" },
        },
        openGraph: {
          type: "website",
          siteName: BRAND_NAME,
          title: TITLE,
          description: DESC,
          url: `${SITE_URL}/privacy`,
          locale: "en_US",
          alternateLocale: ["tr_TR"],
          images: [{ url: "/og-image.png?v=102", width: 1200, height: 630, alt: `${BRAND_NAME}: Two clues. One film.` }],
        },
        twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: ["/og-image.png?v=102"] },
      }
    : {};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
