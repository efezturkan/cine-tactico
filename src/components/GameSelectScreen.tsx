"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, ArrowRight } from "lucide-react";
import { PRESET_BOARDS, FEATURED_BOARD_IDS } from "@/data/boards";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { useTranslation } from "@/i18n";
import { BottomNav } from "./ui/BottomNav";

export type VizyonModeKey = "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT";

const BOARD_PROGRESS_KEY = "crosscut_board_progress_v1";

const MODE_PREFIXES = new Set([
  "sinefil konsept",
  "cinephile concept",
  "ters kadraj",
  "reverse frame",
  "klasik düello",
  "classic duel",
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

/**
 * Editorial Cinema Program (`Vizyondakiler`):
 * Criterion/festival-style hairline-divided list (`0-2px` corners, monospace index,
 * unique board title without mode-name repetition, single typographic meta line,
 * and 3x3 completion matrix).
 */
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
      // storage disabled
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

  const diffLabel = (diff?: "EASY" | "MEDIUM" | "HARD") => {
    if (diff === "EASY") return isEn ? "Easy" : "Kolay";
    if (diff === "HARD") return isEn ? "Hard" : "Zor";
    return isEn ? "Medium" : "Orta";
  };

  const modeLabel = (boardMode?: string) => {
    if (boardMode === "REVERSE_CAST") return dict.home.modes.reverseTitle;
    if (boardMode === "CINE_CONCEPT") return dict.home.modes.conceptTitle;
    return dict.home.modes.classicTitle;
  };

  const formatProgramEntry = (board: (typeof PRESET_BOARDS)[number]) => {
    const full = tBoardTitle(board.title);
    const colonIdx = full.indexOf(":");
    let title = full;
    let subtitle = "";

    if (colonIdx !== -1) {
      const head = full.slice(0, colonIdx).trim();
      const tail = full.slice(colonIdx + 1).trim();
      if (MODE_PREFIXES.has(head.toLowerCase()) && tail) {
        title = tail;
      } else {
        title = head;
        subtitle = tail;
      }
    }

    if (!subtitle) {
      subtitle = board.rows.map((r) => tCriterion(r.label)).slice(0, 3).join(" × ");
    }

    return {
      title,
      meta: `${modeLabel(board.boardMode)} · ${diffLabel(board.difficulty)} · ${subtitle}`,
    };
  };

  return (
    <div
      className={`w-full max-w-[430px] lg:max-w-[920px] min-h-app ${
        process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "lg:min-h-0 lg:flex-1" : ""
      } flex flex-col font-sans bg-[#0B0C10] text-[#F2ECE0] select-none`}
    >
      <header className="relative px-4 lg:px-8 pt-7 pb-4 border-b border-[#F2ECE0]/15 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <span className="block font-mono text-[10px] tracking-[0.18em] uppercase text-[#D49B2A] mb-1">
            {isEn ? `PROGRAM · ${solvedIds.length}/${boards.length} SOLVED` : `PROGRAM · ${solvedIds.length}/${boards.length} ÇÖZÜLDÜ`}
          </span>
          <h1 className="text-3xl font-serif font-bold text-[#F2ECE0] tracking-[-0.02em] leading-none">
            {dict.nav.gameSelect}
          </h1>
        </div>
        {onOpenHowToPlay && (
          <button
            type="button"
            onClick={tap(onOpenHowToPlay)}
            className={`w-11 h-11 flex items-center justify-center text-[#F2ECE0]/60 hover:text-[#F2ECE0] transition-colors shrink-0 ${
              process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "lg:hidden" : ""
            }`}
            aria-label={isEn ? "How to play" : "Nasıl oynanır"}
          >
            <HelpCircle className="w-5 h-5 stroke-[1.5]" />
          </button>
        )}
      </header>

      <main
        className={`flex-1 pb-24 ${
          process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "lg:pb-10" : ""
        }`}
      >
        <div className="divide-y divide-[#F2ECE0]/15 border-b border-[#F2ECE0]/15">
          {boards.map(({ index, board }, rowIdx) => {
            const { title, meta } = formatProgramEntry(board);
            const isSolved = solvedIds.includes(board.id);
            const seq = String(rowIdx + 1).padStart(2, "0");

            return (
              <button
                key={board.id}
                type="button"
                data-testid={`vizyon-board-${board.id}`}
                onClick={tap(() => onSelectBoard(index, "VS_BOT"))}
                className="w-full px-4 lg:px-8 py-4 flex items-center gap-3.5 text-left hover:bg-[#F2ECE0]/[0.03] active:bg-[#F2ECE0]/[0.06] transition-colors group"
              >
                {/* Sol: Mono Sıra Numarası + Mühür Noktası */}
                <div className="w-9 shrink-0 flex flex-col items-start gap-1">
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      isSolved ? "text-[#D49B2A]" : "text-[#F2ECE0]/45"
                    }`}
                  >
                    {seq}
                  </span>
                  {isSolved && (
                    <span
                      data-testid={`vizyon-solved-${board.id}`}
                      aria-label={isEn ? "Solved" : "Çözüldü"}
                      className="w-2 h-2 rounded-[1px] bg-[#D49B2A]"
                    />
                  )}
                </div>

                {/* Orta: Özgün Tahta Başlığı + Tek Satır Editoryal Meta */}
                <div className="min-w-0 flex-1">
                  <span className="block font-serif font-bold text-[17px] leading-[1.2] text-[#F2ECE0] break-words group-hover:text-[#D49B2A] transition-colors">
                    {title}
                  </span>
                  <span className="block text-[11.5px] font-sans text-[#F2ECE0]/55 mt-1 leading-snug break-words">
                    {meta}
                  </span>
                </div>

                {/* Sağ: 3x3 Nokta Matrisi + Ok */}
                <div className="flex items-center gap-3 shrink-0">
                  <div
                    aria-hidden="true"
                    className="grid grid-cols-3 gap-[2px]"
                  >
                    {Array.from({ length: 9 }).map((_, dotIdx) => (
                      <span
                        key={dotIdx}
                        className={`w-[5px] h-[5px] rounded-[1px] ${
                          isSolved
                            ? "bg-[#D49B2A]"
                            : featuredSet.has(board.id) && dotIdx % 4 === 0
                            ? "bg-[#F2ECE0]/45"
                            : "bg-[#F2ECE0]/15"
                        }`}
                      />
                    ))}
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#F2ECE0]/40 group-hover:text-[#D49B2A] transition-colors" />
                </div>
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