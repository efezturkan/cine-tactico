"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  CheckCircle2,
  Flame,
  Globe,
  Play,
  Share2,
  Ticket,
} from "lucide-react";
import { useTranslation } from "@/i18n";
import type { GameBoard } from "@/core/types";
import type { UserProfile } from "@/types/profile";
import { getDailyBoardForDate } from "@/data/boards";
import { audio } from "@/utils/audio";
import { getDailyEditionNumber, getGlobalDailyDateKey } from "@/utils/dateUtils";
import { loadDailyResult, type StoredDailyResult } from "@/utils/dailyResult";
import { SettingsModal } from "@/components/SettingsModal";
import { SalonLightSheet } from "@/components/SalonLightSheet";
import { computeCultScore } from "../cultScore";
import { cultCopy } from "../webCopy";
import { online } from "../online/client/client";
import { LobbyPanel } from "../online/client/OnlineLobby";
import type { OnlineStartIntent } from "../online/client/OnlineGame";
import { POLL_LOBBY_MS, type PublicRoom } from "../online/shared/protocol";
import { WebFooter } from "./WebFooter";
import { WebTopNav } from "./WebTopNav";

export type HubMode = "CLASSIC" | "REVERSE_CAST";

export interface WebPlayHubProps {
  profile: UserProfile;
  activeMode: HubMode;
  onSelectMode: (m: HubMode) => void;
  onPlayOffline: (m: HubMode) => void;
  onStartOnline: (intent: OnlineStartIntent) => void;
  onOpenDaily: () => void;
  onOpenArchive: () => void;
  onOpenStats: () => void;
  onOpenProfile: () => void;
  onOpenHowToPlay: () => void;
  onRename: (name: string) => void;
  muted: boolean;
  onToggleMute: () => void;
}

function WebPlayHubImpl({
  profile,
  activeMode,
  onSelectMode,
  onPlayOffline,
  onStartOnline,
  onOpenDaily,
  onOpenArchive,
  onOpenStats,
  onOpenProfile,
  onOpenHowToPlay,
  onRename,
  muted,
  onToggleMute,
}: WebPlayHubProps) {
  const { locale, tCriterion } = useTranslation();
  const isEn = locale === "en";
  const t = (tr: string, en: string) => (isEn ? en : tr);

  const [playSource, setPlaySource] = useState<"online" | "offline">("online");
  const [onlineAvailable, setOnlineAvailable] = useState<boolean>(true);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [dailyResult, setDailyResult] = useState<StoredDailyResult | null>(null);
  const [dailyBoard, setDailyBoard] = useState<GameBoard | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showSalonLight, setShowSalonLight] = useState(false);

  const edition = getDailyEditionNumber();

  // Bugünkü Günün Kadrajı sonucu ve spoiler'sız önizleme tahtası (hidrasyon sonrası okunur)
  useEffect(() => {
    const key = getGlobalDailyDateKey();
    try {
      setDailyResult(loadDailyResult(localStorage, key));
    } catch {
      setDailyResult(null);
    }
    try {
      setDailyBoard(getDailyBoardForDate(key).board);
    } catch {
      setDailyBoard(null);
    }
  }, []);

  // Açık odalar + ağ / /api/online sağlık kontrolü; hata veya çevrimdışında otomatik Bot seçilir
  useEffect(() => {
    let dead = false;
    const check = () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!dead) {
          setOnlineAvailable(false);
          setPlaySource("offline");
        }
        return;
      }
      if (document.hidden) return;
      online
        .roomsList()
        .then((r) => {
          if (dead) return;
          setOnlineAvailable(true);
          setRooms(r.rooms);
        })
        .catch(() => {
          if (dead) return;
          setOnlineAvailable(false);
          setPlaySource("offline");
        });
    };
    const onOffline = () => {
      if (!dead) {
        setOnlineAvailable(false);
        setPlaySource("offline");
      }
    };
    const onOnline = () => {
      if (!dead) {
        setOnlineAvailable(true);
        check();
      }
    };
    check();
    const timer = setInterval(check, POLL_LOBBY_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      dead = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // Masaüstü klavye kısayolları: input veya modal odaklıyken pasif
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
      if (e.key === "1") onSelectMode("CLASSIC");
      else if (e.key === "2") onSelectMode("REVERSE_CAST");
      else if (e.key === "d" || e.key === "D") onOpenDaily();
      else if (e.key === "?") onOpenHowToPlay();
      else if (e.key === "Enter" && !(target && (target.tagName === "BUTTON" || target.tagName === "A" || target.tagName === "SUMMARY"))) {
        e.preventDefault();
        audio.playSelect();
        if ((onlineAvailable ? playSource : "offline") === "offline") onPlayOffline(activeMode);
        else onStartOnline({ kind: "quick", mode: activeMode });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSelectMode, onOpenDaily, onOpenHowToPlay, onPlayOffline, onStartOnline, activeMode, onlineAvailable, playSource]);

  const cult = dailyResult ? computeCultScore(dailyResult.cells) : null;
  const copy = cultCopy(isEn ? "en" : "tr");

  const effectiveSource = onlineAvailable ? playSource : "offline";

  const handleQuickLaunch = () => {
    audio.playSelect();
    if (effectiveSource === "offline") {
      onPlayOffline(activeMode);
    } else {
      onStartOnline({ kind: "quick", mode: activeMode });
    }
  };

  const modes: { id: HubMode; title: string; desc: string }[] = [
    {
      id: "CLASSIC",
      title: t("Klasik", "Classic"),
      desc: t(
        "İki ipucunun kesiştiği filmi 12 saniyede bul.",
        "Name a film that fits both clues in 12 seconds."
      ),
    },
    {
      id: "REVERSE_CAST",
      title: t("Ters Kadraj", "Reverse Frame"),
      desc: t(
        "İki filmde birden oynayan ortak oyuncuyu yaz.",
        "Name the actor who appears in both films."
      ),
    },
  ];
  const currentModeMeta = modes.find((m) => m.id === activeMode) ?? modes[0];
  const dailySolvedCount = dailyResult
    ? dailyResult.cells.filter((c) => c?.answeredBy === "X").length
    : 0;
  const winRate =
    profile.totalMatches > 0 ? Math.round((profile.wins / profile.totalMatches) * 100) : null;
  const recentFive = profile.lastFiveMatches ?? [];

  return (
    <div
      data-testid="desktop-home"
      className="relative w-full h-app overflow-y-auto overscroll-contain bg-[#0B0D12] lg:bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(217,164,65,0.08),transparent_70%)] text-[#E8E6E1] flex flex-col font-sans"
    >
      <h1 className="sr-only">
        {t("Crosscut: tarayıcıda film trivia oyunu", "Crosscut: browser movie trivia game")}
      </h1>

      <WebTopNav
        active="HOME"
        onHome={() => {}}
        onDaily={onOpenDaily}
        onArchive={onOpenArchive}
        onStats={onOpenStats}
        profile={profile}
        muted={muted}
        onToggleMute={onToggleMute}
        onOpenHowToPlay={onOpenHowToPlay}
        onOpenSettings={() => setShowSettings(true)}
        onOpenProfile={onOpenProfile}
      />

      <main className="flex-1 w-full max-w-[1260px] mx-auto px-4 lg:px-8 py-5 lg:py-4 xl:py-6 flex flex-col lg:justify-center">
        {/* KATMAN 1: 2 Kolonlu Sinema Sahnesi */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] gap-5 lg:gap-5 items-stretch">
          {/* SOL BLOK: Günün Kadrajı Hero + Kompakt Hızlı Oyun */}
          <div className="flex flex-col gap-4 lg:gap-3.5 min-w-0">
            {/* Günün Kadrajı (#N) Birincil Sahne Kartı */}
            <section
              data-testid="desktop-daily-card"
              className="rounded-2xl border border-[#D9A441]/35 bg-[#14171D] lg:bg-gradient-to-b lg:from-[#161A22] lg:to-[#12151C] p-4 lg:p-5 flex flex-col gap-3.5"
              aria-label={t("Günün Kadrajı", "Daily Reel")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#181B22] border border-[#D9A441]/40 flex items-center justify-center shrink-0">
                    <Ticket className="w-4 h-4 text-[#D9A441]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-serif text-lg lg:text-xl font-bold text-[#F1EEE7] leading-tight">
                        {t(`Günün Kadrajı #${edition}`, `Daily Reel #${edition}`)}
                      </h2>
                      {dailyResult ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          {t("Tamamlandı", "Completed")}
                        </span>
                      ) : (
                        <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#D9A441]/12 text-[#D9A441] border border-[#D9A441]/30">
                          {t("Bugünün Seçkisi", "Today's Feature")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#8A8F9A] mt-0.5 leading-snug">
                      {dailyResult && cult
                        ? `${copy.title}: ${cult.score} (${dailySolvedCount}/9) · ${copy.band(cult.band)}`
                        : t("Herkes için tek ortak 3×3 sinema kadrajı · 9 hak", "One shared 3×3 cinema board every day · 9 picks")}
                    </p>
                  </div>
                </div>
              </div>

              {/* YALNIZCA MASAÜSTÜ: Spoiler'sız Mini 3×3 Önizleme Tahtası */}
              <div
                onClick={() => {
                  audio.playSelect();
                  onOpenDaily();
                }}
                role="presentation"
                className="hidden lg:block rounded-xl border border-white/[0.08] bg-[#0B0D12]/80 p-3 cursor-pointer group hover:border-[#D9A441]/40 transition-colors"
              >
                <div className="grid grid-cols-[minmax(0,0.9fr)_repeat(3,minmax(0,1fr))] gap-1.5 items-stretch">
                  <div className="flex items-center justify-center rounded-md border border-white/[0.06] bg-[#14171D]/70 px-1.5 py-1 text-[10px] font-mono uppercase tracking-widest text-[#D9A441]/80">
                    #{edition}
                  </div>
                  {[0, 1, 2].map((colIdx) => {
                    const col = dailyBoard?.cols[colIdx];
                    const label = col ? tCriterion(col.label) : `•`;
                    return (
                      <div
                        key={`col-${colIdx}`}
                        className="flex items-center justify-center text-center rounded-md border border-white/[0.06] bg-[#14171D]/70 px-1.5 py-1 min-h-[30px] xl:min-h-[34px]"
                      >
                        <span className="text-[11px] font-medium text-[#C9CCD3] leading-tight line-clamp-2">
                          {label}
                        </span>
                      </div>
                    );
                  })}

                  {[0, 1, 2].map((rowIdx) => {
                    const row = dailyBoard?.rows[rowIdx];
                    const rowLabel = row ? tCriterion(row.label) : `•`;
                    return (
                      <React.Fragment key={`row-${rowIdx}`}>
                        <div className="flex items-center justify-center text-center rounded-md border border-white/[0.06] bg-[#14171D]/70 px-1.5 py-1 min-h-[34px] xl:min-h-[40px]">
                          <span className="text-[11px] font-medium text-[#C9CCD3] leading-tight line-clamp-2">
                            {rowLabel}
                          </span>
                        </div>
                        {[0, 1, 2].map((colIdx) => {
                          const cellIdx = rowIdx * 3 + colIdx;
                          const cell = dailyResult?.cells[cellIdx];
                          const isSolved = dailyResult ? cell?.answeredBy === "X" : false;
                          return (
                            <div
                              key={`cell-${cellIdx}`}
                              className={`min-h-[34px] xl:min-h-[40px] rounded-md border flex items-center justify-center transition-colors ${
                                dailyResult
                                  ? isSolved
                                    ? "bg-[#D9A441] border-[#8E651B] text-[#0B0D12]"
                                    : "bg-[#181B22] border-white/[0.06] text-[#5B606B]"
                                  : "bg-[#12151C] border-white/[0.08] group-hover:border-[#D9A441]/35"
                              }`}
                            >
                              {dailyResult ? (
                                isSolved ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : (
                                  <span className="w-1.5 h-1.5 rounded-full bg-white/10" />
                                )
                              ) : (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#D9A441]/30 group-hover:bg-[#D9A441]/65 transition-colors" />
                              )}
                            </div>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                data-testid="daily-play-btn"
                onClick={() => {
                  audio.playSelect();
                  onOpenDaily();
                }}
                className={`w-full min-h-[44px] lg:h-11 px-4 rounded-lg font-semibold text-sm inline-flex items-center justify-center gap-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                  dailyResult
                    ? "bg-[#181B22] hover:bg-[#1f232c] border border-[#D9A441]/45 text-[#D9A441]"
                    : "bg-[#181B22] hover:bg-[#1f232c] border border-[#D9A441]/45 text-[#D9A441] lg:bg-[#D9A441] lg:hover:bg-[#e4b04e] lg:text-[#0B0D12] lg:border-transparent lg:font-bold"
                }`}
              >
                {dailyResult ? (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span>{t("Sonucu Paylaş", "Share Result")}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t("Günün Kadrajını Oyna", "Play Daily Reel")}</span>
                  </>
                )}
              </button>
            </section>

            {/* Hızlı Oyun Kartı (Masaüstünde ikincil hiyerarşi: Günün Kadrajı ile yarışmaz) */}
            <section
              className="rounded-2xl border border-white/10 bg-[#14171D] p-4 lg:p-4 flex flex-col gap-3"
              aria-label={t("Hızlı Oyun", "Quick Play")}
            >
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-serif text-base lg:text-lg font-bold text-[#F1EEE7]">{t("Hızlı Oyun", "Quick Play")}</h2>
                  <p className="text-xs text-[#8A8F9A] mt-0.5">{currentModeMeta.desc}</p>
                </div>
              </div>

              {/* Sade Mod Seçici: Klasik / Ters Kadraj */}
              <div
                role="radiogroup"
                aria-label={t("Oyun modu", "Game mode")}
                className="grid grid-cols-2 gap-2"
              >
                {modes.map((m) => {
                  const selected = m.id === activeMode;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`desktop-mode-${m.id}`}
                      onClick={() => {
                        audio.playSelect();
                        onSelectMode(m.id);
                      }}
                      className={`min-h-[44px] lg:h-9 px-3 rounded-lg border text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                        selected
                          ? "border-[#D9A441] bg-[#D9A441]/15 text-[#F1EEE7]"
                          : "border-white/10 bg-[#0B0D12]/60 text-[#A5A8B0] hover:border-white/25 hover:text-[#E8E6E1]"
                      }`}
                    >
                      {m.title}
                    </button>
                  );
                })}
              </div>

              {/* Tek satırlık Online / Botla Oyna (Çevrimdışı) geçişi */}
              <div className="flex flex-col gap-1.5">
                <div
                  role="group"
                  aria-label={t("Bağlantı seçimi", "Play target")}
                  className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B0D12] border border-white/10"
                >
                  <button
                    type="button"
                    data-testid="play-mode-online"
                    aria-pressed={effectiveSource === "online"}
                    disabled={!onlineAvailable}
                    onClick={() => setPlaySource("online")}
                    className={`min-h-[44px] lg:h-8 px-2.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                      effectiveSource === "online"
                        ? "bg-[#181B22] text-[#F1EEE7] border border-white/15"
                        : "text-[#8A8F9A] hover:text-[#E8E6E1]"
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 text-[#D9A441] shrink-0" />
                    <span className="truncate">{t("Online", "Online")}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="play-mode-offline"
                    aria-pressed={effectiveSource === "offline"}
                    onClick={() => setPlaySource("offline")}
                    className={`min-h-[44px] lg:h-8 px-2.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                      effectiveSource === "offline"
                        ? "bg-[#181B22] text-[#F1EEE7] border border-white/15"
                        : "text-[#8A8F9A] hover:text-[#E8E6E1]"
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5 text-[#4FA3C7] shrink-0" />
                    <span className="truncate">{t("Botla Oyna (Çevrimdışı)", "Play vs Bot (Offline)")}</span>
                  </button>
                </div>

                {!onlineAvailable && (
                  <p className="text-xs text-[#8A8F9A]" data-testid="offline-fallback-note">
                    {t(
                      "Bağlantı yok — otomatik olarak Botla Oyna (Çevrimdışı) seçildi.",
                      "No connection — Play vs Bot (Offline) selected automatically."
                    )}
                  </p>
                )}
              </div>

              <button
                type="button"
                data-testid="desktop-start-duel-btn"
                onClick={handleQuickLaunch}
                className="w-full min-h-[44px] lg:h-10 px-5 rounded-lg bg-[#D9A441] hover:bg-[#e4b04e] text-[#0B0D12] font-bold lg:bg-[#181B22] lg:hover:bg-[#1f232c] lg:border lg:border-[#D9A441]/55 lg:text-[#F1EEE7] lg:font-semibold text-sm tracking-wide inline-flex items-center justify-center gap-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
              >
                <Play className="w-4 h-4 fill-current lg:text-[#D9A441]" />
                <span>
                  {effectiveSource === "offline"
                    ? t("Botla Oyna", "Play vs Bot")
                    : t("Oyna", "Play")}
                </span>
              </button>
            </section>
          </div>

          {/* SAĞ BLOK: Standart Trivia Lobi Sistemi */}
          <div className="min-w-0">
            <LobbyPanel
              isEn={isEn}
              name={profile.username}
              onName={onRename}
              onQuick={() => onStartOnline({ kind: "quick", mode: activeMode })}
              onCreate={(cfg, pub) => onStartOnline({ kind: "create", cfg, pub })}
              onJoin={(code) => onStartOnline({ kind: "join", code })}
              rooms={rooms}
              onlineAvailable={onlineAvailable}
              secondaryQuickOnDesktop
            />
          </div>
        </div>

        {/* KATMAN 2 (Yalnızca Masaüstü lg+): 3 Kompakt Bilgilendirme & İstatistik Şeridi */}
        <section
          aria-label={t("Özet ve Kurallar", "Summary and Rules")}
          className="hidden lg:grid lg:grid-cols-3 gap-5 mt-4 xl:mt-5"
        >
          {/* Kart 1: Sinefil Sicilin */}
          <div className="rounded-2xl border border-white/10 bg-[#14171D]/85 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#D9A441]" />
                <h2 className="font-serif text-base font-bold text-[#F1EEE7]">
                  {t("Sinefil Sicilin", "Your Record")}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#D9A441]">
                <Flame className="w-3.5 h-3.5 fill-[#D9A441]" />
                {profile.dailyStreak || 0} {t("gün", "d")}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-[#0B0D12]/70 border border-white/[0.06] py-2 px-1">
                <p className="font-mono text-base font-bold text-[#F1EEE7] tabular-nums">
                  {winRate !== null ? `%${winRate}` : "—"}
                </p>
                <p className="text-[11px] text-[#8A8F9A]">{t("Kazanma", "Win rate")}</p>
              </div>
              <div className="rounded-lg bg-[#0B0D12]/70 border border-white/[0.06] py-2 px-1">
                <p className="font-mono text-base font-bold text-[#F1EEE7] tabular-nums">
                  {profile.totalMatches || 0}
                </p>
                <p className="text-[11px] text-[#8A8F9A]">{t("Toplam Maç", "Matches")}</p>
              </div>
              <div className="rounded-lg bg-[#0B0D12]/70 border border-white/[0.06] py-2 px-1 flex flex-col items-center justify-center">
                <div className="flex items-center gap-1 h-6">
                  {Array.from({ length: 5 }).map((_, i) => {
                    const res = recentFive[i];
                    return (
                      <span
                        key={i}
                        className={`w-2 h-2 rounded-full ${
                          res === "W"
                            ? "bg-[#D9A441]"
                            : res === "L"
                            ? "bg-[#C75A4F]"
                            : res === "D"
                            ? "bg-[#4FA3C7]"
                            : "bg-white/10"
                        }`}
                      />
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#8A8F9A]">{t("Son 5 Maç", "Last 5")}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                audio.playSelect();
                onOpenStats();
              }}
              className="text-xs font-semibold text-[#D9A441] hover:text-[#e4b04e] inline-flex items-center gap-1 self-start transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              <span>{t("İstatistikleri aç", "Open stats")}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Kart 2: Arşiv & Zorluk Şeritleri */}
          <div className="rounded-2xl border border-white/10 bg-[#14171D]/85 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#D9A441]" />
                <h2 className="font-serif text-base font-bold text-[#F1EEE7]">
                  {t("Arşiv ve Seçkiler", "Archive & Lanes")}
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#8A8F9A]">
                #1 – #{Math.max(1, Number(edition) || 1)}
              </span>
            </div>

            <p className="text-xs text-[#A5A8B0] leading-relaxed">
              {t(
                "Kaçırdığın eski Günün Kadrajı sayılarını istediğin zaman çöz; online odalarda Popüler Gişe, Festival veya Arşiv zorluk şeritlerinden birini seç.",
                "Catch up on past Daily Reel editions anytime, or pick Popular, Festival, or Archive difficulty lanes in custom rooms."
              )}
            </p>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[#8A8F9A]">
                <span className="px-2 py-0.5 rounded bg-[#0B0D12]/80 border border-white/[0.08]">
                  {t("Popüler", "Popular")}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#0B0D12]/80 border border-white/[0.08]">
                  {t("Festival", "Festival")}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#0B0D12]/80 border border-white/[0.08]">
                  {t("Arşiv", "Archive")}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  audio.playSelect();
                  onOpenArchive();
                }}
                className="text-xs font-semibold text-[#D9A441] hover:text-[#e4b04e] inline-flex items-center gap-1 shrink-0 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
              >
                <span>{t("Arşivi aç", "Browse archive")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Kart 3: 3 Adımda Nasıl Oynanır */}
          <div className="rounded-2xl border border-white/10 bg-[#14171D]/85 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#D9A441]" />
                <h2 className="font-serif text-base font-bold text-[#F1EEE7]">
                  {t("3 Adımda Nasıl Oynanır", "How to Play")}
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#8A8F9A]">{t("3×3 · 12 sn", "3×3 · 12 s")}</span>
            </div>

            <ol className="flex flex-col gap-1.5 text-xs text-[#C9CCD3]">
              <li className="flex items-baseline gap-2">
                <span className="font-mono text-[11px] font-bold text-[#D9A441]">01</span>
                <span>{t("Satır ve sütun ipucunun kesiştiği kareyi seç.", "Pick a square where row and column clues meet.")}</span>
              </li>
              <li className="flex items-baseline gap-2">
                <span className="font-mono text-[11px] font-bold text-[#D9A441]">02</span>
                <span>{t("İki ipucuna da uyan filmi 12 sn içinde yaz.", "Name a film fitting both clues within 12 seconds.")}</span>
              </li>
              <li className="flex items-baseline gap-2">
                <span className="font-mono text-[11px] font-bold text-[#D9A441]">03</span>
                <span>{t("Yatay, dikey veya çapraz 3’lü sırayı tamamla.", "Complete 3 in a line; ties go to the Golden Reel.")}</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => {
                audio.playSelect();
                onOpenHowToPlay();
              }}
              className="text-xs font-semibold text-[#D9A441] hover:text-[#e4b04e] inline-flex items-center gap-1 self-start transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              <span>{t("Tüm kuralları gör", "Full rules")}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </main>

      <WebFooter compact onOpenHowToPlay={onOpenHowToPlay} />

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        muted={muted}
        onToggleMute={onToggleMute}
        onOpenSalonLight={() => {
          setShowSettings(false);
          setShowSalonLight(true);
        }}
        onOpenHowToPlay={onOpenHowToPlay}
      />

      <SalonLightSheet
        isOpen={showSalonLight}
        onClose={() => {
          setShowSalonLight(false);
          setShowSettings(true);
        }}
      />
    </div>
  );
}

export const WebPlayHub: React.FC<WebPlayHubProps> =
  process.env.NEXT_PUBLIC_APP_TARGET === "web" ? WebPlayHubImpl : () => null;
