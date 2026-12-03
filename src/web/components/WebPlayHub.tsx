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

interface ShowcaseScene {
  tagTr: string;
  tagEn: string;
  colsTr: [string, string, string];
  colsEn: [string, string, string];
  rowsTr: [string, string, string];
  rowsEn: [string, string, string];
  /** Sıralı canlı vitrin kareleri: 0..8 indekslerinde X / O veya odaklanan hedef */
  steps: { x: number[]; o: number[]; focus: number }[];
}

const CLASSIC_SCENES: ShowcaseScene[] = [
  {
    tagTr: "AUTEUR × TÜR",
    tagEn: "AUTEUR × GENRE",
    colsTr: ["Bilim Kurgu", "Gerilim", "Oscar"],
    colsEn: ["Sci-Fi", "Thriller", "Oscar"],
    rowsTr: ["C. Nolan", "R. De Niro", "M. Scorsese"],
    rowsEn: ["C. Nolan", "R. De Niro", "M. Scorsese"],
    steps: [
      { x: [0, 4], o: [2], focus: 8 },
      { x: [0, 4, 8], o: [2, 6], focus: 1 },
      { x: [0, 4, 8], o: [2, 6, 3], focus: 5 },
    ],
  },
  {
    tagTr: "KÜLT × YILDIZ",
    tagEn: "CULT × STAR",
    colsTr: ["2000+", "Suç", "Gişe"],
    colsEn: ["2000+", "Crime", "Blockbuster"],
    rowsTr: ["L. DiCaprio", "Q. Tarantino", "C. Bale"],
    rowsEn: ["L. DiCaprio", "Q. Tarantino", "C. Bale"],
    steps: [
      { x: [1, 4], o: [0], focus: 7 },
      { x: [1, 4, 7], o: [0, 6], focus: 2 },
      { x: [1, 4, 7], o: [0, 6, 8], focus: 3 },
    ],
  },
];

const REVERSE_SCENE: ShowcaseScene = {
  tagTr: "FİLM × FİLM → ORTAK OYUNCU",
  tagEn: "FILM × FILM → SHARED ACTOR",
  colsTr: ["Inception", "Oppenheimer", "Dune"],
  colsEn: ["Inception", "Oppenheimer", "Dune"],
  rowsTr: ["Interstellar", "Shutter Island", "Tenet"],
  rowsEn: ["Interstellar", "Shutter Island", "Tenet"],
  steps: [
    { x: [3], o: [1], focus: 4 },
    { x: [3, 4], o: [1, 8], focus: 6 },
    { x: [3, 4, 6], o: [1, 8, 2], focus: 0 },
  ],
};

/** Yalnızca masaüstü ana sahne vitrini: seçili moda göre spoiler'sız canlı 3×3 örnek kadraj döndürür. */
function LiveStagePreview({ mode, isEn }: { mode: HubMode; isEn: boolean }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setTick(0);
    if (typeof window === "undefined") return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      setTick((prev) => (prev + 1) % 6);
    }, 2400);
    return () => clearInterval(id);
  }, [mode]);

  const scene =
    mode === "REVERSE_CAST"
      ? REVERSE_SCENE
      : CLASSIC_SCENES[Math.floor(tick / 3) % CLASSIC_SCENES.length];
  const step = scene.steps[tick % scene.steps.length];
  const cols = isEn ? scene.colsEn : scene.colsTr;
  const rows = isEn ? scene.rowsEn : scene.rowsTr;
  const focusRow = Math.floor(step.focus / 3);
  const focusCol = step.focus % 3;

  return (
    <div
      aria-hidden="true"
      className="hidden lg:block rounded-xl border border-[#D9A441]/25 bg-gradient-to-b from-[#0E1118] to-[#080A0F] p-3 shadow-[inset_0_1px_0_rgba(217,164,65,0.12)]"
    >
      <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D9A441]/90">
          {isEn ? scene.tagEn : scene.tagTr}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#8A8F9A]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D9A441] animate-pulse motion-reduce:animate-none" />
          {isEn ? "LIVE PREVIEW · 12S" : "CANLI SAHNE · 12 SN"}
        </span>
      </div>

      <div className="grid grid-cols-[minmax(0,0.92fr)_repeat(3,minmax(0,1fr))] gap-1.5 items-stretch">
        <div className="flex items-center justify-center rounded-lg border border-[#D9A441]/20 bg-[#12151E] px-1.5 py-1 text-[10px] font-mono tracking-widest text-[#D9A441]/80">
          3×3
        </div>
        {cols.map((label, colIdx) => {
          const lit = colIdx === focusCol;
          return (
            <div
              key={`col-${colIdx}`}
              className={`flex items-center justify-center text-center rounded-lg border px-2 py-1 min-h-[34px] transition-colors duration-500 ${
                lit
                  ? "border-[#D9A441]/55 bg-[#1B202C] text-[#F7F4EC]"
                  : "border-white/10 bg-[#151A24] text-[#C9CCD3]"
              }`}
            >
              <span className="text-[11px] font-semibold leading-tight truncate">{label}</span>
            </div>
          );
        })}

        {rows.map((rowLabel, rowIdx) => {
          const rowLit = rowIdx === focusRow;
          return (
            <React.Fragment key={`row-${rowIdx}`}>
              <div
                className={`flex items-center justify-center text-center rounded-lg border px-2 py-1 min-h-[46px] transition-colors duration-500 ${
                  rowLit
                    ? "border-[#D9A441]/55 bg-[#1B202C] text-[#F7F4EC]"
                    : "border-white/10 bg-[#151A24] text-[#C9CCD3]"
                }`}
              >
                <span className="text-[11px] font-semibold leading-tight line-clamp-2">{rowLabel}</span>
              </div>
              {[0, 1, 2].map((colIdx) => {
                const idx = rowIdx * 3 + colIdx;
                const isX = step.x.includes(idx);
                const isO = step.o.includes(idx);
                const isFocus = step.focus === idx;
                return (
                  <div
                    key={`cell-${idx}`}
                    className={`relative min-h-[46px] rounded-lg border flex items-center justify-center transition-all duration-500 ${
                      isX
                        ? "bg-gradient-to-br from-[#D9A441]/90 to-[#B68224]/90 border-[#F2C96E]/55 text-[#0B0D12]"
                        : isO
                        ? "bg-gradient-to-br from-[#4FA3C7]/25 to-[#2F6F8C]/35 border-[#4FA3C7]/60 text-[#7AD0F2]"
                        : isFocus
                        ? "bg-[#171C27] border-[#D9A441]/60 shadow-[inset_0_0_18px_rgba(217,164,65,0.14)]"
                        : "bg-[#10141D] border-white/[0.08]"
                    }`}
                  >
                    {!isX && !isO && (
                      <>
                        <span aria-hidden="true" className={`absolute top-1 left-1 w-1.5 h-1.5 border-t border-l ${isFocus ? "border-[#D9A441]/80" : "border-white/20"}`} />
                        <span aria-hidden="true" className={`absolute top-1 right-1 w-1.5 h-1.5 border-t border-r ${isFocus ? "border-[#D9A441]/80" : "border-white/20"}`} />
                        <span aria-hidden="true" className={`absolute bottom-1 left-1 w-1.5 h-1.5 border-b border-l ${isFocus ? "border-[#D9A441]/80" : "border-white/20"}`} />
                        <span aria-hidden="true" className={`absolute bottom-1 right-1 w-1.5 h-1.5 border-b border-r ${isFocus ? "border-[#D9A441]/80" : "border-white/20"}`} />
                      </>
                    )}
                    {isX ? (
                      <span className="font-serif text-sm font-black tracking-tight">X</span>
                    ) : isO ? (
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-[#7AD0F2]" />
                    ) : isFocus ? (
                      <span className="text-xs font-mono font-bold text-[#D9A441] animate-pulse motion-reduce:animate-none">+</span>
                    ) : (
                      <span className="text-[10px] font-mono text-white/15">•</span>
                    )}
                  </div>
                );
              })}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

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
    const key = getGlobalDailyDateKey();
    try {
      setDailyResult(loadDailyResult(localStorage, key));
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
        {/* 2 Kolonlu Masaüstü Sinema Sahnesi: Sol üst Ana Eşleşme/Maç, sol alt Kompakt Günlük; Sağ üst Oda Sistemi, sağ alt Sicil/Arşiv/Kurallar */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-5 items-start">
          {/* SOL BLOK */}
          <div className="flex flex-col gap-4 min-w-0">
            {/* SOL ALT (masaüstünde lg:order-2; mobilde üstte kalır): Kompakt Günün Kadrajı Kartı */}
            <section
              data-testid="desktop-daily-card"
              className="lg:order-2 rounded-2xl border border-[#D9A441]/30 bg-[#14171D] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              aria-label={t("Günün Kadrajı", "Daily Reel")}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#181B22] border border-[#D9A441]/40 flex items-center justify-center shrink-0">
                  <Ticket className="w-4 h-4 text-[#D9A441]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-serif text-base lg:text-lg font-bold text-[#F1EEE7] leading-tight">
                      {t(`Günün Kadrajı #${edition}`, `Daily Reel #${edition}`)}
                    </h2>
                    {dailyResult ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" />
                        {t("Tamamlandı", "Completed")}
                      </span>
                    ) : (
                      <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#0B0D12] text-[#8A8F9A] border border-white/10">
                        {t("Tek Şans · 9 Kare", "Solo · 9 Picks")}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#8A8F9A] mt-0.5 leading-snug truncate">
                    {dailyResult && cult
                      ? `${copy.title}: ${cult.score} (${dailySolvedCount}/9) · ${copy.band(cult.band)}`
                      : t("Herkes için tek ortak 3×3 günlük bulmaca", "One shared 3×3 daily cinema puzzle")}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="daily-play-btn"
                onClick={() => {
                  audio.playSelect();
                  onOpenDaily();
                }}
                className="w-full lg:w-auto lg:shrink-0 min-h-[44px] lg:min-h-[40px] lg:h-10 px-4 rounded-lg bg-[#181B22] hover:bg-[#1f232c] border border-[#D9A441]/45 text-[#D9A441] font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
              >
                {dailyResult ? (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span>{t("Sonucu Paylaş", "Share Result")}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span className="lg:hidden">{t("Hemen Oyna", "Play Now")}</span>
                    <span className="hidden lg:inline">{t("Günün Kadrajını Çöz", "Play Daily Reel")}</span>
                  </>
                )}
              </button>
            </section>

            {/* SOL ÜST (masaüstünde lg:order-1 — TEK MERKEZİ OYNA ALANI + CANLI 3×3 VİTRİN + TEK SARI CTA) */}
            <section
              className="lg:order-1 rounded-2xl border border-white/10 lg:border-[#D9A441]/35 bg-[#14171D] lg:bg-gradient-to-b lg:from-[#161A22] lg:to-[#12151C] p-4 lg:p-5 flex flex-col gap-3.5"
              aria-label={t("Hızlı Oyun", "Quick Play")}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-serif text-lg lg:text-xl font-bold text-[#F1EEE7] leading-tight">
                      <span className="lg:hidden">{t("Hızlı Oyun", "Quick Play")}</span>
                      <span className="hidden lg:inline">{currentModeMeta.title}</span>
                    </h2>
                    <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#D9A441]/12 text-[#D9A441] border border-[#D9A441]/30">
                      {effectiveSource === "online"
                        ? t("Online Eşleşme", "Online Match")
                        : t("Çevrimdışı Bot", "Offline Bot")}
                    </span>
                  </div>
                  <p className="text-xs text-[#8A8F9A] mt-0.5">{currentModeMeta.desc}</p>
                </div>
                <span className="hidden lg:inline-flex items-center px-2 py-1 rounded-md bg-[#0B0D12] border border-white/[0.08] text-[10px] font-mono tracking-widest uppercase text-[#8A8F9A] shrink-0">
                  {t("12 SN TUR", "12S CLOCK")}
                </span>
              </div>

              {/* YALNIZCA MASAÜSTÜ: Canlı, spoiler'sız 3×3 oyun vitrini */}
              <LiveStagePreview mode={activeMode} isEn={isEn} />

              {/* Mod + Rakip Seçimi */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                <div
                  role="radiogroup"
                  aria-label={t("Oyun modu", "Game mode")}
                  className="grid grid-cols-2 gap-1.5 lg:p-1 lg:rounded-xl lg:bg-[#0B0D12] lg:border lg:border-white/10"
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
                        className={`min-h-[44px] lg:min-h-[36px] lg:h-9 px-3 rounded-lg text-sm lg:text-xs font-medium whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                          selected
                            ? "border border-[#D9A441] bg-[#D9A441]/15 text-[#F1EEE7] lg:border-white/15 lg:bg-[#181B22]"
                            : "border border-white/10 bg-[#0B0D12]/60 lg:border-0 lg:bg-transparent text-[#A5A8B0] hover:border-white/25 hover:text-[#E8E6E1]"
                        }`}
                      >
                        {m.title}
                      </button>
                    );
                  })}
                </div>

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
                    className={`min-h-[44px] lg:min-h-[36px] lg:h-9 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                      effectiveSource === "online"
                        ? "bg-[#181B22] text-[#F1EEE7] border border-white/15"
                        : "text-[#8A8F9A] hover:text-[#E8E6E1]"
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 text-[#D9A441] shrink-0" />
                    <span className="truncate">{t("Online Eşleşme", "Online")}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="play-mode-offline"
                    aria-pressed={effectiveSource === "offline"}
                    onClick={() => setPlaySource("offline")}
                    className={`min-h-[44px] lg:min-h-[36px] lg:h-9 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                      effectiveSource === "offline"
                        ? "bg-[#181B22] text-[#F1EEE7] border border-white/15"
                        : "text-[#8A8F9A] hover:text-[#E8E6E1]"
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5 text-[#4FA3C7] shrink-0" />
                    <span className="lg:hidden truncate">{t("Botla Oyna (Çevrimdışı)", "Play vs Bot (Offline)")}</span>
                    <span className="hidden lg:inline">{t("Bot (Çevrimdışı)", "Bot (Offline)")}</span>
                  </button>
                </div>
              </div>

              {!onlineAvailable && (
                <p className="text-xs text-[#8A8F9A]" data-testid="offline-fallback-note">
                  {t(
                    "Bağlantı yok — otomatik olarak Botla Oyna (Çevrimdışı) seçildi.",
                    "No connection — Play vs Bot (Offline) selected automatically."
                  )}
                </p>
              )}

              {/* TEK BİRİNCİL SARI CTA */}
              <button
                type="button"
                data-testid="desktop-start-duel-btn"
                onClick={handleQuickLaunch}
                className="w-full min-h-[44px] lg:h-11 px-5 rounded-lg bg-[#D9A441] hover:bg-[#e4b04e] text-[#0B0D12] font-bold text-sm tracking-wide inline-flex items-center justify-center gap-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
              >
                {effectiveSource === "online" ? (
                  <>
                    <Globe className="w-4 h-4" />
                    <span>{t("Online Maç Bul", "Find Online Match")}</span>
                  </>
                ) : (
                  <>
                    <Bot className="w-4 h-4" />
                    <span>{t("Botla Oyna", "Play vs Bot")}</span>
                  </>
                )}
              </button>
            </section>
          </div>

          {/* SAĞ BLOK: Masaüstünde Yalnızca Odalar + Sicil, Arşiv & Kurallar */}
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
              hideQuickOnDesktop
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
