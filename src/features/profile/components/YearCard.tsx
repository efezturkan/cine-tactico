"use client";

import React, { useMemo, useState } from "react";
import type { MatchRecord } from "@/types/profile";
import { computeYearSummary, MODE_EN, MODE_TR, MONTHS_EN, MONTHS_TR } from "@/utils/year";
import { renderYearCard } from "@/utils/yearCardCanvas";
import { shareImageCard, shareText } from "@/utils/share";
import { SITE_URL } from "@/config/brand";

/** Sinefil Yılı: yerel geçmişten, çevrimdışı. Yeterli maç yoksa hiçbir şey çizilmez. */
export function YearCard({ history, isEn, year }: { history: readonly MatchRecord[] | undefined; isEn: boolean; year?: number }) {
  const y = year ?? new Date().getFullYear();
  const s = useMemo(() => computeYearSummary(history, y), [history, y]);
  const [busy, setBusy] = useState(false);
  if (!s) return null;
  const share = async () => {
    if (busy) return;
    setBusy(true);
    const title = isEn ? `Cinephile Year ${s.year}` : `Sinefil Yılı ${s.year}`;
    const text = isEn ? `${s.matches} matches, ${s.wins} wins in ${s.year}. Crosscut ${SITE_URL}` : `${s.year}'de ${s.matches} maç, ${s.wins} galibiyet. Crosscut ${SITE_URL}`;
    try {
      const card = await renderYearCard(s, { shareUrl: SITE_URL, locale: isEn ? "en" : "tr" });
      await shareImageCard({ base64: card.base64, blob: card.blob, filename: card.filename, title, text });
    } catch {
      await shareText(title, text);
    } finally {
      setBusy(false);
    }
  };
  const peak = Math.max(1, ...s.perMonth);
  return (
    <section aria-label={isEn ? `Cinephile Year ${s.year}` : `Sinefil Yılı ${s.year}`} data-testid="year-card" className="w-full p-3.5 rounded-xl bg-board border border-white/10 mb-3 lg:mb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[12px] font-medium text-muted block">{isEn ? `Cinephile Year ${s.year}` : `Sinefil Yılı ${s.year}`}</span>
          <span className="text-[13px] text-muted block mt-0.5">
            {isEn
              ? `${s.wins} wins · best streak ${s.bestStreak} · most played ${MODE_EN[s.favoriteMode]} · busiest ${MONTHS_EN[s.busiestMonth]}`
              : `${s.wins} galibiyet · en uzun seri ${s.bestStreak} · en çok ${MODE_TR[s.favoriteMode]} · en yoğun ${MONTHS_TR[s.busiestMonth]}`}
          </span>
        </div>
        <span className="text-2xl font-semibold tabular-nums text-fg shrink-0" data-testid="year-matches">{s.matches}</span>
      </div>
      <div className="mt-3 flex items-end gap-1 h-10" aria-hidden="true">
        {s.perMonth.map((n, i) => (
          <span key={i} className={`flex-1 rounded-sm ${i === s.busiestMonth ? "bg-xo-x" : "bg-elevated"}`} style={{ height: `${Math.max(12, Math.round((n / peak) * 100))}%` }} />
        ))}
      </div>
      <button type="button" onClick={share} disabled={busy} data-testid="year-share" className="mt-2 min-h-[44px] px-3 rounded-lg bg-white/10 text-xs font-bold text-fg disabled:opacity-50">
        {isEn ? "Share" : "Paylaş"}
      </button>
    </section>
  );
}
