"use client";

import dynamic from "next/dynamic";

// Yalnızca web hedefinde yüklenir; iOS paketinde derleme zamanında `null` bileşene indirgenir.
const WebAnalytics =
  process.env.NEXT_PUBLIC_APP_TARGET === "web"
    ? dynamic(() => import("@/web/components/WebAnalytics").then((m) => m.WebAnalytics), { ssr: false })
    : () => null;

export function WebAnalyticsLoader() {
  return <WebAnalytics />;
}
