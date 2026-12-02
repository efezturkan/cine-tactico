import type { Metadata } from "next";

// Web hedefinde sayfanın kendi kanonik adresi ve başlığı olur (yoksa ana sayfaya işaret ederdi). iOS paketi aynı kalır.
export const metadata: Metadata =
  process.env.NEXT_PUBLIC_APP_TARGET === "web"
    ? { title: "Support | Crosscut", alternates: { canonical: "/support" } }
    : {};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
