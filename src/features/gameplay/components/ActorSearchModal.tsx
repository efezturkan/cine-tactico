"use client";

import { SheetHandle } from "@/components/ui/SheetHandle";
import React, { useState, useEffect, useRef, useMemo, useLayoutEffect } from "react";
import { Criterion, normalizeActorName, normalizeCinemaString } from "@/core";
import { X, User, ShieldAlert } from "lucide-react";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { ACTORS_DATABASE } from "@/content/adapters/gameCatalog";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/i18n";
import { SearchClock } from "./SearchClock";

interface ActorSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  rowCrit: Criterion;
  colCrit: Criterion;
  usedActors?: ReadonlySet<string>;
  isSubmitting?: boolean;
  onSelectActor: (actorName: string) => void;
  errorMessage?: string | null;
  secondsRemaining?: number;
  shotClock?: number;
}

export const ActorSearchModal: React.FC<ActorSearchModalProps> = ({
  isOpen,
  onClose,
  rowCrit,
  colCrit,
  usedActors,
  isSubmitting = false,
  onSelectActor,
  errorMessage,
  secondsRemaining,
  shotClock,
}) => {
  const { dict, locale, tCriterion } = useTranslation();
  const isEn = locale === "en";
  const [query, setQuery] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [vpStyle, setVpStyle] = useState<{ height?: number; top?: number }>({});
  const inputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (isOpen) {
      setQuery("");
      setLocalError(null);
      // Sıfır gecikme: odak, dokunuş jestinin aynı turunda verilir (iOS klavyesi yalnızca böyle açılır)
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  // Adapt to mobile virtual keyboard via visualViewport
  useEffect(() => {
    if (!isOpen || typeof window === "undefined" || !window.visualViewport) {
      return;
    }
    const vv = window.visualViewport;
    const updateViewport = () => {
      setVpStyle({
        height: vv.height,
        top: vv.offsetTop,
      });
    };
    updateViewport();
    vv.addEventListener("resize", updateViewport);
    vv.addEventListener("scroll", updateViewport);
    return () => {
      vv.removeEventListener("resize", updateViewport);
      vv.removeEventListener("scroll", updateViewport);
    };
  }, [isOpen]);

  const suggestedActors = useMemo(() => {
    const q = normalizeCinemaString(query.trim());
    if (q.length < 2) return [];
    return ACTORS_DATABASE.filter((actor) => {
      const matchPrimary = actor.normalizedName.includes(q);
      const matchAlias = actor.normalizedAliases.some((alias) =>
        alias.includes(q)
      );
      return matchPrimary || matchAlias;
    }).slice(0, 8);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const trimmed = query.trim();
    if (!trimmed) {
      // 1.3 & 6E.2: Boş girişte "Bir isim yaz." uyarısı
      setLocalError(isEn ? "Type a name." : "Bir isim yaz.");
      return;
    }
    const qNorm = normalizeCinemaString(trimmed);
    const exactMatch = ACTORS_DATABASE.find(
      (a) => a.normalizedName === qNorm || a.normalizedAliases.includes(qNorm)
    );
    const resolvedName =
      exactMatch?.primaryName ??
      (suggestedActors.length === 1 ? suggestedActors[0].primaryName : null);
    if (!resolvedName) {
      // Yazım hatası veya belirsiz Enter basımı oyuncunun hakkını yakmamalı
      setLocalError(
        isEn ? "Pick an actor from the list." : "Listeden bir oyuncu seç."
      );
      inputRef.current?.focus();
      return;
    }
    if (usedActors?.has(normalizeActorName(resolvedName))) {
      setLocalError(dict.game.msgActorUsed);
      return;
    }
    setLocalError(null);
    audio.playSelect();
    haptic.light();
    onSelectActor(resolvedName);
  };

  const activeError = errorMessage || localError;

  if (!isOpen) return null;

  return (
    <div role="dialog" aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex flex-col justify-end lg:justify-center lg:items-center lg:p-6 bg-black/75 select-none"
      style={{
        top: vpStyle.top !== undefined ? `${vpStyle.top}px` : 0,
        height: vpStyle.height !== undefined ? `${vpStyle.height}px` : "100dvh",
        paddingTop: "env(safe-area-inset-top, 0px)",
      }}
    >
      {/* 2.4 Alt Sheet (mobilde alttan, masaüstünde ortalanmış sinema penceresi) */}
      <div
        className="w-full max-w-lg mx-auto bg-board border-t border-x lg:border border-white/10 rounded-t-[24px] lg:rounded-2xl p-4 sm:p-5 flex flex-col max-h-[92dvh] lg:max-h-[80vh] shadow-2xl animate-in slide-in-from-bottom-5 duration-150"
        style={{
          maxHeight:
            vpStyle.height !== undefined
              ? `min(${Math.max(180, Math.min(vpStyle.height - 16, 520))}px, calc(${vpStyle.height - 16}px - env(safe-area-inset-top, 0px)))`
              : "92dvh",
        }}
      >
        {/* Tutamaç Çizgisi */}
        <SheetHandle onClose={onClose} />

        <SearchClock secondsRemaining={secondsRemaining} shotClock={shotClock} />

        {/* 6E.1 Başlık & İki Film Kesişimi (Ters Kadraj Soluk Teal #5FB3A8, Işıltı Yok) */}
        <div className="flex items-start justify-between pb-3 border-b border-white/10 shrink-0">
          <div className="min-w-0">
            <span className="text-[11px] font-sans uppercase font-bold tracking-wider text-mode-teal block mb-1">
              {isEn ? "REVERSE FRAME · SHARED ACTOR" : "TERS KADRAJ · ORTAK OYUNCU"}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-cell text-fg border border-white/10">
                {tCriterion(rowCrit.label)}
              </span>
              <span className="text-muted font-bold text-xs">×</span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-cell text-fg border border-white/10">
                {tCriterion(colCrit.label)}
              </span>
            </div>
          </div>

          <Button
            variant="icon"
            data-dialog-close="true"
            onClick={onClose}
            className="shrink-0"
            title={dict.common.close}
            aria-label={dict.common.close}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Hata Bildirimi */}
        {activeError && (
          <div className="mt-3 p-2.5 rounded-xl bg-danger/15 border border-danger/50 text-fg text-xs font-semibold flex items-center gap-2 shrink-0">
            <ShieldAlert className="w-4 h-4 text-danger shrink-0" />
            <span>{activeError}</span>
          </div>
        )}

        {/* Arama Kutusu ve Form */}
        <form
          onSubmit={handleSubmit}
          className="mt-3 flex-1 min-h-0 flex flex-col gap-3"
        >
          <div className="relative shrink-0">
            <User className="w-4 h-4 text-mode-teal absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              maxLength={80}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (localError) setLocalError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  const firstBtn = e.currentTarget.closest("form")?.querySelector("[data-actor-result]") as HTMLButtonElement | null;
                  if (firstBtn) {
                    e.preventDefault();
                    firstBtn.focus();
                  }
                }
              }}
              placeholder={isEn ? "Shared actor name" : "Ortak oyuncunun adı"}
              enterKeyHint="done"
              className="w-full bg-canvas border border-white/10 focus:border-mode-teal rounded-xl pl-10 pr-11 py-2.5 sm:py-3 text-base font-medium text-fg placeholder:text-muted/50 outline-none transition-colors"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
            {query && (
              <button
                type="button"
                aria-label={isEn ? "Clear search" : "Aramayı temizle"}
                onClick={() => setQuery("")}
                className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-muted hover:text-fg"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Oyuncu Önerileri */}
          {query.trim().length >= 2 && suggestedActors.length === 0 ? (
            <div className="flex-1 min-h-[90px] flex flex-col items-center justify-center p-4 rounded-xl bg-canvas border border-white/10 text-center text-muted">
              <p className="font-serif text-sm font-bold text-fg mb-0.5">
                {isEn ? "This name is not in the archive." : "Bu isim arşivde yok."}
              </p>
              <p className="text-xs text-muted">
                {isEn ? "Check spelling." : "Yazımı kontrol et."}
              </p>
            </div>
          ) : suggestedActors.length > 0 ? (
            <div className="flex-1 min-h-0 flex flex-col gap-1.5 p-2 rounded-xl bg-canvas border border-white/10 overflow-y-auto overscroll-contain custom-scrollbar">
              {suggestedActors.map((actor, idx) => {
                const isUsed = Boolean(usedActors?.has(normalizeActorName(actor.primaryName)));
                const isEnterTarget = !isUsed && idx === 0 && (suggestedActors.length === 1 || actor.normalizedName === normalizeCinemaString(query.trim()) || actor.normalizedAliases.includes(normalizeCinemaString(query.trim())));
                return (
                <button
                  key={actor.id}
                  type="button"
                  disabled={isUsed || isSubmitting}
                  data-actor-result={isUsed ? undefined : "true"}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      const prev = e.currentTarget.previousElementSibling as HTMLElement | null;
                      if (prev) prev.focus();
                      else inputRef.current?.focus();
                    }
                  }}
                  onClick={() => {
                    if (isUsed || isSubmitting) return;
                    audio.playSelect();
                    haptic.light();
                    onSelectActor(actor.primaryName);
                  }}
                  className={`flex items-center justify-between p-2.5 rounded-lg border transition text-left shrink-0 ${
                    isUsed
                      ? "opacity-40 bg-canvas border-white/5 cursor-not-allowed"
                      : isEnterTarget
                      ? "bg-cell hover:bg-elevated border-mode-teal/70 ring-1 ring-mode-teal/40 disabled:opacity-50"
                      : "bg-cell hover:bg-elevated border-white/10 hover:border-mode-teal/50 disabled:opacity-50"
                  }`}
                >
                  <span className="text-xs font-bold text-fg">
                    {actor.primaryName}
                  </span>
                  {isUsed ? (
                    <span className="text-[11px] text-muted">
                      {isEn ? "Used" : "Kullanıldı"}
                    </span>
                  ) : (
                    <span className="text-mode-teal font-bold text-sm">
                      &rarr;
                    </span>
                  )}
                </button>
                );
              })}
            </div>
          ) : null}

          {/* 6E.2 Ana Buton: ONAYLA (Altın #D9A441) */}
          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={isSubmitting}
            className="mt-auto shrink-0"
          >
            {isSubmitting ? (isEn ? "Sending..." : "Gönderiliyor...") : isEn ? "CONFIRM" : "ONAYLA"}
          </Button>
        </form>
      </div>
    </div>
  );
};
