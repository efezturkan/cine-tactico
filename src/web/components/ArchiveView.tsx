"use client";

import React, { useMemo, useState } from "react";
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
  onPlay,
  desktopNav,
}: {
  onBack: () => void;
  onPlay: (edition: number) => void;
  desktopNav?: React.ReactNode;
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

  const [filter, setFilter] = useState<"all" | "unplayed" | "won">("all");
  const unplayedCount = useMemo(() => days.filter((d) => d.status !== "completed").length, [days]);
  const wonCount = useMemo(() => days.filter((d) => d.status === "completed" && d.won).length, [days]);
  const visibleDays = useMemo(() => {
    if (filter === "unplayed") return days.filter((d) => d.status !== "completed");
    if (filter === "won") return days.filter((d) => d.status === "completed" && d.won);
    return days;
  }, [days, filter]);

  const statusLabel = (d: ArchiveDay) =>
    d.status === "completed" ? (d.won ? (en ? "Won" : "Kazandın") : en ? "Lost" : "Kaybettin") : d.status === "partial" ? (en ? "In progress" : "Yarım kaldı") : en ? "Not played" : "Oynanmadı";

  const filters: { id: "all" | "unplayed" | "won"; label: string; count: number }[] = [
    { id: "all", label: en ? "All" : "Tümü", count: days.length },
    { id: "unplayed", label: en ? "Unplayed" : "Oynanmadı", count: unplayedCount },
    { id: "won", label: en ? "Won" : "Kazandıklarım", count: wonCount },
  ];

  return (
    <WebPage title={en ? "Daily Reel archive" : "Günün Kadrajı arşivi"} onBack={onBack} desktopNav={desktopNav}>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted max-w-[60ch]">
          {en
            ? "Every day has its own board. Play the ones you missed; archive days never touch your streak."
            : "Her günün kendi kadrajı var. Kaçırdıklarını oyna; arşiv günleri serini etkilemez."}
        </p>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={en ? "Filter archive" : "Arşivi filtrele"}>
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                data-testid={`archive-filter-${f.id}`}
                aria-pressed={active}
                onClick={() => setFilter(f.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x ${
                  active
                    ? "bg-elevated border-transparent text-fg"
                    : "bg-board border-white/10 text-muted hover:text-fg hover:border-white/20"
                }`}
              >
                {f.label} <span className="ml-1 font-mono tabular-nums opacity-80">{f.count}</span>
              </button>
            );
          })}
        </div>
      </div>
      {visibleDays.length === 0 ? (
        <div className="mt-6 rounded-xl bg-board border border-white/10 p-6 text-center text-sm text-muted">
          {filter === "won"
            ? en ? "No completed wins yet." : "Henüz kazanılmış arşiv günü yok."
            : en ? "All daily reels are already completed." : "Tüm arşiv günleri tamamlandı."}
        </div>
      ) : (
      <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5" data-testid="archive-list">
        {visibleDays.map((d) => (
          <li key={d.edition}>
            <button
              type="button"
              data-testid={`archive-day-${d.edition}`}
              onClick={() => onPlay(d.edition)}
              className="w-full min-h-[56px] px-4 py-3 rounded-xl bg-board border border-white/10 hover:border-white/25 transition flex items-center justify-between gap-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x"
            >
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-fg">
                  {new Intl.DateTimeFormat(en ? "en" : "tr", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d.dateKey}T00:00:00Z`))}
                </span>
                <span className="block text-[13px] text-muted tabular-nums">
                  {en ? "No." : "No."} {d.edition}
                  {d.edition === days[0]?.edition && <span className="ml-2 text-xo-x">{en ? "Today" : "Bugün"}</span>}
                </span>
              </span>
              {d.trace && (
                <span
                  className="grid grid-cols-3 gap-[2px] shrink-0"
                  aria-hidden="true"
                  data-testid={`archive-trace-${d.edition}`}
                >
                  {d.trace.split("").map((t, i) => (
                    <span key={i} className={`w-2 h-2 rounded-[2px] ${t === "X" ? "bg-xo-x" : t === "O" ? "bg-[#5B6B8C]" : t === "N" ? "bg-white/25" : "bg-white/10"}`} />
                  ))}
                </span>
              )}
              <span className="text-right shrink-0">
                {(d.status === "completed" || d.status === "partial") && (
                  <span className={`block text-[13px] font-medium ${d.status === "completed" && d.won ? "text-fg" : "text-muted"}`}>
                    {statusLabel(d)}
                  </span>
                )}
                {d.cult !== undefined && (
                  <span className="block text-xs text-muted tabular-nums">Cult {d.cult}</span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
      )}
    </WebPage>
  );
}
