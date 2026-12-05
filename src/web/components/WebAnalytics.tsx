"use client";

import React from "react";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";

/**
 * Web-only gizlilik dostu (çerezsiz) trafik & kaynak analitiği:
 * - Vercel Analytics (Hobby ücretsiz katman: kaynak, ülke, cihaz, rota)
 * - İsteğe bağlı açık kaynak Umami (`NEXT_PUBLIC_UMAMI_WEBSITE_ID` + `NEXT_PUBLIC_UMAMI_SRC`)
 * - İsteğe bağlı ücretsiz Cloudflare Web Analytics (`NEXT_PUBLIC_CF_BEACON_TOKEN`)
 * iOS (`ios-offline`) paketinde tamamen dışarıda bırakılır.
 */
export function WebAnalytics() {
  if (process.env.NEXT_PUBLIC_APP_TARGET !== "web") return null;

  const vercelEnabled = process.env.NEXT_PUBLIC_VERCEL_ANALYTICS === "1";

  const umamiId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim() || "";
  const umamiSrc = process.env.NEXT_PUBLIC_UMAMI_SRC?.trim() || "https://cloud.umami.is/script.js";
  const umamiValid = Boolean(umamiId && /^https:\/\/[a-z0-9.-]+\//i.test(umamiSrc));

  const cfToken = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN?.trim() || "";

  if (!vercelEnabled && !umamiValid && !cfToken) return null;

  return (
    <>
      {vercelEnabled && <Analytics />}
      {umamiValid && (
        <Script
          src={umamiSrc}
          data-website-id={umamiId}
          strategy="afterInteractive"
        />
      )}
      {cfToken && (
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={JSON.stringify({ token: cfToken })}
          strategy="afterInteractive"
        />
      )}
    </>
  );
}
