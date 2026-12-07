"use client";

import React, { useEffect, useState } from "react";
import {
  Play,
  Ticket,
  Clapperboard,
  Users,
  Compass,
  Globe,
  Bot,
  CheckCircle2,
  Share2,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { UserProfile } from "@/types/profile";
import { audio } from "@/utils/audio";
import { Button } from "./ui/Button";
import { getDailyEditionNumber, getGlobalDailyDateKey } from "@/utils/dateUtils";
import { loadDailyResult, type StoredDailyResult } from "@/utils/dailyResult";
import { useTranslation } from "@/i18n";
import { BRAND_WORDMARK } from "@/config/brand";
import { WebFooter } from "@/web/components/WebFooter";
import { WebTopNav } from "@/web/components/WebTopNav";
import { computeCultScore } from "@/web/cultScore";
import { cultCopy } from "@/web/webCopy";
import { online } from "@/web/online/client/client";
import type { OnlineStartIntent } from "@/web/online/client/OnlineGame";
import type { ArenaModeKey } from "./HomeScreen";

/**
 * MASAÜSTÜ GİŞE (yalnızca `web` hedefi, `lg:` ve üstü).
 * Uygulamadaki Gişe tasarımının birebir geniş ekran sinema salonu uyarlaması:
 * solda vizörlü tek odak sahnesi, sağda 3 mod afişi + delikli Günün Kadrajı bileti.
 * Oda kurma/katılma formları burada değil, Online Odalar sekmesindedir.
 */
export interface DesktopHomeProps {
  profile: UserProfile;
  modes: { id: ArenaModeKey; title: string; subLabel: string; heroSummary: string; color: string }[];
  activeMode: ArenaModeKey | null;
  onSelectMode: (m: ArenaModeKey | null) => void;
  onLaunch: () => void;
  onStartOnline?: (intent: OnlineStartIntent) => void;
  onOpenOnline?: () => void;
  onOpenDaily: () => void;
  onOpenGameSelect?: () => void;
  onOpenArchive?: () => void;
  onOpenProfile: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  muted: boolean;
  onToggleMute?: () => void;
}

const MODE_ICONS = { CLASSIC: Clapperboard, REVERSE_CAST: Users, CINE_CONCEPT: Compass } as const;

function DesktopHomeImpl({
  profile,
  modes,
  activeMode,
  onSelectMode,
  onLaunch,
  onStartOnline,
  onOpenOnline,
  onOpenDaily,
  onOpenGameSelect,
  onOpenArchive,
  onOpenProfile,
  onOpenHowToPlay,
  onOpenSettings,
  muted,
  onToggleMute,
}: DesktopHomeProps) {
  const { dict, locale } = useTranslation();
  const isEn = locale === "en";
  const t = (tr: string, en: string) => (isEn ? en : tr);
  const active = activeMode ? modes.find((m) => m.id === activeMode) ?? null : null;
  const activeColor = active?.color ?? "#D9A441";
  const heroTitle = active ? active.title : t("Sinema Düellosu", "Cinema Duel");
  const heroBadge = active
    ? `${active.subLabel} · ${isEn ? "12 s" : "12 sn"}`
    : t("3 Mod · Rastgele · 12 sn", "3 Modes · Random · 12s");
  const heroSummary = active
    ? active.heroSummary
    : t(
        "Klasik, Ters Kadraj veya Konsept — tahta açılınca rastgele gelir.",
        "Classic, Reverse Frame, or Concept — drawn when the board opens."
      );
  const onlineSupported = Boolean(onStartOnline);

  const [onlineAvailable, setOnlineAvailable] = useState(true);
  const [playSource, setPlaySource] = useState<"online" | "offline">("online");
  const [dailyResult, setDailyResult] = useState<StoredDailyResult | null>(null);
  const [edition, setEdition] = useState<string>("--");

  useEffect(() => {
    try {
      setEdition(getDailyEditionNumber());
      setDailyResult(loadDailyResult(localStorage, getGlobalDailyDateKey()));
    } catch {
      /* depolama kapalıysa sessiz kal */
    }
  }, []);

  // Online sunucu sağlığını mount, ağ geri dönüşü ve sekmeye dönüş (>=60 sn aralıklı) anında kontrol et; gereksiz 8 sn ping yok.
  useEffect(() => {
    let dead = false;
    let lastCheckedAt = 0;
    const mql =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(min-width: 1024px)")
        : null;
    const check = (force = false) => {
      if (mql && !mql.matches) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!dead) {
          setOnlineAvailable(false);
          setPlaySource("offline");
        }
        return;
      }
      if (typeof document !== "undefined" && document.hidden) return;
      const now = Date.now();
      if (!force && lastCheckedAt > 0 && now - lastCheckedAt < 60_000) return;
      lastCheckedAt = now;
      online
        .ping()
        .then(() => {
          if (!dead) setOnlineAvailable(true);
        })
        .catch(() => {
          if (!dead) {
            setOnlineAvailable(false);
            setPlaySource("offline");
          }
        });
    };
    const onOffline = () => {
      if (mql && !mql.matches) return;
      if (!dead) {
        setOnlineAvailable(false);
        setPlaySource("offline");
      }
    };
    const onOnline = () => {
      if (mql && !mql.matches) return;
      if (!dead) {
        setOnlineAvailable(true);
        check(true);
      }
    };
    const onVisible = () => check(false);
    const onMatchMedia = () => check(false);
    check(true);
    mql?.addEventListener?.("change", onMatchMedia);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      dead = true;
      mql?.removeEventListener?.("change", onMatchMedia);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  const effectiveSource: "online" | "offline" =
    onlineSupported && onlineAvailable ? playSource : "offline";

  const handlePrimaryAction = React.useCallback(() => {
    audio.playSelect();
    if (effectiveSource === "online" && onStartOnline) {
      onStartOnline({ kind: "quick", mode: activeMode ?? "RANDOM" });
      return;
    }
    onLaunch();
  }, [effectiveSource, onStartOnline, activeMode, onLaunch]);

  // Masaüstü klavye kısayolları: 0 rastgele, 1-3 mod (tekrar basınca sıfırlar), D günlük, ? rehber, Enter düelloya gir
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
      if (window.matchMedia && !window.matchMedia("(min-width: 1024px)").matches) return;
      if (e.key === "0") {
        onSelectMode(null);
        return;
      }
      const idx = ["1", "2", "3"].indexOf(e.key);
      if (idx >= 0 && modes[idx]) {
        const picked = modes[idx].id;
        onSelectMode(activeMode === picked ? null : picked);
      } else if (e.key === "d" || e.key === "D") {
        onOpenDaily();
      } else if (e.key === "?") {
        onOpenHowToPlay();
      } else if (
        e.key === "Enter" &&
        !(target && (target.tagName === "BUTTON" || target.tagName === "A" || target.tagName === "SUMMARY"))
      ) {
        e.preventDefault();
        handlePrimaryAction();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modes, activeMode, onSelectMode, onOpenDaily, onOpenHowToPlay, handlePrimaryAction]);

  const cult = dailyResult ? computeCultScore(dailyResult.cells) : null;
  const copy = cultCopy(isEn ? "en" : "tr");
  const dailySolvedCount = dailyResult
    ? dailyResult.cells.filter((c) => c?.answeredBy === "X").length
    : 0;

  return (
    <div
      data-testid="desktop-home"
      className="hidden lg:flex w-full h-app overflow-y-auto overscroll-contain flex-col text-[#E8E6E1] font-sans relative select-none antialiased transition-colors duration-500"
      style={{ backgroundColor: "var(--salon-bg, #0B0D12)" }}
    >
      {/* 35mm kenar perforasyonları + mod renginde ince üst çizgi */}
      <div className="absolute left-0 top-0 bottom-0 w-3 film-sprockets-left pointer-events-none z-0 opacity-35" />
      <div className="absolute right-0 top-0 bottom-0 w-3 film-sprockets-right pointer-events-none z-0 opacity-35" />
      <div
        className="absolute top-14 left-8 right-8 h-px pointer-events-none z-10 transition-colors duration-500"
        style={{
          background: `linear-gradient(to right, transparent, ${activeColor} 30%, ${activeColor} 70%, transparent)`,
        }}
      />

      <WebTopNav
        active="HOME"
        onHome={() => {}}
        onBoards={onOpenGameSelect || (() => {})}
        onOnline={onOpenOnline || (() => {})}
        onProfile={onOpenProfile}
        profile={profile}
        muted={muted}
        onToggleMute={onToggleMute}
        onOpenHowToPlay={onOpenHowToPlay}
        onOpenSettings={onOpenSettings}
      />

      <main className="flex-[1_0_auto] w-full max-w-[1060px] mx-auto px-8 py-4 flex flex-col justify-center gap-4 relative z-10">
        {/* Kompakt Sinema Başlığı */}
        <header className="text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#8A8F9A] mb-1">
            35MM · 24 FPS
          </p>
          <h1
            translate="no"
            className="text-3xl xl:text-4xl font-serif tracking-[0.16em] text-[#F1EEE7] leading-none"
          >
            {BRAND_WORDMARK[0]}
            <span style={{ color: activeColor }} className="italic font-serif">
              ·
            </span>
            {BRAND_WORDMARK[1]}
          </h1>
          <p className="text-xs text-[#A5A8B0] font-medium mt-1.5">
            {dict.home.subTagline}
          </p>
        </header>

        {/* 2 Bölmeli Geniş Ekran Sinema Sahnesi: Sol Vizör Odak Sahnesi | Sağ Mod Afişleri + Günün Kadrajı Bileti */}
        <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(340px,0.85fr)] gap-6 items-stretch">
          {/* SOL: Vizörlü Tek Odak Düello Sahnesi */}
          <section
            aria-label={t("Gişe", "Box Office")}
            className="rounded-2xl border border-white/10 bg-[#14171D] p-6 xl:p-8 relative overflow-hidden shadow-2xl flex flex-col justify-between"
          >
            {/* Mod renginde yumuşak üst projeksiyon ışıltısı */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none transition-opacity duration-500"
              style={{
                background: `radial-gradient(ellipse 80% 55% at 50% 0%, ${activeColor}16, transparent 70%)`,
              }}
            />

            {/* Viewfinder vizör köşe işaretleri */}
            <div
              className="absolute top-3.5 left-3.5 w-4 h-4 border-t-2 border-l-2 rounded-tl-sm transition-colors duration-500 pointer-events-none"
              style={{ borderColor: activeColor }}
            />
            <div
              className="absolute top-3.5 right-3.5 w-4 h-4 border-t-2 border-r-2 rounded-tr-sm transition-colors duration-500 pointer-events-none"
              style={{ borderColor: activeColor }}
            />
            <div
              className="absolute bottom-3.5 left-3.5 w-4 h-4 border-b-2 border-l-2 rounded-bl-sm transition-colors duration-500 pointer-events-none"
              style={{ borderColor: activeColor }}
            />
            <div
              className="absolute bottom-3.5 right-3.5 w-4 h-4 border-b-2 border-r-2 rounded-br-sm transition-colors duration-500 pointer-events-none"
              style={{ borderColor: activeColor }}
            />

            {/* Üst Vizör Telemetri Satırı */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              {activeMode !== null ? (
                <button
                  type="button"
                  data-testid="desktop-reset-random-btn"
                  onClick={() => {
                    audio.playSelect();
                    onSelectMode(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A5A8B0] hover:text-[#D9A441] transition px-2 py-1 rounded-lg hover:bg-white/[0.04]"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>{t("Rastgele dön", "Back to random")}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-[#8A8F9A] uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E5484D]" />
                  <span>REC · 35MM</span>
                </span>
              )}
              <span
                data-testid="desktop-hero-badge"
                className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#0B0D12]/80 border border-white/10"
                style={{ color: activeColor }}
              >
                {heroBadge}
              </span>
            </div>

            {/* Orta Odak Başlığı + Açıklama + Rakip Seçimi + CTA */}
            <div className="relative z-10 flex flex-col items-center text-center my-4 gap-4">
              <div>
                <h2
                  data-testid="desktop-hero-title"
                  className="text-3xl xl:text-4xl font-serif font-bold text-[#F1EEE7] tracking-wide leading-tight"
                >
                  {heroTitle}
                </h2>
                <p
                  data-testid="desktop-hero-summary"
                  className="text-sm text-[#A5A8B0] mt-2 max-w-md mx-auto leading-relaxed"
                >
                  {heroSummary}
                </p>
              </div>

              <div
                role="group"
                aria-label={t("Rakip seçimi", "Opponent type")}
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B0D12] border border-white/10 w-full max-w-sm"
              >
                <button
                  type="button"
                  data-testid="play-mode-online"
                  aria-pressed={effectiveSource === "online"}
                  disabled={!onlineSupported || !onlineAvailable}
                  onClick={() => {
                    audio.playSelect();
                    setPlaySource("online");
                  }}
                  className={`h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                    effectiveSource === "online"
                      ? "bg-[#181B22] text-[#F1EEE7] border border-white/15"
                      : "text-[#8A8F9A] hover:text-[#E8E6E1]"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-[#D9A441] shrink-0" />
                  <span>{t("Online Eşleşme", "Online Match")}</span>
                </button>

                <button
                  type="button"
                  data-testid="play-mode-offline"
                  aria-pressed={effectiveSource === "offline"}
                  onClick={() => {
                    audio.playSelect();
                    setPlaySource("offline");
                  }}
                  className={`h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                    effectiveSource === "offline"
                      ? "bg-[#181B22] text-[#F1EEE7] border border-white/15"
                      : "text-[#8A8F9A] hover:text-[#E8E6E1]"
                  }`}
                >
                  <Bot className="w-3.5 h-3.5 text-[#4FA3C7] shrink-0" />
                  <span>{t("Botla Oyna", "Play vs Bot")}</span>
                </button>
              </div>

              {!onlineAvailable ? (
                <p className="text-[11px] text-[#8A8F9A] -mt-1" data-testid="offline-fallback-note">
                  {t(
                    "Bağlantı yok — otomatik olarak Botla Oyna seçildi.",
                    "No connection — Play vs Bot selected automatically."
                  )}
                </p>
              ) : null}

              <Button
                variant="primary"
                data-testid="desktop-start-duel-btn"
                onClick={handlePrimaryAction}
                className="w-full max-w-sm gap-2"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>
                  {effectiveSource === "online"
                    ? t("RAKİP BUL", "FIND OPPONENT")
                    : t("DÜELLOYA GİR", "ENTER DUEL")}
                </span>
              </Button>
            </div>

            {/* Alt Satır: Online Odalar geçişi + PC Klavye İpuçları */}
            <div className="relative z-10 flex flex-col items-center gap-2 pt-2 border-t border-white/[0.06]">
              {onOpenOnline && (
                <button
                  type="button"
                  data-testid="desktop-open-rooms-link"
                  onClick={() => {
                    audio.playSelect();
                    onOpenOnline();
                  }}
                  className="text-xs font-medium text-[#A5A8B0] hover:text-[#D9A441] inline-flex items-center gap-1.5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] rounded px-2 py-1"
                >
                  <span>{t("Özel oda kur veya açık salonlara bak", "Create a private room or browse open rooms")}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              <p
                aria-hidden="true"
                className="hidden xl:flex items-center gap-2 text-[10px] font-mono text-[#8A8F9A]/70 [@media(pointer:coarse)]:hidden"
              >
                <kbd className="px-1.5 py-0.5 rounded bg-[#0B0D12] border border-white/10 text-[#A5A8B0]">0–3</kbd>
                <span>{t("Mod", "Mode")}</span>
                <span>·</span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#0B0D12] border border-white/10 text-[#A5A8B0]">Enter</kbd>
                <span>{t("Başla", "Start")}</span>
                <span>·</span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#0B0D12] border border-white/10 text-[#A5A8B0]">D</kbd>
                <span>{t("Günlük", "Daily")}</span>
                <span>·</span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#0B0D12] border border-white/10 text-[#A5A8B0]">?</kbd>
                <span>{t("Rehber", "Rules")}</span>
              </p>
            </div>
          </section>

          {/* SAĞ: Vizyondaki 3 Mod Afişi + Delikli Günün Kadrajı Bilet Kupürü */}
          <div className="flex flex-col justify-between gap-3.5 min-w-0">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-[11px] font-sans font-semibold tracking-wider uppercase text-[#8A8F9A]">
                  {isEn ? "PICK A MODE (OPTIONAL)" : "MOD SEÇ (İSTEĞE BAĞLI)"}
                </span>
                {activeMode === null ? (
                  <span className="text-[10px] font-mono font-semibold text-[#D9A441] bg-[#D9A441]/10 border border-[#D9A441]/30 rounded-md px-2 py-0.5 whitespace-nowrap">
                    {isEn ? "3 Modes Random" : "3 Mod Rastgele"}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      audio.playSelect();
                      onSelectMode(null);
                    }}
                    className="text-[10px] font-mono font-semibold text-[#A5A8B0] hover:text-[#D9A441] bg-[#14171D] border border-white/10 hover:border-[#D9A441]/40 rounded-md px-2 py-0.5 whitespace-nowrap transition"
                  >
                    {isEn ? "Back to Random" : "Rastgeleye dön"}
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label={t("Oyun Modu Seçimi", "Select Game Mode")}
                className="flex flex-col gap-2.5"
              >
                {modes.map((m, idx) => {
                  const Icon = MODE_ICONS[m.id];
                  const isSelected = m.id === activeMode;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={isSelected}
                      data-testid={`desktop-mode-${m.id}`}
                      onClick={() => {
                        audio.playSelect();
                        onSelectMode(isSelected ? null : m.id);
                      }}
                      className={`p-3.5 rounded-2xl text-left flex items-center justify-between gap-3 transition active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                        isSelected
                          ? "border-[1.5px] border-[#D9A441] bg-gradient-to-b from-[#1C2028] to-[#14171D]"
                          : "border border-white/10 bg-[#14171D] hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                          style={{
                            backgroundColor: isSelected ? "rgba(217,164,65,0.15)" : "rgba(255,255,255,0.04)",
                            color: isSelected ? "#D9A441" : "#8A8F9A",
                          }}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`block text-sm font-serif font-bold leading-tight ${
                              isSelected ? "text-[#F1EEE7]" : "text-[#C9CCD3]"
                            }`}
                          >
                            {m.title}
                          </span>
                          <span className="block text-[11px] text-[#8A8F9A] mt-0.5 leading-snug truncate">
                            {m.subLabel}
                          </span>
                        </span>
                      </div>

                      <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0B0D12] border border-white/10 text-[#8A8F9A] shrink-0">
                        {idx + 1}
                      </kbd>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Günün Kadrajı Delikli Bilet Kartı */}
            <section
              data-testid="desktop-daily-card"
              aria-label={dict.home.dailyBoardTitle}
              className="relative px-4 py-3.5 rounded-2xl flex flex-col gap-3 overflow-hidden bg-[#14171D] border border-dashed border-[#D9A441]/35 hover:border-[#D9A441]/60 transition"
            >
              {/* Sol ve Sağ Bilet Kupürü Çentikleri */}
              <div
                className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full pointer-events-none"
                style={{ background: "var(--salon-bg, #0B0D12)", border: "1px solid rgba(217, 164, 65, 0.35)" }}
              />
              <div
                className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full pointer-events-none"
                style={{ background: "var(--salon-bg, #0B0D12)", border: "1px solid rgba(217, 164, 65, 0.35)" }}
              />

              <div className="flex items-center gap-3 pl-2 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#181B22] border border-[#D9A441]/40 flex flex-col items-center justify-center shrink-0">
                  <Ticket className="w-4 h-4 text-[#D9A441]" />
                  <span className="text-[9px] font-mono text-[#D9A441] font-bold">
                    NO.{edition}
                  </span>
                </div>
                <div className="h-8 w-px border-r border-dashed border-white/15 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-serif font-bold text-[#F1EEE7]">
                      {dict.home.dailyBoardTitle}
                    </span>
                    {dailyResult && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" />
                        {t("Tamamlandı", "Completed")}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#8A8F9A] mt-0.5 leading-snug">
                    {dailyResult && cult
                      ? `${copy.title}: ${cult.score} (${dailySolvedCount}/9) · ${copy.band(cult.band)}`
                      : dict.home.dailyBoardSub}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pl-2 pr-1 pt-2 border-t border-white/[0.06]">
                {onOpenArchive ? (
                  <button
                    type="button"
                    data-testid="desktop-daily-archive-btn"
                    onClick={() => {
                      audio.playSelect();
                      onOpenArchive();
                    }}
                    className="h-9 px-2.5 rounded-lg text-xs font-medium text-[#A5A8B0] hover:text-[#F1EEE7] hover:bg-white/[0.05] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
                  >
                    {t("Arşiv", "Archive")}
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  data-testid="daily-play-btn"
                  onClick={() => {
                    audio.playSelect();
                    onOpenDaily();
                  }}
                  className="h-9 px-4 rounded-lg bg-[#181B22] hover:bg-[#1f232c] border border-[#D9A441]/45 text-[#D9A441] text-xs font-bold inline-flex items-center gap-1.5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
                >
                  {dailyResult ? (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{t("Sonucu Paylaş", "Share Result")}</span>
                    </>
                  ) : (
                    <span>{isEn ? "Open Ticket" : "Bileti Aç"}</span>
                  )}
                </button>
              </div>
            </section>
          </div>
        </div>
      </main>

      <WebFooter compact className="mt-auto shrink-0" onOpenHowToPlay={onOpenHowToPlay} />
    </div>
  );
}

export const DesktopHome: React.FC<DesktopHomeProps> =
  process.env.NEXT_PUBLIC_APP_TARGET === "web" ? DesktopHomeImpl : () => null;
