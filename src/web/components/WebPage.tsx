"use client";

import React, { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "@/i18n";
import { WebFooter } from "./WebFooter";

/** Arşiv ve İstatistik için ortak web sayfa kabuğu: masaüstünde WebTopNav, mobilde sade geri çubuğu. ESC geri döner. */
export function WebPage({
  title,
  onBack,
  desktopNav,
  children,
}: {
  title: string;
  onBack: () => void;
  desktopNav?: React.ReactNode;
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

  return (
    <div className="relative w-full h-app overflow-y-auto overscroll-contain bg-[#0B0D12] text-[#E8E6E1] flex flex-col font-sans" data-testid="web-page">
      {desktopNav}
      <header className="lg:hidden shrink-0 border-b border-white/10 bg-[#0B0D12]/95 sticky top-0 z-30">
        <div className="max-w-[430px] mx-auto h-14 px-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label={en ? "Back" : "Geri"}
            className="min-h-[44px] min-w-[44px] px-2 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-[#A5A8B0] hover:text-[#F1EEE7] hover:bg-white/[0.05] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
          >
            <ArrowLeft className="w-4 h-4 text-[#D9A441]" />
            <span>{en ? "Back" : "Geri"}</span>
          </button>
        </div>
      </header>
      <main className="flex-[1_0_auto] w-full max-w-[1160px] mx-auto px-4 lg:px-6 py-6 lg:py-8">
        <h1 className="text-2xl lg:text-3xl font-serif font-bold text-[#F1EEE7] text-balance">{title}</h1>
        {children}
      </main>
      {process.env.NEXT_PUBLIC_APP_TARGET === "web" && <WebFooter compact className="mt-auto shrink-0" />}
    </div>
  );
}
