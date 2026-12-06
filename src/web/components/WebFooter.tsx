"use client";

import React from "react";
import { useTranslation } from "@/i18n";

function AppleLogo({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 170 170" className={`${className} fill-current shrink-0`} aria-hidden="true">
      <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.82-11.77-14.37-5.14-8.04-9.36-17.27-12.66-27.68C18.42 106.7 16.77 95.88 16.77 85.39c0-12.14 3.04-22.43 9.13-30.86 6.08-8.43 13.92-12.83 23.51-13.19 4.71 0 10.22 1.43 16.54 4.3 6.31 2.86 10.38 4.33 12.2 4.39 1.49 0 5.95-1.69 13.37-5.06 7.42-3.36 13.68-4.76 18.78-4.2 13.87 1.12 24.3 6.62 31.29 16.49-12.41 7.52-18.49 18.08-18.26 31.66.23 10.56 4.07 19.34 11.53 26.35 5.14 4.88 11.02 8.05 17.64 9.52-1.42 4.13-2.92 7.99-4.5 11.59zm-31.96-116.5c0 8.21-3.01 15.89-9.03 23.03-7.25 8.48-16.01 13.37-25.51 12.6-.13-.95-.2-1.96-.2-3.02 0-7.88 3.44-16.32 9.55-23.22 3.05-3.49 6.93-6.4 11.63-8.71 4.7-2.31 9.14-3.59 13.32-3.83.16 1.07.24 2.13.24 3.15z" />
    </svg>
  );
}

/** Küçük web alt bilgisi: dil, nasıl oynanır, iOS vitrini, gizlilik, iletişim. */
function WebFooterImpl({ onOpenHowToPlay, className = "", compact = false }: { onOpenHowToPlay?: () => void; className?: string; compact?: boolean }) {
  const { locale, setLocale } = useTranslation();
  const en = locale === "en";
  const link = "hover:text-[#E8E6E1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] rounded";
  const storeUrl = process.env.NEXT_PUBLIC_APP_STORE_URL?.trim() || "https://apps.apple.com/app/id6840294898";
  return (
    <footer className={`border-t border-white/10 bg-[#0B0D12] shrink-0 ${compact ? "py-2.5" : "py-6"} ${className}`} data-testid="web-footer">
      <div className="max-w-[77.5rem] 2xl:max-w-[85rem] mx-auto px-4 md:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-x-6 gap-y-3 text-xs text-[#8A8F9A]">
        <span translate="no" className="text-center md:text-left">© Crosscut</span>
        {storeUrl ? (
          <div className="flex justify-center">
            <a
              className="px-4 py-2 rounded-xl border border-[#D9A441]/50 bg-[#D9A441]/12 hover:bg-[#D9A441]/20 text-xs sm:text-sm font-semibold text-[#F7D98C] inline-flex items-center justify-center gap-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
              href={storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="app-store-link"
            >
              <AppleLogo className="w-4 h-4 text-[#D9A441]" />
              <span>{en ? "Now on iOS · Get the App" : "iOS Uygulamamız Yayında · App Store'dan İndir"}</span>
            </a>
          </div>
        ) : (
          <span />
        )}
        <span className="flex flex-wrap items-center justify-center md:justify-end gap-x-5 gap-y-2">
          {onOpenHowToPlay && (
            <button type="button" className={link} onClick={onOpenHowToPlay}>
              {en ? "How to play" : "Nasıl oynanır"}
            </button>
          )}
          <a className={link} href="/privacy">{en ? "Privacy" : "Gizlilik"}</a>
          <a className={link} href="/terms">{en ? "Terms" : "Koşullar"}</a>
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
