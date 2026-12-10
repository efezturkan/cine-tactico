import React from "react";

/** Tek alev: Günlük seri her yerde bu bileşenle gösterilir (emoji veya kütüphane ikonu yok). Aktif seri kehribar, sönük/0 seri nötr gri. */
export const FLAME_PATH =
  "M12 2.2c.9 3.2 5.6 5.7 5.6 11a5.6 5.6 0 0 1-11.2 0c0-2.3.9-4 2.1-5.2.2 1.8 1 2.7 2.1 3.2-.4-3.4.2-6.4 1.4-9Z";

export const FLAME_ACTIVE = "#FF9F0A";
export const FLAME_IDLE = "#8E8E93";
export const FLAME_GOLD = "#FFC857";

/** Seri kademesi: 0 sönük gri, 1-2 temiz kehribar, 3-6 hafif kenar/iç ışıma, 7+ ince kehribar-altın parlama ve sakin nefes. */
export type FlameTier = "idle" | "base" | "warm" | "glow";
export function flameTier(streak: number): FlameTier {
  return !(streak > 0) ? "idle" : streak < 3 ? "base" : streak < 7 ? "warm" : "glow";
}

export function FlameIcon({ active, streak, size = 16, className, label }: { active?: boolean; streak?: number; size?: number; className?: string; label?: string }) {
  const tier: FlameTier = streak !== undefined ? flameTier(streak) : active ? "base" : "idle";
  const on = tier !== "idle";
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      data-flame={on ? "active" : "idle"}
      data-flame-tier={tier}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      style={{ overflow: "visible" }}
    >
      {tier === "glow" && (
        <path d={FLAME_PATH} fill="none" stroke={FLAME_GOLD} strokeWidth="1.6" strokeLinejoin="round" className="flame-breath" />
      )}
      {tier === "warm" && <path d={FLAME_PATH} fill="none" stroke={FLAME_ACTIVE} strokeOpacity="0.45" strokeWidth="1.8" strokeLinejoin="round" />}
      <path d={FLAME_PATH} fill={on ? FLAME_ACTIVE : FLAME_IDLE} />
      {(tier === "warm" || tier === "glow") && (
        <path d="M12 9.4c.5 1.7 2.6 2.8 2.6 5.3a2.6 2.6 0 0 1-5.2 0c0-1 .4-1.8 1-2.4.1.8.5 1.2 1 1.4-.2-1.5 0-2.9.6-4.3Z" fill={tier === "glow" ? FLAME_GOLD : "#FFD28A"} fillOpacity="0.85" />
      )}
    </svg>
  );
}
