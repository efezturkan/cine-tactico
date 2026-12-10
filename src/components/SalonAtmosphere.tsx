"use client";

import React, { useEffect } from "react";
import { applySalonConfigToDom, getSavedSalonConfig } from "@/utils/salonConfig";

const GRAIN_SVG = `url("data:image/svg+xml,%3Csvg width='16' height='16' viewBox='0 0 16 16' xmlns='http://www.w3.org/2000/svg'%3E%3Crect x='2' y='3' width='1' height='1' fill='%23ffffff' fill-opacity='0.35'/%3E%3Crect x='11' y='1' width='1' height='1' fill='%23000000' fill-opacity='0.45'/%3E%3Crect x='7' y='9' width='1' height='1' fill='%23ffffff' fill-opacity='0.28'/%3E%3Crect x='14' y='13' width='1' height='1' fill='%23000000' fill-opacity='0.4'/%3E%3Crect x='4' y='14' width='1' height='1' fill='%23ffffff' fill-opacity='0.22'/%3E%3C/svg%3E")`;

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

  return (
    <div aria-hidden="true" className="salon-atmosphere pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* 1. Salonun ışık rengi */}
      <div className="absolute inset-0" style={{ background: "var(--salon-tint, transparent)" }} />

      {/* 2. Merkeze simetrik yumusak radyal projeksiyon huzmesi (clipPath polygon yerine 60fps radyal) */}
      <div
        className="salon-beam absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 74% 52% at 50% 0%, var(--salon-beam, #F2D9A0) 0%, transparent 72%)",
          opacity: "var(--salon-beam-opacity, 0.09)",
          transition: "opacity 220ms ease",
        }}
      />

      {/* 3. Loşluk: düz kısma + kenar vinyeti */}
      <div className="absolute inset-0 bg-black" style={{ opacity: "calc(var(--salon-dim-flat, 0.0675) * var(--salon-ctx-dim, 1))", transition: "opacity 220ms ease" }} />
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
          transition: "opacity 220ms ease",
        }}
      />
    </div>
  );
};

export default SalonAtmosphere;
