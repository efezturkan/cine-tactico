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

      <main className="flex-1 w-full max-w-[1260px] mx-auto px-4 lg:px-8 py-5 lg:py-5 flex flex-col lg:justify-center">
        {/* 2 Kolonlu Masaüstü Sinema Sahnesi (Sağda Lobi + Sicil/Arşiv/Kurallar; Solda Vizörlü Kadraj + Tek Satır Hızlı Oyun) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] gap-5 items-start">
          {/* SOL BLOK: Günün Kadrajı Sahnesi + Sıkılaştırılmış Hızlı Oyun Çubuğu */}
          <div className="flex flex-col gap-4 min-w-0">
            {/* Günün Kadrajı (#N) Ana Sahne Kartı */}
            <section
              data-testid="desktop-daily-card"
              className="rounded-2xl border border-[#D9A441]/35 bg-[#14171D] lg:bg-gradient-to-b lg:from-[#161A22] lg:to-[#12151C] p-4 lg:p-5 flex flex-col gap-3.5"
              aria-label={t("Günün Kadrajı", "Daily Reel")}
            >
              <div className="flex items-center justify-between gap-3">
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
                <span className="hidden lg:inline-flex items-center px-2 py-1 rounded-md bg-[#0B0D12] border border-white/[0.08] text-[10px] font-mono tracking-widest uppercase text-[#8A8F9A] shrink-0">
                  {t("35MM · 9 HAK", "35MM · 9 PICKS")}
                </span>
              </div>

              {/* YALNIZCA MASAÜSTÜ: Spoiler'sız Sinema Vizörlü Mini 3×3 Önizleme */}
              <div
                onClick={() => {
                  audio.playSelect();
                  onOpenDaily();
                }}
                role="presentation"
                className="hidden lg:block rounded-xl border border-[#D9A441]/25 bg-gradient-to-b from-[#0E1118] to-[#080A0F] p-3.5 shadow-[inset_0_1px_0_rgba(217,164,65,0.12)] cursor-pointer group hover:border-[#D9A441]/55 transition-colors"
              >
                <div className="grid grid-cols-[minmax(0,0.92fr)_repeat(3,minmax(0,1fr))] gap-2 items-stretch">
                  <div className="flex flex-col items-center justify-center rounded-lg border border-[#D9A441]/25 bg-[#12151E] px-1.5 py-1">
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#D9A441]">
                      #{edition}
                    </span>
                    <span className="text-[9px] font-mono uppercase tracking-wider text-[#6F7480]">
                      {t("KADRAJ", "REEL")}
                    </span>
                  </div>
                  {[0, 1, 2].map((colIdx) => {
                    const col = dailyBoard?.cols[colIdx];
                    const label = col ? tCriterion(col.label) : `•`;
                    return (
                      <div
                        key={`col-${colIdx}`}
                        className="flex items-center justify-center text-center rounded-lg border border-white/10 bg-[#161B25] px-2 py-1.5 min-h-[42px]"
                      >
                        <span className="text-[11px] font-semibold text-[#ECE9E2] leading-tight line-clamp-2">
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
                        <div className="flex items-center justify-center text-center rounded-lg border border-white/10 bg-[#161B25] px-2 py-1.5 min-h-[60px] xl:min-h-[66px]">
                          <span className="text-[11px] font-semibold text-[#ECE9E2] leading-tight line-clamp-2">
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
                              className={`relative min-h-[60px] xl:min-h-[66px] rounded-lg border flex items-center justify-center overflow-hidden transition-colors ${
                                dailyResult
                                  ? isSolved
                                    ? "bg-gradient-to-br from-[#D9A441] to-[#B68224] border-[#F2C96E]/50 text-[#0B0D12]"
                                    : "bg-[#151820] border-white/[0.07] text-[#5B606B]"
                                  : "bg-[#10141D] border-white/[0.08] group-hover:border-[#D9A441]/35 shadow-[inset_0_0_24px_rgba(0,0,0,0.45)]"
                              }`}
                            >
                              {/* 35mm Vizör Köşe Tırnakları */}
                              {!dailyResult && (
                                <>
                                  <span aria-hidden="true" className="absolute top-1.5 left-1.5 w-2 h-2 border-t border-l border-[#D9A441]/35 group-hover:border-[#D9A441]/70 transition-colors" />
                                  <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-2 h-2 border-t border-r border-[#D9A441]/35 group-hover:border-[#D9A441]/70 transition-colors" />
                                  <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 w-2 h-2 border-b border-l border-[#D9A441]/35 group-hover:border-[#D9A441]/70 transition-colors" />
                                  <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 w-2 h-2 border-b border-r border-[#D9A441]/35 group-hover:border-[#D9A441]/70 transition-colors" />
                                </>
                              )}
                              {dailyResult ? (
                                isSolved ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                  <span className="text-xs font-mono text-white/20">—</span>
                                )
                              ) : (
                                <span aria-hidden="true" className="text-xs font-mono text-[#D9A441]/35 group-hover:text-[#D9A441]/75 transition-colors">
                                  +
                                </span>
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

            {/* Hızlı Oyun: Masaüstünde tek satır sıkı kontrol çubuğu, mobilde dokunma dostu dikey dizilim */}
            <section
              className="rounded-2xl border border-white/10 bg-[#14171D] p-4 flex flex-col gap-3"
              aria-label={t("Hızlı Oyun", "Quick Play")}
            >
              <div className="flex flex-col lg:flex-row lg:items-baseline lg:justify-between gap-1">
                <h2 className="font-serif text-base font-bold text-[#F1EEE7] shrink-0">
                  {t("Hızlı Oyun", "Quick Play")}
                </h2>
                <p className="text-xs text-[#8A8F9A] lg:truncate">{currentModeMeta.desc}</p>
              </div>

              <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                {/* Mod Seçici: Klasik | Ters Kadraj */}
                <div
                  role="radiogroup"
                  aria-label={t("Oyun modu", "Game mode")}
                  className="grid grid-cols-2 lg:inline-flex gap-1.5 lg:gap-1 lg:p-1 lg:rounded-lg lg:bg-[#0B0D12] lg:border lg:border-white/10 shrink-0"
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
                        className={`min-h-[44px] lg:min-h-[34px] lg:h-[34px] px-3 rounded-lg lg:rounded-md border lg:border-0 text-sm lg:text-xs font-medium whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                          selected
                            ? "border-[#D9A441] bg-[#D9A441]/15 text-[#F1EEE7] lg:bg-[#181B22] lg:ring-1 lg:ring-[#D9A441]/60"
                            : "border-white/10 bg-[#0B0D12]/60 lg:bg-transparent text-[#A5A8B0] hover:border-white/25 hover:text-[#E8E6E1]"
                        }`}
                      >
                        {m.title}
                      </button>
                    );
                  })}
                </div>

                {/* Bağlantı Seçimi: Online | Bot */}
                <div
                  role="group"
                  aria-label={t("Bağlantı seçimi", "Play target")}
                  className="grid grid-cols-2 lg:inline-flex gap-1.5 lg:gap-1 p-1 rounded-xl lg:rounded-lg bg-[#0B0D12] border border-white/10 shrink-0"
                >
                  <button
                    type="button"
                    data-testid="play-mode-online"
                    aria-pressed={effectiveSource === "online"}
                    disabled={!onlineAvailable}
                    onClick={() => setPlaySource("online")}
                    className={`min-h-[44px] lg:min-h-[34px] lg:h-[34px] px-2.5 lg:px-3 rounded-lg lg:rounded-md text-xs sm:text-sm lg:text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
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
                    className={`min-h-[44px] lg:min-h-[34px] lg:h-[34px] px-2.5 lg:px-3 rounded-lg lg:rounded-md text-xs sm:text-sm lg:text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                      effectiveSource === "offline"
                        ? "bg-[#181B22] text-[#F1EEE7] border border-white/15"
                        : "text-[#8A8F9A] hover:text-[#E8E6E1]"
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5 text-[#4FA3C7] shrink-0" />
                    <span className="lg:hidden truncate">{t("Botla Oyna (Çevrimdışı)", "Play vs Bot (Offline)")}</span>
                    <span className="hidden lg:inline">{t("Bot", "Bot")}</span>
                  </button>
                </div>

                {/* Hızlı Başlat Butonu */}
                <button
                  type="button"
                  data-testid="desktop-start-duel-btn"
                  onClick={handleQuickLaunch}
                  className="w-full lg:w-auto lg:ml-auto min-h-[44px] lg:min-h-[40px] lg:h-10 px-5 rounded-lg bg-[#D9A441] hover:bg-[#e4b04e] text-[#0B0D12] font-bold lg:bg-[#181B22] lg:hover:bg-[#1f232c] lg:border lg:border-[#D9A441]/55 lg:text-[#F1EEE7] lg:font-semibold text-sm tracking-wide inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
                >
                  <Play className="w-4 h-4 fill-current lg:text-[#D9A441]" />
                  <span>
                    {effectiveSource === "offline"
                      ? t("Botla Oyna", "Play vs Bot")
                      : t("Oyna", "Play")}
                  </span>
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
            </section>
          </div>

          {/* SAĞ BLOK: Kompakt Online Lobi + Doğrudan Altında Sicil, Arşiv & 3 Adımda Nasıl Oynanır */}
          <div className="flex flex-col gap-4 min-w-0">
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

            {/* YALNIZCA MASAÜSTÜ (lg+): Sinefil Sicilin + Hızlı Arşiv Yan Yana */}
            <div className="hidden lg:grid lg:grid-cols-2 gap-4">
              {/* Kart 1: Sinefil Sicilin */}
              <section
                aria-label={t("Sinefil Sicilin", "Your Record")}
                className="rounded-2xl border border-white/10 bg-[#14171D] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#D9A441]" />
                    <h2 className="font-serif text-sm font-bold text-[#F1EEE7]">
                      {t("Sinefil Sicilin", "Your Record")}
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#D9A441]">
                    <Flame className="w-3.5 h-3.5 fill-[#D9A441]" />
                    {profile.dailyStreak || 0} {t("gün", "d")}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-lg bg-[#0B0D12]/80 border border-white/[0.06] py-1.5 px-1">
                    <p className="font-mono text-sm font-bold text-[#F1EEE7] tabular-nums">
                      {winRate !== null ? `%${winRate}` : "—"}
                    </p>
                    <p className="text-[10px] text-[#8A8F9A]">{t("Kazanma", "Win %")}</p>
                  </div>
                  <div className="rounded-lg bg-[#0B0D12]/80 border border-white/[0.06] py-1.5 px-1">
                    <p className="font-mono text-sm font-bold text-[#F1EEE7] tabular-nums">
                      {profile.totalMatches || 0}
                    </p>
                    <p className="text-[10px] text-[#8A8F9A]">{t("Maç", "Matches")}</p>
                  </div>
                  <div className="rounded-lg bg-[#0B0D12]/80 border border-white/[0.06] py-1.5 px-1 flex flex-col items-center justify-center">
                    <div className="flex items-center gap-1 h-5">
                      {Array.from({ length: 5 }).map((_, i) => {
                        const res = recentFive[i];
                        return (
                          <span
                            key={i}
                            className={`w-1.5 h-1.5 rounded-full ${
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
                    <p className="text-[10px] text-[#8A8F9A]">{t("Son 5", "Last 5")}</p>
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
              </section>

              {/* Kart 2: Hızlı Arşiv */}
              <section
                aria-label={t("Hızlı Arşiv", "Quick Archive")}
                className="rounded-2xl border border-white/10 bg-[#14171D] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#D9A441]" />
                    <h2 className="font-serif text-sm font-bold text-[#F1EEE7]">
                      {t("Hızlı Arşiv", "Quick Archive")}
                    </h2>
                  </div>
                  <span className="text-[11px] font-mono text-[#8A8F9A]">
                    #1–#{Math.max(1, Number(edition) || 1)}
                  </span>
                </div>

                <p className="text-xs text-[#A5A8B0] leading-snug">
                  {t(
                    "Kaçırdığın günlük kadrajları istediğin zaman çöz.",
                    "Replay any past Daily Reel edition anytime."
                  )}
                </p>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[10px] text-[#8A8F9A]">
                    <span className="px-1.5 py-0.5 rounded bg-[#0B0D12]/80 border border-white/[0.08]">
                      {t("Popüler", "Popular")}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#0B0D12]/80 border border-white/[0.08]">
                      {t("Festival", "Festival")}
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
                    <span>{t("Arşiv", "Archive")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </section>
            </div>

            {/* YALNIZCA MASAÜSTÜ (lg+): Kompakt 3 Adımda Nasıl Oynanır Şeridi */}
            <section
              aria-label={t("3 Adımda Nasıl Oynanır", "How to Play")}
              className="hidden lg:flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#14171D] px-4 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <BookOpen className="w-4 h-4 text-[#D9A441] shrink-0" />
                <div className="flex items-center gap-3 flex-wrap text-xs text-[#C9CCD3]">
                  <span>
                    <strong className="font-mono text-[#D9A441]">01</strong> {t("İpucunu seç", "Pick clues")}
                  </span>
                  <span className="text-white/20">·</span>
                  <span>
                    <strong className="font-mono text-[#D9A441]">02</strong> {t("12 sn’de filmi yaz", "12 s per pick")}
                  </span>
                  <span className="text-white/20">·</span>
                  <span>
                    <strong className="font-mono text-[#D9A441]">03</strong> {t("3’lü yap", "3 in a line")}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  audio.playSelect();
                  onOpenHowToPlay();
                }}
                className="text-xs font-semibold text-[#D9A441] hover:text-[#e4b04e] inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
              >
                <span>{t("Kurallar", "Rules")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </section>
          </div>
        </div>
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
