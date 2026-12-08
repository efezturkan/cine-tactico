import React from "react";
import { CATALOG } from "@/core/progression/shop";
import { seasonTitle } from "./CosmeticArt";

/** Rakibin unvanı: etiket tablosu yerine katalogdan okunur (sunucu yalnız öğe kimliği yollar). */
export function OpponentTitle({ id, isEn }: { id: string; isEn: boolean }) {
  const item = CATALOG.find((i) => i.id === id);
  const text = item ? (isEn ? item.en : item.tr) : seasonTitle(id, isEn);
  if (!text) return null;
  return <span data-cosmetic-title={id} className="block text-[10px] font-semibold tracking-wide text-gilt leading-tight">{text}</span>;
}
