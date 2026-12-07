"use client";

import React from "react";
import type { DashboardView, ResultKind } from "../../../core/progression/dashboard";

const DIV = ["", "I", "II", "III"];

const RESULT_LABEL: Record<ResultKind, { tr: string; en: string }> = {
  win: { tr: "Galibiyet", en: "Win" },
  loss: { tr: "Mağlubiyet", en: "Loss" },
  draw: { tr: "Beraberlik", en: "Draw" },
};

function ResultMark({ r, isEn }: { r: ResultKind; isEn: boolean }) {
  const label = isEn ? RESULT_LABEL[r].en : RESULT_LABEL[r].tr;
  const cls =
    r === "win" ? "bg-xo-x border-xo-x"
    : r === "draw" ? "bg-xo-x/35 border-xo-x/60"
    : "bg-transparent border-white/30";
  return <span role="img" aria-label={label} title={label} className={`w-3.5 h-3.5 rounded-full border ${cls}`} />;
}

/** Gösterge paneli: bir ana şey (rütbe), altında seviye ve son maçlar, en altta tek satır özet. Ham puan yok. */
export function DashboardHero({ d, isEn }: { d: DashboardView; isEn: boolean }) {
  const rankName = d.rank ? (isEn ? d.rank.nameEn : d.rank.nameTr) : null;
  const div = d.rank && d.rank.tier < 6 ? DIV[d.rank.division] : "";
  const nextName = d.nextRank ? (isEn ? d.nextRank.nameEn : d.nextRank.nameTr) : null;
  const pct = Math.round((d.rank?.progress ?? 0) * 100);
  const levelPct = Math.round(d.level.ratio * 100);
  const sum: string[] = [];
  if (d.career.winRate !== null) sum.push(isEn ? `${d.career.winRate}% wins` : `%${d.career.winRate} galibiyet`);
  sum.push(isEn ? `${d.career.matches} matches` : `${d.career.matches} maç`);
  if (d.career.dailyStreak > 0) sum.push(isEn ? `${d.career.dailyStreak}-day streak` : `${d.career.dailyStreak} gün seri`);
  if (d.quests.total > 0) sum.push(isEn ? `Quests ${d.quests.done}/${d.quests.total}` : `Görev ${d.quests.done}/${d.quests.total}`);

  return (
    <div data-testid="dashboard-hero" className="space-y-3">
      <div>
        {rankName ? (
          <>
            <p className="text-lg font-serif font-bold text-fg leading-tight">{`${rankName} ${div}`.trim()}</p>
            <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={isEn ? "Rank progress" : "Rütbe ilerlemesi"}>
              <div className="h-full bg-xo-x" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-[11px] text-muted">
              {nextName ? (isEn ? `Next: ${nextName}` : `Sıradaki: ${nextName}`) : isEn ? "Top rank" : "En üst rütbe"}
              {d.peak && d.peak.tier > (d.rank?.tier ?? 0) ? ` · ${isEn ? "Peak" : "Zirve"}: ${isEn ? d.peak.nameEn : d.peak.nameTr}` : ""}
            </p>
          </>
        ) : (
          <>
            <p className="text-lg font-serif font-bold text-fg leading-tight">{isEn ? "Placement" : "Seçmeler"}</p>
            <div className="mt-2 flex items-center gap-1.5" role="img" aria-label={`${d.placement.done}/${d.placement.total}`}>
              {Array.from({ length: d.placement.total }, (_, i) => (
                <span key={i} className={`w-6 h-1.5 rounded-full ${i < d.placement.done ? "bg-xo-x" : "bg-white/10"}`} />
              ))}
            </div>
            <p className="mt-1 text-[11px] text-muted">{isEn ? "Finish three ranked matches to get a rank." : "Rütbe için üç dereceli maçı bitir."}</p>
          </>
        )}
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <p className="text-xs font-bold text-fg">{isEn ? "Level" : "Seviye"} {d.level.level}</p>
          {!d.level.max && <p className="text-[11px] text-muted tabular-nums">{d.level.into} / {d.level.need} XP</p>}
        </div>
        <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={levelPct} aria-label={isEn ? "Level progress" : "Seviye ilerlemesi"}>
          <div className="h-full bg-xo-x/80" style={{ width: `${levelPct}%` }} />
        </div>
      </div>

      {d.recent.length > 0 && (
        <div>
          <p className="text-[11px] text-muted mb-1.5">{isEn ? "Last matches" : "Son maçlar"}</p>
          <div className="flex items-center gap-1.5" data-testid="dashboard-recent">
            {d.recent.map((r, i) => <ResultMark key={i} r={r} isEn={isEn} />)}
          </div>
        </div>
      )}

      <p className="text-[11px] text-muted leading-snug">{sum.join(" · ")}</p>
    </div>
  );
}
