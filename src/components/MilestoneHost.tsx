"use client";

import React, { useEffect, useRef, useState } from "react";
import { MILESTONES } from "@/core/progression/milestones";
import { MILESTONE_EVENT, MILESTONE_EXTRA_EVENT, announceMilestones, readMilestoneExtra, reconcileMilestones } from "@/utils/milestoneStore";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";

interface Stats { matches: number; wins: number; streak: number; combo: number }

/**
 * Yeni kilometre taşını ana ekranda sakin, tek satırlık bir bildirimle duyurur (modal yok, oyunu bölmez).
 * İlk çalıştırmada mevcut başarılar sessizce işlenir. Çevrimdışı çalışır.
 */
export function MilestoneHost({ stats, ready, isEn }: { stats: Stats; ready: boolean; isEn: boolean }) {
  const [queue, setQueue] = useState<string[]>([]);
  const [shown, setShown] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const statsRef = useRef(stats);
  statsRef.current = stats;

  useEffect(() => {
    if (!ready) return;
    const run = () => announceMilestones(reconcileMilestones({ ...statsRef.current, ...readMilestoneExtra() }).fresh);
    run();
    window.addEventListener(MILESTONE_EXTRA_EVENT, run);
    return () => window.removeEventListener(MILESTONE_EXTRA_EVENT, run);
  }, [ready, stats.matches, stats.wins, stats.streak, stats.combo]);

  useEffect(() => {
    const on = (e: Event) => {
      const ids = (e as CustomEvent<string[]>).detail;
      if (Array.isArray(ids)) setQueue((q) => [...q, ...ids.filter((x) => !q.includes(x))]);
    };
    window.addEventListener(MILESTONE_EVENT, on);
    return () => window.removeEventListener(MILESTONE_EVENT, on);
  }, []);

  useEffect(() => {
    if (shown !== null || queue.length === 0) return;
    const [head, ...rest] = queue;
    setQueue(rest);
    setShown(head);
    audio.playSelect();
    void haptic.light();
    timer.current = setTimeout(() => setShown(null), 3800);
  }, [queue, shown]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const def = shown ? MILESTONES.find((m) => m.id === shown) : null;
  if (!def) return null;
  return (
    <div className="fixed left-0 right-0 bottom-24 z-[80] flex justify-center px-4 pointer-events-none" data-testid="milestone-toast">
      <p role="status" aria-live="polite" className="max-w-sm rounded-xl bg-board/95 border border-xo-x/50 px-4 py-2.5 text-[13px] text-fg shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-300">
        <span className="text-muted">{isEn ? "Cinephile card: " : "Sinefil kartı: "}</span>{isEn ? def.en : def.tr}
      </p>
    </div>
  );
}
