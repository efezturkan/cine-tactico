"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  SalonConfig,
  SalonPresetId,
  SalonGrainOption,
  SALON_PRESETS,
  DEFAULT_SALON_CONFIG,
  getSavedSalonConfig,
  saveSalonConfig,
  applySalonConfigToDom,
  deviatesFromDefault,
} from "@/utils/salonConfig";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { useTranslation } from "@/i18n";
import { Eye, SplitSquareHorizontal } from "lucide-react";

interface SalonLightSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

type SalonTab = "dimness" | "projection" | "grain";

/**
 * Salon Işığı canlı önizleme (customizer) modu.
 * Tüm ekran önizlemedir; ayarlar altta ince bir dock'ta durur.
 *  - Ekrana dokun: ayarları gizle / göster (tam görüntüyü gör)
 *  - Karşılaştır'a basılı tut: ilk hâli gör, bırakınca ayarlarına dön
 *  - Vazgeç ilk hâle döner, Uygula kaydeder
 */
export const SalonLightSheet: React.FC<SalonLightSheetProps> = ({ isOpen, onClose }) => {
  const { dict, locale } = useTranslation();
  const [config, setConfig] = useState<SalonConfig>(DEFAULT_SALON_CONFIG);
  const [tab, setTab] = useState<SalonTab>("dimness");
  const lastStepRef = useRef<number>(-1);
  const [hidden, setHidden] = useState<boolean>(false);
  const [comparing, setComparing] = useState<boolean>(false);
  const initialConfigRef = useRef<SalonConfig>(DEFAULT_SALON_CONFIG);
  const configRef = useRef<SalonConfig>(DEFAULT_SALON_CONFIG);

  useEffect(() => {
    if (isOpen) {
      const saved = getSavedSalonConfig();
      setConfig(saved);
      configRef.current = saved;
      initialConfigRef.current = saved;
      setTab("dimness");
      setHidden(false);
      setComparing(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        audio.playSelect();
        applySalonConfigToDom(initialConfigRef.current);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const update = (patch: Partial<SalonConfig>) => {
    const next = { ...configRef.current, ...patch };
    configRef.current = next;
    setConfig(next);
    applySalonConfigToDom(next);
  };

  const handleConfirm = () => {
    audio.playSelect();
    saveSalonConfig(configRef.current);
    onClose();
  };

  const handleCancel = () => {
    audio.playSelect();
    applySalonConfigToDom(initialConfigRef.current);
    onClose();
  };

  const handleReset = () => {
    audio.playSelect();
    haptic.light();
    configRef.current = DEFAULT_SALON_CONFIG;
    setConfig(DEFAULT_SALON_CONFIG);
    applySalonConfigToDom(DEFAULT_SALON_CONFIG);
  };

  const startCompare = () => {
    void haptic.selection();
    setComparing(true);
    applySalonConfigToDom(initialConfigRef.current);
  };
  const stopCompare = () => {
    if (!comparing) return;
    setComparing(false);
    applySalonConfigToDom(configRef.current);
  };

  const tabs: { id: SalonTab; label: string }[] = [
    { id: "dimness", label: dict.salon.dim },
    { id: "projection", label: dict.salon.projection },
    { id: "grain", label: dict.salon.grain },
  ];

  const grainOptions: { id: SalonGrainOption; label: string }[] = [
    { id: "off", label: dict.salon.grainOff },
    { id: "light", label: dict.salon.grainLight },
    { id: "film", label: dict.salon.grainFilm },
  ];

  const compareButton = (
    <button
      type="button"
      onPointerDown={startCompare}
      onPointerUp={stopCompare}
      onPointerLeave={stopCompare}
      onPointerCancel={stopCompare}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={dict.salon.compareHint}
      title={dict.salon.compareHint}
      className={`min-h-[44px] px-3.5 rounded-full border flex items-center gap-1.5 text-[12px] font-medium touch-none transition-[background-color,border-color,color] duration-200 ${
        comparing
          ? "bg-white/[0.12] text-fg border-white/30"
          : "bg-white/[0.05] text-fg border-white/15"
      }`}
    >
      <SplitSquareHorizontal className="w-3.5 h-3.5" />
      {dict.salon.compare}
    </button>
  );

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 select-none">
      {/* Önizleme yüzeyi: dokununca ayarlar gizlenir / gelir. Altındaki ekrana tıklama geçmez. */}
      <div
        className="absolute inset-0"
        onClick={() => {
          haptic.light();
          setHidden((h) => !h);
        }}
        aria-hidden="true"
      />

      {hidden ? (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 pb-[calc(5rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setHidden(false)}
            className="min-h-[40px] px-4 rounded-full bg-cell/90 border border-xo-x/50 text-xo-x text-[11px] font-bold flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            {dict.salon.backToControls}
          </button>
          {compareButton}
        </div>
      ) : (
        <div data-testid="salon-panel" className="absolute inset-x-0 bottom-0 lg:bottom-6 w-full max-w-lg mx-auto bg-[#101014]/94 backdrop-blur-xl border-t border-x lg:border border-white/10 rounded-t-[20px] lg:rounded-2xl px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col gap-2.5 shadow-2xl animate-in slide-in-from-bottom-3 duration-150">
          <div aria-hidden="true" data-testid="salon-handle" className="mx-auto w-9 h-1 rounded-full bg-white/25 mb-1" />
          {/* Başlık + karşılaştır */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-serif text-base font-bold text-fg leading-tight">{dict.salon.title}</h2>
              <p className="text-[11px] text-muted leading-tight">{dict.salon.tapHint}</p>
            </div>
            {compareButton}
          </div>

          {/* Hazır ayarlar */}
          <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={dict.salon.preset}>
            {(Object.keys(SALON_PRESETS) as SalonPresetId[]).map((pid) => {
              const preset = SALON_PRESETS[pid];
              const isSelected = config.preset === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    audio.playSelect();
                    haptic.light();
                    update({ preset: pid });
                  }}
                  className={`min-h-[56px] rounded-xl border flex flex-col items-center justify-center gap-1.5 px-0.5 py-1.5 transition active:scale-95 ${
                    isSelected
                      ? "bg-white/[0.08] border-white/30 text-fg"
                      : "bg-white/[0.02] border-white/10 text-muted"
                  }`}
                >
                  <span
                    data-testid={`salon-orb-${pid}`}
                    className="w-5 h-5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.dot, boxShadow: "inset 0 0 0 1.5px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.14)" }}
                  />
                  <span className="text-[11px] font-medium leading-none text-center whitespace-nowrap">
                    {preset.short[locale === "en" ? "en" : "tr"]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Tek seferde tek ayar: sekme + geniş kaydırıcı */}
          <div className="flex rounded-lg bg-canvas/80 p-0.5 border border-white/10" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  audio.playSelect();
                  setTab(t.id);
                }}
                className={`flex-1 min-h-[36px] rounded-md border text-[12px] font-medium transition ${
                  tab === t.id ? "bg-white/[0.10] border-white/20 text-fg" : "border-transparent text-muted"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "grain" ? (
            <div className="flex rounded-lg bg-white/[0.04] p-0.5 border border-white/10">
              {grainOptions.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    audio.playSelect();
                    update({ grain: g.id });
                  }}
                  className={`flex-1 min-h-[40px] rounded-md border text-xs font-medium transition ${
                    config.grain === g.id ? "bg-white/[0.10] border-white/20 text-fg" : "border-transparent text-muted"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-3 min-h-[40px]">
              <input
                type="range"
                min={0}
                max={tab === "dimness" ? 60 : 100}
                step={1}
                value={config[tab]}
                aria-label={tab === "dimness" ? dict.salon.dim : dict.salon.projection}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  const bucket = Math.round(v / 5);
                  if (bucket !== lastStepRef.current) {
                    lastStepRef.current = bucket;
                    void haptic.selection();
                  }
                  update({ [tab]: v } as Partial<SalonConfig>);
                }}
                className="flex-1 h-8 accent-xo-x cursor-pointer"
              />
              <span data-testid="salon-value" className="w-12 text-right text-sm tabular-nums font-semibold text-fg">
                {locale === "en" ? `${config[tab]}%` : `%${config[tab]}`}
              </span>
            </div>
          )}

          {/* Aksiyonlar */}
          <div className="grid grid-cols-3 gap-2 pt-0.5">
            <button
              type="button"
              onClick={handleReset}
              disabled={!deviatesFromDefault(config)}
              data-testid="salon-reset"
              className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 text-fg text-sm font-medium active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              {dict.salon.reset}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 text-fg text-sm font-medium active:scale-95"
            >
              {dict.salon.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              data-testid="salon-apply"
              className="min-h-[44px] rounded-xl bg-xo-x text-canvas text-sm font-semibold active:scale-95"
            >
              {dict.salon.done}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalonLightSheet;
