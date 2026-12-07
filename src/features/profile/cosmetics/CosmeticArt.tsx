import React from "react";
import { TIERS } from "@/core/progression/rating";
import { CATALOG } from "@/core/progression/shop";
import { useCosmetics, type CosmeticLabel } from "./cosmeticsStore";

/** Halka: kutunun dışına 3-4 px'lik bir kuşak çizer, içi boş (mask). Kutunun köşe yarıçapını `rounded` sınıfı belirler. */
const RING_BASE: React.CSSProperties = {
  WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  maskComposite: "exclude",
};

const FRAME_STYLE: Record<string, { pad: number; style: React.CSSProperties; glow?: string }> = {
  // Film şeridi: koyu şerit, bej delik sırası
  frame_film: {
    pad: 4,
    style: { background: "radial-gradient(circle, #efe3c6 0 1.1px, transparent 1.5px) 0 0 / 6px 6px, #17140f" },
  },
  // Altın makara: konik altın ışıltısı
  frame_gold: {
    pad: 3,
    style: { background: "conic-gradient(from 210deg, #7a5410, #f4d27a, #b88418, #fff0b8, #8a6112, #e8c060, #7a5410)" },
    glow: "0 0 10px rgba(232,192,96,0.35)",
  },
  // Neon tabela: sıcak ampuller, amber ışıma
  frame_neon: {
    pad: 4,
    style: { background: "radial-gradient(circle, #fff3c8 0 1.3px, rgba(255,159,10,0.9) 1.7px, transparent 2.6px) 0 0 / 7px 7px, #2a1500" },
    glow: "0 0 12px rgba(255,159,10,0.55)",
  },
};

/** Avatarın (veya herhangi bir kutunun) çevresine takılı çerçeveyi çizer. `rounded` kutununkiyle aynı olmalı. */
export function FrameRing({ frameId, rounded = "rounded-xl" }: { frameId?: string; rounded?: string }) {
  const f = frameId ? FRAME_STYLE[frameId] : undefined;
  if (!f) return null;
  return (
    <span
      aria-hidden="true"
      data-cosmetic-frame={frameId}
      className={`pointer-events-none absolute ${rounded}`}
      style={{ inset: -f.pad, padding: f.pad, boxShadow: f.glow, ...RING_BASE, ...f.style }}
    />
  );
}

/** Takılı çerçeveyi otomatik okuyan sarmalayıcı. Çocuğun kendi kenarlığı ve yuvarlaklığı aynen kalır. */
export function EquippedFrame({ children, rounded = "rounded-xl", className = "" }: { children: React.ReactNode; rounded?: string; className?: string }) {
  const { equipped } = useCosmetics();
  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      {children}
      <FrameRing frameId={equipped.frame} rounded={rounded} />
    </span>
  );
}

/** Mühür: avatarın köşesine oturan küçük rozet. */
export function SealBadge({ sealId, size = 24 }: { sealId?: string; size?: number }) {
  if (sealId !== "seal_clap" && sealId !== "seal_reel") return null;
  const isClap = sealId === "seal_clap";
  return (
    <span
      aria-hidden="true"
      data-cosmetic-seal={sealId}
      className="inline-flex items-center justify-center rounded-full border border-[#e8c060]/60 bg-[#14110a] shadow"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none" stroke="#e8c060" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {isClap ? (
          <>
            <rect x="4" y="10" width="16" height="9" rx="1.2" />
            <path d="M4 10 L6.2 5.2 L20 8.4 L20 10" />
            <path d="M8.4 6.1 L10.4 10 M13 7.1 L15 10" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="12" cy="6.8" r="1.2" /><circle cx="12" cy="17.2" r="1.2" />
            <circle cx="6.8" cy="12" r="1.2" /><circle cx="17.2" cy="12" r="1.2" />
          </>
        )}
      </svg>
    </span>
  );
}

/** Kart teması. Yalnızca arka plan ve ince bir kenar; metin kontrastı bozulmaz. */
export function themeStyle(themeId?: string): React.CSSProperties | undefined {
  if (themeId === "theme_noir") {
    return { background: "linear-gradient(180deg, #202022 0%, #0c0c0d 100%)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.12), inset 0 1px 0 rgba(255,255,255,0.16)" };
  }
  if (themeId === "theme_tech") {
    return {
      background: "linear-gradient(90deg, #2bb3c0 0 33.3%, #d2467f 33.3% 66.6%, #e6c13a 66.6% 100%) top / 100% 3px no-repeat, #141416",
      boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.10)",
    };
  }
  return undefined;
}

function seasonTitle(id: string, isEn: boolean): string | null {
  const m = /^title_s(\d+)_t([1-6])$/.exec(id);
  if (!m) return null;
  const t = TIERS[Number(m[2]) - 1];
  if (!t) return null;
  return isEn ? `Season ${m[1]} · ${t.en}` : `Sezon ${m[1]} · ${t.tr}`;
}

export function titleText(titleId: string | undefined, labels: Record<string, CosmeticLabel>, isEn: boolean): string | null {
  if (!titleId) return null;
  const l = labels[titleId];
  if (l) return isEn ? l.en : l.tr;
  return seasonTitle(titleId, isEn);
}

/** Adın altındaki unvan satırı. */
export function EquippedTitle({ isEn, className = "" }: { isEn: boolean; className?: string }) {
  const { equipped, labels } = useCosmetics();
  const text = titleText(equipped.title, labels, isEn);
  if (!text) return null;
  return <span data-cosmetic-title={equipped.title} className={`text-[11px] font-serif italic text-[#e8c060] leading-tight ${className}`}>{text}</span>;
}

/** Rakibin unvanı: etiket tablosu yerine katalogdan okunur (sunucu yalnız öğe kimliği yollar). */
export function OpponentTitle({ id, isEn }: { id: string; isEn: boolean }) {
  const item = CATALOG.find((i) => i.id === id);
  const text = item ? (isEn ? item.en : item.tr) : seasonTitle(id, isEn);
  if (!text) return null;
  return <span data-cosmetic-title={id} className="block text-[10px] font-serif italic text-[#e8c060] leading-tight">{text}</span>;
}
