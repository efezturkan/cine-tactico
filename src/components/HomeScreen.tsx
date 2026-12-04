"use client";

import React, { useState, useEffect } from "react";
import {
  Play,
  Clapperboard,
  Users,
  Compass,
  Shuffle,
  Volume2,
  VolumeX,
  Flame,
  Settings,
  Ticket,
  CheckCircle2,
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
export type HomeModeKey = ArenaModeKey | "SURPRISE";

interface HomeScreenProps {
  profile: UserProfile;
  selectedMode?: ArenaModeKey;
  activeOpponent?: BotOpponentProfile;
  onSelectMode?: (mode: ArenaModeKey) => void;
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

// 35mm film edge perforations
const SprocketStrip = () => (
  <div className="flex flex-col items-center gap-[8px] py-2 h-full overflow-hidden select-none pointer-events-none">
    {Array.from({ length: 55 }).map((_, i) => (
      <React.Fragment key={i}>
        <div
          style={{
            width: 7,
            height: 5,
            background: "#050608",
            borderRadius: 2,
            border: "1px solid #252932",
            boxShadow: "inset 0 1px 2px rgba(0,0,0,0.9)",
            flexShrink: 0,
          }}
        />
        {i % 9 === 4 && (
          <span
            aria-hidden="true"
            className="text-[5px] font-mono font-bold text-[#D9A441]/55 tracking-tighter uppercase -rotate-90 py-1 select-none shrink-0"
            style={{ transformOrigin: "center center" }}
          >
            35MM
          </span>
        )}
      </React.Fragment>
    ))}
  </div>
);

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
  const [internalMode, setInternalMode] = useState<HomeModeKey>(
    selectedMode || "CLASSIC"
  );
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

  const dynamicModes = [
    {
      id: "CLASSIC" as HomeModeKey,
      title: dict.home.modes.classicTitle,
      subLabel: dict.home.modes.classicSub,
      heroSummary: dict.home.modes.classicDesc,
      color: "#D9A441",
      icon: Clapperboard,
    },
    {
      id: "REVERSE_CAST" as HomeModeKey,
      title: dict.home.modes.reverseTitle,
      subLabel: dict.home.modes.reverseSub,
      heroSummary: dict.home.modes.reverseDesc,
      color: "#5FB3A8",
      icon: Users,
    },
    {
      id: "CINE_CONCEPT" as HomeModeKey,
      title: dict.home.modes.conceptTitle,
      subLabel: dict.home.modes.conceptSub,
      heroSummary: dict.home.modes.conceptDesc,
      color: "#9A8FD8",
      icon: Compass,
    },
    {
      id: "SURPRISE" as HomeModeKey,
      title: isEn ? "Surprise" : "Karışık",
      subLabel: isEn ? "Random mode" : "Sürpriz",
      heroSummary: isEn
        ? "Randomly selects Classic, Reverse, or Concept for a fresh duel."
        : "Üç moddan biri rastgele seçilir; her düello sürpriz kurgu.",
      color: "#D9A441",
      icon: Shuffle,
    },
  ];
  const desktopModes = dynamicModes.slice(0, 3).map((m) => ({
    ...m,
    id: m.id as ArenaModeKey,
  }));

  useEffect(() => {
    if (selectedMode && internalMode !== "SURPRISE") {
      setInternalMode(selectedMode);
    }
  }, [selectedMode, internalMode]);

  const activeMode: HomeModeKey = internalMode === "SURPRISE" ? "SURPRISE" : (selectedMode || internalMode);
  const activeModeMeta =
    dynamicModes.find((m) => m.id === activeMode) || dynamicModes[0];

  const handleSelectModeCard = (modeKey: HomeModeKey) => {
    audio.playSelect();
    haptic.light();
    setInternalMode(modeKey);
    if (onSelectMode && modeKey !== "SURPRISE") {
      onSelectMode(modeKey);
    }
  };

  const resolveLaunchMode = (): ArenaModeKey => {
    if (activeMode === "SURPRISE") {
      const pool: ArenaModeKey[] = ["CLASSIC", "REVERSE_CAST", "CINE_CONCEPT"];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    return activeMode;
  };

  const handleLaunchDuel = () => {
    audio.playSelect();
    haptic.medium();
    const targetMode = resolveLaunchMode();
    if (process.env.NEXT_PUBLIC_APP_TARGET !== "web" && onInstantStartDuel) {
      onInstantStartDuel(targetMode);
    } else if (onDirectStartMode) {
      onDirectStartMode(targetMode);
    } else {
      onStartGame(targetMode, "NORMAL", "FILM");
    }
  };

  // 8B. Moda göre otomatik atmosfer: köşe işareti ve mod vurgusu moddan gelir
  const effectiveCornerColor = activeModeMeta.color;

  return (
    <>
    {(process.env.NEXT_PUBLIC_APP_TARGET === "web") && (
      <DesktopHome
        profile={profile}
        modes={desktopModes}
        activeMode={activeMode === "SURPRISE" ? desktopModes[0].id : activeMode}
        onSelectMode={handleSelectModeCard}
        onLaunch={handleLaunchDuel}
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
      className={`${(process.env.NEXT_PUBLIC_APP_TARGET === "web") ? "lg:hidden " : ""}w-full max-w-full sm:max-w-[430px] mx-auto h-app sm:h-auto sm:min-h-[860px] text-[#E8E6E1] flex flex-col justify-between relative select-none antialiased overflow-x-hidden overflow-y-auto transition-colors duration-500 sm:my-4 sm:rounded-[36px] sm:border-2 sm:border-[#181B22] sm:shadow-2xl`}
      style={{
        backgroundColor: "var(--salon-bg, #0B0D12)",
      }}
    >
      {/* ── 35mm Sprocket Borders ─── */}
      <div
        className="absolute left-0 top-0 bottom-0 overflow-hidden pointer-events-none z-0"
        style={{
          width: 13,
          background: "linear-gradient(90deg, #06080B 0%, #0C0F15 100%)",
          borderRight: "1px solid #1C2028",
        }}
      >
        <SprocketStrip />
      </div>
      <div
        className="absolute right-0 top-0 bottom-0 overflow-hidden pointer-events-none z-0"
        style={{
          width: 13,
          background: "linear-gradient(270deg, #06080B 0%, #0C0F15 100%)",
          borderLeft: "1px solid #1C2028",
        }}
      >
        <SprocketStrip />
      </div>

      {/* Üst ince renkli çizgi kaldırıldı — SalonAtmosphere radial huzme kullanır */}

      {/* ── MAIN LOBBY CONTENT (NO SCROLL ON 390x844 & 430x932) ─── */}
      <div className="px-4 sm:px-5 relative z-10 flex-1 flex flex-col justify-between pt-3 pb-20 w-full min-w-0 max-w-full">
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
              className="w-9 h-9 rounded-xl overflow-hidden shrink-0 transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 border border-white/15 bg-[#14171D]"
            >
              <AvatarIcon id={profile.avatarId} className="w-full h-full rounded-xl" />
            </div>

            <div className="min-w-0 flex flex-col">
              <span className="text-xs sm:text-sm font-bold text-[#E8E6E1] truncate max-w-[120px] leading-tight">
                {profile.guestName || profile.username}
              </span>
              <span className="text-[11px] text-[#8A8F9A] truncate leading-tight mt-0.5">
                {dict.nav.profile}
              </span>
            </div>
          </button>

          {/* Sağ Bölüm: Seri Sayısı + Ses Toggle + Ayarlar */}
          <div className="flex items-center gap-2 shrink-0">
            {/* 7A.5 Seri Sayısı (Pill'siz) */}
            <div
              className="flex items-center justify-center gap-1 h-11 min-w-[44px] px-2.5 rounded-xl bg-[#181B22] border border-white/10 text-xs font-mono font-bold text-[#D9A441]"
              title={`${isEn ? "Daily streak" : "Günlük seri"}: ${profile.dailyStreak || 0}`}
            >
              <Flame className="w-4 h-4 fill-[#D9A441] text-[#D9A441]" />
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
                  <VolumeX className="w-4 h-4 text-[#8A8F9A]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#D9A441]" />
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
              <Settings className="w-4 h-4 text-[#8A8F9A]" />
            </Button>
          </div>
        </header>

        {/* ── 2. EDITORIAL CINEMA BRAND HEADER ─── */}
        <div className="text-center my-1">
          {process.env.NEXT_PUBLIC_APP_TARGET === "web" ? (
            <p className="text-3xl sm:text-4xl font-serif tracking-[0.16em] text-[#F1EEE7] leading-none">
              {BRAND_WORDMARK[0]}
              <span
                style={{ color: effectiveCornerColor }}
                className="italic font-serif"
              >
                ·
              </span>
              {BRAND_WORDMARK[1]}
            </p>
          ) : (
            <h1 className="text-3xl sm:text-4xl font-serif tracking-[0.16em] text-[#F1EEE7] leading-none">
              {BRAND_WORDMARK[0]}
              <span
                style={{ color: effectiveCornerColor }}
                className="italic font-serif"
              >
                ·
              </span>
              {BRAND_WORDMARK[1]}
            </h1>
          )}
          <p className="text-xs text-[#A5A8B0] font-medium mt-1">
            {dict.home.subTagline}
          </p>
        </div>

        {/* ── 3. SINGLE-FOCUS HERO DUEL STAGE (7A.1 & 7A.2: pb-7, köşe boşluğu >= 12px, kesilmeyen metin) ─── */}
        <div
          className="w-full pt-5 px-5 pb-6 rounded-2xl relative overflow-hidden transition bg-[#14171D] border border-white/10"
        >
          {/* Tek geçişli GPU sheen yansıması (Reduce Motion destekli) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#D9A441]/10 to-transparent gpu-sheen-once motion-reduce:hidden"
          />
          {/* Viewfinder Framing Brackets (İmza Öğesi 2: Köşe boşluğu >= 12px) */}
          <div className="absolute top-2.5 left-2.5 w-3 h-3 border-t-2 border-l-2 border-[#D9A441] pointer-events-none rounded-tl-sm" />
          <div className="absolute top-2.5 right-2.5 w-3 h-3 border-t-2 border-r-2 border-[#D9A441] pointer-events-none rounded-tr-sm" />
          <div className="absolute bottom-2.5 left-2.5 w-3 h-3 border-b-2 border-l-2 border-[#D9A441] pointer-events-none rounded-bl-sm" />
          <div className="absolute bottom-2.5 right-2.5 w-3 h-3 border-b-2 border-r-2 border-[#D9A441] pointer-events-none rounded-br-sm" />

          <div className="relative z-10 flex flex-col items-center text-center">
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#E8E6E1] tracking-wide leading-tight">
              {activeModeMeta.title}
            </h2>

            <p className="text-xs sm:text-[13px] text-[#8A8F9A] font-medium mt-1 leading-snug max-w-sm">
              {activeModeMeta.heroSummary}
            </p>

            {/* 2.3 & 7A.2 Tek Birincil Altın Buton */}
            <div className="w-full mt-4">
              <Button
                variant="primary"
                fullWidth
                data-testid="hero-start-duel-btn"
                onClick={handleLaunchDuel}
                className="flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{isEn ? "ENTER DUEL" : "DÜELLOYA GİR"}</span>
              </Button>
            </div>

            {process.env.NEXT_PUBLIC_APP_TARGET !== "web" && activeOpponent && onOpenOpponentPicker && (
              <button
                type="button"
                data-testid="home-rival-picker-btn"
                onClick={() => {
                  audio.playSelect();
                  haptic.light();
                  onOpenOpponentPicker();
                }}
                className="mt-2.5 min-h-[36px] px-3 py-1 rounded-full bg-[#181B22] border border-white/10 hover:border-[#D9A441]/40 text-[11px] font-sans text-[#A5A8B0] inline-flex items-center gap-1.5 transition"
              >
                <span>{isEn ? "Rival:" : "Rakip:"}</span>
                <span className="font-bold text-[#E8E6E1]">{tBotName(activeOpponent.name)}</span>
                <span className="text-[#D9A441] font-semibold">· {isEn ? "Change" : "Değiştir"}</span>
              </button>
            )}
          </div>
        </div>

        {/* ── 4. 4'LÜ MOD AFİŞLERİ (Klasik, Ters Kadraj, Konsept + Karışık Sürpriz) ─── */}
        <div className="w-full space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-sans font-semibold tracking-wider uppercase text-[#8A8F9A]">
              {isEn ? "NOW SHOWING MODES" : "VİZYONDAKİ MODLAR"}
            </span>
          </div>

          <div
            className="grid grid-cols-2 min-[360px]:grid-cols-4 gap-2 py-1"
            role="radiogroup"
            aria-label={isEn ? "Select Game Mode" : "Oyun Modu Seçimi"}
          >
            {dynamicModes.map((m) => {
              const Icon = m.icon;
              const isSelected = activeMode === m.id;

              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  data-testid={`mode-card-${m.id}`}
                  onClick={() => handleSelectModeCard(m.id)}
                  className={`p-2 min-[360px]:p-2.5 min-h-[44px] rounded-2xl flex flex-col items-center justify-between text-center gap-1.5 transition active:scale-[0.98] relative cursor-pointer select-none ${
                    isSelected
                      ? "border-[1.5px] border-[#D9A441]"
                      : "border border-white/10 hover:border-white/20"
                  }`}
                  style={{
                    background: isSelected
                      ? "linear-gradient(180deg, #1C2028 0%, #14171D 100%)"
                      : "#14171D",
                  }}
                >
                  <div
                    className="w-7 h-7 rounded-xl flex items-center justify-center transition-colors"
                    style={{
                      backgroundColor: isSelected
                        ? "rgba(217, 164, 65, 0.15)"
                        : "rgba(255, 255, 255, 0.04)",
                      color: isSelected ? "#D9A441" : "#8A8F9A",
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>

                  <div className="min-w-0 w-full">
                    <span
                      className="text-[11px] font-serif font-bold leading-tight block truncate"
                      style={{
                        color: isSelected ? "#F1EEE7" : "#8A8F9A",
                      }}
                    >
                      {m.title}
                    </span>
                    <span className="text-[10px] font-sans text-[#8A8F9A] block mt-0.5 leading-tight truncate">
                      {m.subLabel}
                    </span>
                  </div>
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
              className="w-full relative p-3 sm:p-3.5 rounded-2xl flex items-center justify-between transition active:scale-[0.98] cursor-pointer overflow-hidden text-left bg-[#14171D] border border-dashed border-[#D9A441]/35 hover:border-[#D9A441]/60"
            >
              {/* Sol ve Sağ Bilet Kupürü Çentikleri */}
              <div
                className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full"
                style={{
                  background: "#0B0D12",
                  border: "1px solid rgba(217, 164, 65, 0.35)",
                }}
              />
              <div
                className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full"
                style={{
                  background: "#0B0D12",
                  border: "1px solid rgba(217, 164, 65, 0.35)",
                }}
              />

              {/* Sol Kupür İkon ve Kod */}
              <div className="flex items-center gap-3 pl-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#181B22] border border-[#D9A441]/40 flex flex-col items-center justify-center shrink-0">
                  {isDailyDone ? (
                    <CheckCircle2 className="w-4 h-4 text-[#8EBB70]" />
                  ) : (
                    <Ticket className="w-4 h-4 text-[#D9A441]" />
                  )}
                  <span className="text-[9px] font-mono text-[#D9A441] font-bold">
                    NO.{dailyEditionNo}
                  </span>
                </div>

                {/* Perfore Delikli Ayrım Çizgisi */}
                <div className="h-8 w-px border-r border-dashed border-white/15 shrink-0" />

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs sm:text-sm font-serif font-bold text-[#F1EEE7] truncate">
                      {dict.home.dailyBoardTitle}
                    </span>
                    {isDailyDone && (
                      <span className="text-[10px] font-mono font-bold text-[#8EBB70] bg-[#8EBB70]/10 border border-[#8EBB70]/30 rounded px-1.5 py-0.5 shrink-0">
                        {dailyMineCount}/9 · {isEn ? "Done" : "Bitti"}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#8A8F9A] font-medium mt-0.5 leading-snug truncate">
                    {isDailyDone && utcCountdown
                      ? (isEn ? `Next reel in ${utcCountdown}` : `Yeni kadraj ${utcCountdown} sonra`)
                      : dict.home.dailyBoardSub}
                  </p>
                </div>
              </div>

              <div className="pl-3 pr-2 shrink-0">
                <span className="text-xs font-bold text-[#D9A441] font-sans flex items-center gap-0.5">
                  {isDailyDone ? (isEn ? "View Card" : "Sonucu Gör") : (isEn ? "Open Ticket" : "Bileti Aç")}
                </span>
              </div>
            </button>
          );
        })()}

        {/* ── SIGNATURE FOOTER MICRO-LABEL (35MM · 24 FPS) ─── */}
        <div className="pt-2 pb-1 text-center select-none pointer-events-none [@media(max-height:700px)]:hidden">
          <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-[#E8E6E1]/30">
            35MM · 24 FPS
          </p>
        </div>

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
