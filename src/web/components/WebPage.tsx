"use client";

import React, { useEffect } from "react";
import { WebFooter } from "./WebFooter";
import { WebTopNav } from "./WebTopNav";

/** Arşiv ve İstatistik için ortak web sayfa kabuğu: WebTopNav + sabit genişlikli içerik. ESC geri döner. */
export function WebPage({
  title,
  onBack,
  active,
  onGo,
  onDaily,
  children,
}: {
  title: string;
  onBack: () => void;
  active: "ARCHIVE" | "STATS";
  onGo: (to: "ARCHIVE" | "STATS") => void;
  onDaily?: () => void;
  children: React.ReactNode;
}) {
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
      <WebTopNav
        active={active}
        onHome={onBack}
        onDaily={onDaily ?? onBack}
        onArchive={() => active !== "ARCHIVE" && onGo("ARCHIVE")}
        onStats={() => active !== "STATS" && onGo("STATS")}
      />
      <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 lg:px-6 py-6 lg:py-8">
        <h1 className="text-2xl lg:text-3xl font-serif font-bold text-[#F1EEE7] text-balance">{title}</h1>
        {children}
      </main>
      <WebFooter compact />
    </div>
  );
}
