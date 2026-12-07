"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, Disc, Flame, Lock } from "lucide-react";
import type { ProgressView, QuestView } from "../../../core/progression/view";
import { FrameRing, SealBadge, themeStyle } from "../../../features/profile/cosmetics/CosmeticArt";
import { publishCosmetics, clearCosmetics } from "../../../features/profile/cosmetics/cosmeticsStore";
import { DashboardHero } from "./DashboardHero";
import type { DashboardView } from "../../../core/progression/dashboard";
import { audio } from "../../../utils/audio";
import { haptic } from "../../../utils/haptics";
import { buyCosmetic, claimQuest, equipCosmetic, getDashboard, getProgress } from "./identityClient";

const SLOT_LABEL = {
  frame: { tr: "Çerçeve", en: "Frame" },
  theme: { tr: "Tema", en: "Theme" },
  title: { tr: "Unvan", en: "Title" },
  seal: { tr: "Mühür", en: "Seal" },
  icon: { tr: "İkon", en: "Icon" },
} as const;

function errText(code: string, isEn: boolean): string {
  switch (code) {
    case "funds": return isEn ? "Not enough Makara." : "Makara yetmiyor.";
    case "level": return isEn ? "Level too low." : "Seviyen yetmiyor.";
    case "not_done": return isEn ? "Quest is not done yet." : "Görev henüz bitmedi.";
    case "rate": return isEn ? "Too fast. Try again shortly." : "Çok hızlı. Biraz sonra dene.";
    default: return isEn ? "Could not complete. Try again." : "Tamamlanamadı. Tekrar dene.";
  }
}

function QuestRow({ q, isEn, busy, onClaim }: { q: QuestView; isEn: boolean; busy: boolean; onClaim: () => void }) {
  const done = q.progress >= q.target;
  const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
  return (
    <li className="flex items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-fg leading-snug">{isEn ? q.en : q.tr}</p>
        <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
          <div className="h-full bg-xo-x" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-[11px] text-muted">
          {Math.min(q.progress, q.target)}/{q.target} · {q.xp} XP · {q.makara} Makara
        </p>
      </div>
      {q.claimed ? (
        <span className="text-[11px] text-valid font-bold shrink-0">{isEn ? "Claimed" : "Alındı"}</span>
      ) : (
        <button
          type="button"
          disabled={!done || busy}
          onClick={onClaim}
          className="min-h-[44px] min-w-[64px] px-3 rounded-lg bg-xo-x text-canvas text-xs font-bold disabled:opacity-35 shrink-0"
        >
          {isEn ? "Claim" : "Al"}
        </button>
      )}
    </li>
  );
}

/** Henüz çevrimiçi kimliği olmayan oyuncu için tek satır: Sahne'nin neyi açacağını söyler. */
export function SahneGuestHint({ isEn }: { isEn: boolean }) {
  return (
    <section aria-label={isEn ? "Season progress" : "Sezon ilerlemesi"} className="mb-3 rounded-xl bg-board border border-white/10 p-3.5 text-left" data-testid="sahne-guest-hint">
      <p className="text-xs font-bold text-fg">{isEn ? "Unlocks with online play" : "Online oynayınca açılır"}</p>
      <p className="mt-1 text-[11px] text-muted leading-snug">
        {isEn ? "Level, rank, quests and Makara start with your first online match. Bot duels and the daily reel stay offline." : "Seviye, rütbe, görevler ve Makara ilk online maçınla başlar. Bot düellosu ve günün kadrajı çevrimdışı kalır."}
      </p>
    </section>
  );
}

export function SahnePanel({ isEn }: { isEn: boolean }) {
  const [p, setP] = useState<ProgressView | null>(null);
  const [dash, setDash] = useState<DashboardView | null>(null);
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [shopOpen, setShopOpen] = useState(false);

  useEffect(() => {
    let live = true;
    getDashboard().then((v) => live && setDash(v)).catch(() => { /* panel ilerleme olmadan da çalışır */ });
    getProgress().then((v) => { if (live) { setP(v); publishCosmetics(v.equipped, v.shop); } }).catch((e) => { if (live) { setHidden(true); if (e instanceof Error && e.message === "unauthorized") clearCosmetics(); } });
    return () => { live = false; };
  }, []);

  const run = useCallback(async (fn: () => Promise<{ progress: ProgressView; reward?: { makara: number; xp: number } }>, fx?: "claim" | "buy" | "equip") => {
    setBusy(true);
    setMsg("");
    try {
      const r = await fn();
      setP(r.progress);
      // Ses ve titreşim yalnız sunucu işlemi başarılı olunca, tek bir sebeple (nedensellik)
      if (fx === "claim") { audio.playSuccess(); void haptic.success(); }
      else if (fx === "buy") { audio.playClapperSnap(); void haptic.purchase(); }
      else if (fx === "equip") { audio.playSelect(); void haptic.light(); }
      getDashboard().then(setDash).catch(() => {});
      publishCosmetics(r.progress.equipped, r.progress.shop);
      if (r.reward) setMsg(isEn ? `+${r.reward.xp} XP, +${r.reward.makara} Makara` : `+${r.reward.xp} XP, +${r.reward.makara} Makara`);
    } catch (e) {
      setMsg(errText(e instanceof Error ? e.message : "", isEn));
    } finally {
      setBusy(false);
    }
  }, [isEn]);

  if (hidden || !p) return null;
  const rankName = p.rank ? (isEn ? p.rank.nameEn : p.rank.nameTr) : null;
  const div = p.rank && p.rank.tier < 6 ? ["", "I", "II", "III"][p.rank.division] : "";

  return (
    <section aria-label={isEn ? "Season progress" : "Sezon ilerlemesi"} className="mb-3 rounded-xl bg-board border border-white/10 p-3.5 text-left space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {dash ? (
            <DashboardHero d={dash} isEn={isEn} />
          ) : (
            <>
              <p className="text-xs font-serif font-bold text-fg truncate">
                {rankName ? `${rankName} ${div}`.trim() : isEn ? `Placement ${p.placement.done}/${p.placement.total}` : `Seçmeler ${p.placement.done}/${p.placement.total}`}
              </p>
              <p className="text-[11px] text-muted">{isEn ? "Level" : "Seviye"} {p.level.level}</p>
              <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.level.ratio * 100)} aria-label={isEn ? "Level progress" : "Seviye ilerlemesi"}>
                <div className="h-full bg-xo-x" style={{ width: `${Math.round(p.level.ratio * 100)}%` }} />
              </div>
            </>
          )}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-fg shrink-0">
          <span className="inline-flex items-center gap-1" title="Makara"><Disc className="w-3.5 h-3.5 text-xo-x" aria-hidden="true" />{p.makara}</span>
          <span className="inline-flex items-center gap-1" title={isEn ? "Streak freezes" : "Seri koruma"}><Flame className="w-3.5 h-3.5 text-xo-x" aria-hidden="true" />{p.streakFreezes}</span>
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-fg">{isEn ? "Quests" : "Görevler"}</p>
        <ul className="divide-y divide-white/5">
          {p.quests.map((q) => <QuestRow key={q.id} q={q} isEn={isEn} busy={busy} onClaim={() => run(() => claimQuest(q.id), "claim")} />)}
          {p.weekly && <QuestRow q={p.weekly} isEn={isEn} busy={busy} onClaim={() => run(() => claimQuest(p.weekly!.id), "claim")} />}
        </ul>
      </div>

      <div>
        <button type="button" onClick={() => setShopOpen((v) => !v)} aria-expanded={shopOpen} className="min-h-[44px] w-full flex items-center justify-between text-xs font-bold text-fg">
          <span>{isEn ? "Cosmetics" : "Kozmetikler"}</span>
          <span className="text-[11px] text-muted font-normal">{shopOpen ? (isEn ? "Hide" : "Gizle") : (isEn ? "Show" : "Göster")}</span>
        </button>
        {shopOpen && (
          <ul className="grid grid-cols-1 gap-2 mt-1">
            {p.shop.map((it) => {
              const owned = p.owned.includes(it.id);
              const equipped = p.equipped[it.slot] === it.id;
              const lockedLevel = p.level.level < it.minLevel;
              return (
                <li key={it.id} className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2">
                  <span className="relative w-9 h-9 shrink-0 flex items-center justify-center" aria-hidden="true">
                    {it.slot === "frame" && (<><span className="w-7 h-7 rounded-lg bg-cell border border-white/15" /><FrameRing frameId={it.id} rounded="rounded-lg" /></>)}
                    {it.slot === "seal" && <SealBadge sealId={it.id} size={30} />}
                    {it.slot === "theme" && <span className="w-9 h-9 rounded-lg" style={themeStyle(it.id)} />}
                    {it.slot === "title" && <span className="font-serif italic text-[#e8c060] text-base leading-none">Aa</span>}
                    {it.slot === "icon" && <img src={`/shop-icons/${it.id.replace("_", "-")}.png`} alt="" width={36} height={36} draggable={false} className="w-9 h-9 rounded-[10px]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-fg truncate">{isEn ? it.en : it.tr}</p>
                    <p className="text-[11px] text-muted">{isEn ? SLOT_LABEL[it.slot].en : SLOT_LABEL[it.slot].tr}{lockedLevel ? ` · ${isEn ? "Level" : "Seviye"} ${it.minLevel}` : ""}</p>
                  </div>
                  {owned ? (
                    <button type="button" disabled={busy} onClick={() => run(() => equipCosmetic(it.slot, equipped ? null : it.id), "equip")} className="min-h-[44px] px-3 rounded-lg bg-white/10 text-xs font-bold text-fg shrink-0 inline-flex items-center gap-1">
                      {equipped && <Award className="w-3.5 h-3.5 text-xo-x" aria-hidden="true" />}
                      {equipped ? (isEn ? "Equipped" : "Takılı") : (isEn ? "Equip" : "Tak")}
                    </button>
                  ) : (
                    <button type="button" disabled={busy || lockedLevel} onClick={() => run(() => buyCosmetic(it.id), "buy")} className="min-h-[44px] px-3 rounded-lg bg-xo-x text-canvas text-xs font-bold disabled:opacity-35 shrink-0 inline-flex items-center gap-1">
                      {lockedLevel && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
                      {it.price}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="text-[11px] text-muted leading-snug">{isEn ? "Makara is earned by playing and only buys cosmetics. It has no cash value." : "Makara oynayarak kazanılır ve yalnızca kozmetik alır. Nakit değeri yoktur."}</p>
      <p role="status" aria-live="polite" className="text-[11px] text-xo-x min-h-[1em]">{msg}</p>
    </section>
  );
}
