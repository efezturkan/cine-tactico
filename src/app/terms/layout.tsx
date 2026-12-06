import type { Metadata } from "next";
import { BRAND_NAME, SITE_URL } from "@/config/brand";

const TITLE = `Terms of Use | ${BRAND_NAME}`;
const DESC = "Crosscut terms of use and community rules: no chat, nickname and room name rules, report and block.";

export const metadata: Metadata =
  process.env.NEXT_PUBLIC_APP_TARGET === "web"
    ? {
        title: TITLE,
        description: DESC,
        alternates: { canonical: "/terms" },
        openGraph: { type: "website", siteName: BRAND_NAME, title: TITLE, description: DESC, url: `${SITE_URL}/terms` },
      }
    : {};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
