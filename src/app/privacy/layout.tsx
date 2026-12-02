import type { Metadata } from "next";

// Web hedefinde sayfanın kendi kanonik adresi ve başlığı olur (yoksa ana sayfaya işaret ederdi). iOS paketi aynı kalır.
export const metadata: Metadata =
  process.env.NEXT_PUBLIC_APP_TARGET === "web"
    ? { title: "Privacy | Crosscut", alternates: { canonical: "/privacy" } }
    : {};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
