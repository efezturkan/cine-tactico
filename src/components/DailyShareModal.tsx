"use client";

import { getDailyEditionNumber } from "@/utils/dateUtils";
import React, { useState } from "react";
import { CellAnswer } from "@/core";
import { X, Share2, Copy, Check, CalendarDays } from "lucide-react";
import { audio } from "@/utils/audio";
import { Button } from "@/components/ui/Button";
import { MiniKadrajPreview } from "@/components/ui/MiniKadrajPreview";
import { summarizeDailyShare } from "@/utils/dailyShare";
import { shareText, copyText } from "@/utils/share";
import { useTranslation } from "@/i18n";
import { SITE_URL } from "@/config/brand";
import { CultPanel } from "@/web/components/CultPanel";
import { computeCultScore } from "@/web/cultScore";
import { cultCopy } from "@/web/webCopy";

// Uygulama içinde origin "capacitor://localhost" olur; paylaşılan bağlantı herkese açık adres olmalı.
const PUBLIC_URL = SITE_URL;
const publicOrigin = () =>
  typeof window !== "undefined" && /^https?:\/\//.test(window.location.origin) && !/localhost|127\.0\.0\.1/.test(window.location.origin)
    ? window.location.origin
    : PUBLIC_URL;

interface DailyShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  cells: (CellAnswer | null)[];
  winner?: "X" | "O" | "DRAW" | null;
  /** Web arşivi: gösterilen günün numarası; yoksa bugünün numarası. */
  edition?: number;
  /** Web arşivi: geçmiş günlere geçiş. */
  onOpenArchive?: () => void;
}

export const DailyShareModal: React.FC<DailyShareModalProps> = ({
  isOpen,
  onClose,
  cells,
  winner,
  edition,
  onOpenArchive,
}) => {
  const [copiedText, setCopiedText] = useState(false);
  const { dict, locale } = useTranslation();
  const card = dict.dailyCard;
  const fillN = (s: string, n: string) => s.replace("{n}", n);

  if (!isOpen) return null;

  const summary = summarizeDailyShare(cells, winner, card);
  const dayStr = edition ? String(edition).padStart(2, "0") : getDailyEditionNumber();
  // Web: Cult Skoru satırı eklenir (film adı yok, spoiler yok). iOS hedefinde dal ayıklanır.
  let cultLine = "";
  if ((process.env.NEXT_PUBLIC_APP_TARGET === "web")) {
    const cult = computeCultScore(cells);
    const copy = cultCopy(locale === "en" ? "en" : "tr");
    if (cult.owned > 0) cultLine = `${copy.shareLine(cult.score, copy.band(cult.band))}\n`;
  }
  const shareUrl =
    process.env.NEXT_PUBLIC_APP_TARGET === "web" && edition
      ? `${publicOrigin()}/daily/${edition}`
      : publicOrigin();
  const shareBody = `${fillN(card.shareHeader, dayStr)}\n\n${summary.emojiGrid}\n${summary.resultLine}\n${cultLine}${shareUrl}`;

  const flashCopied = () => {
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const handleCopyScore = async () => {
    audio.playSelect();
    if (await copyText(shareBody)) flashCopied();
  };

  const handleNativeShare = async () => {
    audio.playSelect();
    const outcome = await shareText(fillN(card.shareTitle, dayStr), shareBody);
    if (outcome === "copied") flashCopied();
  };

  return (
    <div role="dialog" aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 select-none animate-in fade-in duration-150"
    >
      <div className="w-full max-w-sm bg-[#14171D] border border-white/10 rounded-2xl p-5 shadow-2xl flex flex-col relative overflow-hidden">
        {/* Kapat Butonu */}
        <Button
          variant="icon"
          onClick={onClose}
          className="absolute top-3.5 right-3.5"
          title={card.close}
        >
          <X className="w-4 h-4" />
        </Button>

        {/* Kart Başlığı */}
        <div className="text-center pb-3 border-b border-white/10">
          <span className="text-[10px] font-mono font-bold tracking-[0.25em] text-[#D9A441] uppercase block mb-1">
            {fillN(card.caption, dayStr)}
          </span>
          <h2 className="font-serif text-2xl font-bold text-[#E8E6E1]">
            {summary.headline}
          </h2>
          <p className="text-xs text-[#8A8F9A] font-sans mt-0.5">
            {summary.subline}
          </p>
        </div>

        {/* 3x3 Mini Kadraj */}
        <div className="my-4 flex flex-col items-center justify-center">
          <MiniKadrajPreview cells={cells} size="md" />
        </div>

        {(process.env.NEXT_PUBLIC_APP_TARGET === "web") && <CultPanel cells={cells} />}

        {/* Aksiyonlar */}
        <div className="flex flex-col gap-2 mt-1">
          <Button variant="primary" onClick={handleNativeShare} className="w-full gap-2">
            <Share2 className="w-4 h-4" />
            <span>{card.share}</span>
          </Button>

          <Button variant="secondary" onClick={handleCopyScore} className="w-full gap-2">
            {copiedText ? (
              <>
                <Check className="w-4 h-4 text-[#D9A441]" />
                <span className="text-[#D9A441]">{card.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#8A8F9A]" />
                <span>{card.copy}</span>
              </>
            )}
          </Button>

          {(process.env.NEXT_PUBLIC_APP_TARGET === "web") && onOpenArchive && (
            <button
              type="button"
              data-testid="daily-share-archive-btn"
              onClick={() => {
                audio.playSelect();
                onOpenArchive();
              }}
              className="mt-1 min-h-[44px] w-full rounded-xl text-xs font-semibold text-[#A5A8B0] hover:text-[#D9A441] hover:bg-white/[0.04] inline-flex items-center justify-center gap-1.5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              <CalendarDays className="w-3.5 h-3.5 text-[#D9A441]" />
              <span>{locale === "en" ? "Past reels (Archive)" : "Geçmiş kadrajlar (Arşiv)"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DailyShareModal;
