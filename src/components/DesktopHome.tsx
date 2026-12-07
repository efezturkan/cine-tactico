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

/** Oyunun kendisi hero görseli: 3×3 tahta, kriter başlıkları, kazanma çaprazı (uygulama ikonuyla aynı dil). Süs: ekran okuyuculardan gizli. */
function HeroBoard({ isEn, accent }: { isEn: boolean; accent: string }) {
  const cols = isEn ? ["Won Oscar", "Thriller", "2000s"] : ["Oscar'lı", "Gerilim", "2000'ler"];
  const rows = ["Nolan", "Damon", "Tarantino"];
  const win = new Set([0, 4, 8]);
  const opp = new Set([2, 3]);
  const c = 1;
  const g = 0.09;
  const total = 3 * c + 2 * g;
  const at = (i: number) => i * (c + g) + c / 2;
  return (
    <div aria-hidden="true" className="select-none pointer-events-none w-full">
      <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-2">
        <div />
        <div className="grid grid-cols-3 gap-2 text-center">
          {cols.map((l) => (
            <span key={l} className="text-[12px] font-semibold text-muted truncate">
              {l}
            </span>
          ))}
        </div>
        <div className="grid grid-rows-3 gap-2">
          {rows.map((l) => (
            <span key={l} className="text-[12px] font-semibold text-muted flex items-center justify-end pr-1 truncate">
              {l}
            </span>
          ))}
        </div>
        <div className="relative aspect-square">
          <svg viewBox={`0 0 ${total} ${total}`} className="absolute inset-0 w-full h-full">
            <line
              x1={at(0)}
              y1={at(0)}
              x2={at(2)}
              y2={at(2)}
              stroke={accent}
              strokeWidth={0.12}
              strokeLinecap="round"
            />
          </svg>
          <div className="relative grid grid-cols-3 grid-rows-3 gap-[3%] w-full h-full">
            {Array.from({ length: 9 }).map((_, i) => (
              <div
                key={i}
                className={`rounded-xl border ${
                  win.has(i)
                    ? "border-transparent"
                    : opp.has(i)
                    ? "bg-board border-white/10 flex items-center justify-center"
                    : "bg-board border-white/10"
                }`}
                style={win.has(i) ? { backgroundColor: accent } : undefined}
              >
                {opp.has(i) && <span className="w-1/3 aspect-square rounded-full border-[3px] border-xo-o" />}
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}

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
  const activeColor = active?.color ?? "#FF9F0A";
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
      className="hidden lg:flex w-full h-app overflow-y-auto overscroll-contain flex-col text-fg font-sans relative select-none antialiased transition-colors duration-500"
      style={{ backgroundColor: "var(--salon-bg, rgb(var(--c-canvas)))" }}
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

      <main className="flex-[1_0_auto] w-full max-w-[1120px] mx-auto px-10 py-8 flex flex-col justify-center gap-12 relative z-10">
        {/* HERO: tek fikir, tek eylem. Solda söz, sağda oyunun kendisi. */}
        <section aria-label={t("Gişe", "Box Office")} className="grid grid-cols-[minmax(0,1fr)_minmax(0,420px)] gap-16 items-center">
          <div className="flex flex-col items-start">
            <h1
              data-testid="desktop-hero-title"
              translate="no"
              className="text-[56px] xl:text-[68px] font-bold tracking-[-0.035em] leading-[1.02] text-fg"
            >
              {t("İki ipucu.", "Two clues.")}
              <br />
              <span style={{ color: activeColor }} className="transition-colors duration-500">
                {t("Tek film.", "One film.")}
              </span>
            </h1>
            <p
              data-testid="desktop-hero-summary"
              className="text-lg text-muted mt-5 max-w-[430px] leading-snug"
            >
              {active
                ? `${active.title}. ${active.heroSummary}`
                : t("İkisine de uyan filmi 12 saniyede bul.", "Name the film that fits both, in 12 seconds.")}
            </p>

            <div className="mt-8 w-full max-w-[380px] flex flex-col gap-3">
              <div
                role="group"
                aria-label={t("Rakip seçimi", "Opponent type")}
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-board border border-white/10"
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
                  className={`h-9 px-3 rounded-lg text-[13px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x ${
                    effectiveSource === "online" ? "bg-elevated text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span>{t("Online", "Online")}</span>
                </button>
                <button
                  type="button"
                  data-testid="play-mode-offline"
                  aria-pressed={effectiveSource === "offline"}
                  onClick={() => {
                    audio.playSelect();
                    setPlaySource("offline");
                  }}
                  className={`h-9 px-3 rounded-lg text-[13px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x ${
                    effectiveSource === "offline" ? "bg-elevated text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  <Bot className="w-3.5 h-3.5 shrink-0" />
                  <span>{t("Botla", "Vs bot")}</span>
                </button>
              </div>

              {!onlineAvailable ? (
                <p className="text-xs text-muted" data-testid="offline-fallback-note">
                  {t("Bağlantı yok, Botla seçildi.", "No connection. Vs bot selected.")}
                </p>
              ) : null}

              <Button
                variant="primary"
                data-testid="desktop-start-duel-btn"
                onClick={handlePrimaryAction}
                className="w-full gap-2"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>
                  {effectiveSource === "online" ? t("Rakip bul", "Find opponent") : t("Oyna", "Play")}
                </span>
              </Button>

              <div className="flex items-center gap-4 min-h-[28px]">
                {onOpenOnline && (
                  <button
                    type="button"
                    data-testid="desktop-open-rooms-link"
                    onClick={() => {
                      audio.playSelect();
                      onOpenOnline();
                    }}
                    className="text-[13px] font-medium text-muted hover:text-fg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x rounded px-1 py-1"
                  >
                    {t("Arkadaşınla oyna", "Play a friend")}
                  </button>
                )}
                {activeMode !== null && (
                  <button
                    type="button"
                    data-testid="desktop-reset-random-btn"
                    onClick={() => {
                      audio.playSelect();
                      onSelectMode(null);
                    }}
                    className="text-[13px] font-medium text-muted hover:text-fg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x rounded px-1 py-1"
                  >
                    {t("Rastgele moda dön", "Back to random")}
                  </button>
                )}
              </div>
            </div>
          </div>

          <HeroBoard isEn={isEn} accent={activeColor} />
        </section>

        {/* Modlar ve Günün Kadrajı: tek sıra, aynı aile */}
        <section className="grid grid-cols-4 gap-3" aria-label={t("Modlar", "Modes")}>
          <div role="group" aria-label={t("Oyun Modu Seçimi", "Select Game Mode")} className="contents">
            {modes.map((m) => {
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
                  className={`p-4 rounded-2xl text-left flex items-center gap-3 min-w-0 transition active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x ${
                    isSelected ? "border border-xo-x bg-board" : "border border-white/10 bg-board hover:border-white/25"
                  }`}
                >
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                    style={{
                      backgroundColor: isSelected ? "rgb(var(--c-xo-x)/0.15)" : "rgba(255,255,255,0.05)",
                      color: isSelected ? "rgb(var(--c-xo-x))" : "rgb(var(--c-muted))",
                    }}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold text-fg leading-tight truncate">{m.title}</span>
                    <span className="block text-[13px] text-muted mt-0.5 leading-snug truncate">{m.subLabel}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <section
            data-testid="desktop-daily-card"
            aria-label={dict.home.dailyBoardTitle}
            className="relative p-4 rounded-2xl flex items-center gap-3 min-w-0 overflow-hidden bg-board border border-dashed border-xo-x/40"
          >
            <div
              className="w-10 h-10 rounded-xl bg-cell border border-xo-x/40 flex flex-col items-center justify-center shrink-0 leading-none"
              suppressHydrationWarning
            >
              <span className="text-[10px] font-semibold uppercase text-xo-x">
                {new Intl.DateTimeFormat(isEn ? "en" : "tr", { month: "short", timeZone: "UTC" }).format(new Date()).replace(".", "")}
              </span>
              <span className="text-base font-bold tabular-nums text-fg mt-0.5">{new Date().getUTCDate()}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="block text-[15px] font-semibold text-fg leading-tight truncate">{dict.home.dailyBoardTitle}</span>
                {dailyResult && (
                  <span className="text-[11px] font-mono font-bold tabular-nums text-muted bg-white/5 border border-white/10 rounded px-1.5 py-0.5 shrink-0">
                    {dailySolvedCount}/9
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 mt-0.5">
                <button
                  type="button"
                  data-testid="daily-play-btn"
                  onClick={() => {
                    audio.playSelect();
                    onOpenDaily();
                  }}
                  className="text-[13px] font-semibold text-xo-x hover:text-xo-x-light transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x rounded"
                >
                  {dailyResult ? t("Sonucu paylaş", "Share result") : t("Oyna", "Play")}
                </button>
                {onOpenArchive && (
                  <button
                    type="button"
                    data-testid="desktop-daily-archive-btn"
                    onClick={() => {
                      audio.playSelect();
                      onOpenArchive();
                    }}
                    className="text-[13px] text-muted hover:text-fg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x rounded"
                  >
                    {t("Arşiv", "Archive")}
                  </button>
                )}
              </div>
            </div>
          </section>
        </section>
      </main>

      <WebFooter compact className="mt-auto shrink-0" onOpenHowToPlay={onOpenHowToPlay} />
    </div>
  );
}

export const DesktopHome: React.FC<DesktopHomeProps> =
  process.env.NEXT_PUBLIC_APP_TARGET === "web" ? DesktopHomeImpl : () => null;
