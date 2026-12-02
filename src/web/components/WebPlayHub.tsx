"use client";

import React, { useEffect, useState } from "react";
import { Bot, CheckCircle2, Globe, Play, Share2, Ticket } from "lucide-react";
import { useTranslation } from "@/i18n";
import type { UserProfile } from "@/types/profile";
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
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const t = (tr: string, en: string) => (isEn ? en : tr);

  const [playSource, setPlaySource] = useState<"online" | "offline">("online");
  const [onlineAvailable, setOnlineAvailable] = useState<boolean>(true);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [dailyResult, setDailyResult] = useState<StoredDailyResult | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showSalonLight, setShowSalonLight] = useState(false);

  const edition = getDailyEditionNumber();

  // Bugünkü Günün Kadrajı sonucu (hidrasyon sonrası okunur)
  useEffect(() => {
    try {
      setDailyResult(loadDailyResult(localStorage, getGlobalDailyDateKey()));
    } catch {
      setDailyResult(null);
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

  return (
    <div
      data-testid="desktop-home"
      className="relative w-full h-app overflow-y-auto overscroll-contain bg-[#0B0D12] text-[#E8E6E1] flex flex-col font-sans"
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

      <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 lg:px-6 py-5 lg:py-7">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,410px)_minmax(0,1fr)] gap-5 lg:gap-6 items-start">
          {/* SOL BLOK: Günün Kadrajı + Hızlı Oyun */}
          <div className="flex flex-col gap-4 min-w-0">
            {/* Günün Kadrajı (#N) Öne Çıkan Kart */}
            <section
              data-testid="desktop-daily-card"
              className="rounded-2xl border border-[#D9A441]/35 bg-[#14171D] p-4 lg:p-5 flex flex-col gap-3"
              aria-label={t("Günün Kadrajı", "Daily Reel")}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#181B22] border border-[#D9A441]/40 flex items-center justify-center shrink-0">
                    <Ticket className="w-4 h-4 text-[#D9A441]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-serif text-lg font-bold text-[#F1EEE7] leading-tight">
                        {t(`Günün Kadrajı #${edition}`, `Daily Reel #${edition}`)}
                      </h2>
                      {dailyResult && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          {t("Tamamlandı", "Completed")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#8A8F9A] mt-0.5 leading-snug">
                      {dailyResult && cult
                        ? `${copy.title}: ${cult.score} · ${copy.band(cult.band)}`
                        : t("Herkes için tek ortak 3×3 sinema kadrajı", "One shared 3×3 cinema board every day")}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="daily-play-btn"
                onClick={() => {
                  audio.playSelect();
                  onOpenDaily();
                }}
                className="w-full min-h-[44px] lg:h-10 px-4 rounded-lg bg-[#181B22] hover:bg-[#1f232c] border border-[#D9A441]/45 text-[#D9A441] font-semibold text-sm inline-flex items-center justify-center gap-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
              >
                {dailyResult ? (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span>{t("Sonucu Paylaş", "Share Result")}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>{t("Hemen Oyna", "Play Now")}</span>
                  </>
                )}
              </button>
            </section>

            {/* Hızlı Oyun Kartı */}
            <section
              className="rounded-2xl border border-white/10 bg-[#14171D] p-4 lg:p-5 flex flex-col gap-4"
              aria-label={t("Hızlı Oyun", "Quick Play")}
            >
              <div>
                <h2 className="font-serif text-lg font-bold text-[#F1EEE7]">{t("Hızlı Oyun", "Quick Play")}</h2>
                <p className="text-xs text-[#8A8F9A] mt-0.5">{currentModeMeta.desc}</p>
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
                      className={`min-h-[44px] lg:h-10 px-3 rounded-lg border text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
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
                    className={`min-h-[44px] lg:h-9 px-2.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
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
                    className={`min-h-[44px] lg:h-9 px-2.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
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
                className="w-full min-h-[44px] lg:h-11 px-5 rounded-lg bg-[#D9A441] hover:bg-[#e4b04e] text-[#0B0D12] font-bold text-sm tracking-wide inline-flex items-center justify-center gap-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{t("Oyna", "Play")}</span>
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
            />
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
