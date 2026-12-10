"use client";

import { SheetHandle } from "@/components/ui/SheetHandle";
import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { audio } from "@/utils/audio";
import { haptic, setHapticEnabled } from "@/utils/haptics";
import {
  Volume2,
  VolumeX,
  Smartphone,
  ChevronRight,
  Globe,
} from "lucide-react";
import { useTranslation } from "@/i18n";
import { SALON_PRESETS } from "@/utils/salonConfig";
import { useSalonPreset } from "@/components/ui/SalonLensButton";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  muted: boolean;
  onToggleMute?: () => void;
  onOpenSalonLight: () => void;
  onOpenHowToPlay: () => void;
  /** Verilirse "Hesap ve Veri Yönetimi" doğrudan Sinefil Kartı'nı açar; yoksa bilgi sayfasına gider. */
  onOpenAccountData?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  muted,
  onToggleMute,
  onOpenSalonLight,
  onOpenHowToPlay,
  onOpenAccountData,
}) => {
  const [hapticsEnabled, setHapticsEnabledState] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      return localStorage.getItem("crosscut_haptic") !== "0";
    } catch {
      return true;
    }
  });

  const { locale, setLocale, dict } = useTranslation();
  const salonPreset = useSalonPreset();
  const [volume, setVolumeState] = useState<number>(() => Math.round(audio.getVolume() * 100));
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [showLegal, setShowLegal] = useState<boolean>(false);
  const [showAbout, setShowAbout] = useState<boolean>(false);
  const tr = locale === "tr";

  if (!isOpen) return null;

  const handleToggleHaptics = () => {
    const next = !hapticsEnabled;
    setHapticsEnabledState(next);
    setHapticEnabled(next);
    audio.playSelect();
    if (next) {
      haptic.light();
    }
  };

  return (
    <div role="dialog" aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex flex-col justify-end lg:justify-center lg:items-center lg:p-6 bg-black/60 select-none animate-in fade-in duration-150"
    >
      <div className="w-full max-w-lg mx-auto bg-board border-t border-x lg:border border-white/10 rounded-t-[24px] lg:rounded-2xl p-5 flex flex-col shadow-2xl animate-in slide-in-from-bottom-5 duration-200">
        {/* Handle bar */}
        <SheetHandle onClose={onClose} />

        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h2 className="text-[19px] font-semibold tracking-[-0.01em] text-fg">
              {dict.settings.title}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {dict.settings.subtitle}
            </p>
          </div>
        </div>

        {/* Settings List */}
        <div className="flex flex-col gap-2 py-4 overflow-y-auto max-h-[60vh] lg:max-h-[78vh]">
          {/* 0. Salon Işığı: en üstte, aktif ışığın adıyla */}
          <button
            type="button"
            data-testid="settings-salon-light"
            onClick={() => {
              audio.playSelect();
              onOpenSalonLight();
            }}
            className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5 hover:border-white/15 text-left transition"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span aria-hidden="true" className="w-8 h-8 rounded-lg bg-cell flex items-center justify-center shrink-0">
                <span className="w-4 h-4 rounded-full" style={{ backgroundColor: SALON_PRESETS[salonPreset].dot, boxShadow: "inset 0 0 0 1.5px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.14)" }} />
              </span>
              <span className="text-xs font-medium text-fg truncate">
                {dict.settings.salonLight} · {SALON_PRESETS[salonPreset].label[locale === "en" ? "en" : "tr"]}
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-muted shrink-0" />
          </button>

          {/* 1. Ses Anahtarı */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cell flex items-center justify-center text-muted">
                {muted ? <VolumeX className="w-4 h-4 text-danger" /> : <Volume2 className="w-4 h-4 text-xo-x" />}
              </div>
              <div>
                <span className="text-xs font-medium text-fg block">{dict.settings.soundEffects}</span>
                <span className="text-[11px] text-muted">{muted ? dict.common.off : dict.common.on}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                audio.playSelect();
                if (onToggleMute) onToggleMute();
              }}
              role="switch"
              aria-checked={!muted}
              aria-label={dict.settings.soundEffects}
              className={`w-11 h-6 shrink-0 rounded-full transition-colors relative before:content-[''] before:absolute before:-inset-x-1.5 before:-inset-y-2.5 flex items-center px-0.5 ${
                !muted ? "bg-xo-x" : "bg-white/10"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-canvas transition-transform ${
                  !muted ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* 1b. Ses düzeyi (ana kanal kazancı) */}
          <div className={`p-3.5 rounded-xl bg-canvas border border-white/5 transition-opacity ${muted ? "opacity-40" : ""}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-fg">{locale === "en" ? "Volume" : "Ses düzeyi"}</span>
              <span className="text-[11px] font-mono text-muted">{locale === "en" ? `${volume}%` : `%${volume}`}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={volume}
              disabled={muted}
              aria-label={locale === "en" ? "Volume" : "Ses düzeyi"}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolumeState(v);
                audio.setVolume(v / 100);
              }}
              onPointerUp={() => audio.playChessMove()}
              onKeyUp={() => audio.playChessMove()}
              className="w-full h-6 accent-xo-x"
            />
          </div>

          {/* 2. Titreşim Anahtarı */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cell flex items-center justify-center text-muted">
                <Smartphone className="w-4 h-4 text-muted" />
              </div>
              <div>
                <span className="text-xs font-medium text-fg block">{dict.settings.haptics}</span>
                <span className="text-[11px] text-muted">{hapticsEnabled ? dict.common.on : dict.common.off}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleHaptics}
              role="switch"
              aria-checked={hapticsEnabled}
              aria-label={dict.settings.haptics}
              className={`w-11 h-6 shrink-0 rounded-full transition-colors relative before:content-[''] before:absolute before:-inset-x-1.5 before:-inset-y-2.5 flex items-center px-0.5 ${
                hapticsEnabled ? "bg-xo-x" : "bg-white/10"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-canvas transition-transform ${
                  hapticsEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* 3. Dil / Language Seçici */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-canvas border border-white/5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 shrink-0 rounded-lg bg-cell flex items-center justify-center text-xo-x">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-medium text-fg block">{dict.settings.language}</span>
                <span className="text-[11px] text-muted">{dict.settings.languageSub}</span>
              </div>
            </div>
            <div className="inline-flex items-center shrink-0 rounded-lg bg-board border border-white/10 p-0.5">
              <button
                type="button"
                onClick={() => {
                  if (locale !== "tr") {
                    audio.playSelect();
                    haptic.light();
                    setLocale("tr");
                  }
                }}
                className={`px-3 min-h-[44px] text-xs font-medium rounded-md transition ${
                  locale === "tr" ? "bg-xo-x text-canvas font-semibold shadow-sm" : "text-muted hover:text-fg"
                }`}
              >
                Türkçe
              </button>
              <button
                type="button"
                onClick={() => {
                  if (locale !== "en") {
                    audio.playSelect();
                    haptic.light();
                    setLocale("en");
                  }
                }}
                className={`px-3 min-h-[44px] text-xs font-medium rounded-md transition ${
                  locale === "en" ? "bg-xo-x text-canvas font-semibold shadow-sm" : "text-muted hover:text-fg"
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Gelişmiş: nadir ayarlar. Hesap ve veri yönetimi burada, 2. seviye */}
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => {
              audio.playSelect();
              setShowAdvanced(!showAdvanced);
            }}
            className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5 hover:border-white/15 transition text-left"
          >
            <span className="text-xs font-medium text-fg">{tr ? "Gelişmiş" : "Advanced"}</span>
            <ChevronRight className={`w-4 h-4 text-muted transition-transform ${showAdvanced ? "rotate-90" : ""}`} />
          </button>
          {showAdvanced && (
            <div className="flex flex-col rounded-xl bg-canvas border border-white/5 divide-y divide-white/5">
              <button
                type="button"
                onClick={() => {
                  audio.playSelect();
                  onOpenHowToPlay();
                }}
                className="flex items-center justify-between p-3.5 text-left hover:bg-white/[0.03]"
              >
                <span className="text-xs text-fg">{dict.settings.howToPlay}</span>
                <ChevronRight className="w-4 h-4 text-muted" />
              </button>
              {process.env.NEXT_PUBLIC_HAS_ONLINE === "1" &&
                (onOpenAccountData ? (
                  <button
                    type="button"
                    onClick={() => {
                      audio.playSelect();
                      onOpenAccountData();
                    }}
                    className="flex items-center justify-between p-3.5 text-left hover:bg-white/[0.03]"
                  >
                    <span className="text-xs text-muted">{tr ? "Hesap ve Veri Yönetimi" : "Account and Data"}</span>
                    <ChevronRight className="w-4 h-4 text-muted" />
                  </button>
                ) : (
                  <Link
                    href="/delete-account"
                    onClick={() => audio.playSelect()}
                    className="flex items-center justify-between p-3.5 text-left hover:bg-white/[0.03]"
                  >
                    <span className="text-xs text-muted">{tr ? "Hesap ve Veri Yönetimi" : "Account and Data"}</span>
                    <ChevronRight className="w-4 h-4 text-muted" />
                  </Link>
                ))}
            </div>
          )}

          {/* Yasal ve Destek */}
          <button
            type="button"
            aria-expanded={showLegal}
            onClick={() => {
              audio.playSelect();
              setShowLegal(!showLegal);
            }}
            className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5 hover:border-white/15 transition text-left"
          >
            <span className="text-xs font-medium text-fg">{tr ? "Yasal ve Destek" : "Legal and Support"}</span>
            <ChevronRight className={`w-4 h-4 text-muted transition-transform ${showLegal ? "rotate-90" : ""}`} />
          </button>
          {showLegal && (
            <div className="flex flex-col rounded-xl bg-canvas border border-white/5 divide-y divide-white/5">
              <Link
                href="/privacy"
                onClick={() => audio.playSelect()}
                className="flex items-center justify-between p-3.5 text-left hover:bg-white/[0.03]"
              >
                <span className="text-xs text-fg">{dict.settings.privacyPolicy}</span>
                <ChevronRight className="w-4 h-4 text-muted" />
              </Link>
              <Link
                href="/terms"
                onClick={() => audio.playSelect()}
                className="flex items-center justify-between p-3.5 text-left hover:bg-white/[0.03]"
              >
                <span className="text-xs text-fg">{tr ? "Kullanım Koşulları" : "Terms of Use"}</span>
                <ChevronRight className="w-4 h-4 text-muted" />
              </Link>
              <Link
                href="/support"
                onClick={() => audio.playSelect()}
                className="flex items-center justify-between p-3.5 text-left hover:bg-white/[0.03]"
              >
                <span className="text-xs text-fg">{tr ? "Destek ve İletişim" : "Support & Contact"}</span>
                <ChevronRight className="w-4 h-4 text-muted" />
              </Link>
              <button
                type="button"
                aria-expanded={showAbout}
                onClick={() => {
                  audio.playSelect();
                  setShowAbout(!showAbout);
                }}
                className="flex items-center justify-between p-3.5 text-left hover:bg-white/[0.03]"
              >
                <span className="text-xs text-fg">{tr ? "Hakkında ve Lisanslar" : "About and Licenses"}</span>
                <ChevronRight className={`w-4 h-4 text-muted transition-transform ${showAbout ? "rotate-90" : ""}`} />
              </button>
              {showAbout && (
                <div className="p-3.5 space-y-1.5 text-[11px] text-muted leading-relaxed">
                  <p>
                    {tr
                      ? "Film ve kişi verisi: ağırlıklı olarak Wikidata (CC0 1.0). Uygulama kabuğu: Capacitor (MIT)."
                      : "Film and person data: mainly Wikidata (CC0 1.0). App shell: Capacitor (MIT)."}
                  </p>
                  <p>
                    {tr
                      ? "Crosscut, adı geçen kişi, marka ve yapımlarla bağlantılı veya onaylı değildir."
                      : "Crosscut is not affiliated with or endorsed by the individuals, brands, or productions mentioned."}
                  </p>
                  <p>Crosscut 1.1.0</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/10">
          <Button variant="secondary" onClick={onClose} className="w-full">
            {dict.common.close}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
