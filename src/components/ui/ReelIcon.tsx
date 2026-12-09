import React from "react";

/** Makara: tek 35mm film makarası (dış flanş, 5 perforasyon deliği, göbek). 14-24 px aralığında okunur; metin sembolü kullanılmaz. */
export const REEL_PATH =
  "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM9.65 6.3a2.35 2.35 0 1 0 4.7 0a2.35 2.35 0 1 0-4.7 0ZM15.07 10.24a2.35 2.35 0 1 0 4.7 0a2.35 2.35 0 1 0-4.7 0ZM13 16.61a2.35 2.35 0 1 0 4.7 0a2.35 2.35 0 1 0-4.7 0ZM6.3 16.61a2.35 2.35 0 1 0 4.7 0a2.35 2.35 0 1 0-4.7 0ZM4.23 10.24a2.35 2.35 0 1 0 4.7 0a2.35 2.35 0 1 0-4.7 0ZM10.3 12a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0Z";

export function ReelIcon({ className, size = 16, label }: { className?: string; size?: number; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      data-reel=""
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={REEL_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
