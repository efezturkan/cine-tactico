"use client";

import React from "react";
import type { DashboardView } from "../../../core/progression/dashboard";
import { RecentDuels } from "../../../features/profile/components/RecentDuels";
import { fmtOnline, getOnlineDict } from "../../i18n/onlineDict";

const DIV = ["", "I", "II", "III"];

/** Gösterge paneli: bir ana şey (rütbe), altında seviye ve son maçlar, en altta tek satır özet. Ham puan yok. */
export function DashboardHero({ d, isEn, streak }: { d: DashboardView; isEn: boolean; streak?: number }) {
  const liveStreak = streak ?? d.career.dailyStreak;
  const t = getOnlineDict(isEn).dashboard;
  const rankName = d.rank ? (isEn ? d.rank.nameEn : d.rank.nameTr) : null;
  const div = d.rank && d.rank.tier < 6 ? DIV[d.rank.division] : "";
  const nextName = d.nextRank ? (isEn ? d.nextRank.nameEn : d.nextRank.nameTr) : null;
  const pct = Math.round((d.rank?.progress ?? 0) * 100);
  const levelPct = Math.round(d.level.ratio * 100);
  const sum: string[] = [];
  if (d.career.winRate !== null) sum.push(fmtOnline(t.winsSummary, { n: d.career.winRate }));
  sum.push(fmtOnline(t.matchesSummary, { n: d.career.matches }));
  if (liveStreak > 0) sum.push(fmtOnline(t.streakSummary, { n: liveStreak }));
  if (d.quests.total > 0) sum.push(fmtOnline(t.questsSummary, { done: d.quests.done, total: d.quests.total }));

  return (
    <div data-testid="dashboard-hero" className="space-y-3">
      <div>
        {rankName ? (
          <>
            <p className="text-lg font-serif font-bold text-fg leading-tight">{`${rankName} ${div}`.trim()}</p>
            <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t.rankProgressAria}>
              <div className="h-full bg-xo-x" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-[11px] text-muted">
              {nextName ? fmtOnline(t.nextRank, { name: nextName }) : t.topRank}
              {d.peak && d.peak.tier > (d.rank?.tier ?? 0) ? ` · ${t.peak}: ${isEn ? d.peak.nameEn : d.peak.nameTr}` : ""}
            </p>
          </>
        ) : (
          <>
            <p className="text-lg font-serif font-bold text-fg leading-tight">{t.placement}</p>
            <div className="mt-2 flex items-center gap-1.5" role="img" aria-label={`${d.placement.done}/${d.placement.total}`}>
              {Array.from({ length: d.placement.total }, (_, i) => (
                <span key={i} className={`w-6 h-1.5 rounded-full ${i < d.placement.done ? "bg-xo-x" : "bg-white/10"}`} />
              ))}
            </div>
            <p className="mt-1 text-[11px] text-muted">{t.placementHint}</p>
          </>
        )}
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <p className="text-xs font-bold text-fg">{t.level} {d.level.level}</p>
          {!d.level.max && <p className="text-[11px] text-muted tabular-nums">{d.level.into} / {d.level.need} XP</p>}
        </div>
        <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={levelPct} aria-label={t.levelProgressAria}>
          <div className="h-full bg-xo-x/80" style={{ width: `${levelPct}%` }} />
        </div>
      </div>

      <div>
        <p className="text-[11px] text-muted mb-1.5">{t.lastMatches}</p>
        <RecentDuels results={d.recent.slice(0, 5).reverse().map((r) => (r === "win" ? "W" : r === "loss" ? "L" : "D"))} isEn={isEn} />
      </div>

      <p className="text-[11px] text-muted leading-snug">{sum.join(" · ")}</p>
    </div>
  );
}
