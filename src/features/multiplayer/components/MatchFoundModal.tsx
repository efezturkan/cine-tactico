"use client";

import React, { useEffect, useRef, useState } from "react";
import { audio } from "@/utils/audio";
import { Swords, Film } from "lucide-react";
import { UserProfile, AVATAR_OPTIONS, calculateRank } from "@/types/profile";
import { useTranslation } from "@/i18n";
import { AvatarIcon } from "@/components/ui/AvatarIcon";
import { BotOpponentProfile } from "@/data/boards";
import { BotRecord } from "@/utils/botRecord";

interface MatchFoundModalProps {
  isOpen: boolean;
  userProfile: UserProfile;
  opponentName?: string;
  opponentAvatarId?: string;
  opponentLevel?: number;
  opponent?: BotOpponentProfile;
  record?: BotRecord;
  boardTitle?: string;
  onCountdownComplete: () => void;
}

export const MatchFoundModal: React.FC<MatchFoundModalProps> = ({
  isOpen,
  userProfile,
  opponentName = "KasetKültü",
  opponentAvatarId = "avatar_noir",
  opponentLevel = 7,
  boardTitle = "Auteur Savaşları",
  opponent,
  record,
  onCountdownComplete,
}) => {
  const { dict, locale, tBoardTitle, tBotName } = useTranslation();
  const isEn = locale === "en";

  const [, setCountdown] = useState<number>(3);
  const finishedRef = useRef(false);
  const finish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onCountdownComplete();
  };

  const userAvatar =
    AVATAR_OPTIONS.find((a) => a.id === userProfile.avatarId) || AVATAR_OPTIONS[0];
  const opponentAvatar =
    AVATAR_OPTIONS.find((a) => a.id === opponentAvatarId) || AVATAR_OPTIONS[2];

  useEffect(() => {
    if (!isOpen) {
      setCountdown(3);
      finishedRef.current = false;
      return;
    }

    audio.playPowerup();

    // Rakip tanıtımı kısa tutulur; 3-2-1 sayımını ardından gelen Klaket yapar (iki ayrı geri sayım yok).
    // Yan etkiler (ses, onCountdownComplete) state güncelleyicisinin dışında kalır.
    const timer = setTimeout(() => {
      setCountdown(0);
      audio.playCombo(3);
      finish();
    }, 1500);

    const onKey = (e: KeyboardEvent) => {
      if (process.env.NEXT_PUBLIC_APP_TARGET !== "web") return;
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        e.preventDefault();
        finish();
      }
    };
    if (process.env.NEXT_PUBLIC_APP_TARGET === "web") {
      window.addEventListener("keydown", onKey);
    }

    return () => {
      clearTimeout(timer);
      if (process.env.NEXT_PUBLIC_APP_TARGET === "web") {
        window.removeEventListener("keydown", onKey);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, onCountdownComplete]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      // Yalnızca web: dokununca rakip tanıtımı atlanır (iOS 1.0.0'da kapalı)
      onClick={process.env.NEXT_PUBLIC_APP_TARGET === "web" ? finish : undefined}
      data-testid={process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "match-found" : undefined}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 animate-in fade-in duration-200 select-none${process.env.NEXT_PUBLIC_APP_TARGET === "web" ? " cursor-pointer" : ""}`}
    >
      <div
        className="w-full max-w-sm rounded-2xl p-6 flex flex-col items-center relative text-[#F1EEE7] overflow-hidden"
        style={{
          background: "#14171D",
          border: "1px solid rgba(217, 164, 65, 0.4)",
        }}
      >
        {/* Viewfinder Corner Brackets */}
        <div className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-[#D9A441]/70 pointer-events-none" />
        <div className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-[#D9A441]/70 pointer-events-none" />
        <div className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-[#D9A441]/70 pointer-events-none" />
        <div className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-[#D9A441]/70 pointer-events-none" />

        {/* 1. BAŞLIK */}
        <div className="flex items-center gap-2 mb-1.5">
          <Swords className="w-4 h-4 text-[#D9A441]" />
          <h2 className="text-xl font-bold font-serif text-[#F1EEE7] tracking-wide">
            {isEn ? "Session Starting" : "Seans Başlıyor"}
          </h2>
        </div>
        <p className="text-[11px] font-medium text-[#A5A8B0] mb-5 flex items-center gap-1.5 bg-[#181B22] px-3 py-1 rounded-md border border-white/10 max-w-full truncate">
          <Film className="w-3.5 h-3.5 text-[#D9A441] shrink-0" />
          <span className="truncate">{tBoardTitle(boardTitle)}</span>
        </p>

        {/* 2. OYUNCULAR KARŞILAŞMASI (User X vs Opponent O) */}
        <div className="flex items-start justify-between w-full px-2 mb-6">
          {/* Sol: Sen (Player X) */}
          <div className="flex flex-col items-center flex-1">
            <div className="relative">
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden flex items-center justify-center border border-[#D9A441]"
                style={{ backgroundColor: userAvatar.iconBg }}
              >
                <AvatarIcon id={userAvatar.id} className="w-full h-full rounded-2xl" />
              </div>
              <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-lg bg-[#D9A441] text-[#0F1115] font-sans font-bold text-xs flex items-center justify-center border border-[#0F1115]">
                X
              </span>
            </div>
            <span className="text-xs font-bold text-[#D9A441] mt-2.5 truncate max-w-[100px]">
              {userProfile.username}
            </span>
            <span className="text-[11px] font-medium text-[#A5A8B0] mt-0.5 font-mono">
              {isEn ? `Level ${calculateRank(userProfile.wins).level}` : `Seviye ${calculateRank(userProfile.wins).level}`}
            </span>
          </div>

          {/* Orta: VS */}
          <div className="flex flex-col items-center px-2 pt-[26px]">
            <div className="w-9 h-9 rounded-lg bg-[#181B22] border border-white/10 flex items-center justify-center">
              <span className="text-xs font-bold text-[#A5A8B0] font-mono tracking-widest">
                VS
              </span>
            </div>
          </div>

          {/* Sağ: Rakip (Player O) */}
          <div className="flex flex-col items-center flex-1">
            <div className="relative">
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden flex items-center justify-center border border-white/20"
                style={{ backgroundColor: opponentAvatar.iconBg }}
              >
                <AvatarIcon id={opponentAvatarId} className="w-full h-full rounded-2xl" />
              </div>
              <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-lg bg-[#4FA3C7] text-[#0F1115] font-sans font-bold text-xs flex items-center justify-center border border-[#0F1115]">
                O
              </span>
            </div>
            <span className="text-xs font-bold text-[#F1EEE7] mt-2.5 truncate max-w-[100px]">
              {tBotName(opponentName)}
            </span>
            <span className="text-[11px] font-bold text-[#4FA3C7] mt-0.5 font-mono">
              {isEn ? "Cinephile Bot" : "Sinefil Botu"}
            </span>
            <span className="text-[11px] font-medium text-[#A5A8B0] font-mono">
              {opponent ? `${dict.opponent.rating} ${opponent.rating}` : isEn ? `Level ${opponentLevel}` : `Seviye ${opponentLevel}`}
            </span>
            {record && record.w + record.l + record.d > 0 && (
              <span className="text-[11px] font-medium text-[#8A8F9A] font-mono">
                {dict.opponent.record} {record.w}{dict.opponent.wins} {record.l}{dict.opponent.losses}
              </span>
            )}
          </div>
        </div>
        {opponent && (
          <p className="text-[11px] italic text-[#A5A8B0] text-center mb-3 px-2 leading-snug">
            “{isEn ? opponent.quote.en : opponent.quote.tr}”
          </p>
        )}

        {/* 3. GERİ SAYIM ÇEMBERİ (3... 2... 1...) */}
        <div className="relative w-16 h-16 rounded-full border-2 border-[#D9A441]/30 bg-[#181B22] flex items-center justify-center mb-2">
          <div className="absolute inset-0 rounded-full border-2 border-t-[#D9A441] border-r-[#D9A441] border-b-transparent border-l-transparent animate-spin" />
          <Film className="w-5 h-5 text-[#D9A441]" aria-hidden="true" />
        </div>

        <p className="text-[10px] font-medium text-[#A5A8B0] uppercase tracking-[0.2em] mt-1 font-mono">
          {isEn ? "35MM Curtain Opening..." : "35MM Perde Açılıyor..."}
        </p>
        {process.env.NEXT_PUBLIC_APP_TARGET === "web" && (
          <p className="text-[10px] text-[#8A8F9A] mt-2 font-mono">
            {isEn ? "Click or press Enter to skip" : "Atlamak için dokun ya da Enter"}
          </p>
        )}
      </div>
    </div>
  );
};
