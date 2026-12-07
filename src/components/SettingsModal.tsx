"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { audio } from "@/utils/audio";
import { haptic, setHapticEnabled } from "@/utils/haptics";
import {
  Volume2,
  VolumeX,
  Smartphone,
  Sliders,
  HelpCircle,
  Shield,
  FileText,
  Info,
  ChevronRight,
  Globe,
  Mail,
  Trash2,
} from "lucide-react";
import { useTranslation } from "@/i18n";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  muted: boolean;
  onToggleMute?: () => void;
  onOpenSalonLight: () => void;
  onOpenHowToPlay: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  muted,
  onToggleMute,
  onOpenSalonLight,
  onOpenHowToPlay,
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
  const [volume, setVolumeState] = useState<number>(() => Math.round(audio.getVolume() * 100));
  const [showTerms, setShowTerms] = useState<boolean>(false);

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
        <div className="lg:hidden w-10 h-1 rounded-full bg-white/20 mx-auto mb-3 shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h2 className="font-serif text-lg font-bold text-fg">
              {dict.settings.title}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {dict.settings.subtitle}
            </p>
          </div>
        </div>

        {/* Settings List */}
        <div className="flex flex-col gap-2 py-4 overflow-y-auto max-h-[60vh] lg:max-h-[78vh]">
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

          {/* 4. Salon Işığı Satırı */}
          <button
            type="button"
            onClick={() => {
              audio.playSelect();
              onOpenSalonLight();
            }}
            className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5 hover:border-white/15 transition active:scale-[0.99] text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cell flex items-center justify-center text-xo-x">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-medium text-fg block">{dict.settings.salonLight}</span>
                <span className="text-[11px] text-muted">{dict.settings.salonLightSub}</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted" />
          </button>

          {/* 5. Nasıl Oynanır Satırı */}
          <button
            type="button"
            onClick={() => {
              audio.playSelect();
              onOpenHowToPlay();
            }}
            className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5 hover:border-white/15 transition active:scale-[0.99] text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cell flex items-center justify-center text-muted">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-medium text-fg block">{dict.settings.howToPlay}</span>
                <span className="text-[11px] text-muted">{dict.settings.howToPlaySub}</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted" />
          </button>

          {/* 6. Gizlilik Politikası (Capacitor WKWebView uyumlu Next.js Link) */}
          <Link
            href="/privacy"
            onClick={() => audio.playSelect()}
            className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5 hover:border-white/15 transition text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cell flex items-center justify-center text-muted">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-medium text-fg block">{dict.settings.privacyPolicy}</span>
                <span className="text-[11px] text-muted">{dict.settings.privacyPolicySub}</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted" />
          </Link>

          {/* 6. Kullanım Koşulları */}
          <button
            type="button"
            onClick={() => {
              audio.playSelect();
              setShowTerms(!showTerms);
            }}
            className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5 hover:border-white/15 transition text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cell flex items-center justify-center text-muted">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-medium text-fg block">
                  {locale === "tr" ? "Kullanım Koşulları" : "Terms of Use"}
                </span>
                <span className="text-[11px] text-muted">
                  {locale === "tr" ? "Hizmet şartları ve kurallar" : "Service terms and rules"}
                </span>
              </div>
            </div>
            <ChevronRight className={`w-4 h-4 text-muted transition-transform ${showTerms ? "rotate-90" : ""}`} />
          </button>

          {showTerms && (
            <div className="p-3 rounded-xl bg-canvas border border-white/5 text-[11px] text-muted leading-relaxed">
              {process.env.NEXT_PUBLIC_HAS_ONLINE === "1"
                ? locale === "tr"
                  ? "Crosscut, sinemaseverler için geliştirilmiş taktik bir sinema oyunudur. Profilin ve günlük kayıtların kendi tarayıcında saklanır; isteğe bağlı çevrimiçi odalarda yalnızca geçici maç verisi işlenir. Bulmacalarda adı geçen stüdyolar, filmler veya kişilerle bağlantılı değildir."
                  : "Crosscut is a tactical cinema game. Your profile and daily records stay in your browser; optional online rooms temporarily process match data only. It is not affiliated with or endorsed by any studio, film, or person named in its puzzles."
                : locale === "tr"
                ? "Crosscut, sinemaseverler için geliştirilmiş çevrimdışı bir taktik oyunudur. Profilin ve oyun kayıtların yalnızca kendi cihazında saklanır; bulmacalarda adı geçen stüdyolar, filmler veya kişilerle bağlantılı değildir."
                : "Crosscut is an offline tactical cinema game. Your profile and game records stay solely on your device; it is not affiliated with or endorsed by any studio, film, or person named in its puzzles."}
              {process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && (
                <Link href="/terms" className="block mt-2 text-xo-x underline">
                  {locale === "tr" ? "Tam metin ve topluluk kuralları" : "Full text and community rules"}
                </Link>
              )}
            </div>
          )}

          {/* 6b. Destek & İletişim (Katman 3) */}
          <Link
            href="/support"
            onClick={() => audio.playSelect()}
            className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5 hover:border-white/15 transition text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cell flex items-center justify-center text-muted">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-medium text-fg block">
                  {locale === "tr" ? "Destek ve İletişim" : "Support & Contact"}
                </span>
                <span className="text-[11px] text-muted">
                  {locale === "tr" ? "Yardım, hata bildirimi ve geri bildirim" : "Help, bug reports, and feedback"}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted" />
          </Link>

          {process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && (
            <Link
              href="/delete-account"
              onClick={() => audio.playSelect()}
              className="flex items-center justify-between p-3.5 rounded-xl bg-canvas border border-white/5 hover:border-white/15 transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cell flex items-center justify-center text-muted">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-medium text-fg block">
                    {locale === "tr" ? "Hesap ve Veri Silme" : "Delete Account"}
                  </span>
                  <span className="text-[11px] text-muted">
                    {locale === "tr" ? "Çevrimiçi hesabını kalıcı olarak kapat" : "Permanently close your online account"}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted" />
            </Link>
          )}

          {/* 7. Lisanslar: yalnızca paketteki yazı tipleri ve veri kaynağı. Görsel/portre atfı yoktur. */}
          <div className="p-3.5 rounded-xl bg-canvas border border-white/5 space-y-1.5">
            <span className="text-[11px] font-bold text-fg block">
              {locale === "tr" ? "Lisanslar" : "Licenses"}
            </span>
            <p className="text-[11px] text-muted leading-relaxed">
              {locale === "tr" ? "Film ve kişi verisi: ağırlıklı olarak Wikidata (CC0 1.0)." : "Film and person data: mainly Wikidata (CC0 1.0)."}
            </p>
            <p className="text-[11px] text-muted leading-relaxed">
              {locale === "tr" ? "Uygulama kabuğu: Capacitor (MIT)." : "App shell: Capacitor (MIT)."}
            </p>
          </div>

          {/* 8. Hakkında */}
          <div className="p-3.5 rounded-xl bg-canvas border border-white/5">
            <div className="flex items-center gap-2 mb-1">
              <Info className="w-3.5 h-3.5 text-muted" />
              <span className="text-[11px] font-bold text-fg">Crosscut v1.1.0 (35MM)</span>
            </div>
            <p className="text-[11px] text-muted leading-relaxed">
              {locale === "tr"
                ? "Film verileri açık kaynaklardan derlenmiştir. Crosscut, adı geçen kişi, marka ve yapımlarla bağlantılı veya onaylı değildir."
                : "Film metadata is compiled from open sources. Crosscut is not affiliated with or endorsed by the individuals, brands, or productions mentioned."}
            </p>
          </div>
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
