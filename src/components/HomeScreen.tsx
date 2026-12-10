"use client";

import React, { useState, useEffect } from "react";
import {
  Play,
  Clapperboard,
  Users,
  Compass,
  Volume2,
  VolumeX,
  Settings,
  RotateCcw,
  Globe,
  Bot,
} from "lucide-react";
import { UserProfile } from "@/types/profile";
import { FlameIcon } from "./ui/FlameIcon";
import { profileStreak } from "@/features/profile/streak";
import { ContentPoolType } from "@/core";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { AvatarIcon } from "./ui/AvatarIcon";
import { EquippedFrame } from "@/features/profile/cosmetics/CosmeticArt";
import { Button } from "./ui/Button";
import { getDailyEditionNumber, getGlobalDailyDateKey } from "@/utils/dateUtils";
import { loadDailyResult, type StoredDailyResult } from "@/utils/dailyResult";
import type { BotOpponentProfile } from "@/data/boards";
import { BottomNav } from "./ui/BottomNav";
import { SettingsModal } from "./SettingsModal";
import { SalonLightSheet } from "./SalonLightSheet";
import { HowToPlayModal } from "./HowToPlayModal";
import { useTranslation } from "@/i18n";
import { BrandLockup } from "./ui/BrandLockup";
import { SalonLensButton } from "./ui/SalonLensButton";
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
  const streak = profileStreak(profile);

  const dynamicModes: {
    id: ArenaModeKey;
    title: string;
    subLabel: string;
    heroSummary: string;
    color: string;
    /** CSS değişken adı (rgb kanalları): sınır ve yüzey tonu için opaklık eklenebilir */
    tone: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "CLASSIC",
      title: dict.home.modes.classicTitle,
      subLabel: dict.home.modes.classicSub,
      heroSummary: dict.home.modes.classicDesc,
      color: "rgb(var(--c-xo-x))",
      tone: "var(--c-xo-x)",
      icon: Clapperboard,
    },
    {
      id: "REVERSE_CAST",
      title: dict.home.modes.reverseTitle,
      subLabel: dict.home.modes.reverseSub,
      heroSummary: dict.home.modes.reverseDesc,
      color: "rgb(var(--c-mode-teal))",
      tone: "var(--c-mode-teal)",
      icon: Users,
    },
    {
      id: "CINE_CONCEPT",
      title: dict.home.modes.conceptTitle,
      subLabel: dict.home.modes.conceptSub,
      heroSummary: dict.home.modes.conceptDesc,
      color: "rgb(var(--c-mode-violet))",
      tone: "var(--c-mode-violet)",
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
        onOpenSalonLight={() => setShowSalonLight(true)}
        muted={muted}
        onToggleMute={onToggleMute}
      />
    )}
    <div
      className={`${
        process.env.NEXT_PUBLIC_APP_TARGET === "web"
          ? "lg:hidden w-full max-w-full sm:max-w-[560px] mx-auto h-app"
          : "w-full max-w-full sm:max-w-[430px] mx-auto h-app sm:h-auto sm:min-h-[860px] sm:my-4 sm:rounded-[36px] sm:border-2 sm:border-cell sm:shadow-2xl"
      } text-fg flex flex-col justify-between relative select-none antialiased overflow-x-hidden overflow-y-auto transition-colors duration-500`}
      style={{
        backgroundColor: "var(--salon-bg, rgb(var(--c-canvas)))",
      }}
    >

      {/* Üst ince renkli çizgi kaldırıldı — SalonAtmosphere radial huzme kullanır */}

      {/* ── MAIN LOBBY CONTENT (NO SCROLL ON 390x844 & 430x932) ─── */}
      <div className="px-4 sm:px-5 relative z-10 flex-1 flex flex-col justify-between pt-3 pb-[calc(96px+env(safe-area-inset-bottom))] [@media(max-height:700px)]:pb-[calc(88px+env(safe-area-inset-bottom))] [@media(max-height:600px)]:pb-[calc(72px+env(safe-area-inset-bottom))] [@media(max-height:600px)]:pt-2 w-full min-w-0 max-w-full">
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
            <EquippedFrame rounded="rounded-xl">
              <div
                className="w-9 h-9 rounded-xl overflow-hidden shrink-0 transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 border border-white/15 bg-board"
              >
                <AvatarIcon id={profile.avatarId} name={profile.guestName || profile.username} className="w-full h-full rounded-xl" />
              </div>
            </EquippedFrame>

            <div className="min-w-0 flex flex-col">
              <span className="hidden min-[360px]:block text-xs sm:text-sm font-bold text-fg truncate max-w-[120px] leading-tight">
                {profile.guestName || profile.username}
              </span>
            </div>
          </button>

          {/* Sağ Bölüm: Seri Sayısı + Ses Toggle + Ayarlar */}
          <div className="flex items-center gap-2 shrink-0">
            {/* 7A.5 Seri Sayısı (Pill'siz) */}
            <div
              className={`flex items-center justify-center gap-1 h-11 min-w-[44px] px-2.5 rounded-xl bg-cell border border-white/10 text-xs font-mono font-bold tabular-nums ${streak > 0 ? "text-xo-x" : "text-muted"}`}
              title={`${isEn ? "Daily streak" : "Günlük seri"}: ${streak}`}
            >
              <FlameIcon streak={streak} size={16} />
              <span>{streak}</span>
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

            {/* Salon Işığı: aktif ışığın rengini gösteren mercek, canlı paneli açar */}
            <SalonLensButton
              onOpen={() => {
                audio.playSelect();
                haptic.light();
                setShowSalonLight(true);
              }}
            />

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
          {/* Web'de masaüstü kabuğu ayrı h1 taşır; hangisi gizliyse display:none olduğu için erişilebilirlik ağacında yoktur: her görünümde tam 1 görünür h1. */}
          <h1 className="flex justify-center" translate="no"><BrandLockup height={34} /></h1>
        </div>

        {/* ── 3. SINGLE-FOCUS HERO DUEL STAGE (7A.1 & 7A.2: pb-7, köşe boşluğu >= 12px, kesilmeyen metin) ─── */}
        <div
          className="w-full pt-4 px-4 pb-5 [@media(max-height:600px)]:pt-3 [@media(max-height:600px)]:pb-3 rounded-2xl relative overflow-hidden transition bg-board border border-white/10"
          data-testid="hero-stage"
        >
          {activeModeMeta && (
            <span
              aria-hidden="true"
              data-testid="hero-top-edge"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
              style={{ backgroundColor: `rgb(${activeModeMeta.tone} / 0.55)` }}
            />
          )}
          {/* Tek geçişli GPU sheen yansıması (Reduce Motion destekli) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-xo-x/10 to-transparent gpu-sheen-once motion-reduce:hidden"
          />
          {activeMode !== null && (
          <div className="relative z-10 flex items-center justify-between gap-2 mb-2.5">
            {(
              <button
                type="button"
                data-testid="hero-reset-random-btn"
                onClick={() => handleSelectModeCard(null)}
                className="inline-flex whitespace-nowrap shrink-0 items-center gap-1 text-[11px] font-medium text-muted hover:text-xo-x transition px-1.5 py-0.5 rounded-lg"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span>{isEn ? "Back to random" : "Rastgele dön"}</span>
              </button>
            )}
            <span
              data-testid="hero-mode-badge"
              className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-canvas/80 border border-white/10 shrink-0"
              style={{ color: effectiveCornerColor }}
            >
              {activeModeMeta ? `${activeModeMeta.subLabel} · ${isEn ? "12s" : "12 sn"}` : ""}
            </span>
          </div>
          )}

          <div className="relative z-10 flex flex-col items-center text-center">
            <h2
              data-testid="hero-mode-title"
              className="text-[26px] font-bold text-fg tracking-[-0.025em] leading-tight"
            >
              {activeModeMeta
                ? activeModeMeta.title
                : isEn
                ? "Two clues. One film."
                : "İki ipucu. Tek film."}
            </h2>

            {activeModeMeta && (
            <p
              data-testid="hero-mode-summary"
              className="text-xs sm:text-[13px] text-muted font-medium mt-1 leading-snug max-w-sm [@media(max-height:600px)]:hidden"
            >
              {activeModeMeta.heroSummary}
            </p>
            )}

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
                <span>{isEn ? "Play a friend" : "Arkadaşınla oyna"}</span>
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
        <div
          className="w-full grid grid-cols-3 gap-1 p-1 rounded-2xl bg-board border border-white/10"
          role="group"
          aria-label={isEn ? "Select Game Mode" : "Oyun Modu Seçimi"}
        >
          {dynamicModes.map((m) => {
            const isSelected = activeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={isSelected}
                data-testid={`mode-card-${m.id}`}
                onClick={() => handleSelectModeCard(m.id)}
                className={`min-h-[44px] px-1 rounded-xl border text-center text-[12.5px] font-medium leading-tight transition active:scale-[0.98] select-none inline-flex items-center justify-center gap-1 ${
                  isSelected ? "text-fg" : "text-muted border-transparent"
                }`}
                style={isSelected ? { borderColor: `rgb(${m.tone} / 0.5)`, backgroundColor: `rgb(${m.tone} / 0.1)` } : undefined}
              >
                <span aria-hidden="true" data-testid={`mode-dot-${m.id}`} className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                <span className="min-w-0 text-balance">{m.title}</span>
              </button>
            );
          })}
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
              className="w-full relative p-3 sm:p-3.5 rounded-2xl flex items-center justify-between transition active:scale-[0.98] cursor-pointer overflow-hidden text-left bg-board border border-white/10 hover:border-white/20"
            >
              {/* Sol Kupür İkon ve Kod */}
              <div className="flex items-center gap-3 pl-2 min-w-0">
                <div
                  data-testid="daily-date-badge"
                  className="w-11 h-11 rounded-xl bg-canvas/80 border border-white/10 flex flex-col items-stretch shrink-0 overflow-hidden"
                  suppressHydrationWarning
                >
                  <span className="h-[15px] flex items-center justify-center bg-xo-x/90 text-[9px] font-bold uppercase tracking-[0.12em] text-canvas">
                    {new Intl.DateTimeFormat(isEn ? "en" : "tr", { month: "short", timeZone: "UTC" }).format(new Date()).replace(".", "")}
                  </span>
                  <span className="flex-1 flex items-center justify-center text-[18px] font-semibold tabular-nums text-fg">
                    {new Date().getUTCDate()}
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs sm:text-sm font-serif font-bold text-fg truncate">
                      {dict.home.dailyBoardTitle}
                    </span>
                    {isDailyDone && (
                      <span className="text-[11px] font-mono font-bold tabular-nums text-muted bg-white/5 border border-white/10 rounded px-1.5 py-0.5 shrink-0">
                        {dailyMineCount}/9
                      </span>
                    )}
                  </div>
                  {!isDailyDone && (
                    <p data-testid="daily-ticket-sub" className="text-[12px] text-muted mt-0.5 leading-snug">
                      {isEn ? "Today's 9 cells · One shot" : "Bugünün 9 karesi · Tek hak"}
                    </p>
                  )}
                  {isDailyDone && utcCountdown && (
                    <p className="text-[12px] text-muted mt-0.5 leading-snug truncate">
                      {isEn ? `Next reel in ${utcCountdown}` : `Yeni kadraj ${utcCountdown} sonra`}
                    </p>
                  )}
                </div>
              </div>

              <div className="pl-3 pr-2 shrink-0">
                <span className="text-xs font-bold text-xo-x font-sans flex items-center gap-0.5">
                  {isDailyDone ? (isEn ? "Result" : "Sonuç") : (isEn ? "Play" : "Oyna")}
                </span>
              </div>
            </button>
          );
        })()}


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
