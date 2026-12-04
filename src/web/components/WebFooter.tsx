"use client";

import React from "react";
import { useTranslation } from "@/i18n";

/** Küçük web alt bilgisi: dil, nasıl oynanır, gizlilik, iletişim. Sosyal hesaplar açılınca eklenir. */
function WebFooterImpl({ onOpenHowToPlay, className = "", compact = false }: { onOpenHowToPlay?: () => void; className?: string; compact?: boolean }) {
  const { locale, setLocale } = useTranslation();
  const en = locale === "en";
  const link = "hover:text-[#E8E6E1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] rounded";
  const storeUrl = process.env.NEXT_PUBLIC_APP_STORE_URL?.trim() || "https://apps.apple.com/app/id6840294898";
  return (
    <footer className={`border-t border-white/10 shrink-0 ${compact ? "py-1.5" : "py-6"} ${className}`} data-testid="web-footer">
      <div className="max-w-[77.5rem] 2xl:max-w-[85rem] mx-auto px-4 md:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-xs text-[#8A8F9A]">
        <span translate="no">© Crosscut</span>
        <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {onOpenHowToPlay && (
            <button type="button" className={link} onClick={onOpenHowToPlay}>
              {en ? "How to play" : "Nasıl oynanır"}
            </button>
          )}
          {storeUrl ? (
            <a className={`${link} font-semibold text-[#D9A441]`} href={storeUrl} rel="noopener" data-testid="app-store-link">
              {en ? "Get the iOS app" : "iOS uygulamasını indir"}
            </a>
          ) : null}
          <a className={link} href="/privacy">{en ? "Privacy" : "Gizlilik"}</a>
          <a className={link} href="/support">{en ? "Contact" : "İletişim"}</a>
          <span role="group" aria-label={en ? "Language" : "Dil"} className="flex items-center gap-1">
            {(["en", "tr"] as const).map((l) => (
              <button
                key={l}
                type="button"
                lang={l}
                aria-pressed={locale === l}
                onClick={() => setLocale(l)}
                className={`min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:h-8 px-2 rounded-md font-semibold uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                  locale === l ? "bg-[#181B22] text-[#D9A441]" : "hover:text-[#E8E6E1]"
                }`}
              >
                {l}
              </button>
            ))}
          </span>
        </span>
      </div>
    </footer>
  );
}

/** iOS hedefinde sabit koşul sayesinde gerçek bileşen pakete girmez. */
export const WebFooter: React.FC<{ onOpenHowToPlay?: () => void; className?: string; compact?: boolean }> = (process.env.NEXT_PUBLIC_APP_TARGET === "web") ? WebFooterImpl : () => null;
