"use client";

import React, { useRef } from "react";
import { audio } from "@/utils/audio";

/**
 * Alt sheet tutamacı: gerçekten sürüklenir (yalnızca mobil; masaüstünde pencere ortalanır).
 * Parmağı 1:1 izler; bırakınca hız izdüşümüyle karar verir (yeterince aşağıdaysa kapanır, değilse yaylanıp yerine döner).
 * Sheet kapsayıcısı tutamacın doğrudan ebeveynidir.
 */
export function SheetHandle({ onClose }: { onClose: () => void }) {
  const drag = useRef<{ y0: number; lastY: number; lastT: number; v: number; dy: number } | null>(null);

  const sheetOf = (el: EventTarget & HTMLElement) => el.parentElement as HTMLElement | null;
  const reduced = () =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const sheet = sheetOf(e.currentTarget);
    if (!sheet) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y0: e.clientY, lastY: e.clientY, lastT: e.timeStamp, v: 0, dy: 0 };
    sheet.style.transition = "none";
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const sheet = sheetOf(e.currentTarget);
    if (!d || !sheet) return;
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.v = (e.clientY - d.lastY) / dt; // px/ms
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    d.dy = Math.max(0, e.clientY - d.y0);
    sheet.style.transform = `translateY(${d.dy}px)`;
  };

  const finish = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    const sheet = sheetOf(e.currentTarget);
    drag.current = null;
    if (!d || !sheet) return;
    // Hız izdüşümü: bırakma noktası + hızın taşıyacağı yol (Apple: akışkan arayüzlerde momentum izdüşümü)
    const projected = d.dy + Math.max(0, d.v) * 160;
    const ms = reduced() ? 0 : 200;
    if (!cancelled && projected > Math.min(160, sheet.offsetHeight * 0.4)) {
      audio.playSelect();
      sheet.style.transition = `transform ${ms}ms ease-out`;
      sheet.style.transform = "translateY(110%)";
      window.setTimeout(onClose, ms);
    } else {
      sheet.style.transition = reduced() ? "none" : "transform 280ms cubic-bezier(0.2, 0.9, 0.3, 1)";
      sheet.style.transform = "";
    }
  };

  return (
    <div
      aria-hidden="true"
      data-testid="sheet-handle"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finish(e, false)}
      onPointerCancel={(e) => finish(e, true)}
      className="lg:hidden -mt-2 pt-2 pb-3 mb-0 flex justify-center shrink-0 cursor-grab touch-none"
    >
      <div className="w-10 h-1 rounded-full bg-white/20" />
    </div>
  );
}
