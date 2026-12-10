import React from "react";
import { BRAND_NAME } from "@/config/brand";

/** Kilitli yatay lockup: 35mm amblem + noktasız, geniş aralıklı CROSSCUT (vektör, public/brand-lockup.svg). Ham metin ve ortadaki nokta yok. */
export const LOCKUP_SRC = "/brand-lockup.svg";
export const LOCKUP_RATIO = 3109 / 758;

export function BrandLockup({ height = 28, className = "" }: { height?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- statik vektör, Next görsel hattına gerek yok
    <img
      src={LOCKUP_SRC}
      alt={BRAND_NAME}
      height={height}
      width={Math.round(height * LOCKUP_RATIO)}
      draggable={false}
      className={`block select-none max-w-full ${className}`}
      style={{ height, width: "auto" }}
    />
  );
}
