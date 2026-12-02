"use client";

import React, { useMemo } from "react";
import { useTranslation } from "@/i18n";
import { listDailyResults, loadDailyProgress, DAILY_PROGRESS_KEY } from "@/utils/dailyResult";
import { buildArchive, type ArchiveDay } from "../stats";
import { WebPage } from "./WebPage";

function readProgressKey(): string | null {
  try {
    const raw = localStorage.getItem(DAILY_PROGRESS_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { dateKey?: string };
    return p?.dateKey && loadDailyProgress(localStorage, p.dateKey) ? p.dateKey : null;
  } catch {
    return null;
  }
}

export function ArchiveView({
  onBack,
  onGo,
  onPlay,
}: {
  onBack: () => void;
  onGo: (to: "ARCHIVE" | "STATS") => void;
  onPlay: (edition: number) => void;
}) {
  const { locale } = useTranslation();
  const en = locale === "en";
  const days = useMemo<ArchiveDay[]>(() => {
    try {
      return buildArchive(listDailyResults(localStorage), readProgressKey());
    } catch {
      return buildArchive([], null);
    }
  }, []);

  const statusLabel = (d: ArchiveDay) =>
    d.status === "completed" ? (d.won ? (en ? "Won" : "Kazandın") : en ? "Lost" : "Kaybettin") : d.status === "partial" ? (en ? "In progress" : "Yarım kaldı") : en ? "Not played" : "Oynanmadı";

  return (
    <WebPage title={en ? "Daily Reel archive" : "Günün Kadrajı arşivi"} onBack={onBack} active="ARCHIVE" onGo={onGo}>
      <p className="mt-2 text-sm text-[#8A8F9A] max-w-[60ch]">
        {en
          ? "Every day has its own board. Play the ones you missed; archive days never touch your streak."
          : "Her günün kendi tahtası var. Kaçırdıklarını oyna; arşiv günleri serini etkilemez."}
      </p>
      <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2" data-testid="archive-list">
        {days.map((d, i) => (
          <li key={d.edition}>
            <button
              type="button"
              data-testid={`archive-day-${d.edition}`}
              onClick={() => onPlay(d.edition)}
              className="w-full min-h-[56px] px-4 py-2.5 rounded-xl bg-[#12151B] border border-white/10 hover:border-[#D9A441]/40 transition flex items-center justify-between gap-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#F1EEE7] tabular-nums">
                  NO.{String(d.edition).padStart(2, "0")}
                  {i === 0 && <span className="ml-2 text-[11px] font-medium text-[#D9A441]">{en ? "Today" : "Bugün"}</span>}
                </span>
                <span className="block text-xs text-[#8A8F9A] tabular-nums">{d.dateKey}</span>
              </span>
              <span className="text-right shrink-0">
                <span
                  className={`block text-sm font-medium ${
                    d.status === "completed" ? (d.won ? "text-[#7FD08A]" : "text-[#E58A8A]") : d.status === "partial" ? "text-[#D9A441]" : "text-[#A5A8B0]"
                  }`}
                >
                  {statusLabel(d)}
                </span>
                {d.cult !== undefined && (
                  <span className="block text-xs text-[#8A8F9A] tabular-nums">Cult {d.cult}</span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </WebPage>
  );
}
