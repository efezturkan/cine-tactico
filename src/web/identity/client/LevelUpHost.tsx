"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { levelUpMoment, type LevelUpMoment } from "../../../core/progression/levelUp";
import { audio } from "../../../utils/audio";
import { haptic } from "../../../utils/haptics";
import { getProgress } from "./identityClient";
import { MakaraIcon } from "./MakaraIcon";
import { fmtOnline, getOnlineDict } from "../../i18n/onlineDict";

const KEY = "crosscut.levelseen.v1";

function readSeen(playerId: string): number | null {
  try {
    const raw = window.localStorage.getItem(`${KEY}:${playerId}`);
    const n = raw === null ? NaN : Number(raw);
    return Number.isInteger(n) && n >= 1 ? n : null;
  } catch { return null; }
}
function writeSeen(playerId: string, level: number): void {
  try { window.localStorage.setItem(`${KEY}:${playerId}`, String(level)); } catch { /* özel mod */ }
}

/** Seviye atlama anı: ana ekrana dönüldüğünde ilerlemeyi okur, görülen son seviyeden yüksekse tek bir sahne gösterir. */
export function LevelUpHost({ playerId, isEn, resumeKey }: { playerId: string | null; isEn: boolean; resumeKey: string }) {
  const [moment, setMoment] = useState<LevelUpMoment | null>(null);
  const inflight = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const t = getOnlineDict(isEn).levelUp;

  const check = useCallback(() => {
    if (!playerId || inflight.current) return;
    inflight.current = true;
    getProgress()
      .then((p) => {
        const m = levelUpMoment(readSeen(playerId), p.level.level, p.shop, p.gifts);
        if (m) setMoment(m);
        else if (readSeen(playerId) === null) writeSeen(playerId, p.level.level);
      })
      .catch(() => { /* ilerleme alınamadı: sessiz */ })
      .finally(() => { inflight.current = false; });
  }, [playerId]);

  useEffect(() => { check(); }, [check, resumeKey]);
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [check]);

  const dismiss = useCallback(() => {
    if (moment && playerId) writeSeen(playerId, moment.to);
    setMoment(null);
  }, [moment, playerId]);

  useEffect(() => {
    if (!moment) return;
    closeRef.current?.focus();
    // Sahne göründüğü karede ses ve titreşim birlikte başlar
    audio.playLevelUp();
    void haptic.levelUp();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") dismiss(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moment, dismiss]);

  if (!moment) return null;
  const multi = moment.to - moment.from > 1;
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 px-6 animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
      aria-label={fmtOnline(t.ariaLabel, { level: moment.to })}
      data-testid="level-up"
      onClick={dismiss}
    >
      <div className="w-full max-w-xs text-center" onClick={(e) => e.stopPropagation()}>
        <p className="text-xs tracking-[0.2em] text-muted uppercase">{t.level}</p>
        <p className="mt-1 text-8xl font-black text-xo-x tabular-nums leading-none animate-in zoom-in-50 duration-500" data-testid="level-up-number">{moment.to}</p>
        {multi && <p className="mt-2 text-sm text-muted">{fmtOnline(t.range, { from: moment.from, to: moment.to })}</p>}
        <p className="mt-4 text-base font-bold text-white inline-flex items-center justify-center gap-1.5 w-full"><MakaraIcon className="w-4 h-4 text-xo-x" />+{moment.makara} Makara</p>
        {moment.gifts.length > 0 && (
          <div className="mt-4" data-testid="level-up-gifts">
            <p className="text-[11px] tracking-[0.16em] text-muted uppercase">{t.gift}</p>
            <ul className="mt-1 space-y-0.5" aria-label={t.freeGiftsAria}>
              {moment.gifts.map((g) => (
                <li key={g.id} className="text-base font-semibold text-xo-x">{isEn ? g.en : g.tr}</li>
              ))}
            </ul>
          </div>
        )}
        {moment.unlocked.filter((u) => !moment.gifts.some((g) => g.id === u.id)).length > 0 && (
          <ul className="mt-3 space-y-1" aria-label={t.nowInShopAria}>
            {moment.unlocked.filter((u) => !moment.gifts.some((g) => g.id === u.id)).map((u) => (
              <li key={u.id} className="text-sm text-white/80">{isEn ? u.en : u.tr}</li>
            ))}
          </ul>
        )}
        <button
          ref={closeRef}
          type="button"
          onClick={dismiss}
          className="mt-6 w-full min-h-[44px] rounded-xl bg-xo-x text-black font-bold active:scale-[0.97] transition-transform"
        >
          {t.continueBtn}
        </button>
      </div>
    </div>
  );
}
