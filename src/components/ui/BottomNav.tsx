"use client";

import React from "react";
import { Ticket, Film, User } from "lucide-react";
import { audio } from "@/utils/audio";
import { useTranslation } from "@/i18n";

export type NavTabId = "HOME" | "GAME_SELECT" | "PROFILE";

interface BottomNavProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const { dict, locale } = useTranslation();

  const tabs = [
    {
      id: "HOME" as NavTabId,
      label: dict.nav.home,
      icon: Ticket,
    },
    {
      id: "GAME_SELECT" as NavTabId,
      label: dict.nav.gameSelect,
      icon: Film,
    },
    {
      id: "PROFILE" as NavTabId,
      label: dict.nav.profile,
      icon: User,
    },
  ];

  return (
    <nav
      aria-label={locale === "en" ? "Main navigation" : "Ana gezinme çubuğu"}
      className={`${process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "lg:hidden " : ""}fixed bottom-0 left-0 right-0 flex items-center justify-around px-2 sm:px-3 z-40 max-w-[430px] lg:max-w-[560px] lg:rounded-t-2xl lg:border-x lg:border-white/10 mx-auto w-full`}
      style={{
        background: "rgba(11, 13, 18, 0.96)",
        borderTop: "1px solid rgba(255, 255, 255, 0.08)",
        backdropFilter: "blur(12px)",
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
            onClick={() => {
              if (!isActive) {
                audio.playSelect();
                onSelectTab(tab.id);
              }
            }}
            className={`flex flex-col items-center justify-center min-h-[44px] min-w-[56px] transition active:scale-95 px-3 py-1 rounded-xl ${
              isActive
                ? "bg-[#181B22] border border-[#D9A441]/40"
                : "hover:bg-white/5 border border-transparent"
            }`}
          >
            <Icon
              className="w-4 h-4 stroke-[1.8]"
              style={{ color: isActive ? "#D9A441" : "#8A8F9A" }}
            />
            <span
              className="text-[11px] font-bold mt-0.5 tracking-wide"
              style={{ color: isActive ? "#D9A441" : "#8A8F9A" }}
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
