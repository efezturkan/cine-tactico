"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { PlayerSymbol, Movie } from "@/core";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import { rankMoviesForQuery, formatMovieDisplayTitle } from "@/content/search/movieTitle";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { useTranslation } from "@/i18n";
import { Sparkles, Film, Clock, X, AlertTriangle } from "lucide-react";

interface GoldenReelResult {
  success: boolean;
  message?: string;
}

interface GoldenReelModalProps {
  isOpen: boolean;
  question: string;
  currentTurn: PlayerSymbol;
  usedMovieIds?: string[];
  secondsOverride?: number;
  onSubmitAnswer: (movie: Movie, playerSymbol: PlayerSymbol) => GoldenReelResult | Promise<GoldenReelResult>;
  onTimeout: () => void;
}

const EMPTY_USED_IDS: string[] = [];

export const GoldenReelModal: React.FC<GoldenReelModalProps> = ({
  isOpen,
  question,
  currentTurn,
  usedMovieIds = EMPTY_USED_IDS,
  secondsOverride,
  onSubmitAnswer,
  onTimeout,
}) => {
  const { dict, locale, tCriterion } = useTranslation();
  const isEn = locale === "en";
  const [seconds, setSeconds] = useState<number>(12);
  const [query, setQuery] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPhotoFinish, setIsPhotoFinish] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const photoFinishTimerRef = useRef<NodeJS.Timeout | null>(null);
  const focusTimerRef = useRef<NodeJS.Timeout | null>(null);
  const submittedRef = useRef<boolean>(false);
  const lastTickSecRef = useRef<number | null>(null);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;
  const [vpStyle, setVpStyle] = useState<{ height?: number; top?: number }>({});
  const [isDocHidden, setIsDocHidden] = useState<boolean>(false);

  // P-1: Arka planda Altın Makara sayacı ve photo-finish zaman aşımı duraklatılır
  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;
    const syncVis = () => setIsDocHidden(document.hidden);
    syncVis();
    document.addEventListener("visibilitychange", syncVis);
    return () => {
      document.removeEventListener("visibilitychange", syncVis);
      setIsDocHidden(false);
    };
  }, [isOpen]);

  // iOS klavyesi açıldığında modalın üstte kalmasını sağla
  useEffect(() => {
    if (!isOpen || typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const sync = () => setVpStyle({ height: vv.height, top: vv.offsetTop });
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
      setVpStyle({});
    };
  }, [isOpen]);

  const hasExternalClock = secondsOverride !== undefined;

  useEffect(() => {
    if (!isOpen) return;
    submittedRef.current = false;
    lastTickSecRef.current = null;
    setSeconds(12);
    setQuery("");
    setErrorMessage(null);
    setIsPhotoFinish(false);
    setIsSubmitting(false);
    audio.playGoldenReelEntry();
    haptic.kesin();

    focusTimerRef.current = setTimeout(() => {
      inputRef.current?.focus();
    }, 100);

    if (!hasExternalClock) {
      timerRef.current = setInterval(() => {
        if (typeof document !== "undefined" && document.hidden) return;
        setSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }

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
  }, [isOpen, hasExternalClock]);

  const effectiveSeconds = secondsOverride !== undefined ? secondsOverride : seconds;

  useEffect(() => {
    if (!isOpen || isDocHidden) return;
    if (effectiveSeconds > 0 && effectiveSeconds <= 5 && effectiveSeconds !== lastTickSecRef.current) {
      lastTickSecRef.current = effectiveSeconds;
      audio.playTick(500 + (6 - effectiveSeconds) * 100);
      haptic.light();
    } else if (effectiveSeconds === 0 && !isPhotoFinish) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsPhotoFinish(true);
      audio.playError();
      haptic.error();
    }
  }, [isOpen, isDocHidden, effectiveSeconds, isPhotoFinish]);

  useEffect(() => {
    if (!isOpen || !isPhotoFinish || isDocHidden) return;
    photoFinishTimerRef.current = setTimeout(
      () => {
        if (typeof document !== "undefined" && document.hidden) return;
        onTimeoutRef.current();
      },
      secondsOverride !== undefined ? 400 : 1800
    );
    return () => {
      if (photoFinishTimerRef.current) {
        clearTimeout(photoFinishTimerRef.current);
        photoFinishTimerRef.current = null;
      }
    };
  }, [isOpen, isPhotoFinish, isDocHidden, secondsOverride]);

  const filteredMovies = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    // Oyunun film havuzu: diziler önerilmez (arama kutusuyla aynı kural)
    return rankMoviesForQuery(MOVIES_DATABASE.filter((m) => m.mediaType !== "SERIES"), q).slice(0, 5);
  }, [query]);

  // Yalnızca aynı görünen adı taşıyan yapımlarda yılı göster (ör. King Kong 1933 / 2005)
  const ambiguousTitles = useMemo(() => {
    const counts = new Map<string, number>();
    filteredMovies.forEach((movie) => {
      const t = formatMovieDisplayTitle(movie, locale);
      counts.set(t, (counts.get(t) ?? 0) + 1);
    });
    return new Set(Array.from(counts).filter(([, n]) => n > 1).map(([t]) => t));
  }, [filteredMovies, locale]);

  const handleSelectMovie = async (movie: Movie) => {
    if (submittedRef.current || isPhotoFinish) return;
    if (usedMovieIds.includes(movie.id)) return;
    submittedRef.current = true;
    setIsSubmitting(true);
    try {
      const res = await onSubmitAnswer(movie, currentTurn);
      if (!res.success) {
        submittedRef.current = false;
        setErrorMessage(res.message || (isEn ? "Wrong film!" : "Hatalı film!"));
        audio.playError();
        haptic.error();
      }
    } catch {
      submittedRef.current = false;
      setErrorMessage(isEn ? "Connection error. Try again." : "Bağlantı hatası, tekrar dene.");
      audio.playError();
      haptic.error();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-x-0 z-50 flex items-center justify-center p-4 bg-night/95 select-none"
      style={{
        top: vpStyle.top !== undefined ? `${vpStyle.top}px` : 0,
        height: vpStyle.height !== undefined ? `${vpStyle.height}px` : "100dvh",
      }}
    >
      <div className="relative w-full max-w-md animate-card-in bg-panel border-2 border-gold rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col items-center text-center max-h-full overflow-y-auto overflow-x-hidden text-ink">
        {/* Altın Makara 35mm vizör köşeleri + anlık altın flaş */}
        <div className="anim-bracket-lock absolute inset-3 pointer-events-none">
          <span className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-gold/65 rounded-tl-sm" />
          <span className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-gold/65 rounded-tr-sm" />
          <span className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-gold/65 rounded-bl-sm" />
          <span className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-gold/65 rounded-br-sm" />
        </div>
        <div className="anim-shutter-flash absolute inset-0 bg-[#F7D98C] pointer-events-none" />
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
          <Clock className={`w-4 h-4 ${effectiveSeconds <= 4 ? "text-missed animate-ping" : "text-gold"}`} />
          <span className={`text-xl font-bold font-mono ${effectiveSeconds <= 4 ? "text-missed" : "text-gold"}`}>
            00:{effectiveSeconds < 10 ? `0${effectiveSeconds}` : effectiveSeconds}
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
                maxLength={80}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isEn ? "Type a film title..." : "Hemen bir film adı yaz..."}
                className="w-full bg-night border border-white/15 focus:border-gold rounded-xl pl-4 pr-11 py-3 text-base sm:text-sm text-ink placeholder-muted/50 font-semibold outline-none"
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  aria-label={isEn ? "Close" : "Kapat"}
                  onClick={() => setQuery("")}
                  className="absolute right-0 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-muted hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {query.trim().length >= 2 && filteredMovies.length === 0 ? (
              <div className="mt-2 py-4 px-3 rounded-xl bg-night border border-white/10 text-center text-xs text-muted">
                {dict.game.noResults}
              </div>
            ) : filteredMovies.length > 0 && (
              <div className="mt-2 space-y-1 max-h-36 overflow-y-auto custom-scrollbar">
                {filteredMovies.map((movie) => {
                  const displayTitle = formatMovieDisplayTitle(movie, locale);
                  const isUsed = usedMovieIds.includes(movie.id);
                  return (
                    <button
                      key={movie.id}
                      type="button"
                      disabled={isUsed || isSubmitting}
                      onClick={() => handleSelectMovie(movie)}
                      className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition ${
                        isUsed
                          ? "bg-night/60 border-white/5 opacity-45 cursor-not-allowed"
                          : "bg-control hover:bg-control-hover border-white/10 hover:border-gold disabled:opacity-60"
                      }`}
                    >
                      <div className="min-w-0 pr-2 flex items-center gap-1.5">
                        <span className="font-bold text-xs text-ink truncate">{displayTitle}</span>
                        {movie.year > 0 && ambiguousTitles.has(displayTitle) && (
                          <span className="text-[11px] font-mono text-muted shrink-0 tabular-nums">
                            {movie.year}
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-mono text-[11px] font-bold uppercase shrink-0 ${
                          isUsed ? "text-muted" : "text-gold"
                        }`}
                      >
                        {isUsed ? (isEn ? "USED" : "KULLANILDI") : isSubmitting ? "..." : isEn ? "SUBMIT" : "GÖNDER"}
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
