"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, ChevronRight, Check } from "lucide-react";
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

  const [filter, setFilter] = useState<"ALL" | VizyonModeKey>("ALL");

  const diffLevel = (diff?: "EASY" | "MEDIUM" | "HARD") => (diff === "EASY" ? 1 : diff === "HARD" ? 3 : 2);
  const diffLabel = (diff?: "EASY" | "MEDIUM" | "HARD") =>
    diff === "EASY" ? (isEn ? "Easy" : "Kolay") : diff === "HARD" ? (isEn ? "Hard" : "Zor") : isEn ? "Medium" : "Orta";

  const modeKey = (boardMode?: string): VizyonModeKey =>
    boardMode === "REVERSE_CAST" ? "REVERSE_CAST" : boardMode === "CINE_CONCEPT" ? "CINE_CONCEPT" : "CLASSIC";
  const modeLabel = (boardMode?: string) => {
    const k = modeKey(boardMode);
    if (k === "REVERSE_CAST") return dict.home.modes.reverseTitle;
    if (k === "CINE_CONCEPT") return dict.home.modes.conceptTitle;
    return dict.home.modes.classicTitle;
  };

  const shown = boards.filter(({ board }) => filter === "ALL" || modeKey(board.boardMode) === filter);
  const filters: { id: "ALL" | VizyonModeKey; label: string }[] = [
    { id: "ALL", label: isEn ? "All" : "Tümü" },
    { id: "CLASSIC", label: dict.home.modes.classicTitle },
    { id: "REVERSE_CAST", label: dict.home.modes.reverseTitle },
    { id: "CINE_CONCEPT", label: dict.home.modes.conceptTitle },
  ];

  return (
    <div
      className={`w-full max-w-[430px] lg:max-w-[1040px] ${
        process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "min-h-0 flex-[1_0_auto]" : "min-h-app"
      } flex flex-col font-sans bg-canvas select-none`}
    >
      <header className="relative px-5 lg:px-8 pt-8 pb-4 pr-16">
        <h1 className="text-[34px] leading-tight font-bold tracking-[-0.02em] text-fg">{dict.nav.gameSelect}</h1>
        <p className="text-[15px] text-muted mt-1 tabular-nums">
          {solvedIds.length}/{boards.length} {isEn ? "solved" : "çözüldü"}
        </p>
        {onOpenHowToPlay && (
          <button
            type="button"
            onClick={tap(onOpenHowToPlay)}
            className={`absolute right-3 top-7 w-11 h-11 flex items-center justify-center text-muted hover:text-fg transition-colors ${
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
        <div
          role="group"
          aria-label={isEn ? "Filter by mode" : "Moda göre filtrele"}
          className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0"
        >
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={tap(() => setFilter(f.id))}
              className={`h-9 px-3.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x ${
                filter === f.id ? "bg-elevated text-fg" : "bg-board text-muted border border-white/10"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="space-y-2.5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-3">
          {shown.map(({ index, board }) => {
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
            const level = diffLevel(board.difficulty);
            const isSolved = solvedIds.includes(board.id);

            return (
              <button
                key={board.id}
                type="button"
                data-testid={`vizyon-board-${board.id}`}
                onClick={tap(() => onSelectBoard(index, "VS_BOT"))}
                className="w-full p-4 rounded-2xl flex items-center gap-3 text-left transition active:scale-[0.99] bg-board border border-white/10 hover:border-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x"
              >
                <div className="min-w-0 flex-1">
                  <span className="block text-[17px] font-semibold leading-snug text-fg break-words">{displayTitle}</span>
                  {displaySubtitle && (
                    <span className="block text-[13px] text-muted mt-0.5 leading-snug break-words">{displaySubtitle}</span>
                  )}
                  <div className="flex items-center gap-2 mt-2 text-[12px] text-muted">
                    <span>{modeLabel(board.boardMode)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className="inline-flex gap-0.5">
                        {[1, 2, 3].map((n) => (
                          <span
                            key={n}
                            className={`w-1.5 h-1.5 rounded-full ${n <= level ? "bg-xo-x" : "bg-white/15"}`}
                          />
                        ))}
                      </span>
                      <span>{diffLabel(board.difficulty)}</span>
                    </span>
                    {isSolved && (
                      <span data-testid={`vizyon-solved-${board.id}`} className="inline-flex items-center gap-1 text-fg/80">
                        <span aria-hidden="true">·</span>
                        <Check className="w-3 h-3 shrink-0" />
                        <span>{isEn ? "Solved" : "Çözüldü"}</span>
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted shrink-0" />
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
