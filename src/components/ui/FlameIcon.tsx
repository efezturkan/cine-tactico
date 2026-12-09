import React from "react";

/** Tek alev: Günlük seri her yerde bu bileşenle gösterilir (emoji veya kütüphane ikonu yok). Aktif seri kehribar, sönük/0 seri nötr gri. */
export const FLAME_PATH =
  "M12 2.2c.9 3.2 5.6 5.7 5.6 11a5.6 5.6 0 0 1-11.2 0c0-2.3.9-4 2.1-5.2.2 1.8 1 2.7 2.1 3.2-.4-3.4.2-6.4 1.4-9Z";

export const FLAME_ACTIVE = "#FF9F0A";
export const FLAME_IDLE = "#8E8E93";

export function FlameIcon({ active, size = 16, className, label }: { active: boolean; size?: number; className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      data-flame={active ? "active" : "idle"}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={FLAME_PATH} fill={active ? FLAME_ACTIVE : FLAME_IDLE} />
    </svg>
  );
}
