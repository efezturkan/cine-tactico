import React from "react";
import { buildRecentSlots, type RecentSlot } from "../recent";

const WIN = "#FF9F0A";
const MUTED = "#98989D"; // #121216 üzerinde 6:1 (WCAG 1.4.11 en az 3:1)
const EMPTY = "#636366"; // #121216 üzerinde 3.2:1

/** Slot şekli renge bağlı değil: galibiyet dolu daire, mağlubiyet halka, beraberlik yatay çizgi, oynanmamış küçük nokta. */
function Slot({ s, label }: { s: RecentSlot; label: string }) {
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} role="img" aria-label={label} data-slot={s ?? "empty"} focusable="false">
      {s === "W" && <circle cx="8" cy="8" r="6.5" fill={WIN} />}
      {s === "L" && <circle cx="8" cy="8" r="5.5" fill="none" stroke={MUTED} strokeWidth="2" />}
      {s === "D" && <rect x="2.5" y="6.75" width="11" height="2.5" rx="1.25" fill={MUTED} />}
      {s === null && <circle cx="8" cy="8" r="2" fill={EMPTY} />}
    </svg>
  );
}

export function RecentDuels({ results, isEn, className }: { results: readonly unknown[] | undefined | null; isEn: boolean; className?: string }) {
  const slots = buildRecentSlots(results);
  const name = (s: RecentSlot) => (s === "W" ? (isEn ? "Win" : "Galibiyet") : s === "L" ? (isEn ? "Loss" : "Mağlubiyet") : s === "D" ? (isEn ? "Draw" : "Beraberlik") : isEn ? "Not played yet" : "Henüz oynanmadı");
  const played = slots.filter((x) => x !== null).length;
  const group = isEn ? `Last 5 duels, ${played} played` : `Son 5 düello, ${played} oynandı`;
  return (
    <div role="group" aria-label={group} data-testid="recent-duels" className={`inline-flex items-center gap-1.5 ${className ?? ""}`}>
      {slots.map((s, i) => <Slot key={i} s={s} label={name(s)} />)}
    </div>
  );
}
