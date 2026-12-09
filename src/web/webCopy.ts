/**
 * Web'e özel metinler (iOS paketine girmez: yalnızca `process.env.NEXT_PUBLIC_APP_TARGET === "web"` dalları bu modülü kullanır).
 * Dil: arayüz dilinden gelen "tr" | "en".
 */
import type { RarityTier } from "@/core";
import type { CultBand } from "./cultScore";

export type WebLocale = "tr" | "en";

const BAND: Record<WebLocale, Record<CultBand, string>> = {
  en: { MAINSTREAM: "Mainstream", REGULAR: "Regular", DEEP_CUT: "Deep cut", CULT: "Cult pick", LEGEND: "Legend" },
  tr: { MAINSTREAM: "Ana akım", REGULAR: "Düzenli", DEEP_CUT: "Derin seçki", CULT: "Kült seçim", LEGEND: "Efsane" },
};

const TIER: Record<WebLocale, Record<RarityTier, string>> = {
  en: { COMMON: "Common", UNCOMMON: "Uncommon", RARE: "Rare", EPIC: "Epic", LEGENDARY: "Legendary" },
  tr: { COMMON: "Yaygın", UNCOMMON: "Seyrek", RARE: "Nadir", EPIC: "Destansı", LEGENDARY: "Efsanevi" },
};

export function cultCopy(locale: WebLocale) {
  const en = locale === "en";
  return {
    title: en ? "Cult Score" : "Cult Skoru",
    hint: en ? "Higher means rarer picks." : "Yüksek skor, daha seyrek seçimler demek.",
    band: (b: CultBand) => BAND[locale][b],
    tier: (t: RarityTier) => TIER[locale][t],
    rarest: en ? "Rarest pick" : "En nadir seçim",
    fromCells: (n: number) => (en ? `from ${n} ${n === 1 ? "cell" : "cells"}` : `${n} kareden`),
    noCells: en ? "No cells won" : "Kare alınmadı",
    shareLine: (score: number, band: string) => `${en ? "Cult Score" : "Cult Skoru"} ${score} · ${band}`,
  };
}
