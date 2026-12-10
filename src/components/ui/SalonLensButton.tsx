"use client";

import React, { useEffect, useState } from "react";
import { SALON_PRESETS, SALON_CHANGE_EVENT, getSavedSalonConfig, type SalonPresetId } from "@/utils/salonConfig";
import { useTranslation } from "@/i18n";

/** Kayıtlı Salon Işığı ön ayarı (olay + storage ile canlı). */
export function useSalonPreset(): SalonPresetId {
  const [preset, setPreset] = useState<SalonPresetId>("kadife");
  useEffect(() => {
    const sync = () => setPreset(getSavedSalonConfig().preset);
    sync();
    window.addEventListener(SALON_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SALON_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return preset;
}

/** Üst çubuk Salon Işığı mercek ikonu: halka + aktif ışığın mat rengi. Dokunma alanı en az 44 px. */
export function SalonLensButton({ onOpen, className = "", testId = "salon-lens-btn" }: { onOpen: () => void; className?: string; testId?: string }) {
  const { dict, locale } = useTranslation();
  const preset = SALON_PRESETS[useSalonPreset()];
  const name = preset.label[locale === "en" ? "en" : "tr"];
  const label = `${dict.salon.title} · ${name}`;
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onOpen}
      aria-label={label}
      title={label}
      className={`w-11 h-11 min-w-[44px] min-h-[44px] shrink-0 inline-flex items-center justify-center rounded-xl border border-white/10 hover:border-white/20 bg-transparent hover:bg-white/[0.04] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x ${className}`}
    >
      <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="9" fill="none" stroke="#98989D" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="5.2" fill={preset.dot} />
        <circle cx="12" cy="12" r="5.2" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="1" />
      </svg>
    </button>
  );
}
