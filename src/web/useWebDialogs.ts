"use client";

import { useEffect } from "react";

/**
 * Web: tüm açık pencereler (role="dialog") için ortak davranış, tek yerde:
 *  - ESC en üstteki pencereyi kapatır (kapatma düğmesine basar; her pencerenin kendi kapanış mantığı çalışır)
 *  - Pencere açılınca odak içine taşınır, kapanınca açan öğeye döner
 *  - Tab pencerenin içinde döner
 * Oyun ekranı penceresi değilse ESC yanlışlıkla maçı bitirmez.
 */
const CLOSE_LABEL = /^(close|kapat|cancel|iptal|vazgeç|devam et|keep playing|not now|şimdi değil|got it|anladım|tamam|done|bitti|geri|back|✕|×)/i;
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

function topDialog(): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter((d) => d.getClientRects().length > 0);
  if (all.length === 0) return null;
  const z = (el: HTMLElement) => {
    let n = 0;
    for (let p: HTMLElement | null = el; p; p = p.parentElement) {
      const v = parseInt(getComputedStyle(p).zIndex, 10);
      if (!Number.isNaN(v)) n = Math.max(n, v);
    }
    return n;
  };
  return all.reduce((best, d, i) => (z(d) >= z(best) && i >= 0 ? d : best), all[0]);
}

export function findCloseButton(dialog: HTMLElement): HTMLElement | null {
  const explicit = dialog.querySelector<HTMLElement>('[data-dialog-close="true"]');
  if (explicit) return explicit;
  const label = (el: HTMLElement) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim();
  // Önce gerçek düğmeler (ad ya da metin), sonra simge düğmeleri, en son "✕" gibi düğme olmayan kapatıcılar
  const buttons = Array.from(dialog.querySelectorAll<HTMLElement>('button,[role="button"]'));
  return (
    buttons.find((b) => CLOSE_LABEL.test(label(b))) ??
    buttons.find((b) => b.querySelector("svg.lucide-x")) ??
    Array.from(dialog.querySelectorAll<HTMLElement>("span,div,a")).find((el) => el.children.length === 0 && /^(✕|×|x)$/i.test((el.textContent ?? "").trim())) ??
    null
  );
}

export function useWebDialogs(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    let openCount = 0;
    const returnStack: (HTMLElement | null)[] = [];

    const onKey = (e: KeyboardEvent) => {
      const dlg = topDialog();
      if (!dlg) return;
      if (e.key === "Escape" && !e.defaultPrevented && !e.isComposing) {
        const btn = findCloseButton(dlg);
        if (btn) {
          e.preventDefault();
          btn.click();
        }
        return;
      }
      if (e.key === "Tab") {
        const items = Array.from(dlg.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
        if (items.length === 0) return;
        const first = items[0], last = items[items.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (!active || !dlg.contains(active)) {
          e.preventDefault();
          first.focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const sync = () => {
      const count = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter((d) => d.getClientRects().length > 0).length;
      if (count > openCount) {
        const opener = document.activeElement as HTMLElement | null;
        for (let i = openCount; i < count; i++) returnStack.push(opener);
        // Pencerenin kendi autoFocus'u varsa dokunulmaz
        requestAnimationFrame(() => {
          const dlg = topDialog();
          if (dlg && !dlg.contains(document.activeElement)) {
            const target = dlg.querySelector<HTMLElement>(FOCUSABLE);
            if (target) target.focus();
            else {
              dlg.setAttribute("tabindex", "-1");
              dlg.focus();
            }
          }
        });
      } else if (count < openCount) {
        let back: HTMLElement | null = null;
        for (let i = count; i < openCount; i++) back = returnStack.pop() ?? back;
        if (back && document.contains(back)) requestAnimationFrame(() => back!.focus());
      }
      openCount = count;
    };

    let pendingRaf: number | null = null;
    const scheduleSync = (records?: MutationRecord[]) => {
      if (records && !records.some((r) => r.addedNodes.length > 0 || r.removedNodes.length > 0)) return;
      if (pendingRaf !== null) return;
      pendingRaf = requestAnimationFrame(() => {
        pendingRaf = null;
        sync();
      });
    };

    const mo = new MutationObserver(scheduleSync);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("keydown", onKey);
    return () => {
      if (pendingRaf !== null) cancelAnimationFrame(pendingRaf);
      mo.disconnect();
      window.removeEventListener("keydown", onKey);
    };
  }, [enabled]);
}
