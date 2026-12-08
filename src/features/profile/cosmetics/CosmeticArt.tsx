import React from "react";
import { TIERS } from "@/core/progression/rating";
import { useCosmetics, type CosmeticLabel } from "./cosmeticsStore";

/*
 * Çerçeveler: SVG, yalnız token, ışıma ve gölge yok. Halka kutunun DIŞINA çizilir (kutu boyutu değişmez):
 * SVG, kutunun %8,14 dışına taşar; viewBox 100 birim, kutu içteki 7..93 aralığına denk gelir (halka kalınlığı 7).
 * `rounded` yalnız eski çağıranlarla uyum için kabul edilir; iç deliğin yarıçapı sabittir.
 */
const RING_OUTSET = "-8.14%";
const HOLE = "M19 7H81A12 12 0 0 1 93 19V81A12 12 0 0 1 81 93H19A12 12 0 0 1 7 81V19A12 12 0 0 1 19 7Z";
const OUTER = "M20 0H80A20 20 0 0 1 100 20V80A20 20 0 0 1 80 100H20A20 20 0 0 1 0 80V20A20 20 0 0 1 20 0Z";
const RING_PATH = `${OUTER} ${HOLE}`;
const CENTER_LINE = "M20 3.5H80A16.5 16.5 0 0 1 96.5 20V80A16.5 16.5 0 0 1 80 96.5H20A16.5 16.5 0 0 1 3.5 80V20A16.5 16.5 0 0 1 20 3.5Z";

const FRAME_IDS = new Set(["frame_film", "frame_gold", "frame_neon"]);

function FrameSvg({ frameId }: { frameId: string }) {
  const uid = React.useId().replace(/:/g, "");
  if (frameId === "frame_film") {
    // Bilet kenarı: mat kâğıt, kenar ortalarında çentik, içte yırtma çizgisi
    return (
      <>
        <defs>
          <mask id={`m${uid}`}>
            <rect width="100" height="100" fill="white" />
            {[[50, 0], [100, 50], [50, 100], [0, 50]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.6" fill="black" />)}
          </mask>
        </defs>
        <g mask={`url(#m${uid})`}>
          <path fillRule="evenodd" d={RING_PATH} style={{ fill: "rgb(var(--c-paper))" }} />
          <path d={CENTER_LINE} fill="none" strokeWidth="0.7" strokeDasharray="1.6 2.4" style={{ stroke: "rgb(var(--c-board))" }} />
        </g>
      </>
    );
  }
  if (frameId === "frame_gold") {
    // Altın levha: iki tonlu yaldız, köşelerde perçin
    return (
      <>
        <defs>
          <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "rgb(var(--c-gilt-light))" }} />
            <stop offset="1" style={{ stopColor: "rgb(var(--c-gilt))" }} />
          </linearGradient>
        </defs>
        <path fillRule="evenodd" d={RING_PATH} fill={`url(#g${uid})`} />
        <path d={HOLE} fill="none" strokeWidth="0.8" style={{ stroke: "rgb(var(--c-gilt-dark))" }} />
        {[[8.3, 8.3], [91.7, 8.3], [8.3, 91.7], [91.7, 91.7]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" style={{ fill: "rgb(var(--c-gilt-dark))" }} />)}
      </>
    );
  }
  // Klasik Pano (`frame_neon`): tek çerçeve hattı, sol üst köşede açık köprü; ışıma yok
  return (
    <>
      <path d={CENTER_LINE} pathLength={100} fill="none" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="95 5" style={{ stroke: "rgb(var(--c-xo-x))" }} />
      <path d={CENTER_LINE} pathLength={100} fill="none" strokeWidth="0.8" strokeLinecap="round" strokeDasharray="95 5" style={{ stroke: "rgb(var(--c-paper))" }} />
    </>
  );
}

/** Avatarın (veya herhangi bir kutunun) çevresine takılı çerçeveyi çizer. Kutu `relative` olmalı. */
export function FrameRing({ frameId }: { frameId?: string; rounded?: string }) {
  if (!frameId || !FRAME_IDS.has(frameId)) return null;
  return (
    <svg
      aria-hidden="true"
      data-cosmetic-frame={frameId}
      viewBox="0 0 100 100"
      className="pointer-events-none absolute overflow-visible"
      style={{ inset: RING_OUTSET }}
    >
      <FrameSvg frameId={frameId} />
    </svg>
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

/**
 * Mühür: tek rozet silueti (yuvarlatılmış kare, pirinç), simge içine oyulmuş (zemin renginde).
 * Bütün mühürler aynı rozeti paylaşır, yalnız oyma değişir: set tutarlı kalır.
 */
export function SealBadge({ sealId, size = 24 }: { sealId?: string; size?: number }) {
  if (sealId !== "seal_clap" && sealId !== "seal_reel") return null;
  const isClap = sealId === "seal_clap";
  return (
    <svg aria-hidden="true" data-cosmetic-seal={sealId} viewBox="0 0 24 24" width={size} height={size} className="shrink-0">
      <rect x="1" y="1" width="22" height="22" rx="7" style={{ fill: "rgb(var(--c-gilt))" }} />
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="none" strokeWidth="0.8" style={{ stroke: "rgb(var(--c-gilt-dark))" }} />
      {isClap ? (
        <>
          <g style={{ fill: "rgb(var(--c-board))" }}>
            <rect x="5.6" y="11" width="12.8" height="7.4" rx="1.5" />
            <g transform="rotate(-10 5.6 9.6)"><rect x="5.6" y="6.4" width="12.8" height="3.2" rx="1" /></g>
          </g>
          <rect x="7.6" y="13" width="6" height="1.1" rx="0.55" style={{ fill: "rgb(var(--c-gilt))" }} />
          <rect x="7.6" y="15.4" width="3.8" height="1.1" rx="0.55" style={{ fill: "rgb(var(--c-gilt))" }} />
          <g strokeWidth="1" strokeLinecap="round" transform="rotate(-10 5.6 9.6)" style={{ stroke: "rgb(var(--c-gilt))" }}>
            <path d="M9.6 6.9 8.4 9.7" /><path d="M13.4 6.9 12.2 9.7" /><path d="M17.2 6.9 16 9.7" />
          </g>
        </>
      ) : (
        <>
          <circle cx="12" cy="12" r="7" style={{ fill: "rgb(var(--c-board))" }} />
          <g style={{ fill: "rgb(var(--c-gilt))" }}>
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="12" cy="7.9" r="1.35" /><circle cx="12" cy="16.1" r="1.35" />
            <circle cx="7.9" cy="12" r="1.35" /><circle cx="16.1" cy="12" r="1.35" />
          </g>
        </>
      )}
    </svg>
  );
}

/**
 * Kart teması: yüzey stili. Işıma yok, metin kontrastı bozulmaz.
 * Lobi kartı: baskı gibi çift ince çerçeve + üstte kısa altın çizgi.
 * Teknikolor: tek hairline + sağ üstte üç baskı kayıt noktası (camgöbeği, eflatun, sarı).
 */
export function themeStyle(themeId?: string): React.CSSProperties | undefined {
  if (themeId === "theme_noir") {
    return {
      backgroundColor: "rgb(var(--c-board))",
      backgroundImage: "linear-gradient(rgb(var(--c-gilt)), rgb(var(--c-gilt)))",
      backgroundRepeat: "no-repeat",
      backgroundSize: "28px 2px",
      backgroundPosition: "16px 1px",
      boxShadow: "inset 0 0 0 1px rgb(var(--c-paper) / 0.24)",
      outline: "1px solid rgb(var(--c-paper) / 0.12)",
      outlineOffset: -6,
    };
  }
  if (themeId === "theme_tech") {
    const dot = (c: string, from: number) => `radial-gradient(circle 2.5px at calc(100% - ${from}px) 14px, rgb(var(--c-tcolor-${c})) 96%, transparent 100%)`;
    return {
      backgroundColor: "rgb(var(--c-board))",
      backgroundImage: `${dot("c", 14)}, ${dot("m", 26)}, ${dot("y", 38)}`,
      backgroundRepeat: "no-repeat",
      boxShadow: "inset 0 0 0 1px rgb(var(--c-paper) / 0.14)",
    };
  }
  return undefined;
}

export function seasonTitle(id: string, isEn: boolean): string | null {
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
  return <span data-cosmetic-title={equipped.title} className={`text-[11px] font-semibold tracking-wide text-gilt leading-tight ${className}`}>{text}</span>;
}
