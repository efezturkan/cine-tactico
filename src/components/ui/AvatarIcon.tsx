import React from "react";

/**
 * Oyuncu avatarı: adın baş harfi + renk halkası (Apple Contacts / Game Center dili).
 * `id` yalnızca rengi seçer; kayıtlı avatarId değerleri değişmedi.
 */
export const AVATAR_COLORS: Record<string, string> = {
  avatar_director: "#FF9F0A",
  avatar_actor: "#FFD60A",
  avatar_lens: "#38BDF8",
  avatar_scifi: "#9A8FD8",
  avatar_noir: "#A1A1A6",
  avatar_popcorn: "#FF8A65",
  avatar_camera: "#5FB3A8",
  avatar_oscar: "#C7A27A",
  avatar_ticket: "#FF6482",
  avatar_3dglasses: "#64D2FF",
  avatar_totem: "#BF5AF2",
  avatar_vhs: "#40C8E0",
};

export function avatarColor(id?: string): string {
  return (id && AVATAR_COLORS[id]) || AVATAR_COLORS.avatar_director;
}

export function avatarInitial(name?: string): string {
  const first = Array.from((name ?? "").trim()).find(ch => (ch.toLowerCase() !== ch.toUpperCase() || /[0-9]/.test(ch)));
  return first ? first.toLocaleUpperCase("tr") : "C";
}

export function AvatarIcon({
  id,
  name,
  className = "w-full h-full rounded-xl",
}: {
  id?: string;
  name?: string;
  className?: string;
}) {
  const color = avatarColor(id);
  const radiusFallback = className.includes("rounded") ? "" : "rounded-md";

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden select-none shrink-0 ${radiusFallback} ${className}`}
      style={{
        backgroundColor: "#1C1C1E",
        boxShadow: `inset 0 0 0 2px ${color}`,
      }}
    >
      <svg viewBox="0 0 100 100" className="block w-full h-full" focusable="false">
        <text
          x="50"
          y="50"
          textAnchor="middle"
          dominantBaseline="central"
          fill={color}
          fontSize="50"
          fontWeight="600"
          fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif"
        >
          {avatarInitial(name)}
        </text>
      </svg>
    </div>
  );
}
