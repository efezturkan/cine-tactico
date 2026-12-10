"use client";

import React from "react";
import { FlameIcon } from "@/components/ui/FlameIcon";
import { profileStreak } from "@/features/profile/streak";
import { HelpCircle, Settings, Volume2, VolumeX } from "lucide-react";
import { BrandLockup } from "@/components/ui/BrandLockup";
import { SalonLensButton } from "@/components/ui/SalonLensButton";
import { AvatarIcon } from "@/components/ui/AvatarIcon";
import { EquippedFrame } from "@/features/profile/cosmetics/CosmeticArt";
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
  onOpenSalonLight?: () => void;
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
  onOpenSalonLight,
}: WebTopNavProps) {
  const { dict, locale } = useTranslation();
  const en = locale === "en";

  const links: { id: WebNavSection; label: string; onClick: () => void; testId: string }[] = [
    { id: "HOME", label: en ? "Play" : "Oyna", onClick: onHome, testId: "desktop-nav-play" },
    { id: "BOARDS", label: en ? "Collections" : "Seçkiler", onClick: onBoards, testId: "desktop-nav-boards" },
    { id: "ONLINE", label: en ? "Rooms" : "Salonlar", onClick: onOnline, testId: "desktop-nav-online" },
    { id: "PROFILE", label: en ? "Profile" : "Profil", onClick: onProfile, testId: "desktop-nav-profile" },
  ];

  const handleNav = (fn: () => void) => {
    audio.playSelect();
    fn();
  };

  return (
    <header className="hidden lg:block shrink-0 border-b border-white/10 bg-canvas/95 sticky top-0 z-30 w-full">
      <div className="max-w-[1160px] mx-auto h-14 px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0">
          <button
            type="button"
            onClick={() => handleNav(onHome)}
            aria-label={en ? "Crosscut home" : "Crosscut ana sayfa"}
            className="min-h-[36px] px-1.5 inline-flex items-center rounded-lg hover:bg-white/[0.04] transition shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x"
          >
            <span translate="no"><BrandLockup height={24} /></span>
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
                  className={`h-9 px-3 rounded-lg text-sm font-medium whitespace-nowrap transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x ${
                    isCurrent
                      ? "bg-cell text-xo-x border border-white/10"
                      : "text-muted hover:text-fg hover:bg-white/[0.05] border border-transparent"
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
              className={`flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-board border border-white/10 text-sm font-mono font-bold ${profileStreak(profile) > 0 ? "text-xo-x" : "text-muted"}`}
              title={`${en ? "Daily streak" : "Günlük seri"}: ${profileStreak(profile)}`}
            >
              <FlameIcon streak={profileStreak(profile)} size={14} />
              <span className="tabular-nums">{profileStreak(profile)}</span>
            </div>
          )}

          {onOpenHowToPlay && (
            <button
              type="button"
              data-testid="desktop-nav-howto"
              onClick={() => handleNav(onOpenHowToPlay)}
              aria-label={en ? "How to play" : "Nasıl oynanır"}
              className="w-9 h-9 rounded-lg bg-board border border-white/10 hover:border-white/25 text-muted hover:text-fg inline-flex items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x"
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
              className="w-9 h-9 rounded-lg bg-board border border-white/10 hover:border-white/25 text-muted hover:text-fg inline-flex items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-xo-x" />}
            </button>
          )}

          {onOpenSalonLight && (
            <SalonLensButton testId="web-nav-salon-light" onOpen={() => handleNav(onOpenSalonLight)} className="!w-11 !h-11" />
          )}

          {onOpenSettings && (
            <button
              type="button"
              data-testid="web-nav-settings"
              onClick={() => handleNav(onOpenSettings)}
              aria-label={dict.settings.title}
              className="w-9 h-9 rounded-lg bg-board border border-white/10 hover:border-white/25 text-muted hover:text-fg inline-flex items-center justify-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x"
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
              className="flex items-center gap-2 h-9 pl-1 pr-1.5 xl:pr-2.5 rounded-lg hover:bg-white/[0.05] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x"
            >
              <EquippedFrame rounded="rounded-lg">
                <span className="w-7 h-7 rounded-lg overflow-hidden border border-white/15 bg-board shrink-0">
                  <AvatarIcon id={profile.avatarId} name={profile.guestName || profile.username} className="w-full h-full rounded-lg" />
                </span>
              </EquippedFrame>
              <span className="hidden xl:inline text-sm font-medium text-fg max-w-[130px] truncate">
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
