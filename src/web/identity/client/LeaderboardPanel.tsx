"use client";

import React, { useEffect, useState } from "react";
import type { LeaderboardEntry, LeaderboardView } from "../../../core/progression/leaderboard";
import { AvatarIcon } from "@/components/ui/AvatarIcon";
import { FrameRing } from "@/features/profile/cosmetics/CosmeticArt";
import { getLeaderboard } from "./identityClient";

const DIV = ["", "I", "II", "III"];

function Row({ e, isEn }: { e: LeaderboardEntry; isEn: boolean }) {
  const rankName = isEn ? e.rank.nameEn : e.rank.nameTr;
  const div = e.rank.tier < 6 ? DIV[e.rank.division] : "";
  return (
    <li
      data-testid="leaderboard-row"
      className={`flex items-center gap-3 px-3 py-2 rounded-lg ${e.you ? "bg-xo-x/10 border border-xo-x/35" : ""}`}
      aria-current={e.you ? "true" : undefined}
    >
      <span className="w-6 shrink-0 text-center text-xs font-mono font-bold text-muted tabular-nums">{e.position}</span>
      <span className="relative w-8 h-8 shrink-0">
        <span className="block w-8 h-8 rounded-lg overflow-hidden border border-white/15 bg-board">
          <AvatarIcon id={e.avatarId} className="w-full h-full rounded-lg" />
        </span>
        <FrameRing frameId={e.equipped.frame} rounded="rounded-lg" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-fg truncate">@{e.handle}{e.you ? ` (${isEn ? "you" : "sen"})` : ""}</p>
        <p className="text-[10px] text-muted truncate">{`${rankName} ${div}`.trim()}</p>
      </div>
      <span className="text-[11px] text-muted shrink-0 tabular-nums">{isEn ? "Lv" : "Sv"} {e.level}</span>
    </li>
  );
}

/** Sıralama tablosu: hesap bağlayan herkes görünür, herkes görür. Ham puan gösterilmez, yalnız sıra ve rütbe. */
export function LeaderboardPanel({ isEn, signedIn }: { isEn: boolean; signedIn: boolean }) {
  const [v, setV] = useState<LeaderboardView | null>(null);
  const [err, setErr] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open || v) return;
    let live = true;
    getLeaderboard(10).then((r) => live && setV(r)).catch(() => live && setErr(true));
    return () => { live = false; };
  }, [open, v]);

  return (
    <section aria-label={isEn ? "Leaderboard" : "Sıralama"} className="mb-3 rounded-xl bg-board border border-white/10 p-3.5 text-left">
      <button type="button" onClick={() => setOpen((x) => !x)} aria-expanded={open} className="min-h-[40px] w-full flex items-center justify-between text-xs font-bold text-fg">
        <span>{isEn ? "Leaderboard" : "Sıralama"}</span>
        <span className="text-[11px] text-muted font-normal">{open ? (isEn ? "Hide" : "Gizle") : (isEn ? "Show" : "Göster")}</span>
      </button>
      {open && (
        <div className="mt-1">
          {err && <p className="text-[11px] text-muted py-2">{isEn ? "Could not load. Try again later." : "Yüklenemedi. Biraz sonra dene."}</p>}
          {!err && !v && <p className="text-[11px] text-muted py-2" role="status">{isEn ? "Loading" : "Yükleniyor"}</p>}
          {v && v.entries.length === 0 && (
            <p className="text-[11px] text-muted py-2">{isEn ? "Nobody is ranked yet. Finish your placement matches to be first." : "Henüz sıralamaya giren yok. Seçme maçlarını bitiren ilk sen ol."}</p>
          )}
          {v && v.entries.length > 0 && (
            <ol className="space-y-0.5">
              {v.entries.map((e) => <Row key={e.publicCode} e={e} isEn={isEn} />)}
            </ol>
          )}
          {v && v.me && (
            <p data-testid="leaderboard-my-rank" className="mt-2 pt-2 border-t border-white/10 text-xs text-fg">
              {isEn ? "Your rank" : "Senin sıran"}: <span className="font-bold text-xo-x tabular-nums">{v.me.position}.</span>
              <span className="text-muted"> / {v.total}</span>
            </p>
          )}
          {v && !signedIn && (
            <p className="mt-2 text-[10px] text-muted leading-snug">{isEn ? "Link an account to appear here." : "Listede görünmek için hesabını bağla."}</p>
          )}
        </div>
      )}
    </section>
  );
}
