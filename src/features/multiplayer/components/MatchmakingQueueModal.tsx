"use client";

import React, { useState, useEffect, useRef } from "react";
import { Film, X, Bot, RefreshCw, Clapperboard, Users, Compass, Trophy, Tv, Zap } from "lucide-react";
import { audio } from "@/utils/audio";
import { ContentPoolType } from "@/core";
import { UserProfile, calculateRank } from "@/types/profile";
import { AvatarIcon } from "@/components/ui/AvatarIcon";
import { useTranslation } from "@/i18n";

interface MatchmakingQueueModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onMatchFound: () => void;
  onPlayWithAiImmediately: () => void;
  userProfile: UserProfile;
  selectedMode: "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL";
  contentPool: ContentPoolType;
  difficulty: "EASY" | "NORMAL" | "HARD";
}

export const MatchmakingQueueModal: React.FC<MatchmakingQueueModalProps> = ({
  isOpen,
  onCancel,
  onMatchFound,
  onPlayWithAiImmediately,
  userProfile,
  selectedMode,
  contentPool,
  difficulty,
}) => {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  const [secondsElapsed, setSecondsElapsed] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>(
    isEn ? "The hall is dim, preparing session..." : "Salon loş, seans hazırlanıyor..."
  );
  const [showAiFallback, setShowAiFallback] = useState<boolean>(false);
  const matchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSecondsElapsed(0);
      setShowAiFallback(false);
      setStatusText(
        isEn ? "The hall is dim, preparing session..." : "Salon loş, seans hazırlanıyor..."
      );
      if (matchTimeoutRef.current) {
        clearTimeout(matchTimeoutRef.current);
        matchTimeoutRef.current = null;
      }
      return;
    }

    audio.playSelect();

    const timer = setInterval(() => {
      setSecondsElapsed((prev) => {
        const next = prev + 1;

        // Çevrimdışı oyunda gerçek bir eşleşme beklenmez: seans ilk saniyede hazırdır.
        if (next === 1) {
          setStatusText(isEn ? "Session ready." : "Seans hazır.");
          matchTimeoutRef.current = setTimeout(() => {
            onMatchFound();
          }, 400);
        } else if (next >= 4) {
          setShowAiFallback(true);
        }

        return next;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
      if (matchTimeoutRef.current) {
        clearTimeout(matchTimeoutRef.current);
        matchTimeoutRef.current = null;
      }
    };
  }, [isOpen, onMatchFound, isEn]);

  if (!isOpen) return null;

  // Yapısal simgeler emoji değil vektör (lucide); zorluk rengi yalnızca renge bağlı kalmasın diye metinle birlikte
  const modeLabel =
    selectedMode === "CLASSIC"
      ? isEn ? "Classic Duel" : "Klasik Düello"
      : selectedMode === "REVERSE_CAST"
      ? isEn ? "Reverse Frame" : "Ters Kadraj"
      : selectedMode === "CINE_CONCEPT"
      ? isEn ? "Cinephile Concept" : "Sinefil Konsept"
      : isEn ? "Cinephile" : "Sinefil";
  const ModeIcon =
    selectedMode === "CLASSIC" ? Clapperboard : selectedMode === "REVERSE_CAST" ? Users : selectedMode === "CINE_CONCEPT" ? Compass : Trophy;
  const poolLabel =
    contentPool === "FILM"
      ? isEn ? "Movie" : "Film"
      : contentPool === "SERIES"
      ? isEn ? "Series" : "Dizi"
      : isEn ? "Hybrid" : "Karma";
  const PoolIcon = contentPool === "FILM" ? Film : contentPool === "SERIES" ? Tv : Zap;
  const diffLabel =
    difficulty === "HARD" ? (isEn ? "Hard" : "Zor") : difficulty === "NORMAL" ? "Normal" : isEn ? "Easy" : "Kolay";
  const diffDot = difficulty === "HARD" ? "bg-danger" : difficulty === "NORMAL" ? "bg-xo-x" : "bg-valid";

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 animate-in fade-in select-none">
      <div
        className="w-full max-w-sm rounded-2xl p-6 flex flex-col items-center relative text-fg overflow-hidden"
        style={{
          background: "rgb(var(--c-board))",
          border: "1px solid rgb(var(--c-xo-x)/0.35)",
        }}
      >
        {/* Viewfinder Corner Brackets */}
        <div className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-xo-x/60 pointer-events-none" />
        <div className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-xo-x/60 pointer-events-none" />
        <div className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-xo-x/60 pointer-events-none" />
        <div className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-xo-x/60 pointer-events-none" />

        {/* Üst Kapatma Butonu */}
        <button
          onClick={() => {
            audio.playSelect();
            onCancel();
          }}
          aria-label={isEn ? "Cancel" : "İptal"}
          className="absolute top-2 right-2 w-11 h-11 flex items-center justify-center rounded-lg bg-cell border border-white/10 text-muted hover:text-fg transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Başlık ve Durum */}
        <h2 className="text-xl font-bold font-serif text-fg tracking-wide mb-1 mt-1">
          {isEn ? "Preparing Session..." : "Seans Hazırlanıyor..."}
        </h2>

        {/* Seçilen Ayarlar Etiketleri */}
        <div className="flex items-center gap-1.5 my-2.5 flex-wrap justify-center">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md bg-cell border border-xo-x/40 text-xo-x">
            <ModeIcon className="w-3 h-3" aria-hidden="true" />
            {modeLabel}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md bg-cell border border-xo-o/40 text-xo-o">
            <PoolIcon className="w-3 h-3" aria-hidden="true" />
            {poolLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-md bg-cell border border-white/20 text-muted">
            <span className={`w-2 h-2 rounded-full ${diffDot}`} aria-hidden="true" />
            {diffLabel}
          </span>
        </div>

        {/* 35mm Dönen Film Makarası Animasyonu (Spinning Film Reel) */}
        <div className="relative my-4 w-40 h-40 flex items-center justify-center shrink-0">
          {/* Dış Perde Halka */}
          <div
            className="absolute w-36 h-36 rounded-full border border-dashed border-xo-x/30 animate-spin"
            style={{ animationDuration: "14s" }}
          />
          <div
            className="absolute w-40 h-40 rounded-full border border-white/10 animate-spin"
            style={{ animationDuration: "20s", animationDirection: "reverse" }}
          />

          {/* Dönen Film Makarası */}
          <div
            className="w-28 h-28 rounded-full flex items-center justify-center relative animate-spin"
            style={{
              animationDuration: "5s",
              background: "radial-gradient(circle, rgb(var(--c-elevated)) 0%, rgb(var(--c-canvas)) 80%)",
              border: "2px solid rgb(var(--c-xo-x))",
            }}
          >
            {/* Film Perforasyon Delikleri */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <div
                key={deg}
                className="absolute w-3.5 h-3.5 rounded-full bg-canvas border border-xo-x/50"
                style={{
                  transform: `rotate(${deg}deg) translate(36px)`,
                }}
              />
            ))}
            {/* Makara Göbeği */}
            <div className="w-11 h-11 rounded-full bg-xo-x flex items-center justify-center border border-white/20">
              <Film className="w-5 h-5 text-canvas" />
            </div>
          </div>
        </div>

        {/* Oyuncu Künyesi */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cell border border-white/10 mb-2">
          <AvatarIcon id={userProfile.avatarId} className="w-4 h-4 text-xo-x" />
          <span className="text-[11px] font-bold text-fg">{userProfile.username}</span>
          <span className="text-[11px] font-mono text-xo-x font-bold">Lv.{calculateRank(userProfile.wins).level}</span>
        </div>

        {/* Zaman Sayacı (00:07) */}
        <div className="text-2xl font-bold font-mono text-xo-x tracking-widest my-1">
          00:{secondsElapsed < 10 ? `0${secondsElapsed}` : secondsElapsed}
        </div>

        {/* Alt Dinamik Durum Metni */}
        <p className="text-xs text-muted text-center font-medium px-4 mb-4 min-h-[32px] flex items-center justify-center">
          {statusText}
        </p>

        {/* AI Fallback Seçeneği */}
        {showAiFallback ? (
          <div className="w-full flex flex-col gap-2 mt-1 pt-3 border-t border-white/10 animate-in fade-in">
            <button
              onClick={() => {
                audio.playSelect();
                onPlayWithAiImmediately();
              }}
              className="w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 tactile-btn-amber"
            >
              <Bot className="w-4 h-4" />
              <span>{isEn ? "Start with AI" : "Yapay Zeka ile Başla"}</span>
            </button>
            <button
              onClick={() => {
                setSecondsElapsed(0);
                setShowAiFallback(false);
                setStatusText(
                  isEn ? "Scanning wider global pool..." : "Daha geniş küresel havuzda taranıyor..."
                );
              }}
              className="w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 tactile-btn-surface text-fg"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isEn ? "Continue Searching" : "Aramaya Devam Et"}</span>
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              audio.playSelect();
              onPlayWithAiImmediately();
            }}
            className="w-full py-2.5 px-3 rounded-xl tactile-btn-surface text-[11px] font-bold text-xo-x hover:text-fg flex items-center justify-center gap-1.5 mb-2"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>{isEn ? "Don't want to wait? Start now" : "Beklemek istemiyor musun? Hemen başla"}</span>
          </button>
        )}

        {/* İptal Butonu */}
        <button
          onClick={() => {
            audio.playSelect();
            onCancel();
          }}
          className="mt-1 text-xs font-semibold text-muted hover:text-fg uppercase tracking-wider h-11 px-4 rounded-lg transition-colors flex items-center justify-center min-h-[44px]"
        >
          {isEn ? "Cancel (Return to Box Office)" : "Vazgeç (Gişe'ye Dön)"}
        </button>
      </div>
    </div>
  );
};
