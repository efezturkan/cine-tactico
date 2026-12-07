"use client";

import React, { useState, useEffect } from "react";
import {
  Play,
  Clapperboard,
  Users,
  Compass,
  Volume2,
  VolumeX,
  Flame,
  Settings,
  Ticket,
  RotateCcw,
  Globe,
  Bot,
  ArrowRight,
} from "lucide-react";
import { UserProfile } from "@/types/profile";
import { ContentPoolType } from "@/core";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { AvatarIcon } from "./ui/AvatarIcon";
import { Button } from "./ui/Button";
import { getDailyEditionNumber, getGlobalDailyDateKey } from "@/utils/dateUtils";
import { loadDailyResult, type StoredDailyResult } from "@/utils/dailyResult";
import type { BotOpponentProfile } from "@/data/boards";
import { BottomNav } from "./ui/BottomNav";
import { SettingsModal } from "./SettingsModal";
import { SalonLightSheet } from "./SalonLightSheet";
import { HowToPlayModal } from "./HowToPlayModal";
import { useTranslation } from "@/i18n";
import { BRAND_WORDMARK } from "@/config/brand";
import { DesktopHome } from "./DesktopHome";
import type { OnlineStartIntent } from "@/web/online/client/OnlineGame";

export type ArenaModeKey = "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT";

interface HomeScreenProps {
  profile: UserProfile;
  selectedMode?: ArenaModeKey | null;
  activeOpponent?: BotOpponentProfile;
  onSelectMode?: (mode: ArenaModeKey | null) => void;
  onStartGame: (
    modeName: string,
    difficulty: "EASY" | "NORMAL" | "HARD",
    contentPool?: ContentPoolType
  ) => void;
  onDirectStartMode?: (
    mode: "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL"
  ) => void;
  onInstantStartDuel?: (mode: ArenaModeKey) => void;
  onOpenOpponentPicker?: () => void;
  onOpenProfileModal: () => void;
  onOpenDaily: () => void;
  onOpenDna: () => void;
  /** Web: arşiv ve online sayfaları. */
  onOpenArchive?: () => void;
  onOpenOnline?: () => void;
  onStartOnline?: (intent: OnlineStartIntent) => void;
  onOpenGameModesHub?: () => void;
  onOpenGameSelect?: () => void;
  onOpenHowToPlay?: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
}

// 35mm film kenar delikleri artık globals.css (.film-sprockets-left / .film-sprockets-right) ile GPU dostu CSS deseni olarak çizilir.

function formatUtcResetCountdown(nowMs: number): string {
  const d = new Date(nowMs);
  const nextMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0);
  const diffMin = Math.max(0, Math.floor((nextMidnight - nowMs) / 60_000));
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  selectedMode,
  activeOpponent,
  onSelectMode,
  onStartGame,
  onDirectStartMode,
  onInstantStartDuel,
  onOpenOpponentPicker,
  onOpenProfileModal,
  onOpenDaily,
  onOpenArchive,
  onOpenOnline,
  onStartOnline,
  onOpenGameModesHub,
  onOpenGameSelect,
  onOpenHowToPlay,
  muted = false,
  onToggleMute,
}) => {
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showSalonLight, setShowSalonLight] = useState<boolean>(false);
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false);
  const [internalMode, setInternalMode] = useState<ArenaModeKey | null>(
    selectedMode ?? null
  );
  const [webPlaySource, setWebPlaySource] = useState<"online" | "offline">("online");
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_HAS_ONLINE !== "1") return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setWebPlaySource("offline");
    }
    const onOffline = () => setWebPlaySource("offline");
    const onOnline = () => setWebPlaySource("online");
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);
  const [dailyEditionNo, setDailyEditionNo] = useState<string>("--");
  const [todayDailyResult, setTodayDailyResult] = useState<StoredDailyResult | null>(null);
  const [utcCountdown, setUtcCountdown] = useState<string>("");
  useEffect(() => {
    const syncDaily = () => {
      try {
        const key = getGlobalDailyDateKey();
        setDailyEditionNo(getDailyEditionNumber());
        setTodayDailyResult(loadDailyResult(localStorage, key));
        setUtcCountdown(formatUtcResetCountdown(Date.now()));
      } catch {
        // storage disabled
      }
    };
    syncDaily();
    const t = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      syncDaily();
    }, 30_000);
    return () => clearInterval(t);
  }, []);

  const { dict, locale, tBotName } = useTranslation();
  const isEn = locale === "en";

  const dynamicModes: {
    id: ArenaModeKey;
    title: string;
    subLabel: string;
    heroSummary: string;
    color: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "CLASSIC",
      title: dict.home.modes.classicTitle,
      subLabel: dict.home.modes.classicSub,
      heroSummary: dict.home.modes.classicDesc,
      color: "rgb(var(--c-xo-x))",
      icon: Clapperboard,
    },
    {
      id: "REVERSE_CAST",
      title: dict.home.modes.reverseTitle,
      subLabel: dict.home.modes.reverseSub,
      heroSummary: dict.home.modes.reverseDesc,
      color: "rgb(var(--c-mode-teal))",
      icon: Users,
    },
    {
      id: "CINE_CONCEPT",
      title: dict.home.modes.conceptTitle,
      subLabel: dict.home.modes.conceptSub,
      heroSummary: dict.home.modes.conceptDesc,
      color: "rgb(var(--c-mode-violet))",
      icon: Compass,
    },
  ];
  const desktopModes = dynamicModes;

  useEffect(() => {
    if (selectedMode !== undefined) {
      setInternalMode(selectedMode);
    }
  }, [selectedMode]);

  const activeMode: ArenaModeKey | null =
    selectedMode !== undefined ? selectedMode : internalMode;
  const activeModeMeta = activeMode
    ? dynamicModes.find((m) => m.id === activeMode) ?? null
    : null;

  const handleSelectModeCard = (modeKey: ArenaModeKey | null) => {
    audio.playSelect();
    haptic.light();
    const nextMode = modeKey !== null && activeMode === modeKey ? null : modeKey;
    setInternalMode(nextMode);
    onSelectMode?.(nextMode);
  };

  const resolveLaunchMode = (): ArenaModeKey => {
    if (activeMode === null) {
      const pool: ArenaModeKey[] = ["CLASSIC", "REVERSE_CAST", "CINE_CONCEPT"];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    return activeMode;
  };

  // forceOffline: masaüstü kendi "Botla Oyna" seçimini yönetir; buradaki mobil kaynak durumunu ezmemeli.
  const handleLaunchDuel = (forceOffline = false) => {
    audio.playSelect();
    haptic.medium();
    if (!forceOffline && process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && webPlaySource === "online" && onStartOnline) {
      onStartOnline({ kind: "quick", mode: activeMode ?? "RANDOM" });
      return;
    }
    const targetMode = resolveLaunchMode();
    if (onInstantStartDuel) {
      onInstantStartDuel(targetMode);
    } else if (onDirectStartMode) {
      onDirectStartMode(targetMode);
    } else {
      onStartGame(targetMode, "NORMAL", "FILM");
    }
  };

  const effectiveCornerColor = activeModeMeta?.color ?? "rgb(var(--c-xo-x))";

  return (
    <>
    {process.env.NEXT_PUBLIC_APP_TARGET === "web" && (
      <DesktopHome
        profile={profile}
        modes={desktopModes}
        activeMode={activeMode}
        onSelectMode={handleSelectModeCard}
        onLaunch={() => handleLaunchDuel(true)}
        onStartOnline={onStartOnline}
        onOpenOnline={onOpenOnline}
        onOpenDaily={onOpenDaily}
        onOpenGameSelect={onOpenGameSelect || onOpenGameModesHub}
        onOpenArchive={onOpenArchive}
        onOpenProfile={onOpenProfileModal}
        onOpenHowToPlay={onOpenHowToPlay || (() => setShowHowToPlay(true))}
        onOpenSettings={() => setShowSettings(true)}
        muted={muted}
        onToggleMute={onToggleMute}
      />
    )}
    <div
      className={`${process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "lg:hidden " : ""}w-full max-w-full sm:max-w-[430px] mx-auto h-app sm:h-auto sm:min-h-[860px] text-fg flex flex-col justify-between relative select-none antialiased overflow-x-hidden overflow-y-auto transition-colors duration-500 sm:my-4 sm:rounded-[36px] sm:border-2 sm:border-cell sm:shadow-2xl`}
      style={{
        backgroundColor: "var(--salon-bg, rgb(var(--c-canvas)))",
      }}
    >
      {/* ── 35mm Sprocket Borders ─── */}
      <div
        className="absolute left-0 top-0 bottom-0 overflow-hidden pointer-events-none z-0 film-sprockets-left"
        style={{
          width: 13,
          backgroundColor: "rgb(var(--c-canvas))",
          borderRight: "1px solid rgb(var(--c-elevated))",
        }}
      />
      <div
        className="absolute right-0 top-0 bottom-0 overflow-hidden pointer-events-none z-0 film-sprockets-right"
        style={{
          width: 13,
          backgroundColor: "rgb(var(--c-canvas))",
          borderLeft: "1px solid rgb(var(--c-elevated))",
        }}
      />

      {/* Üst ince renkli çizgi kaldırıldı — SalonAtmosphere radial huzme kullanır */}

      {/* ── MAIN LOBBY CONTENT (NO SCROLL ON 390x844 & 430x932) ─── */}
      <div className="px-4 sm:px-5 relative z-10 flex-1 flex flex-col justify-between pt-3 pb-24 [@media(max-height:700px)]:pb-[88px] [@media(max-height:600px)]:pb-[72px] [@media(max-height:600px)]:pt-2 w-full min-w-0 max-w-full">
        {/* ── 1. TOP BAR: AVATAR + İSİM, SERİ SAYISI, SES, AYARLAR ─── */}
        <header className="flex items-center justify-between gap-2">
          {/* Avatar + İsim */}
          <button
            type="button"
            onClick={() => {
              audio.playSelect();
              haptic.light();
              onOpenProfileModal();
            }}
            className="flex items-center gap-2.5 p-1 rounded-2xl hover:bg-white/5 active:translate-y-[1px] transition text-left min-w-0 group"
            title={dict.nav.profile}
          >
            <div
              className="w-9 h-9 rounded-xl overflow-hidden shrink-0 transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 border border-white/15 bg-board"
            >
              <AvatarIcon id={profile.avatarId} className="w-full h-full rounded-xl" />
            </div>

            <div className="min-w-0 flex flex-col">
              <span className="text-xs sm:text-sm font-bold text-fg truncate max-w-[120px] leading-tight">
                {profile.guestName || profile.username}
              </span>
              <span className="hidden min-[360px]:block text-[11px] text-muted truncate leading-tight mt-0.5">
                {dict.nav.profile}
              </span>
            </div>
          </button>

          {/* Sağ Bölüm: Seri Sayısı + Ses Toggle + Ayarlar */}
          <div className="flex items-center gap-2 shrink-0">
            {/* 7A.5 Seri Sayısı (Pill'siz) */}
            <div
              className={`flex items-center justify-center gap-1 h-11 min-w-[44px] px-2.5 rounded-xl bg-cell border border-white/10 text-xs font-mono font-bold ${(profile.dailyStreak || 0) > 0 ? "text-xo-x" : "text-muted"}`}
              title={`${isEn ? "Daily streak" : "Günlük seri"}: ${profile.dailyStreak || 0}`}
            >
              <Flame className={`w-4 h-4 ${(profile.dailyStreak || 0) > 0 ? "fill-xo-x text-xo-x" : "text-muted"}`} />
              <span>{profile.dailyStreak || 0}</span>
            </div>

            {/* Ses Aç / Kapat */}
            {onToggleMute && (
              <Button
                variant="icon"
                onClick={() => {
                  haptic.light();
                  onToggleMute();
                }}
                title={isEn ? "Sound on / off" : "Sesi Aç / Kapat"}
                aria-label={isEn ? "Sound on / off" : "Sesi Aç / Kapat"}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-muted" />
                ) : (
                  <Volume2 className="w-4 h-4 text-xo-x" />
                )}
              </Button>
            )}

            {/* Ayarlar */}
            <Button
              variant="icon"
              onClick={() => {
                audio.playSelect();
                haptic.light();
                setShowSettings(true);
              }}
              title={dict.settings.title}
              aria-label={dict.settings.title}
            >
              <Settings className="w-4 h-4 text-muted" />
            </Button>
          </div>
        </header>

        {/* ── 2. EDITORIAL CINEMA BRAND HEADER ─── */}
        <div className="text-center my-1 [@media(max-height:600px)]:my-0">
          {process.env.NEXT_PUBLIC_APP_TARGET === "web" ? (
            <p className="text-3xl sm:text-4xl font-serif tracking-[0.16em] text-fg leading-none">
              {BRAND_WORDMARK[0]}
              <span
                style={{ color: effectiveCornerColor }}
                className="font-serif"
              >
                ·
              </span>
              {BRAND_WORDMARK[1]}
            </p>
          ) : (
            <h1 className="text-3xl sm:text-4xl font-serif tracking-[0.16em] text-fg leading-none">
              {BRAND_WORDMARK[0]}
              <span
                style={{ color: effectiveCornerColor }}
                className="font-serif"
              >
                ·
              </span>
              {BRAND_WORDMARK[1]}
            </h1>
          )}
          <p className="text-xs text-muted font-medium mt-1 [@media(max-height:700px)]:hidden">
            {dict.home.subTagline}
          </p>
        </div>

        {/* ── 3. SINGLE-FOCUS HERO DUEL STAGE (7A.1 & 7A.2: pb-7, köşe boşluğu >= 12px, kesilmeyen metin) ─── */}
        <div
          className="w-full pt-4 px-4 pb-5 [@media(max-height:600px)]:pt-3 [@media(max-height:600px)]:pb-3 rounded-2xl relative overflow-hidden transition bg-board border border-white/10"
        >
          {/* Tek geçişli GPU sheen yansıması (Reduce Motion destekli) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-xo-x/10 to-transparent gpu-sheen-once motion-reduce:hidden"
          />
          {/* Viewfinder Framing Brackets (İmza Öğesi 2: Köşe boşluğu >= 12px) */}
          <div className="absolute top-2.5 left-2.5 w-3 h-3 border-t border-l rounded-tl-sm opacity-70 pointer-events-none transition-colors duration-300" style={{ borderColor: effectiveCornerColor }} />
          <div className="absolute top-2.5 right-2.5 w-3 h-3 border-t border-r rounded-tr-sm opacity-70 pointer-events-none transition-colors duration-300" style={{ borderColor: effectiveCornerColor }} />
          <div className="absolute bottom-2.5 left-2.5 w-3 h-3 border-b border-l rounded-bl-sm opacity-70 pointer-events-none transition-colors duration-300" style={{ borderColor: effectiveCornerColor }} />
          <div className="absolute bottom-2.5 right-2.5 w-3 h-3 border-b border-r rounded-br-sm opacity-70 pointer-events-none transition-colors duration-300" style={{ borderColor: effectiveCornerColor }} />

          <div className="relative z-10 flex items-center justify-between gap-2 mb-2.5">
            {activeMode !== null ? (
              <button
                type="button"
                data-testid="hero-reset-random-btn"
                onClick={() => handleSelectModeCard(null)}
                className="inline-flex whitespace-nowrap shrink-0 items-center gap-1 text-[11px] font-medium text-muted hover:text-xo-x transition px-1.5 py-0.5 rounded-lg"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span>{isEn ? "Back to random" : "Rastgele dön"}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                <span>REC · 35MM</span>
              </span>
            )}
            <span
              data-testid="hero-mode-badge"
              className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-canvas/80 border border-white/10 shrink-0"
              style={{ color: effectiveCornerColor }}
            >
              {activeModeMeta
                ? `${activeModeMeta.subLabel} · ${isEn ? "12s" : "12 sn"}`
                : isEn
                ? "3 Modes · Random · 12s"
                : "3 Mod · Rastgele · 12 sn"}
            </span>
          </div>

          <div className="relative z-10 flex flex-col items-center text-center">
            <h2
              data-testid="hero-mode-title"
              className="text-xl sm:text-2xl font-serif font-bold text-fg tracking-wide leading-tight"
            >
              {activeModeMeta
                ? activeModeMeta.title
                : isEn
                ? "Cinema Duel"
                : "Sinema Düellosu"}
            </h2>

            <p
              data-testid="hero-mode-summary"
              className="text-xs sm:text-[13px] text-muted font-medium mt-1 leading-snug max-w-sm [@media(max-height:600px)]:hidden"
            >
              {activeModeMeta
                ? activeModeMeta.heroSummary
                : isEn
                ? "Classic, Reverse Frame, or Concept — drawn when the board opens."
                : "Klasik, Ters Kadraj veya Konsept — tahta açılınca rastgele gelir."}
            </p>

            {/* Web: Online (varsayılan) | Botla Oyna seçicisi */}
            {process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && Boolean(onStartOnline) && (
              <div
                role="group"
                aria-label={isEn ? "Opponent type" : "Rakip seçimi"}
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-canvas border border-white/10 w-full mt-3 [@media(max-height:600px)]:mt-2"
              >
                <button
                  type="button"
                  data-testid="mobile-play-mode-online"
                  aria-pressed={webPlaySource === "online"}
                  onClick={() => {
                    audio.playSelect();
                    setWebPlaySource("online");
                  }}
                  className={`relative before:content-[''] before:absolute before:inset-x-0 before:-inset-y-1.5 h-8 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
                    webPlaySource === "online"
                      ? "bg-cell text-fg border border-white/15"
                      : "text-muted hover:text-fg"
                  }`}
                >
                  <Globe className="w-3 h-3 text-xo-x shrink-0" />
                  <span>{isEn ? "Online Match" : "Online Eşleşme"}</span>
                </button>
                <button
                  type="button"
                  data-testid="mobile-play-mode-offline"
                  aria-pressed={webPlaySource === "offline"}
                  onClick={() => {
                    audio.playSelect();
                    setWebPlaySource("offline");
                  }}
                  className={`relative before:content-[''] before:absolute before:inset-x-0 before:-inset-y-1.5 h-8 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
                    webPlaySource === "offline"
                      ? "bg-cell text-fg border border-white/15"
                      : "text-muted hover:text-fg"
                  }`}
                >
                  <Bot className="w-3 h-3 text-xo-o shrink-0" />
                  <span>{isEn ? "Play vs Bot" : "Botla Oyna"}</span>
                </button>
              </div>
            )}

            {/* 2.3 & 7A.2 Tek Birincil Altın Buton */}
            <div className="w-full mt-3 [@media(max-height:600px)]:mt-2">
              <Button
                variant="primary"
                fullWidth
                data-testid="hero-start-duel-btn"
                onClick={() => handleLaunchDuel()}
                className="flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>
                  {process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && webPlaySource === "online" && Boolean(onStartOnline)
                    ? isEn
                      ? "FIND OPPONENT"
                      : "RAKİP BUL"
                    : isEn
                    ? "ENTER DUEL"
                    : "DÜELLOYA GİR"}
                </span>
              </Button>
            </div>

            {process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && onOpenOnline && (
              <button
                type="button"
                data-testid="mobile-open-rooms-link"
                onClick={() => {
                  audio.playSelect();
                  onOpenOnline();
                }}
                className="relative before:content-[''] before:absolute before:inset-x-0 before:-inset-y-2 mt-2 min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-medium text-muted hover:text-xo-x inline-flex items-center gap-1 transition"
              >
                <span>{isEn ? "Private Room / Play a Friend" : "Özel Oda / Arkadaşla Oyna"}</span>
                <ArrowRight className="w-3 h-3 shrink-0" />
              </button>
            )}

            {process.env.NEXT_PUBLIC_APP_TARGET !== "web" && !(process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && webPlaySource === "online") && activeOpponent && onOpenOpponentPicker && (
              <button
                type="button"
                data-testid="home-rival-picker-btn"
                onClick={() => {
                  audio.playSelect();
                  haptic.light();
                  onOpenOpponentPicker();
                }}
                className="relative before:content-[''] before:absolute before:inset-x-0 before:-inset-y-2 mt-2 min-h-[34px] px-3 py-1 rounded-full bg-cell border border-white/10 hover:border-xo-x/40 text-[11px] font-sans text-muted inline-flex items-center gap-1.5 transition"
              >
                <span>{isEn ? "Rival:" : "Rakip:"}</span>
                <span className="font-bold text-fg">{tBotName(activeOpponent.name)}</span>
                <span className="text-xo-x font-semibold">· {isEn ? "Change" : "Değiştir"}</span>
              </button>
            )}
          </div>
        </div>

        {/* ── 4. 3'LÜ İSTEĞE BAĞLI MOD KARTLARI (Başlangıçta nötr, dokununca aktif / tekrar dokununca rastgele) ─── */}
        <div className="w-full space-y-1.5">
          <div className="flex items-center justify-between gap-2 px-1 [@media(max-height:700px)]:hidden">
            <span className="text-[11px] font-sans font-semibold tracking-wider uppercase text-muted">
              {isEn ? "PICK A MODE (OPTIONAL)" : "MOD SEÇ (İSTEĞE BAĞLI)"}
            </span>
          </div>

          <div
            className="grid grid-cols-3 gap-2 py-0.5"
            role="group"
            aria-label={isEn ? "Select Game Mode" : "Oyun Modu Seçimi"}
          >
            {dynamicModes.map((m) => {
              const Icon = m.icon;
              const isSelected = activeMode === m.id;

              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={isSelected}
                  data-testid={`mode-card-${m.id}`}
                  onClick={() => handleSelectModeCard(m.id)}
                  className={`px-2 py-2.5 min-h-[92px] [@media(max-height:700px)]:min-h-[72px] [@media(max-height:600px)]:min-h-[64px] [@media(max-height:700px)]:py-1.5 rounded-2xl flex flex-col items-center justify-center text-center gap-1.5 transition active:scale-[0.98] relative cursor-pointer select-none ${
                    isSelected
                      ? "border-[1.5px] border-xo-x"
                      : "border border-white/10 hover:border-white/20"
                  }`}
                  style={{
                    background: isSelected
                      ? "linear-gradient(180deg, rgb(var(--c-elevated)) 0%, rgb(var(--c-board)) 100%)"
                      : "rgb(var(--c-board))",
                  }}
                >
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                    style={{
                      backgroundColor: isSelected
                        ? "rgb(var(--c-xo-x)/0.15)"
                        : "rgba(255, 255, 255, 0.04)",
                      color: isSelected ? "rgb(var(--c-xo-x))" : "rgb(var(--c-muted))",
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <span
                    className="text-[11.5px] sm:text-xs font-serif font-bold leading-tight text-balance"
                    style={{
                      color: isSelected ? "rgb(var(--c-fg))" : "rgb(var(--c-fg))",
                    }}
                  >
                    {m.title}
                  </span>
                  <span className="text-[11px] font-sans text-muted leading-tight [@media(max-height:600px)]:hidden">
                    {m.subLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── 5. GÜNÜN KADRAJI (Tek hak bileti, tamamlandı + UTC geri sayım durumu) ─── */}
        {(() => {
          const isDailyDone = todayDailyResult !== null;
          const dailyMineCount = todayDailyResult
            ? todayDailyResult.cells.filter((c) => c && !c.isLockedNeutral && c.answeredBy === "X").length
            : 0;
          return (
            <button
              type="button"
              data-testid="home-daily-ticket-btn"
              onClick={() => {
                audio.playSelect();
                haptic.light();
                onOpenDaily();
              }}
              className="w-full relative p-3 sm:p-3.5 rounded-2xl flex items-center justify-between transition active:scale-[0.98] cursor-pointer overflow-hidden text-left bg-board border border-dashed border-xo-x/35 hover:border-xo-x/60"
            >
              {/* Sol ve Sağ Bilet Kupürü Çentikleri */}
              <div
                className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full"
                style={{
                  background: "rgb(var(--c-canvas))",
                  border: "1px solid rgb(var(--c-xo-x)/0.35)",
                }}
              />
              <div
                className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full"
                style={{
                  background: "rgb(var(--c-canvas))",
                  border: "1px solid rgb(var(--c-xo-x)/0.35)",
                }}
              />

              {/* Sol Kupür İkon ve Kod */}
              <div className="flex items-center gap-3 pl-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-cell border border-xo-x/40 flex flex-col items-center justify-center shrink-0">
                  <Ticket className="w-4 h-4 text-xo-x" />
                  <span className="text-[9px] font-mono text-xo-x font-bold">
                    NO.{dailyEditionNo}
                  </span>
                </div>

                {/* Perfore Delikli Ayrım Çizgisi */}
                <div className="h-8 w-px border-r border-dashed border-white/15 shrink-0" />

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs sm:text-sm font-serif font-bold text-fg truncate">
                      {dict.home.dailyBoardTitle}
                    </span>
                    {isDailyDone && (
                      <span className="text-[10px] font-mono font-bold tabular-nums text-muted bg-white/5 border border-white/10 rounded px-1.5 py-0.5 shrink-0">
                        {dailyMineCount}/9
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted font-medium mt-0.5 leading-snug truncate">
                    {isDailyDone && utcCountdown
                      ? (isEn ? `Next reel in ${utcCountdown}` : `Yeni kadraj ${utcCountdown} sonra`)
                      : dict.home.dailyBoardSub}
                  </p>
                </div>
              </div>

              <div className="pl-3 pr-2 shrink-0">
                <span className="text-xs font-bold text-xo-x font-sans flex items-center gap-0.5">
                  {isDailyDone ? (isEn ? "View Card" : "Sonucu Gör") : (isEn ? "Open Ticket" : "Bileti Aç")}
                </span>
              </div>
            </button>
          );
        })()}

        {/* ── SIGNATURE FOOTER MICRO-LABEL (35MM · 24 FPS) ─── */}
        {process.env.NEXT_PUBLIC_APP_TARGET !== "web" && (
          <div className="pt-2 pb-1 text-center select-none pointer-events-none [@media(max-height:700px)]:hidden">
            <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-fg/30">
              35MM · 24 FPS
            </p>
          </div>
        )}

      </div>

      {/* ── 6. BOTTOM NAVIGATION BAR ─── */}
      <BottomNav
        activeTab="HOME"
        onSelectTab={(tabId) => {
          if (tabId === "GAME_SELECT") {
            if (onOpenGameSelect) onOpenGameSelect();
            else if (onOpenGameModesHub) onOpenGameModesHub();
          } else if (tabId === "ONLINE") {
            if (onOpenOnline) onOpenOnline();
          } else if (tabId === "PROFILE") {
            onOpenProfileModal();
          }
        }}
      />

      {/* OpeningLightLeak P-4 kapsamında pil/GPU için kaldırıldı */}
    </div>

      {/* ── 9B. Ayarlar Alt Sheet ─── */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        muted={muted}
        onToggleMute={onToggleMute}
        onOpenSalonLight={() => {
          // Ayar sürerken Gişe görünsün: Ayarlar kapanır, önizleme canlı kalır
          setShowSettings(false);
          setShowSalonLight(true);
        }}
        onOpenHowToPlay={onOpenHowToPlay || (() => setShowHowToPlay(true))}
        onOpenAccountData={() => {
          setShowSettings(false);
          onOpenProfileModal();
        }}
      />

      {/* ── 8A. Salon Işığı Alt Sheet ─── */}
      <SalonLightSheet
        isOpen={showSalonLight}
        onClose={() => {
          // Çıkış, girişle aynı yere döner: Ayarlar menüsü
          setShowSalonLight(false);
          setShowSettings(true);
        }}
      />

      {/* ── 9A. İsteğe Bağlı Rehber Modalı ─── */}
      <HowToPlayModal
        isOpen={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      />
    </>
  );
};
