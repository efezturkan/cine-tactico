"use client";

import { useSyncExternalStore } from "react";

/** Takılı kozmetikler. Kaynak sunucudur (ProgressView.equipped); burada yalnız önbellek ve yayın. */
export interface EquippedCosmetics {
  frame?: string;
  theme?: string;
  title?: string;
  seal?: string;
  icon?: string;
}
export interface CosmeticLabel { id: string; tr: string; en: string }

interface Snapshot { equipped: EquippedCosmetics; labels: Record<string, CosmeticLabel> }

const KEY = "crosscut.cosmetics.v1";
const EMPTY: Snapshot = { equipped: {}, labels: {} };
let snap: Snapshot = EMPTY;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Snapshot;
      if (p && typeof p === "object" && p.equipped) snap = { equipped: p.equipped, labels: p.labels ?? {} };
    }
  } catch { /* bozuk önbellek yok sayılır */ }
}

/** ProgressView geldikçe çağrılır. Hesap yoksa hiç çağrılmaz ve hiçbir şey çizilmez. */
export function publishCosmetics(equipped: EquippedCosmetics, shop: CosmeticLabel[]) {
  load();
  const labels: Record<string, CosmeticLabel> = {};
  for (const s of shop) labels[s.id] = { id: s.id, tr: s.tr, en: s.en };
  const next: Snapshot = { equipped: { ...equipped }, labels };
  if (JSON.stringify(next) === JSON.stringify(snap)) return;
  snap = next;
  try { window.localStorage.setItem(KEY, JSON.stringify(snap)); } catch { /* dolu depo */ }
  subs.forEach((f) => f());
}

export function clearCosmetics() {
  snap = EMPTY;
  try { window.localStorage.removeItem(KEY); } catch { /* */ }
  subs.forEach((f) => f());
}

function subscribe(f: () => void) { load(); subs.add(f); return () => { subs.delete(f); }; }
const getSnap = () => { load(); return snap; };

export function useCosmetics(): Snapshot {
  return useSyncExternalStore(subscribe, getSnap, () => EMPTY);
}
