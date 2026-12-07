"use client";

import React, { useEffect, useState } from "react";
import { FAMILY_LABEL, nextMilestone, type MilestoneFamily, type MilestoneInput, type MilestoneState } from "@/core/progression/milestones";
import { reconcileMilestones, readMilestoneExtra, readEarnedOrder } from "@/utils/milestoneStore";

const ORDER: MilestoneFamily[] = ["matches", "wins", "streak", "combo", "level", "collection"];

/**
 * Sinefil Kartı: kazanılan kilometre taşları ve sıradaki hedef. Yerel ve çevrimdışı çalışır.
 * Kart yalnız okur; duyuruyu ana ekrandaki bildirim yapar.
 */
export function MilestoneCard({ input, isEn }: { input: MilestoneInput; isEn: boolean }) {
  const [open, setOpen] = useState(false);
  const { matches, wins, streak, combo } = input;
  // Yerel depo yalnız istemcide okunur: sunucu çıktısıyla uyuşmazlık (hydration) olmasın
  const [view, setView] = useState<{ states: MilestoneState[]; order: string[] } | null>(null);
  useEffect(() => {
    const states = reconcileMilestones({ matches, wins, streak, combo, ...readMilestoneExtra() }, false).states;
    setView({ states, order: readEarnedOrder() });
  }, [matches, wins, streak, combo]);
  if (!view || view.states.length === 0) return null;
  const { states, order } = view;
  const done = states.filter((s) => s.done);
  const next = nextMilestone(states);
  const name = (s: { tr: string; en: string }) => (isEn ? s.en : s.tr);
  const latest = done.length > 0 ? [...done].sort((a, b) => order.indexOf(b.id) - order.indexOf(a.id))[0] : null;
  const pct = next ? Math.round(Math.min(1, next.value / next.target) * 100) : 100;

  return (
    <section
      aria-label={isEn ? "Cinephile card" : "Sinefil kartı"}
      data-testid="milestone-card"
      className="w-full p-3.5 rounded-xl bg-board border border-white/10 mb-3 lg:mb-0"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[12px] font-medium text-muted">{isEn ? "Cinephile card" : "Sinefil kartı"}</span>
        <span className="text-[13px] tabular-nums text-fg" data-testid="milestone-count">{done.length}/{states.length}</span>
      </div>

      {latest && (
        <p className="mt-1.5 text-[13px] text-fg" data-testid="milestone-latest">
          <span className="text-muted">{isEn ? "Latest: " : "Son: "}</span>{name(latest)}
        </p>
      )}

      {next ? (
        <div className="mt-2" data-testid="milestone-next">
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="text-muted">{isEn ? "Next: " : "Sıradaki: "}<span className="text-fg">{name(next)}</span></span>
            <span className="tabular-nums text-muted">{Math.min(next.value, next.target)}/{next.target}</span>
          </div>
          <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={name(next)}>
            <div className="h-full bg-xo-x" style={{ width: `${pct}%` }} />
          </div>
        </div>
      ) : (
        <p className="mt-2 text-[13px] text-muted">{isEn ? "Every milestone is done." : "Tüm kilometre taşları tamam."}</p>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mt-1 min-h-[44px] w-full flex items-center justify-between text-[13px] text-muted"
      >
        <span>{isEn ? "All milestones" : "Tüm kilometre taşları"}</span>
        <span>{open ? (isEn ? "Hide" : "Gizle") : (isEn ? "Show" : "Göster")}</span>
      </button>

      {open && (
        <div className="space-y-2.5" data-testid="milestone-grid">
          {ORDER.map((f) => {
            const row = states.filter((s) => s.family === f);
            if (row.length === 0) return null;
            return (
              <div key={f}>
                <p className="text-[11px] text-muted">{isEn ? FAMILY_LABEL[f].en : FAMILY_LABEL[f].tr}</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {row.map((s) => (
                    <li
                      key={s.id}
                      data-done={s.done ? "1" : "0"}
                      className={`px-2.5 py-1 rounded-full text-[12px] border ${s.done ? "text-fg border-xo-x/60 bg-white/10" : "text-muted border-white/10"}`}
                    >
                      {name(s)}
                      <span className="sr-only">{s.done ? (isEn ? ", done" : ", tamam") : (isEn ? ", locked" : ", kilitli")}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
