"use client";

import { profileStreak } from "@/features/profile/streak";
import React, { useMemo } from "react";
import type { UserProfile } from "@/types/profile";
import { useTranslation } from "@/i18n";
import { listDailyResults } from "@/utils/dailyResult";
import { computeWebStats, dailyOwnedDistribution } from "../stats";
import { loadOnlineRecord } from "../online/client/onlineRecord";
import { WebPage } from "./WebPage";
import { MasteryCard } from "@/features/profile/components/MasteryCard";
import { MilestoneCard } from "@/features/profile/components/MilestoneCard";

export function StatsView({
  profile,
  onBack,
  desktopNav,
  onPlayDaily,
}: {
  profile: UserProfile;
  onBack: () => void;
  desktopNav?: React.ReactNode;
  onPlayDaily?: () => void;
}) {
  const { locale } = useTranslation();
  const en = locale === "en";
  const stats = useMemo(() => {
    let results: ReturnType<typeof listDailyResults> = [];
    try {
      results = listDailyResults(localStorage);
    } catch {
      /* depolama yok */
    }
    return { ...computeWebStats(profile, results), dist: dailyOwnedDistribution(results) };
  }, [profile]);

  const online = useMemo(() => loadOnlineRecord(), []);
  const dash = "-";
  const pct = (v: number | null) => (v === null ? dash : `${v}%`);
  const tiles: [string, string, string][] = [
    ["matches", en ? "Matches" : "Maç", String(stats.matches)],
    ["winrate", en ? "Win rate" : "Kazanma oranı", pct(stats.winRate)],
    ["completion", en ? "Daily completion" : "Günlük tamamlama", pct(stats.completionRate)],
    ["streak", en ? "Current streak" : "Güncel seri", String(stats.currentStreak)],
    ["longest", en ? "Longest streak" : "En uzun seri", String(stats.longestStreak)],
    ["cult", en ? "Average Cult Score" : "Ortalama Cult Skoru", stats.avgCult === null ? dash : String(stats.avgCult)],
  ];
  if (online.played > 0) {
    tiles.push(
      ["online-played", en ? "Online matches" : "Online maç", String(online.played)],
      ["online-wins", en ? "Online wins" : "Online galibiyet", String(online.wins)],
      ["online-winrate", en ? "Online win rate" : "Online kazanma", `${Math.round((online.wins / online.played) * 100)}%`],
    );
  }
  const total = stats.modes.reduce((a, m) => a + m.count, 0);
  const distMax = Math.max(1, ...stats.dist);
  const hasDaily = stats.dist.some((n) => n > 0);
  const isEmpty = stats.matches === 0 && total === 0 && !hasDaily;
  const modeName = (m: string) =>
    m === "CLASSIC" ? (en ? "Classic" : "Klasik") : m === "REVERSE_CAST" ? (en ? "Reverse Cut" : "Ters Kadraj") : m === "CINE_CONCEPT" ? (en ? "Curated" : "Tematik") : en ? "Daily Reel" : "Günün Kadrajı";

  return (
    <WebPage title={en ? "Your stats" : "İstatistiklerin"} onBack={onBack} desktopNav={desktopNav}>
      <p className="mt-1.5 text-sm text-muted">
        {en ? "Stored only in this browser." : "Yalnızca bu tarayıcıda saklanır."}
      </p>
      {isEmpty && onPlayDaily && (
        <div data-testid="stats-empty-cta" className="mt-5 rounded-2xl bg-board border border-xo-x/30 p-4 lg:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
          <p className="text-sm text-fg">
            {en ? "No matches yet. Today's Daily Reel takes two minutes and fills this page." : "Henüz maç yok. Günün Kadrajı iki dakika sürer ve bu sayfayı doldurur."}
          </p>
          <button
            type="button"
            onClick={onPlayDaily}
            className="min-h-[44px] px-5 rounded-xl bg-xo-x text-canvas text-sm font-bold hover:opacity-90 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xo-x"
          >
            {en ? "Play today's Daily" : "Günün Kadrajını oyna"}
          </button>
        </div>
      )}
      <dl className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" data-testid="stats-tiles">
        {tiles.map(([id, label, value]) => (
          <div key={id} data-testid={`stat-${id}`} className="rounded-xl bg-board border border-white/10 px-3.5 py-3.5">
            <dt className="text-xs text-muted truncate">{label}</dt>
            <dd className="mt-1 text-2xl font-mono font-bold tabular-nums text-fg">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3"><MasteryCard history={profile.matchHistory} isEn={en} /></div>
      <div className="mt-3"><MilestoneCard input={{ matches: profile.totalMatches, wins: profile.wins, streak: profileStreak(profile), combo: profile.highestCombo }} isEn={en} /></div>

      <div className="mt-8 rounded-2xl bg-board border border-white/10 p-4 lg:p-5">
        <h2 className="text-[19px] font-semibold tracking-[-0.01em] text-fg">{en ? "Modes played" : "Oynanan modlar"}</h2>
        {total === 0 ? (
          <p className="mt-2.5 text-sm text-muted">{en ? "Play a match and it shows up here." : "Bir maç oyna, burada görünsün."}</p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3" data-testid="stats-modes">
            {stats.modes.map((m) => (
              <li key={m.mode}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-fg">{modeName(m.mode)}</span>
                  <span className="font-mono tabular-nums text-muted">{m.count}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-cell overflow-hidden" role="presentation">
                  <div className="h-full rounded-full bg-xo-x" style={{ width: `${Math.round((100 * m.count) / total)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 rounded-2xl bg-board border border-white/10 p-4 lg:p-5">
        <h2 className="text-[19px] font-semibold tracking-[-0.01em] text-fg">{en ? "Daily Reel: squares you won" : "Günün Kadrajı: aldığın kare sayısı"}</h2>
        {!hasDaily ? (
          <p className="mt-2.5 text-sm text-muted">{en ? "Finish a Daily Reel to see your spread." : "Bir Günün Kadrajı bitir, dağılımın burada görünsün."}</p>
        ) : (
          <ol className="mt-4 flex items-end gap-1.5 sm:gap-2 h-32" data-testid="stats-daily-dist" aria-label={en ? "Days by squares won, 0 to 9" : "Aldığın kareye göre gün sayısı, 0 ile 9"}>
            {stats.dist.map((n, i) => (
              <li key={i} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1" data-testid={`dist-${i}`}>
                <span className="text-[11px] font-mono tabular-nums text-muted">{n > 0 ? n : ""}</span>
                <div className="w-full rounded-t bg-xo-x" style={{ height: `${Math.max(n > 0 ? 6 : 2, Math.round((100 * n) / distMax) * 0.8)}%`, opacity: n > 0 ? 1 : 0.25 }} />
                <span className="text-[11px] font-mono text-muted">{i}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </WebPage>
  );
}
