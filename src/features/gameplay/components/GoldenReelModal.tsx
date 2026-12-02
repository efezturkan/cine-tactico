"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { PlayerSymbol, Movie } from "@/core";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import { rankMoviesForQuery, formatMovieDisplayTitle } from "@/content/search/movieTitle";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { useTranslation } from "@/i18n";
import { FLAGS } from "@/config/flags";
import { Sparkles, Film, Clock, X, AlertTriangle } from "lucide-react";

interface GoldenReelModalProps {
  isOpen: boolean;
  question: string;
  scoreRarityX: number;
  scoreRarityO: number;
  currentTurn: PlayerSymbol;
  usedMovieIds?: string[];
  onSubmitAnswer: (movie: Movie, playerSymbol: PlayerSymbol) => { success: boolean; message?: string };
  onTimeout: () => void;
}

const EMPTY_USED_IDS: string[] = [];

export const GoldenReelModal: React.FC<GoldenReelModalProps> = ({
  isOpen,
  question,
  scoreRarityX,
  scoreRarityO,
  currentTurn,
  usedMovieIds = EMPTY_USED_IDS,
  onSubmitAnswer,
  onTimeout,
}) => {
  const { locale, tCriterion } = useTranslation();
  const isEn = locale === "en";
  const [seconds, setSeconds] = useState<number>(12);
  const [query, setQuery] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPhotoFinish, setIsPhotoFinish] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const photoFinishTimerRef = useRef<NodeJS.Timeout | null>(null);
  const focusTimerRef = useRef<NodeJS.Timeout | null>(null);
  const submittedRef = useRef<boolean>(false);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;
  const [vpHeight, setVpHeight] = useState<number | null>(null);

  // iOS klavyesi açıldığında modalın üstte kalmasını sağla
  useEffect(() => {
    if (!isOpen || typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const sync = () => setVpHeight(vv.height);
    sync();
    vv.addEventListener("resize", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      setVpHeight(null);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    submittedRef.current = false;
    setSeconds(12);
    setQuery("");
    setErrorMessage(null);
    setIsPhotoFinish(false);
    audio.playPowerup();

    focusTimerRef.current = setTimeout(() => {
      inputRef.current?.focus();
    }, 100);

    timerRef.current = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      setSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (photoFinishTimerRef.current) {
        clearTimeout(photoFinishTimerRef.current);
        photoFinishTimerRef.current = null;
      }
      if (focusTimerRef.current) {
        clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (seconds > 0 && seconds <= 5) {
      audio.playTick(500 + (6 - seconds) * 100);
      haptic.light();
    } else if (seconds === 0) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsPhotoFinish(true);
      audio.playError();
      haptic.error();
      photoFinishTimerRef.current = setTimeout(() => {
        onTimeoutRef.current();
      }, 1800);
    }
  }, [isOpen, seconds]);

  const filteredMovies = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    // Oyunun film havuzu: diziler önerilmez (arama kutusuyla aynı kural)
    return rankMoviesForQuery(MOVIES_DATABASE.filter((m) => m.mediaType !== "SERIES"), q).slice(0, 5);
  }, [query]);

  const handleSelectMovie = (movie: Movie) => {
    if (submittedRef.current || isPhotoFinish) return;
    if (usedMovieIds.includes(movie.id)) return;
    submittedRef.current = true;
    const res = onSubmitAnswer(movie, currentTurn);
    if (!res.success) {
      submittedRef.current = false;
      setErrorMessage(res.message || (isEn ? "Wrong film!" : "Hatalı film!"));
      audio.playError();
      haptic.error();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-center p-4 bg-night/95 select-none"
      style={{ height: vpHeight ? `${vpHeight}px` : "100dvh" }}
    >
      <div className="relative w-full max-w-md animate-card-in bg-panel border-2 border-gold rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col items-center text-center max-h-full overflow-y-auto overflow-x-hidden text-ink">
        {/* Dönen Altın Makara Simgesi */}
        <div className="relative my-3 flex items-center justify-center">
          <div
            className="w-20 h-20 rounded-full border-[3px] border-gold bg-night flex items-center justify-center animate-spin"
            style={{ animationDuration: "5s" }}
          >
            <div className="w-9 h-9 rounded-full bg-gold flex items-center justify-center">
              <Film className="w-5 h-5 text-night" />
            </div>
          </div>
          <Sparkles className="w-5 h-5 text-gold absolute -top-1 -right-1 animate-pulse" />
        </div>

        {/* Başlık & Kural */}
        <div className="text-xs font-semibold uppercase tracking-widest text-gold">
          {isEn ? "GOLDEN REEL · OVERTIME" : "ALTIN MAKARA · UZATMA"}
        </div>
        <h2 className="mt-1 font-display text-4xl font-extrabold italic uppercase tracking-wide text-ink">
          {isEn ? "FINAL CALL" : "SON KARAR"}
        </h2>
        <p className="text-xs text-muted mt-1 max-w-xs">
          {isEn
            ? "Nine frames filled, no line. First correct film wins."
            : "9 kare doldu, 3'lü hat çıkmadı! İlk doğru filmi yazan anında kazanır."}
        </p>

        {/* 12 Saniye Geri Sayımı */}
        <div className="my-3 flex items-center gap-2 px-4 py-1.5 rounded-full bg-night border border-gold/40">
          <Clock className={`w-4 h-4 ${seconds <= 4 ? "text-missed animate-ping" : "text-gold"}`} />
          <span className={`text-xl font-bold font-mono ${seconds <= 4 ? "text-missed" : "text-gold"}`}>
            00:{seconds < 10 ? `0${seconds}` : seconds}
          </span>
        </div>

        {/* Soru Görevi */}
        <div className="w-full p-3.5 rounded-xl bg-night border border-white/10 text-left my-2">
          <div className="text-[11px] font-bold text-gold uppercase tracking-wider">
            {isEn ? "Golden criterion:" : "Altın Kriter:"}
          </div>
          <div className="text-sm font-bold text-ink mt-0.5">
            {tCriterion(question)}
          </div>
        </div>

        {/* İstatistik Çubuğu */}
        {FLAGS.SHOW_POINTS_SYSTEM && (
        <div className="w-full grid grid-cols-2 gap-2 my-2 p-2.5 rounded-xl bg-night border border-white/10 text-xs">
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-bold text-gold">{isEn ? "YOU (X)" : "SEN (X)"}</span>
            <span className="text-base font-extrabold text-ink font-display">{scoreRarityX} {isEn ? "pts" : "Puan"}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-bold text-team-blue">{isEn ? "OPPONENT (O)" : "RAKİP (O)"}</span>
            <span className="text-base font-extrabold text-ink font-display">{scoreRarityO} {isEn ? "pts" : "Puan"}</span>
          </div>
        </div>
        )}

        {errorMessage && (
          <div className="text-missed text-xs font-bold my-1 flex items-center justify-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isPhotoFinish ? (
          <div className="my-3 p-3 rounded-xl bg-gold/15 border border-gold text-gold text-xs font-bold flex items-center justify-center gap-2">
            <Clock className="w-4 h-4 animate-spin text-gold" />
            <span>{isEn ? "Time is up. Calculating the result..." : "Süre Doldu! Karar hesaplanıyor..."}</span>
          </div>
        ) : (
          <div className="w-full mt-2">
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isEn ? "Type a film title..." : "Hemen bir film adı yaz..."}
                className="w-full bg-night border border-white/15 focus:border-gold rounded-xl px-4 py-3 text-sm text-ink placeholder-muted/50 font-semibold outline-none"
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {filteredMovies.length > 0 && (
              <div className="mt-2 space-y-1 max-h-36 overflow-y-auto custom-scrollbar">
                {filteredMovies.map((movie) => {
                  const displayTitle = formatMovieDisplayTitle(movie, locale);
                  const isUsed = usedMovieIds.includes(movie.id);
                  return (
                    <button
                      key={movie.id}
                      type="button"
                      disabled={isUsed}
                      onClick={() => handleSelectMovie(movie)}
                      className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition ${
                        isUsed
                          ? "bg-night/60 border-white/5 opacity-45 cursor-not-allowed"
                          : "bg-control hover:bg-control-hover border-white/10 hover:border-gold"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-bold text-xs text-ink truncate">{displayTitle}</div>
                      </div>
                      <span
                        className={`font-mono text-[11px] font-bold uppercase shrink-0 ${
                          isUsed ? "text-muted" : "text-gold"
                        }`}
                      >
                        {isUsed ? (isEn ? "USED" : "KULLANILDI") : isEn ? "SUBMIT" : "GÖNDER"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
