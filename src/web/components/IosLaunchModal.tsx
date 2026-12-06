"use client";

import React, { useEffect, useState } from "react";
import { X, ArrowUpRight } from "lucide-react";

const SEEN_KEY = "crosscut_ios_launch_seen_v1";

function AppleLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 170 170" className={`${className} fill-current shrink-0`} aria-hidden="true">
      <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.82-11.77-14.37-5.14-8.04-9.36-17.27-12.66-27.68C18.42 106.7 16.77 95.88 16.77 85.39c0-12.14 3.04-22.43 9.13-30.86 6.08-8.43 13.92-12.83 23.51-13.19 4.71 0 10.22 1.43 16.54 4.3 6.31 2.86 10.38 4.33 12.2 4.39 1.49 0 5.95-1.69 13.37-5.06 7.42-3.36 13.68-4.76 18.78-4.2 13.87 1.12 24.3 6.62 31.29 16.49-12.41 7.52-18.49 18.08-18.26 31.66.23 10.56 4.07 19.34 11.53 26.35 5.14 4.88 11.02 8.05 17.64 9.52-1.42 4.13-2.92 7.99-4.5 11.59zm-31.96-116.5c0 8.21-3.01 15.89-9.03 23.03-7.25 8.48-16.01 13.37-25.51 12.6-.13-.95-.2-1.96-.2-3.02 0-7.88 3.44-16.32 9.55-23.22 3.05-3.49 6.93-6.4 11.63-8.71 4.7-2.31 9.14-3.59 13.32-3.83.16 1.07.24 2.13.24 3.15z" />
    </svg>
  );
}

/** iPhone/iPad Safari (tarayıcıda). iPadOS "Macintosh" der, dokunmatik ile ayırt edilir. Yüklü PWA'da gösterilmez. */
function isIosSafariBrowser(): boolean {
  const ua = navigator.userAgent;
  const iosDevice =
    /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const standalone =
    (navigator as unknown as { standalone?: boolean }).standalone === true ||
    window.matchMedia?.("(display-mode: standalone)").matches === true;
  return iosDevice && !standalone;
}

function IosLaunchModalImpl({ en, matchesPlayed }: { en: boolean; matchesPlayed: number }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      if (matchesPlayed < 1) return;
      if (!isIosSafariBrowser()) return;
      if (window.location.pathname.startsWith("/room/")) return;
      if (window.localStorage.getItem(SEEN_KEY) === "1") return;
      setOpen(true);
    } catch {
      /* depolama erişimi yoksa sessizce geç */
    }
  }, [matchesPlayed]);

  const dismiss = () => {
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {}
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const storeUrl =
    process.env.NEXT_PUBLIC_APP_STORE_URL?.trim() ||
    "https://apps.apple.com/app/id6840294898";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-launch-title"
      data-testid="ios-launch-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/85 animate-in fade-in duration-200 select-none"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#14171D] border border-[#D9A441]/40 p-6 flex flex-col items-center text-center shadow-2xl relative overflow-hidden">
        {/* Vizör köşe çerçeveleri */}
        <div className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-[#D9A441]/60 pointer-events-none" />
        <div className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-[#D9A441]/60 pointer-events-none" />
        <div className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-[#D9A441]/60 pointer-events-none" />
        <div className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-[#D9A441]/60 pointer-events-none" />

        <button
          type="button"
          onClick={dismiss}
          aria-label={en ? "Close" : "Kapat"}
          data-testid="ios-launch-close"
          className="absolute top-2.5 right-2.5 w-10 h-10 rounded-lg bg-[#181B22] border border-white/10 text-[#A5A8B0] hover:text-[#F1EEE7] inline-flex items-center justify-center transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/apple-touch-icon.png"
          alt="Crosscut App Icon"
          width={64}
          height={64}
          loading="eager"
          decoding="sync"
          className="w-16 h-16 rounded-2xl border border-[#D9A441]/50 bg-[#181B22] shadow-lg mb-3 mt-1"
        />

        <span className="inline-flex items-center px-3 py-1 rounded-full border border-[#D9A441]/40 bg-[#D9A441]/10 font-mono text-[10px] font-bold tracking-[0.16em] text-[#F7D98C] uppercase">
          {en ? "NOW ON THE APP STORE" : "APP STORE'DA YAYINDA"}
        </span>

        <h2
          id="ios-launch-title"
          className="mt-3 font-serif text-2xl font-bold text-[#F1EEE7] leading-tight text-balance"
        >
          {en ? "Crosscut is now on iPhone!" : "Crosscut artık iPhone'da!"}
        </h2>

        <p className="mt-2 text-xs sm:text-sm text-[#A5A8B0] leading-relaxed text-pretty">
          {en
            ? "Play 12-second cinema duels offline anywhere on iPhone. Free with zero ads."
            : "Uçakta, metroda, internet olmadan da 12 saniyelik sinema düellosu. Ücretsiz ve reklamsız."}
        </p>

        <div className="mt-5 w-full flex flex-col gap-2.5">
          <a
            href={storeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={dismiss}
            data-testid="ios-launch-cta"
            className="w-full min-h-[46px] px-4 rounded-xl bg-[#D9A441] hover:bg-[#e5b14d] text-[#0B0D12] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg transition"
          >
            <AppleLogo className="w-4 h-4" />
            <span>{en ? "Download on the App Store" : "App Store'dan İndir"}</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={dismiss}
            data-testid="ios-launch-dismiss"
            className="w-full min-h-[44px] px-4 rounded-xl border border-white/10 bg-[#181B22] hover:border-white/25 text-xs font-semibold text-[#E8E6E1] transition"
          >
            {en ? "Continue on Web" : "Web'de Devam Et"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** iOS hedefinde sabit koşul sayesinde modal pakete girmez. */
export const IosLaunchModal: React.FC<{ en: boolean; matchesPlayed: number }> =
  process.env.NEXT_PUBLIC_APP_TARGET === "web" ? IosLaunchModalImpl : () => null;
