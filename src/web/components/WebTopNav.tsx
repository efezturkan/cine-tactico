"use client";

import React from "react";
import { Flame, HelpCircle, Settings, Volume2, VolumeX } from "lucide-react";
import { BRAND_WORDMARK } from "@/config/brand";
import { AvatarIcon } from "@/components/ui/AvatarIcon";
import { useTranslation } from "@/i18n";
import { audio } from "@/utils/audio";
import type { UserProfile } from "@/types/profile";

export type WebNavSection = "HOME" | "BOARDS" | "ONLINE" | "PROFILE" | "ARCHIVE" | "STATS";

export interface WebTopNavProps {
  active: WebNavSection;
  onHome: () => void;
  onBoards: () => void;
  onOnline: () => void;
  onProfile: () => void;
  profile?: UserProfile;
  displayHandle?: string;
  muted?: boolean;
  onToggleMute?: () => void;
  onOpenHowToPlay?: () => void;
  onOpenSettings?: () => void;
}

function WebTopNavImpl({
  active,
  onHome,
  onBoards,
  onOnline,
  onProfile,
  profile,
  displayHandle,
  muted,
  onToggleMute,
  onOpenHowToPlay,
  onOpenSettings,
}: WebTopNavProps) {
  const { dict, locale } = useTranslation();
  const en = locale === "en";

  const links: { id: WebNavSection; label: string; onClick: () => void; testId: string }[] = [
    { id: "HOME", label: en ? "Box Office" : "Gişe", onClick: onHome, testId: "desktop-nav-play" },
    { id: "BOARDS", label: en ? "Now Showing" : "Vizyondakiler", onClick: onBoards, testId: "desktop-nav-boards" },
    { id: "ONLINE", label: en ? "Online Rooms" : "Online Odalar", onClick: onOnline, testId: "desktop-nav-online" },
    { id: "PROFILE", label: en ? "Cinephile Card" : "Sinefil Kartı", onClick: onProfile, testId: "desktop-nav-profile" },
  ];

  const handleNav = (fn: () => void) => {
    audio.playSelect();
    fn();
  };

  return (
    <header className="hidden lg:block shrink-0 border-b border-white/10 bg-[#0B0D12]/90 backdrop-blur sticky top-0 z-30 w-full">
      <div className="max-w-[1160px] mx-auto h-14 px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <button
            type="button"
            onClick={() => handleNav(onHome)}
            aria-label={en ? "Crosscut home" : "Crosscut ana sayfa"}
            className="min-h-[36px] px-1.5 inline-flex items-center rounded-lg hover:bg-white/[0.04] transition shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
          >
            <span translate="no" className="font-serif text-xl tracking-[0.14em] text-[#F1EEE7] leading-none">
              {BRAND_WORDMARK[0]}
              <span className="text-[#D9A441] italic">·</span>
              {BRAND_WORDMARK[1]}
            </span>
          </button>

          <nav aria-label={en ? "Main" : "Ana gezinme"} className="flex items-center gap-1">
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

        <div className="flex items-center gap-1.5 shrink-0">
          {profile && (
            <div
              className="flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-[#14171D] border border-white/10 text-sm font-mono font-bold text-[#D9A441]"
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
              className="w-9 h-9 rounded-lg bg-[#14171D] border border-white/10 hover:border-white/25 text-[#A5A8B0] hover:text-[#F1EEE7] inline-flex items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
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
              className="w-9 h-9 rounded-lg bg-[#14171D] border border-white/10 hover:border-white/25 text-[#A5A8B0] hover:text-[#F1EEE7] inline-flex items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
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
              className="w-9 h-9 rounded-lg bg-[#14171D] border border-white/10 hover:border-white/25 text-[#A5A8B0] hover:text-[#F1EEE7] inline-flex items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          {profile && (
            <button
              type="button"
              data-testid="web-nav-profile"
              onClick={() => handleNav(onProfile)}
              title={dict.nav.profile}
              className="flex items-center gap-2 h-9 pl-1 pr-1.5 xl:pr-2.5 rounded-lg hover:bg-white/[0.05] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              <span className="w-7 h-7 rounded-lg overflow-hidden border border-white/15 bg-[#14171D] shrink-0">
                <AvatarIcon id={profile.avatarId} className="w-full h-full rounded-lg" />
              </span>
              <span className="hidden xl:inline text-sm font-medium text-[#E8E6E1] max-w-[130px] truncate">
                {displayHandle ?? profile.username}
              </span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export const WebTopNav: React.FC<WebTopNavProps> =
  process.env.NEXT_PUBLIC_APP_TARGET === "web" ? WebTopNavImpl : () => null;
