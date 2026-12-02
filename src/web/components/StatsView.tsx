"use client";

import React, { useMemo } from "react";
import type { UserProfile } from "@/types/profile";
import { useTranslation } from "@/i18n";
import { listDailyResults } from "@/utils/dailyResult";
import { computeWebStats } from "../stats";
import { loadOnlineRecord } from "../online/client/onlineRecord";
import { WebPage } from "./WebPage";

export function StatsView({
  profile,
  onBack,
  onGo,
}: {
  profile: UserProfile;
  onBack: () => void;
  onGo: (to: "ARCHIVE" | "STATS") => void;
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
    return computeWebStats(profile, results);
  }, [profile]);

  const online = useMemo(() => loadOnlineRecord(), [profile]);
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
  const modeName = (m: string) =>
    m === "CLASSIC" ? (en ? "Classic" : "Klasik") : m === "REVERSE_CAST" ? (en ? "Reverse" : "Ters Kadro") : m === "CINE_CONCEPT" ? (en ? "Concept" : "Konsept") : en ? "Daily Reel" : "Günün Kadrajı";

  return (
    <WebPage title={en ? "Your stats" : "İstatistiklerin"} onBack={onBack} active="STATS" onGo={onGo}>
      <p className="mt-2 text-sm text-[#8A8F9A]">
        {en ? "Stored only in this browser." : "Yalnızca bu tarayıcıda saklanır."}
      </p>
      <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3" data-testid="stats-tiles">
        {tiles.map(([id, label, value]) => (
          <div key={id} data-testid={`stat-${id}`} className="rounded-xl bg-[#12151B] border border-white/10 px-4 py-4">
            <dt className="text-xs text-[#8A8F9A]">{label}</dt>
            <dd className="mt-1 text-3xl font-mono font-bold tabular-nums text-[#F1EEE7]">{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-10 text-lg font-serif font-bold text-[#F1EEE7]">{en ? "Modes played" : "Oynanan modlar"}</h2>
      {total === 0 ? (
        <p className="mt-3 text-sm text-[#8A8F9A]">{en ? "Play a match and it shows up here." : "Bir maç oyna, burada görünsün."}</p>
      ) : (
        <ul className="mt-4 space-y-3" data-testid="stats-modes">
          {stats.modes.map((m) => (
            <li key={m.mode}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-[#E8E6E1]">{modeName(m.mode)}</span>
                <span className="font-mono tabular-nums text-[#A5A8B0]">{m.count}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-[#181B22] overflow-hidden" role="presentation">
                <div className="h-full rounded-full bg-[#D9A441]" style={{ width: `${Math.round((100 * m.count) / total)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </WebPage>
  );
}
