"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { PRESET_BOARDS, FEATURED_BOARD_IDS } from "@/data/boards";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { useTranslation } from "@/i18n";
import { BottomNav } from "./ui/BottomNav";

export type VizyonModeKey = "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT";

const BOARD_PROGRESS_KEY = "crosscut_board_progress_v1";

const MODE_PREFIXES = new Set([
  "klasik düello",
  "classic duel",
  "ters kadraj",
  "reverse frame",
  "sinefil konsept",
  "cinephile concept",
]);

interface GameSelectScreenProps {
  onBack: () => void;
  onStartMode?: (mode: VizyonModeKey) => void;
  onOpenDaily?: () => void;
  onSelectBoard: (boardIndex: number, mode: "VS_BOT") => void;
  onOpenOnline?: () => void;
  onOpenProfileModal?: () => void;
  onOpenHowToPlay?: () => void;
}

export const GameSelectScreen: React.FC<GameSelectScreenProps> = ({
  onBack,
  onSelectBoard,
  onOpenOnline,
  onOpenProfileModal,
  onOpenHowToPlay,
}) => {
  const { dict, locale, tBoardTitle, tCriterion } = useTranslation();
  const isEn = locale === "en";
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(BOARD_PROGRESS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setSolvedIds(parsed.filter((x): x is string => typeof x === "string"));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const featuredSet = new Set<string>(FEATURED_BOARD_IDS);
  const boards = PRESET_BOARDS.map((board, index) => ({ index, board }))
    .filter(({ board }) => board.id !== "board_daily_today")
    .sort((a, b) => Number(featuredSet.has(b.board.id)) - Number(featuredSet.has(a.board.id)));

  const tap = (fn: () => void) => () => {
    audio.playSelect();
    haptic.light();
    fn();
  };

  const diffMeta = (diff?: "EASY" | "MEDIUM" | "HARD") => {
    if (diff === "EASY") {
      return {
        label: isEn ? "Easy" : "Kolay",
        cls: "text-[#8EBB70] bg-[#8EBB70]/12 border-[#8EBB70]/30",
      };
    }
    if (diff === "HARD") {
      return {
        label: isEn ? "Hard" : "Zor",
        cls: "text-[#E6A065] bg-[#E6A065]/12 border-[#E6A065]/30",
      };
    }
    return {
      label: isEn ? "Medium" : "Orta",
      cls: "text-[#D9A441] bg-[#D9A441]/12 border-[#D9A441]/30",
    };
  };

  const modeLabel = (boardMode?: string) => {
    if (boardMode === "REVERSE_CAST") return dict.home.modes.reverseTitle;
    if (boardMode === "CINE_CONCEPT") return dict.home.modes.conceptTitle;
    return dict.home.modes.classicTitle;
  };

  return (
    <div
      className={`w-full max-w-[430px] lg:max-w-[1040px] ${
        process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "min-h-0 flex-[1_0_auto]" : "min-h-app"
      } flex flex-col font-sans bg-[#0B0D12] select-none`}
    >
      <header className="relative flex flex-col items-center justify-center px-4 pt-7 pb-3">
        <h1 className="text-3xl font-serif font-bold text-[#F1EEE7] tracking-wide text-center">
          {dict.nav.gameSelect}
        </h1>
        <p className="text-xs text-[#8A8F9A] mt-1 text-center">
          {isEn
            ? "Curated thematic boards · pick any lineup to duel"
            : "Özel tematik tahtalar · dilediğin seçkiyle düelloya başla"}
        </p>
        {onOpenHowToPlay && (
          <button
            type="button"
            onClick={tap(onOpenHowToPlay)}
            className={`absolute right-3 top-7 w-11 h-11 flex items-center justify-center text-[#8A8F9A] hover:text-[#F1EEE7] transition-colors ${
              process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "lg:hidden" : ""
            }`}
            aria-label={isEn ? "How to play" : "Nasıl oynanır"}
          >
            <HelpCircle className="w-5 h-5 stroke-[1.5]" />
          </button>
        )}
      </header>

      <main
        className={`flex-1 px-4 lg:px-8 pb-28 ${
          process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "lg:pb-10" : ""
        } space-y-4`}
      >
        <div className="h-px bg-white/10 mx-2" />

        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold tracking-wider uppercase text-[#8A8F9A]">
            {isEn ? "Curated Boards" : "Özel Tahtalar"}
          </span>
          <span className="text-[11px] font-mono text-[#8A8F9A]">
            {solvedIds.length}/{boards.length} {isEn ? "solved" : "çözüldü"}
          </span>
        </div>

        <div className="space-y-2.5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-3">
          {boards.map(({ index, board }) => {
            const full = tBoardTitle(board.title);
            const colonIdx = full.indexOf(":");
            let displayTitle = full;
            let displaySubtitle = "";
            if (colonIdx !== -1) {
              const head = full.slice(0, colonIdx).trim();
              const tail = full.slice(colonIdx + 1).trim();
              if (MODE_PREFIXES.has(head.toLowerCase()) && tail) {
                displayTitle = tail;
                displaySubtitle = board.rows.map((r) => tCriterion(r.label)).slice(0, 3).join(" × ");
              } else {
                displayTitle = head;
                displaySubtitle = tail;
              }
            }
            const diff = diffMeta(board.difficulty);
            const isSolved = solvedIds.includes(board.id);

            return (
              <button
                key={board.id}
                type="button"
                data-testid={`vizyon-board-${board.id}`}
                onClick={tap(() => onSelectBoard(index, "VS_BOT"))}
                className={`w-full p-3.5 rounded-2xl flex items-center gap-3 text-left transition active:scale-[0.99] bg-[#14171D] border ${
                  isSolved
                    ? "border-[#8EBB70]/35 hover:border-[#8EBB70]/60"
                    : featuredSet.has(board.id)
                    ? "border-[#D9A441]/30 hover:border-[#D9A441]/55"
                    : "border-white/10 hover:border-[#D9A441]/45"
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[#A5A8B0]">
                      {modeLabel(board.boardMode)}
                    </span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${diff.cls}`}>
                      {diff.label}
                    </span>
                    {isSolved && (
                      <span
                        data-testid={`vizyon-solved-${board.id}`}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#8EBB70]/15 text-[#8EBB70] border border-[#8EBB70]/35"
                      >
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>{isEn ? "Solved" : "Çözüldü"}</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="block font-serif font-bold text-[15px] leading-snug text-[#F1EEE7] break-words">
                      {displayTitle}
                    </span>
                    {displaySubtitle && (
                      <span className="block text-[11px] text-[#8A8F9A] mt-0.5 leading-snug break-words">
                        {displaySubtitle}
                      </span>
                    )}
                  </div>
                </div>

                <ArrowRight className="w-4 h-4 text-[#D9A441] shrink-0" />
              </button>
            );
          })}
        </div>
      </main>

      <BottomNav
        activeTab="GAME_SELECT"
        onSelectTab={(tabId) => {
          if (tabId === "HOME") {
            onBack();
          } else if (tabId === "ONLINE") {
            if (onOpenOnline) onOpenOnline();
          } else if (tabId === "PROFILE") {
            if (onOpenProfileModal) onOpenProfileModal();
            else onBack();
          }
        }}
      />
    </div>
  );
};

export default GameSelectScreen;
