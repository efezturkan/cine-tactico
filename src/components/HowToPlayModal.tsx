"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { audio } from "@/utils/audio";
import { markGuideAsSeen } from "@/utils/guideStorage";
import { useTranslation } from "@/i18n";

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  if (!isOpen) return null;

  const handleDismiss = () => {
    audio.playSelect();
    markGuideAsSeen();
    onClose();
  };

  return (
    <div role="dialog" aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-canvas/90 select-none animate-in fade-in duration-150"
    >
      <div className="w-full max-w-sm max-h-[92dvh] rounded-2xl bg-board border border-white/10 p-5 sm:p-6 flex flex-col shadow-2xl relative">
        {/* Viewfinder corner brackets */}
        <div className="absolute top-2.5 left-2.5 w-2 h-2 border-t border-l border-white/20 pointer-events-none" />
        <div className="absolute top-2.5 right-2.5 w-2 h-2 border-t border-r border-white/20 pointer-events-none" />
        <div className="absolute bottom-2.5 left-2.5 w-2 h-2 border-b border-l border-white/20 pointer-events-none" />
        <div className="absolute bottom-2.5 right-2.5 w-2 h-2 border-b border-r border-white/20 pointer-events-none" />


        {/* Title (Serif, Alt başlık kaldırıldı) */}
        <div className="text-center my-1.5">
          <h2 className="text-[26px] font-bold tracking-[-0.02em] text-fg">
            {isEn ? "How to play?" : "Nasıl oynanır?"}
          </h2>
        </div>

        {/* 3 Parça Tek Kartta (İç içe kutular ve numara daireleri kaldırıldı) */}
        <div className="flex flex-col my-3 min-h-0 overflow-y-auto">
          {/* a) Kesişim Görseli: 2x2 Mini Düzen */}
          <div className="pb-3.5 border-b border-white/5 flex flex-col items-center">
            <div className="grid grid-cols-2 gap-1.5 w-full max-w-[210px] items-center justify-center">
              {/* Boş köşe */}
              <div className="h-9 rounded-lg border border-transparent flex items-center justify-center opacity-30 text-muted font-mono text-xs">
                ✕
              </div>
              {/* Sütun Kriteri */}
              <div className="h-9 px-2 rounded-lg bg-canvas border border-white/10 flex items-center justify-center text-center">
                <span className="text-[11px] font-sans font-bold text-muted truncate">
                  C. Nolan
                </span>
              </div>
              {/* Satır Kriteri */}
              <div className="h-9 px-2 rounded-lg bg-canvas border border-white/10 flex items-center justify-center text-center">
                <span className="text-[11px] font-sans font-bold text-muted truncate">
                  L. DiCaprio
                </span>
              </div>
              {/* Kesişim Hücresi (Altın çerçeveli, içinde film adı) */}
              <div className="h-9 px-2 rounded-lg bg-cell border border-xo-x ring-1 ring-xo-x/35 flex items-center justify-center text-center">
                <span className="text-[13px] font-semibold text-xo-x truncate">
                  Inception
                </span>
              </div>
            </div>
            <p className="text-xs text-muted text-center mt-2.5">
              {isEn ? "Find the film shared by row and column." : "Satır ve sütunun ortak filmini bul."}
            </p>
          </div>

          {/* b) İnce Altın Süre Çubuğu (%72 Dolu) */}
          <div className="py-3.5 border-b border-white/5 flex flex-col items-center">
            <div className="w-full max-w-[200px] h-1.5 bg-canvas rounded-full overflow-hidden border border-white/5">
              <div
                className="h-full bg-xo-x rounded-full"
                style={{ width: "72%" }}
              />
            </div>
            <p className="text-xs text-muted text-center mt-2">
              {isEn ? "You have 12 seconds." : "12 saniyen var."}
            </p>
          </div>

          {/* c) Üç Mini 3x3 Kadraj (Yatay, Dikey, Çapraz) */}
          <div className="pt-3.5 flex flex-col items-center">
            <div className="flex items-center justify-center gap-3 sm:gap-4">
              {/* 1. Yatay Hat */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-canvas border border-white/10 shrink-0">
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-x anim-mini-win-pulse" style={{ animationDelay: "0ms" }} />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-x anim-mini-win-pulse" style={{ animationDelay: "180ms" }} />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-x anim-mini-win-pulse" style={{ animationDelay: "360ms" }} />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-o/65" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-o/65" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
              </div>

              {/* 2. Dikey Hat */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-canvas border border-white/10 shrink-0">
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-x anim-mini-win-pulse" style={{ animationDelay: "0ms" }} />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-o/65" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-o/65" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-x anim-mini-win-pulse" style={{ animationDelay: "180ms" }} />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-x anim-mini-win-pulse" style={{ animationDelay: "360ms" }} />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
              </div>

              {/* 3. Çapraz Hat */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-canvas border border-white/10 shrink-0">
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-x anim-mini-win-pulse" style={{ animationDelay: "0ms" }} />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-o/65" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-x anim-mini-win-pulse" style={{ animationDelay: "180ms" }} />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-o/65" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-cell" />
                <div className="w-3.5 h-3.5 rounded-[2px] bg-xo-x anim-mini-win-pulse" style={{ animationDelay: "360ms" }} />
              </div>
            </div>
            <p className="text-xs text-muted text-center mt-2.5">
              {isEn ? "Three cells in a row, column, or diagonal: Scene's yours." : "Yatay, dikey ya da çapraz üç kare: Sahne senin."}
            </p>
          </div>

          {/* d) Diğer modlar: mod başına tek cümle */}
          <ul className="mt-3.5 pt-3.5 border-t border-white/5 space-y-1.5 text-[11px] leading-snug text-muted">
            <li>
              <span className="font-bold text-fg">{isEn ? "Wrong / Timeout: " : "Yanlış / Süre dolumu: "}</span>
              {isEn ? "turn passes without burning the square. 6 misses in a row ends the duel." : "kare yanmaz, sıra rakibe geçer. Art arda 6 boş hamle düelloyu bitirir."}
            </li>
            <li>
              <span className="font-bold text-fg">{isEn ? "Reverse Cut: " : "Ters Kadraj: "}</span>
              {isEn ? "name the actor in both films. No lines, most squares wins." : "iki filmin ortak oyuncusunu yaz. Çizgi yok, çok kare alan kazanır."}
            </li>
            <li>
              <span className="font-bold text-fg">{isEn ? "Curated & 8 Collections: " : "Tematik & 8 Seçki: "}</span>
              {isEn ? "theme × genre clues. Every collection deals a fresh 3×3 each match." : "tema × tür ipuçları. Her seçki, her maçta yeni bir 3×3 dağıtır."}
            </li>
            <li>
              <span className="font-bold text-fg">{isEn ? "Daily Reel: " : "Günün Kadrajı: "}</span>
              {isEn ? "solo, one try per square, builds your daily streak." : "tek başına, kare başına tek hak, günlük serini kurar."}
            </li>
            <li>
              <span className="font-bold text-fg">{isEn ? "Golden Reel & Private Room 1v1: " : "Altın Makara & Özel Salon 1v1: "}</span>
              {isEn ? "no line? one last question decides. Invite a friend with a 6-character code." : "hat çıkmazsa tek soru belirler. Arkadaşını 6 haneli kodla davet et."}
            </li>
          </ul>
        </div>

        {/* Ana Buton (Tek buton: ANLADIM) */}
        <Button variant="primary" onClick={handleDismiss} className="w-full mt-2 shrink-0">
          {isEn ? "GOT IT" : "ANLADIM"}
        </Button>
      </div>
    </div>
  );
};

export default HowToPlayModal;
