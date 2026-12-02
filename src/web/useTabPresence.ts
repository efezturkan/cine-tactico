"use client";
import { useEffect } from "react";

/**
 * Web'e özel: sekme arka plana geçince başlık kısa bir çağrıya döner, dönünce eski başlık geri gelir.
 * Konsola bir kez imza düşer. Ses, bildirim ya da ağ isteği yok.
 */
export function useTabPresence(enabled: boolean, en: boolean): void {
  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;
    let saved: string | null = null;
    const away = en ? "Your reel is waiting · Crosscut" : "Kadraj seni bekliyor · Crosscut";
    const onVis = () => {
      if (document.hidden) {
        saved = document.title;
        document.title = away;
      } else if (saved !== null) {
        document.title = saved;
        saved = null;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (saved !== null) document.title = saved;
    };
  }, [enabled, en]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const w = window as unknown as { __crosscutSig?: boolean };
    if (w.__crosscutSig) return;
    w.__crosscutSig = true;
    console.info(
      "%cCrosscut%c  original work, 2026. Text, portraits and icon are not licensed for reuse. Provenance: crosscut-xover-9f3c.",
      "font:700 14px Georgia,serif;color:#D9A441",
      "font:12px system-ui;color:#8A8F9A"
    );
  }, [enabled]);
}
