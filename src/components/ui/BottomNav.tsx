"use client";

import React from "react";
import { Ticket, Film, User, Radio } from "lucide-react";
import { audio } from "@/utils/audio";
import { useTranslation } from "@/i18n";

export type NavTabId = "HOME" | "GAME_SELECT" | "ONLINE" | "PROFILE";

interface BottomNavProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const { dict, locale } = useTranslation();

  const tabs: {
    id: NavTabId;
    label: string;
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
    testId: string;
  }[] = [
    {
      id: "HOME",
      label: dict.nav.home,
      icon: Ticket,
      testId: "bottom-nav-home",
    },
    {
      id: "GAME_SELECT",
      label: dict.nav.gameSelect,
      icon: Film,
      testId: "bottom-nav-boards",
    },
    {
      id: "PROFILE",
      label: dict.nav.profile,
      icon: User,
      testId: "bottom-nav-profile",
    },
  ];

  if (process.env.NEXT_PUBLIC_HAS_ONLINE === "1") {
    tabs.splice(2, 0, {
      id: "ONLINE",
      label: locale === "en" ? "Rooms" : "Salonlar",
      icon: Radio,
      testId: "bottom-nav-online",
    });
  }

  return (
    <nav
      aria-label={locale === "en" ? "Main navigation" : "Ana gezinme çubuğu"}
      className={`${process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? "lg:hidden gap-0.5 px-1 sm:px-2 " : "px-2 sm:px-3 "}fixed bottom-0 left-0 right-0 flex items-center justify-around z-40 max-w-[430px]${process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? " sm:max-w-[560px]" : ""} mx-auto w-full`}
      style={{
        background: "rgb(var(--c-canvas)/0.96)",
        borderTop: "1px solid rgba(255, 255, 255, 0.08)",
        paddingTop: "0.45rem",
        paddingBottom: "max(0.55rem, env(safe-area-inset-bottom))",
      }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            data-testid={tab.testId}
            onClick={() => {
              if (!isActive) {
                audio.playSelect();
                onSelectTab(tab.id);
              }
            }}
            className={`${process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? "flex-1 min-w-0 px-0.5 sm:px-2 " : "min-w-[56px] px-3 "}flex flex-col items-center justify-center min-h-[44px] transition active:scale-95 py-1 rounded-xl ${
              isActive
                ? "bg-cell border border-xo-x/40"
                : "hover:bg-white/5 border border-transparent"
            }`}
          >
            <Icon
              className="w-4 h-4 stroke-[1.8] shrink-0"
              style={{ color: isActive ? "rgb(var(--c-xo-x))" : "rgb(var(--c-muted))" }}
            />
            <span
              className={`${process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? "text-[10px] tracking-normal leading-tight truncate max-w-full " : "text-[11px] tracking-wide "}font-bold mt-0.5`}
              style={{ color: isActive ? "rgb(var(--c-xo-x))" : "rgb(var(--c-muted))" }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

export default BottomNav;
