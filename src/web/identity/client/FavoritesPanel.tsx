"use client";

import React, { useMemo, useState } from "react";
import { MOVIES_DATABASE } from "../../../content/adapters/gameCatalog";
import { normalizeForSearch } from "../../../content/search/normalize";
import type { ProgressView } from "../../../core/progression/view";

const byId = new Map(MOVIES_DATABASE.map((m) => [m.id, m]));

/** Dört Favori Film: yalnız metin (ad, yıl). Afiş yok. Seçim kendi film kataloğumuzdan. */
export function FavoritesPanel({ p, isEn, busy, onSave }: { p: ProgressView; isEn: boolean; busy: boolean; onSave: (ids: string[]) => void }) {
  const [editing, setEditing] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const favs = p.favorites.filter((id) => byId.has(id));
  const results = useMemo(() => {
    const n = normalizeForSearch(q);
    if (n.length < 2) return [];
    return MOVIES_DATABASE.filter((m) => !favs.includes(m.id) && normalizeForSearch(m.title).includes(n)).slice(0, 6);
  }, [q, favs]);
  const put = (slot: number, id: string | null) => {
    const next = [...favs];
    if (id === null) next.splice(slot, 1);
    else if (slot < next.length) next[slot] = id;
    else next.push(id);
    setEditing(null);
    setQ("");
    onSave(next);
  };
  return (
    <div data-testid="favorites-panel">
      <p className="text-xs font-bold text-fg">{isEn ? "Four favorite films" : "Dört favori film"}</p>
      <ul className="mt-1 grid grid-cols-2 gap-2">
        {[0, 1, 2, 3].map((i) => {
          const m = favs[i] ? byId.get(favs[i]) : undefined;
          return (
            <li key={i}>
              <button
                type="button"
                disabled={busy}
                onClick={() => { setEditing(i === editing ? null : i); setQ(""); }}
                aria-expanded={editing === i}
                className={`w-full min-h-[56px] rounded-lg px-2.5 py-2 text-left ${m ? "bg-cell" : "border border-dashed border-white/15"}`}
              >
                {m ? (
                  <>
                    <span className="block text-xs font-semibold text-fg leading-tight line-clamp-2">{m.title}</span>
                    <span className="block text-[11px] text-muted tabular-nums">{m.year}</span>
                  </>
                ) : (
                  <span className="text-[11px] text-muted">{isEn ? "Add a film" : "Film ekle"}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {editing !== null && (
        <div className="mt-2 rounded-lg bg-cell p-2" data-testid="favorites-picker">
          <label className="block text-[11px] text-muted" htmlFor="fav-q">{isEn ? "Film title" : "Film adı"}</label>
          <input
            id="fav-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
            autoComplete="off"
            className="mt-1 w-full min-h-[44px] rounded-lg bg-canvas px-3 text-sm text-fg border border-white/10"
          />
          <ul className="mt-1">
            {results.map((m) => (
              <li key={m.id}>
                <button type="button" disabled={busy} onClick={() => put(editing, m.id)} className="w-full min-h-[44px] text-left px-2 text-xs text-fg flex justify-between gap-2">
                  <span className="truncate">{m.title}</span>
                  <span className="text-muted tabular-nums shrink-0">{m.year}</span>
                </button>
              </li>
            ))}
          </ul>
          {editing < favs.length && (
            <button type="button" disabled={busy} onClick={() => put(editing, null)} className="min-h-[44px] px-2 text-[11px] font-semibold text-muted">
              {isEn ? "Remove this film" : "Bu filmi çıkar"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
