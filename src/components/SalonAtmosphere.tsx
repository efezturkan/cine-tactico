"use client";

import React, { useEffect } from "react";
import { applySalonConfigToDom, getSavedSalonConfig } from "@/utils/salonConfig";

const GRAIN_SVG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/**
 * Salon Işığı'nın tek uygulama noktası. Uygulamanın en üstünde bir kez monte edilir;
 * Gişe, Vizyondakiler, Sinefil Kartı ve oyun ekranı aynı ışığı paylaşır.
 * Katmanlar modal'ların (z-50) altında, içerik ve alt barın (z-40) üstündedir.
 * Projeksiyon huzması yalnızca ana sayfada (data-view="HOME") görünür; mod seçimi, oda ve profil ekranlarında içeriğin üstüne ışık lekesi düşürmesin diye gizlenir.
 * Maç sırasında (html[data-view="GAME"]) katman hiç çizilmez (globals.css): süre baskısı altında okunabilirlik
 * hiçbir ayarla bozulamaz ve dört tam ekran katman GPU'da boşuna birleştirilmez. Blend modu kullanılmaz (iOS WebView'da pahalı).
 */
export const SalonAtmosphere: React.FC = () => {
  useEffect(() => {
    applySalonConfigToDom(getSavedSalonConfig());
  }, []);

  // Web: ışık sayfanın arkasında, ilk ekran yüksekliğinde sabit durur; kaydırınca içerikle gider, üstüne tam ekran katman çizilmez.
  if ((process.env.NEXT_PUBLIC_APP_TARGET === "web")) {
    return (
      <div aria-hidden="true" className="salon-atmosphere pointer-events-none absolute inset-x-0 top-0 h-[100svh] -z-10 overflow-hidden">
        <div className="absolute inset-0" style={{ background: "var(--salon-tint, transparent)" }} />
        <div
          className="salon-beam absolute inset-0"
          style={{
            clipPath: "polygon(38% 0%, 62% 0%, 100% 100%, 0% 100%)",
            background: "linear-gradient(to bottom, var(--salon-beam, #F2D9A0) 0%, transparent 75%)",
            opacity: "var(--salon-beam-opacity, 0.09)",
          }}
        />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="salon-atmosphere pointer-events-none fixed inset-0 z-[45] overflow-hidden">
      {/* 1. Salonun ışık rengi */}
      <div className="absolute inset-0" style={{ background: "var(--salon-tint, transparent)" }} />

      {/* 2. Projeksiyon huzması (üstten aşağı). Yalnızca ana sayfada görünür (globals.css): diğer ekranlarda içeriğin üstüne ışık lekesi düşürür. */}
      <div
        className="salon-beam absolute inset-0"
        style={{
          clipPath: "polygon(38% 0%, 62% 0%, 100% 100%, 0% 100%)",
          background: "linear-gradient(to bottom, var(--salon-beam, #F2D9A0) 0%, transparent 75%)",
          opacity: "var(--salon-beam-opacity, 0.09)",
        }}
      />

      {/* 3. Loşluk: düz kısma + kenar vinyeti */}
      <div className="absolute inset-0 bg-black" style={{ opacity: "calc(var(--salon-dim-flat, 0.0675) * var(--salon-ctx-dim, 1))" }} />
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 80% 70% at 50% 45%, transparent 35%, #000 130%)",
          opacity: "calc(var(--salon-dim-vignette, 0.1875) * var(--salon-ctx-dim, 1))",
        }}
      />

      {/* 4. 35mm gren */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: GRAIN_SVG,
          backgroundSize: "160px 160px",
          opacity: "calc(var(--salon-grain-opacity, 0.028) * var(--salon-ctx-grain, 1))",
        }}
      />
    </div>
  );
};

export default SalonAtmosphere;
