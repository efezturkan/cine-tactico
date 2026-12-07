"use client";

import React, { useMemo } from "react";
import type { MatchRecord } from "@/types/profile";
import { computeMastery, masteryDirection } from "@/utils/mastery";

const fmt = (n: number, en: boolean) => (en ? n.toFixed(1) : n.toFixed(1).replace(".", ","));

/**
 * Ustalık göstergesi: doğru cevap süren ve son maçlardaki eğilim. Yalnız yerel geçmişten hesaplanır.
 * Yeterli veri yoksa hiçbir şey çizilmez (boş kutu, "veri yok" yazısı yok).
 */
export function MasteryCard({ history, isEn }: { history: readonly MatchRecord[] | undefined; isEn: boolean }) {
  const m = useMemo(() => computeMastery(history), [history]);
  if (!m) return null;
  const dir = masteryDirection(m);
  const abs = m.trend ? fmt(Math.abs(m.trend.deltaSeconds), isEn) : "";
  const recent = m.trend?.recentMatches ?? 0;
  const line =
    dir === "faster" ? (isEn ? `${abs} s faster over your last ${recent} matches` : `Son ${recent} maçta ${abs} sn daha hızlısın`)
    : dir === "slower" ? (isEn ? `${abs} s slower over your last ${recent} matches` : `Son ${recent} maçta ${abs} sn daha yavaşsın`)
    : dir === "steady" ? (isEn ? "Your pace is steady" : "Hızın sabit")
    : (isEn ? `Average of your last ${m.matches} matches` : `Son ${m.matches} maçının ortalaması`);
  return (
    <section
      aria-label={isEn ? "Answer speed" : "Cevap hızı"}
      data-testid="mastery-card"
      className="w-full p-3.5 rounded-xl bg-board border border-white/10 mb-3 lg:mb-0 flex items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <span className="text-[12px] font-medium text-muted block">{isEn ? "Answer speed" : "Cevap hızı"}</span>
        <span className="text-[13px] text-muted block mt-0.5" data-testid="mastery-line">{line}</span>
      </div>
      <span className="text-2xl font-semibold tabular-nums text-fg shrink-0" data-testid="mastery-value">
        {fmt(m.avgSeconds, isEn)} {isEn ? "s" : "sn"}
      </span>
    </section>
  );
}
