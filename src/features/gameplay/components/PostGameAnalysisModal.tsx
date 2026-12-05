"use client";

import React, { useState } from "react";
import { PlayerSymbol, GameBoard, CellAnswer, fotoFinishBreakdown } from "@/core";
import { UserProfile } from "@/types/profile";
import { RotateCcw, Home, Film, Share2, Check } from "lucide-react";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { MiniKadrajPreview } from "@/components/ui/MiniKadrajPreview";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/i18n";
import { buildDuelSharePayload } from "@/utils/dailyShare";
import { shareText } from "@/utils/share";
import { SITE_URL } from "@/config/brand";
import { CultPanel } from "@/web/components/CultPanel";
import { computeCultScore } from "@/web/cultScore";
import { cultCopy } from "@/web/webCopy";

interface PostGameAnalysisModalProps {
  winner: PlayerSymbol | "DRAW" | null;
  board: GameBoard;
  cells: (CellAnswer | null)[];
  /** Hat çıkmadı, Altın Makara boş kaldı: kazananı hücre başına ortalama belirledi */
  decidedByFotoFinish?: boolean;
  profile?: UserProfile;
  opponentName?: string;
  totalArcadeScore?: number;
  onPlayAgain: () => void;
  playAgainLabel?: string;
  onNextBoard?: () => void;
  onBackToHome?: () => void;
  onDoubleReward?: () => void;
  onReviewKadraj?: () => void;
  onlinePostMatchSlot?: React.ReactNode;
}

// 35mm film edge perforations for modal
const ModalSprocketColumn = ({ count = 12 }: { count?: number }) => (
  <div className="flex flex-col items-center justify-around py-2 gap-2 h-full">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="w-2 h-3 rounded-[2px] bg-[#07080b] border border-white/10 shrink-0"
      />
    ))}
  </div>
);

const LOSS_SUBTITLES_TR = [
  "Bir çekim daha?",
  "Final kesimi bu değil.",
];

const LOSS_SUBTITLES_EN = [
  "One more take?",
  "This is not the final cut.",
];

export const PostGameAnalysisModal: React.FC<PostGameAnalysisModalProps> = ({
  winner,
  board,
  cells,
  decidedByFotoFinish,
  opponentName,
  onPlayAgain,
  playAgainLabel,
  onBackToHome,
  onReviewKadraj,
  onlinePostMatchSlot,
}) => {
  const { dict, locale, tBoardTitle, tBotName } = useTranslation();
  const isEn = locale === "en";
  const [copiedShare, setCopiedShare] = useState(false);

  const lossSubtitleIndex = React.useMemo(() => {
    let hash = 0;
    for (let i = 0; i < board.id.length; i++) {
      hash = (hash * 31 + board.id.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % LOSS_SUBTITLES_TR.length;
  }, [board.id]);

  const lossSubtitle = isEn
    ? LOSS_SUBTITLES_EN[lossSubtitleIndex]
    : LOSS_SUBTITLES_TR[lossSubtitleIndex];

  if (winner === null) return null;

  const isVictory = winner === "X";
  const isDraw = winner === "DRAW";

  const playerAnswers = cells.filter((c) => c && c.answeredBy === "X");
  const opponentAnswers = cells.filter((c) => c && c.answeredBy === "O");

  const rawTitle =
    board.displayTitle ||
    (board.title.includes(":") ? board.title.split(":")[0].trim() : board.title);
  const fullTranslated = tBoardTitle(board.title);
  const displayTitle = board.displayTitle
    ? tBoardTitle(board.displayTitle)
    : fullTranslated.includes(":")
    ? fullTranslated.split(":")[0].trim()
    : tBoardTitle(rawTitle);

  const publicSiteUrl =
    typeof window !== "undefined" &&
    /^https?:\/\//.test(window.location.origin) &&
    !/localhost|127\.0\.0\.1/.test(window.location.origin)
      ? window.location.origin
      : SITE_URL;

  const handleShareDuel = async () => {
    audio.playSelect();
    haptic.light();
    const payload = buildDuelSharePayload({
      cells,
      winner,
      boardTitle: displayTitle,
      opponentName: opponentName ? tBotName(opponentName) : undefined,
      locale,
      siteUrl: publicSiteUrl,
      extraLine: (() => {
        const cult = computeCultScore(cells);
        const copy = cultCopy(locale === "en" ? "en" : "tr");
        return cult.owned > 0 ? copy.shareLine(cult.score, copy.band(cult.band)) : undefined;
      })(),
    });
    const outcome = await shareText(payload.title, payload.text);
    if (outcome === "copied") {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 animate-in fade-in duration-200 select-none">
      <div
        className="w-full max-w-sm rounded-2xl p-6 flex flex-col relative text-[#E8E6E1] bg-[#14171D] border border-white/10 shadow-2xl max-h-[90dvh] overflow-y-auto overflow-x-hidden"
      >
        {/* Left & Right 35mm Film Edge Perforations */}
        <div className="absolute left-1.5 top-0 bottom-0 w-2.5 flex flex-col items-center overflow-hidden opacity-30 pointer-events-none">
          <ModalSprocketColumn count={14} />
        </div>
        <div className="absolute right-1.5 top-0 bottom-0 w-2.5 flex flex-col items-center overflow-hidden opacity-30 pointer-events-none">
          <ModalSprocketColumn count={14} />
        </div>

        {/* Viewfinder corner brackets */}
        <div className="absolute top-2 left-5 w-2.5 h-2.5 border-t border-l border-white/20 pointer-events-none" />
        <div className="absolute top-2 right-5 w-2.5 h-2.5 border-t border-r border-white/20 pointer-events-none" />
        <div className="absolute bottom-2 left-5 w-2.5 h-2.5 border-b border-l border-white/20 pointer-events-none" />
        <div className="absolute bottom-2 right-5 w-2.5 h-2.5 border-b border-r border-white/20 pointer-events-none" />

        {/* Main Result Serif Title */}
        <div className="text-center my-3">
          <h2
            className={`font-serif font-bold text-3xl sm:text-4xl tracking-tight leading-tight ${
              isVictory
                ? "text-[#D9A441]"
                : isDraw
                ? "text-[#4FA3C7]"
                : "text-[#E8E6E1]"
            }`}
          >
            {isVictory
              ? isEn
                ? "Scene's yours!"
                : "Sahne senin!"
              : isDraw
              ? isEn
                ? "Tied duel"
                : "Berabere"
              : isEn
              ? "Not this take."
              : "Bu çekim olmadı."}
          </h2>

          {isDraw && (
            <p className="text-xs text-[#8A8F9A] font-sans mt-0.5">
              {isEn ? "Even score." : "Eşit skor."}
            </p>
          )}

          {!isVictory && !isDraw && (
            <p className="text-xs text-[#8A8F9A] font-sans mt-0.5">
              {lossSubtitle}
            </p>
          )}

          <p className="text-xs text-[#8A8F9A] font-sans truncate mt-1 px-4">
            {displayTitle}
          </p>
        </div>

        {/* Centered MiniKadrajPreview */}
        <div className="flex justify-center my-2">
          <MiniKadrajPreview cells={cells} size="md" />
        </div>

        <CultPanel cells={cells} />

        {/* Clean Match Summary Card (2 sütun: SEN | RAKİP) */}
        <div className="w-full my-3 py-3 px-2 rounded-xl bg-[#0F1115] border border-white/5 grid grid-cols-2 divide-x divide-white/5 text-center">
          <div>
            <span className="text-[10px] font-sans font-bold text-[#8A8F9A] uppercase block">
              {isEn ? "YOU (X)" : "SEN (X)"}
            </span>
            <span className="text-base font-mono font-bold text-[#D9A441] mt-0.5 block">
              {playerAnswers.length} {isEn ? "Cells" : "Kare"}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-sans font-bold text-[#8A8F9A] uppercase block">
              {isEn ? "OPPONENT (O)" : "RAKİP (O)"}
            </span>
            <span className="text-base font-mono font-bold text-[#4FA3C7] mt-0.5 block">
              {opponentAnswers.length} {isEn ? "Cells" : "Kare"}
            </span>
          </div>
        </div>

        {decidedByFotoFinish && (() => {
          const b = fotoFinishBreakdown(cells);
          const sameOneDec = b.avgX !== b.avgO && b.avgX.toFixed(1) === b.avgO.toFixed(1);
          const decimals = sameOneDec ? 2 : 1;
          const fmt = (n: number) => n.toFixed(decimals).replace(".", isEn ? "." : ",");
          const exactTie = b.avgX === b.avgO;
          return (
            <p
              data-testid="foto-finish-reason"
              className="text-[11px] text-[#8A8F9A] text-center font-sans leading-snug -mt-1 mb-2"
            >
              {isEn
                ? `No line, Golden Reel unanswered · Avg/cell ${fmt(b.avgX)} ↔ ${fmt(b.avgO)}${exactTie ? " · 2nd-player tiebreak" : ""}`
                : `Hat çıkmadı · Ortalama ${fmt(b.avgX)} ↔ ${fmt(b.avgO)}${exactTie ? " · 2. hamle eşitlik kuralı" : ""}`}
            </p>
          );
        })()}

        {/* Actions */}
        {(() => {
          const shareReviewButtons = (
            <div className={onReviewKadraj ? "grid grid-cols-2 gap-2" : "w-full"}>
              <Button
                variant="secondary"
                data-testid="post-game-share-btn"
                onClick={handleShareDuel}
                className="w-full gap-1.5 text-xs px-2"
              >
                {copiedShare ? (
                  <>
                    <Check className="w-4 h-4 text-[#D9A441] shrink-0" />
                    <span className="text-[#D9A441] truncate">{dict.common.copied}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 text-[#D9A441] shrink-0" />
                    <span className="truncate">{isEn ? "Share" : "Paylaş"}</span>
                  </>
                )}
              </Button>

              {onReviewKadraj && (
                <Button
                  variant="secondary"
                  data-testid="post-game-review-kadraj-btn"
                  onClick={() => {
                    audio.playSelect();
                    onReviewKadraj();
                  }}
                  className="w-full gap-1.5 text-xs px-2 border border-[#D9A441]/40 text-[#D9A441] hover:bg-[#D9A441]/10"
                >
                  <Film className="w-4 h-4 text-[#D9A441] shrink-0" />
                  <span className="truncate">{dict.game.reviewKadraj}</span>
                </Button>
              )}
            </div>
          );

          return (
            <div className="flex flex-col gap-2 mt-1">
              {process.env.NEXT_PUBLIC_APP_TARGET === "web" && onlinePostMatchSlot ? (
                <>
                  {onlinePostMatchSlot}
                  {shareReviewButtons}
                </>
              ) : (
                <>
                  <Button
                    variant="primary"
                    data-testid="final-frame-play-again-btn"
                    onClick={() => {
                      audio.playSelect();
                      onPlayAgain();
                    }}
                    className="w-full"
                  >
                    <RotateCcw className="w-4 h-4 stroke-[2.5]" />
                    <span>{playAgainLabel || dict.game.playAgain}</span>
                  </Button>

                  {shareReviewButtons}

                  <Button
                    variant="secondary"
                    data-dialog-close="true"
                    onClick={() => {
                      audio.playSelect();
                      if (onBackToHome) onBackToHome();
                    }}
                    className="w-full"
                  >
                    <Home className="w-4 h-4 text-[#8A8F9A]" />
                    <span>{dict.game.backToHome}</span>
                  </Button>
                </>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default PostGameAnalysisModal;
