"use client";

import React from "react";
import { Flame, HelpCircle, Settings, Volume2, VolumeX } from "lucide-react";
import { BRAND_WORDMARK } from "@/config/brand";
import { AvatarIcon } from "@/components/ui/AvatarIcon";
import { useTranslation } from "@/i18n";
import { audio } from "@/utils/audio";
import type { UserProfile } from "@/types/profile";

export type WebNavSection = "HOME" | "DAILY" | "ARCHIVE" | "STATS";

export interface WebTopNavProps {
  active: WebNavSection;
  onHome: () => void;
  onDaily: () => void;
  onArchive: () => void;
  onStats: () => void;
  profile?: UserProfile;
  muted?: boolean;
  onToggleMute?: () => void;
  onOpenHowToPlay?: () => void;
  onOpenSettings?: () => void;
  onOpenProfile?: () => void;
}

function WebTopNavImpl({
  active,
  onHome,
  onDaily,
  onArchive,
  onStats,
  profile,
  muted,
  onToggleMute,
  onOpenHowToPlay,
  onOpenSettings,
  onOpenProfile,
}: WebTopNavProps) {
  const { dict, locale } = useTranslation();
  const en = locale === "en";

  const links: { id: WebNavSection; label: string; mobileLabel: string; onClick: () => void; testId: string }[] = [
    { id: "HOME", label: en ? "Play" : "Oyna", mobileLabel: en ? "Play" : "Oyna", onClick: onHome, testId: "desktop-nav-play" },
    { id: "DAILY", label: en ? "Daily Reel" : "Günün Kadrajı", mobileLabel: en ? "Daily" : "Günün", onClick: onDaily, testId: "desktop-nav-daily" },
    { id: "ARCHIVE", label: en ? "Archive" : "Arşiv", mobileLabel: en ? "Archive" : "Arşiv", onClick: onArchive, testId: "desktop-nav-archive" },
    { id: "STATS", label: en ? "Stats" : "İstatistik", mobileLabel: en ? "Stats" : "İstatistik", onClick: onStats, testId: "desktop-nav-stats" },
  ];

  const handleNav = (fn: () => void) => {
    audio.playSelect();
    fn();
  };

  return (
    <header className="shrink-0 border-b border-white/10 bg-[#0B0D12]/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-[1160px] mx-auto h-14 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <button
            type="button"
            onClick={() => handleNav(onHome)}
            aria-label={en ? "Crosscut home" : "Crosscut ana sayfa"}
            className="min-h-[44px] lg:min-h-[36px] px-1.5 inline-flex items-center rounded-lg hover:bg-white/[0.04] transition shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
          >
            <span translate="no" className="font-serif text-base sm:text-xl tracking-[0.08em] sm:tracking-[0.12em] text-[#F1EEE7] leading-none">
              {BRAND_WORDMARK[0]}
              <span className="text-[#D9A441] italic">·</span>
              {BRAND_WORDMARK[1]}
            </span>
          </button>

          <nav aria-label={en ? "Main" : "Ana gezinme"} className="hidden lg:flex items-center gap-1">
            {links.map((item) => {
              const isCurrent = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => handleNav(item.onClick)}
                  className={`h-9 px-3 rounded-lg text-sm font-medium whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                    isCurrent
                      ? "bg-[#181B22] text-[#D9A441] border border-white/10"
                      : "text-[#A5A8B0] hover:text-[#F1EEE7] hover:bg-white/[0.05] border border-transparent"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {profile && (
            <div
              className="hidden min-[380px]:flex items-center gap-1 sm:gap-1.5 h-9 px-2 sm:px-2.5 rounded-lg bg-[#14171D] border border-white/10 text-xs sm:text-sm font-mono font-bold text-[#D9A441]"
              title={`${en ? "Daily streak" : "Günlük seri"}: ${profile.dailyStreak || 0}`}
            >
              <Flame className="w-3.5 h-3.5 fill-[#D9A441]" />
              <span className="tabular-nums">{profile.dailyStreak || 0}</span>
            </div>
          )}

          {onOpenHowToPlay && (
            <button
              type="button"
              data-testid="desktop-nav-howto"
              onClick={() => handleNav(onOpenHowToPlay)}
              aria-label={en ? "How to play" : "Nasıl oynanır"}
              className="w-11 h-11 lg:w-9 lg:h-9 rounded-lg bg-[#14171D] border border-white/10 hover:border-white/25 text-[#A5A8B0] hover:text-[#F1EEE7] inline-flex items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          )}

          {onToggleMute && (
            <button
              type="button"
              data-testid="web-nav-mute"
              onClick={onToggleMute}
              aria-label={en ? "Sound on / off" : "Sesi Aç / Kapat"}
              className="w-11 h-11 lg:w-9 lg:h-9 rounded-lg bg-[#14171D] border border-white/10 hover:border-white/25 text-[#A5A8B0] hover:text-[#F1EEE7] inline-flex items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#D9A441]" />}
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              data-testid="web-nav-settings"
              onClick={() => handleNav(onOpenSettings)}
              aria-label={dict.settings.title}
              className="w-11 h-11 lg:w-9 lg:h-9 rounded-lg bg-[#14171D] border border-white/10 hover:border-white/25 text-[#A5A8B0] hover:text-[#F1EEE7] inline-flex items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          {profile && onOpenProfile && (
            <button
              type="button"
              data-testid="web-nav-profile"
              onClick={() => handleNav(onOpenProfile)}
              title={dict.nav.profile}
              className="flex items-center gap-2 h-11 lg:h-9 pl-1 pr-1.5 xl:pr-2.5 rounded-lg hover:bg-white/[0.05] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              <span className="w-8 h-8 lg:w-7 lg:h-7 rounded-lg overflow-hidden border border-white/15 bg-[#14171D] shrink-0">
                <AvatarIcon id={profile.avatarId} className="w-full h-full rounded-lg" />
              </span>
              <span className="hidden xl:inline text-sm font-medium text-[#E8E6E1] max-w-[130px] truncate">
                {profile.username}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Mobil & tablet üst gezinme şeridi: 44px dokunma alanı, sıfır yatay taşma */}
      <nav
        aria-label={en ? "Mobile sections" : "Mobil bölümler"}
        className="lg:hidden border-t border-white/[0.06] grid grid-cols-4 px-2 bg-[#0B0D12]/95"
      >
        {links.map((item) => {
          const isCurrent = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isCurrent ? "page" : undefined}
              onClick={() => handleNav(item.onClick)}
              className={`min-h-[44px] px-1 text-xs font-medium truncate transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                isCurrent ? "text-[#D9A441] border-b-2 border-[#D9A441]" : "text-[#A5A8B0] hover:text-[#F1EEE7]"
              }`}
            >
              {item.mobileLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

export const WebTopNav: React.FC<WebTopNavProps> =
  process.env.NEXT_PUBLIC_APP_TARGET === "web" ? WebTopNavImpl : () => null;
