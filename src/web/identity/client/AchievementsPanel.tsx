"use client";

import React, { useState } from "react";
import type { ProgressView } from "../../../core/progression/view";
import type { AchRowView, AchCategory } from "../../../core/progression/achievements";
import type { AchStatsView } from "../../../core/progression/achStats";

const GLYPH: Record<AchCategory, React.ReactNode> = {
  duel: <path d="M41 28v44M59 28v44M28 41h44M28 59h44" />,
  online: <><circle cx="34" cy="50" r="9" /><circle cx="66" cy="50" r="9" /><path d="M43 50h14" /></>,
  rank: <path d="M30 56l20-16 20 16M30 72l20-16 20 16" />,
  collection: <><rect x="28" y="40" width="30" height="30" rx="5" /><rect x="42" y="30" width="30" height="30" rx="5" /></>,
  hidden: <><circle cx="50" cy="42" r="11" /><path d="M43 52l-5 22h24l-5-22" /></>,
};

/** Basamak = malzeme ve çizgi kalınlığı (renge tek başına bağlı değil): kâğıt, pirinç, yaldız. Yapı F2 mühür siluetiyle aynı. */
export function AchMedal({ category, step, steps, size = 44 }: { category: AchCategory; step: number; steps: number; size?: number }) {
  const locked = step <= 0;
  const full = step >= steps;
  const fill = locked ? "none" : full ? "rgb(var(--c-gilt))" : step * 2 >= steps ? "rgb(var(--c-gilt-dark))" : "rgb(var(--c-paper))";
  const edge = locked ? "rgb(var(--c-muted) / 0.55)" : full ? "rgb(var(--c-gilt-light))" : "rgb(var(--c-gilt))";
  const brass = !locked && !full && step * 2 >= steps;
  const ink = locked ? "rgb(var(--c-muted) / 0.7)" : full ? "rgb(var(--c-canvas))" : brass ? "rgb(var(--c-paper))" : "rgb(var(--c-gilt-dark))";
  const sw = locked ? 3 : 3 + Math.min(step, 3);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <rect x="9" y="9" width="82" height="82" rx="24" fill={fill} stroke={edge} strokeWidth={sw} strokeDasharray={locked ? "6 6" : undefined} />
      <g fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">{GLYPH[category]}</g>
    </svg>
  );
}

function Pips({ step, steps, isEn }: { step: number; steps: number; isEn: boolean }) {
  if (steps <= 1) return null;
  return (
    <span className="inline-flex gap-1 align-middle" role="img" aria-label={isEn ? `Step ${step} of ${steps}` : `Basamak ${step}/${steps}`}>
      {Array.from({ length: steps }, (_, i) => (
        <span key={i} className={`w-1.5 h-1.5 rounded-full border border-gilt ${i < step ? "bg-gilt" : "bg-transparent"}`} />
      ))}
    </span>
  );
}

function Row({ a, isEn, pinned, canPin, busy, onPin, pct }: { a: AchRowView; isEn: boolean; pinned: boolean; canPin: boolean; busy: boolean; onPin: () => void; pct?: number }) {
  const locked = a.step === 0;
  const secret = a.hidden && locked;
  const name = secret ? (isEn ? "Hidden achievement" : "Gizli başarım") : (isEn ? a.en : a.tr);
  const desc = secret ? (isEn ? "Keep playing to find it." : "Oynadıkça bulunur.") : (isEn ? a.descEn : a.descTr);
  return (
    <li className="flex items-center gap-3 py-2" data-testid="ach-row" data-ach={a.id}>
      <AchMedal category={a.category} step={a.step} steps={a.steps} />
      <div className="min-w-0 flex-1">
        <p className={`text-xs font-semibold leading-snug ${locked ? "text-muted" : "text-fg"}`}>
          {name} <Pips step={a.step} steps={a.steps} isEn={isEn} />
        </p>
        <p className="text-[11px] text-muted leading-snug">{desc}</p>
        {pct !== undefined && pct > 0 && !secret && (
          <p className="text-[11px] text-muted tabular-nums" data-testid="ach-rarity">
            {isEn ? `${pct}% of players reached this step` : `Oyuncuların %${pct}'i bu basamağa ulaştı`}
          </p>
        )}
        {a.next && !secret && (
          <p className="text-[11px] text-muted tabular-nums">{a.next.value}/{a.next.at}</p>
        )}
      </div>
      {a.step > 0 && (
        <button
          type="button"
          onClick={onPin}
          disabled={busy || (!pinned && !canPin)}
          aria-pressed={pinned}
          aria-label={pinned ? (isEn ? `Remove ${name} from showcase` : `${name} vitrinden çıkar`) : (isEn ? `Add ${name} to showcase` : `${name} vitrine ekle`)}
          className="min-h-[44px] min-w-[64px] px-3 rounded-lg bg-cell text-[11px] font-semibold text-fg disabled:opacity-35 shrink-0"
        >
          {pinned ? (isEn ? "Pinned" : "Vitrinde") : (isEn ? "Pin" : "Sabitle")}
        </button>
      )}
    </li>
  );
}

/** Başarımlar: vitrin (en çok 3 rozet) ve liste. Ad ve açıklama gizli kilitli başarım için gelmez. */
export function AchievementsPanel({ p, isEn, busy, onShowcase, stats }: { p: ProgressView; isEn: boolean; busy: boolean; onShowcase: (ids: string[]) => void; stats?: AchStatsView | null }) {
  const [open, setOpen] = useState(false);
  const rows = p.achievements;
  const unlocked = rows.filter((r) => r.step > 0).length;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const toggle = (id: string) => onShowcase(p.showcase.includes(id) ? p.showcase.filter((x) => x !== id) : [...p.showcase, id]);
  return (
    <div>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="min-h-[44px] w-full flex items-center justify-between text-xs font-bold text-fg" data-testid="ach-toggle">
        <span>{isEn ? "Achievements" : "Başarımlar"}</span>
        <span className="text-[11px] text-muted font-normal tabular-nums">{unlocked}/{rows.length} · {p.points} {isEn ? "pts" : "puan"}</span>
      </button>
      {open && (
        <div className="mt-1">
          <p className="text-[11px] text-muted">{isEn ? "Showcase" : "Vitrin"}</p>
          <div className="mt-1 flex gap-2" data-testid="ach-showcase">
            {[0, 1, 2].map((i) => {
              const a = byId.get(p.showcase[i] ?? "");
              return a ? (
                <span key={i} title={isEn ? a.en ?? "" : a.tr ?? ""}><AchMedal category={a.category} step={a.step} steps={a.steps} size={48} /></span>
              ) : (
                <span key={i} className="w-12 h-12 rounded-2xl border border-dashed border-white/15" aria-hidden="true" />
              );
            })}
          </div>
          <ul className="mt-2 divide-y divide-white/5">
            {rows.map((a) => (
              <Row key={a.id} a={a} isEn={isEn} busy={busy} pct={stats?.pct[a.id]?.[Math.max(a.step, 1) - 1]} pinned={p.showcase.includes(a.id)} canPin={p.showcase.length < 3} onPin={() => toggle(a.id)} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
