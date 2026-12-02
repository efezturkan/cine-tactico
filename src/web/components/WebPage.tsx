"use client";

import React, { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { BRAND_WORDMARK } from "@/config/brand";
import { useTranslation } from "@/i18n";
import { WebFooter } from "./WebFooter";

/** Arşiv ve İstatistik için ortak web sayfa kabuğu: üst çubuk, geri, sağda diğer sayfaya bağlantı. ESC geri döner. */
export function WebPage({
  title,
  onBack,
  active,
  onGo,
  children,
}: {
  title: string;
  onBack: () => void;
  active: "ARCHIVE" | "STATS";
  onGo: (to: "ARCHIVE" | "STATS") => void;
  children: React.ReactNode;
}) {
  const { locale } = useTranslation();
  const en = locale === "en";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector('[role="dialog"]')) return;
      onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  const tab = (id: "ARCHIVE" | "STATS", label: string) => (
    <button
      type="button"
      onClick={() => active !== id && onGo(id)}
      aria-current={active === id ? "page" : undefined}
      className={`h-10 px-3 rounded-lg text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
        active === id ? "text-[#D9A441] bg-[#181B22]" : "text-[#A5A8B0] hover:text-[#F1EEE7] hover:bg-white/[0.05]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="w-full h-app overflow-y-auto overscroll-contain bg-[#0B0D12] text-[#E8E6E1] flex flex-col" data-testid="web-page">
      <header className="h-14 sm:h-16 shrink-0 border-b border-white/10 bg-[#0B0D12]/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-[960px] mx-auto h-full px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={en ? "Back to home" : "Ana sayfaya dön"}
            className="h-10 pl-1 pr-3 inline-flex items-center gap-2 rounded-lg text-[#A5A8B0] hover:text-[#F1EEE7] hover:bg-white/[0.05] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
          >
            <ArrowLeft className="w-5 h-5" />
            <span translate="no" className="font-serif tracking-[0.14em] text-[#F1EEE7]">
              {BRAND_WORDMARK[0]}<span className="text-[#D9A441] italic">·</span>{BRAND_WORDMARK[1]}
            </span>
          </button>
          <nav aria-label={en ? "Sections" : "Bölümler"} className="flex items-center gap-1">
            {tab("ARCHIVE", en ? "Archive" : "Arşiv")}
            {tab("STATS", en ? "Stats" : "İstatistik")}
          </nav>
        </div>
      </header>
      <main className="flex-1 w-full max-w-[960px] mx-auto px-4 py-6 sm:py-10">
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#F1EEE7] text-balance">{title}</h1>
        {children}
      </main>
      <WebFooter />
    </div>
  );
}
