"use client";

import { getDailyEditionNumber } from "@/utils/dateUtils";
import React, { useState } from "react";
import { CellAnswer } from "@/core";
import { X, Share2, Copy, Check, CalendarDays, Film, Image as ImageIcon } from "lucide-react";
import { audio } from "@/utils/audio";
import { Button } from "@/components/ui/Button";
import { MiniKadrajPreview } from "@/components/ui/MiniKadrajPreview";
import { summarizeDailyShare } from "@/utils/dailyShare";
import { shareText, copyText, shareImageCard } from "@/utils/share";
import { renderDailyTicketCard, type DailyCardAspect } from "@/utils/dailyCardCanvas";
import { useTranslation } from "@/i18n";
import { SITE_URL, APP_STORE_SHARE_URL } from "@/config/brand";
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
  streak?: number;
  /** Web arşivi: gösterilen günün numarası; yoksa bugünün numarası. */
  edition?: number;
  /** Web arşivi: geçmiş günlere geçiş. */
  onOpenArchive?: () => void;
  /** Biten Günün Kadrajı sonrasında boş karelerin çözümlerini incele. */
  onReviewKadraj?: () => void;
}

export const DailyShareModal: React.FC<DailyShareModalProps> = ({
  isOpen,
  onClose,
  cells,
  winner,
  streak = 0,
  edition,
  onOpenArchive,
  onReviewKadraj,
}) => {
  const [copiedText, setCopiedText] = useState(false);
  const [cardAspect, setCardAspect] = useState<DailyCardAspect>("story");
  const [isRenderingCard, setIsRenderingCard] = useState(false);
  const { dict, locale } = useTranslation();
  const isEn = locale === "en";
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
    process.env.NEXT_PUBLIC_APP_TARGET === "web"
      ? edition
        ? `${publicOrigin()}/daily/${edition}`
        : publicOrigin()
      : APP_STORE_SHARE_URL;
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

  const handleSharePngCard = async () => {
    if (isRenderingCard) return;
    setIsRenderingCard(true);
    audio.playSelect();
    try {
      const rendered = await renderDailyTicketCard({
        aspect: cardAspect,
        edition: dayStr,
        headline: summary.headline,
        mine: summary.mine,
        streak,
        cells,
        shareUrl,
        locale: isEn ? "en" : "tr",
      });
      const outcome = await shareImageCard({
        base64: rendered.base64,
        blob: rendered.blob,
        filename: rendered.filename,
        title: fillN(card.shareTitle, dayStr),
        text: shareBody,
      });
      if (outcome === "copied") flashCopied();
    } finally {
      setIsRenderingCard(false);
    }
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

        {/* 35mm PNG Biçim Seçici (9:16 Story / 1:1 Kare) + Aksiyonlar */}
        <div className="flex flex-col gap-2 mt-1">
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#0F1115] border border-white/5">
            <span className="text-[11px] font-mono text-[#8A8F9A] flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#D9A441]" />
              {isEn ? "35mm Ticket PNG" : "35mm Bilet Kartı"}
            </span>
            <div className="inline-flex rounded-lg bg-[#181B22] border border-white/10 p-0.5">
              <button
                type="button"
                data-testid="daily-card-aspect-story"
                onClick={() => setCardAspect("story")}
                className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-md transition ${
                  cardAspect === "story" ? "bg-[#D9A441] text-[#0B0D12]" : "text-[#8A8F9A]"
                }`}
              >
                9:16 Story
              </button>
              <button
                type="button"
                data-testid="daily-card-aspect-square"
                onClick={() => setCardAspect("square")}
                className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded-md transition ${
                  cardAspect === "square" ? "bg-[#D9A441] text-[#0B0D12]" : "text-[#8A8F9A]"
                }`}
              >
                1:1 Kare
              </button>
            </div>
          </div>

          <Button
            variant="primary"
            data-testid="daily-share-png-btn"
            onClick={handleSharePngCard}
            disabled={isRenderingCard}
            className="w-full gap-2"
          >
            <Share2 className="w-4 h-4" />
            <span>
              {isRenderingCard
                ? (isEn ? "Rendering card..." : "Kart hazırlanıyor...")
                : (isEn ? "Share 35mm Ticket (PNG)" : "35mm Bileti Paylaş (PNG)")}
            </span>
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={handleNativeShare} className="w-full gap-1.5 text-xs px-2">
              <Share2 className="w-3.5 h-3.5 text-[#D9A441]" />
              <span>{isEn ? "Share Text" : "Metin"}</span>
            </Button>

            <Button variant="secondary" onClick={handleCopyScore} className="w-full gap-1.5 text-xs px-2">
              {copiedText ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#D9A441]" />
                  <span className="text-[#D9A441]">{card.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#8A8F9A]" />
                  <span>{card.copy}</span>
                </>
              )}
            </Button>
          </div>

          {onReviewKadraj && (
            <Button
              variant="secondary"
              data-testid="daily-review-kadraj-btn"
              onClick={() => {
                audio.playSelect();
                onReviewKadraj();
              }}
              className="w-full gap-1.5 text-xs border border-[#D9A441]/40 text-[#D9A441] hover:bg-[#D9A441]/10"
            >
              <Film className="w-4 h-4 text-[#D9A441]" />
              <span>{dict.game.reviewKadraj}</span>
            </Button>
          )}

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
