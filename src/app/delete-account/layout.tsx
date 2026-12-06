import type { Metadata } from "next";
import { BRAND_NAME, SITE_URL } from "@/config/brand";

const TITLE = `Delete your account | ${BRAND_NAME}`;
const DESC = "How to delete your Crosscut account and data from the app or the website, and what is kept.";

export const metadata: Metadata =
  process.env.NEXT_PUBLIC_APP_TARGET === "web"
    ? {
        title: TITLE,
        description: DESC,
        alternates: { canonical: "/delete-account" },
        openGraph: { type: "website", siteName: BRAND_NAME, title: TITLE, description: DESC, url: `${SITE_URL}/delete-account` },
      }
    : {};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
