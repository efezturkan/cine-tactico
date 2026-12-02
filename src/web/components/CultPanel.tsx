"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { CellAnswer } from "@/core";
import { useTranslation } from "@/i18n";
import { computeCultScore, cultBand } from "../cultScore";
import { cultCopy } from "../webCopy";

/** Sonuç ekranlarında Cult Skoru: sayı kısa süre sayarak oturur (düşük hareket tercihinde doğrudan gösterilir). */
export function CultPanel({ cells }: { cells: readonly (CellAnswer | null)[] }) {
  const { locale } = useTranslation();
  const copy = cultCopy(locale === "en" ? "en" : "tr");
  const summary = useMemo(() => computeCultScore(cells), [cells]);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || summary.score === 0) {
      setShown(summary.score);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const dur = 700;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(summary.score * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [summary.score]);

  // Hiç kare alınmadıysa skor anlamsız: panel gösterilmez
  if (summary.owned === 0) return null;

  return (
    <div
      data-testid="cult-panel"
      role="group"
      aria-label={copy.title}
      className="w-full my-2 py-3 px-4 rounded-xl bg-[#0F1115] border border-white/5 flex items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <span className="block text-[11px] font-semibold text-[#8A8F9A]">{copy.title}</span>
        <span className="block text-sm font-serif font-bold text-[#F1EEE7] mt-0.5">
          {copy.band(cultBand(shown))}
        </span>
        <span className="block text-[11px] text-[#8A8F9A] mt-0.5">
          {`${copy.fromCells(summary.owned)}${summary.rarest ? ` · ${copy.rarest}: ${copy.tier(summary.rarest)}` : ""}`}
        </span>
      </div>
      <span className="text-3xl font-mono font-bold tabular-nums text-[#D9A441] shrink-0" aria-live="polite">
        {shown}
      </span>
    </div>
  );
}
