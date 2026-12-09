"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Snowflake } from "lucide-react";
import { MakaraIcon } from "./MakaraIcon";
import type { ProgressView, QuestView } from "../../../core/progression/view";
import { ShopPanel } from "./ShopPanel";
import { writeMilestoneExtra } from "../../../utils/milestoneStore";
import { publishCosmetics, clearCosmetics } from "../../../features/profile/cosmetics/cosmeticsStore";
import { DashboardHero } from "./DashboardHero";
import type { AchStatsView } from "../../../core/progression/achStats";
import type { DashboardView } from "../../../core/progression/dashboard";
import { audio } from "../../../utils/audio";
import { haptic } from "../../../utils/haptics";
import { seasonTitle } from "../../../features/profile/cosmetics/CosmeticArt";
import { FavoritesPanel } from "./FavoritesPanel";
import { AchievementsPanel } from "./AchievementsPanel";
import { buildGuide, guideComplete } from "../../../core/progression/guide";
import { buyCosmetic, claimQuest, equipCosmetic, getDashboard, getProgress, getAchStats, setAchievementShowcase, setFavoriteFilms, swapQuest } from "./identityClient";
import { fmtOnline, getOnlineDict } from "../../i18n/onlineDict";

function errText(code: string, isEn: boolean): string {
  const t = getOnlineDict(isEn).sahne;
  switch (code) {
    case "funds": return t.errFunds;
    case "level": return t.errLevel;
    case "not_done": return t.errNotDone;
    case "rate": return t.errRate;
    default: return t.errGeneric;
  }
}

function QuestRow({ q, isEn, busy, onClaim, onSwap }: { q: QuestView; isEn: boolean; busy: boolean; onClaim: () => void; onSwap?: () => void }) {
  const t = getOnlineDict(isEn).sahne;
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
      {!q.claimed && onSwap && q.progress === 0 && (
        <button type="button" disabled={busy} onClick={onSwap} data-testid="quest-swap" className="min-h-[44px] px-2 rounded-lg bg-cell text-[11px] font-semibold text-muted shrink-0">
          {t.swap}
        </button>
      )}
      {q.claimed ? (
        <span className="text-[11px] text-valid font-bold shrink-0">{t.claimed}</span>
      ) : (
        <button
          type="button"
          disabled={!done || busy}
          onClick={onClaim}
          className="min-h-[44px] min-w-[64px] px-3 rounded-lg bg-xo-x text-canvas text-xs font-bold disabled:bg-cell disabled:text-muted shrink-0"
        >
          {t.claim}
        </button>
      )}
    </li>
  );
}

const GUIDE_KEY = "crosscut.guide.hidden.v1";
const SEASON_KEY = "crosscut.season.seen.v1";

/** Sezon sonu: bir kez gösterilir (görüldü bilgisi bu cihazda), geçmiş açılır liste. */
function SeasonCard({ p, isEn }: { p: ProgressView; isEn: boolean }) {
  const t = getOnlineDict(isEn).sahne;
  const [seen, setSeen] = useState(Number.MAX_SAFE_INTEGER);
  const [open, setOpen] = useState(false);
  useEffect(() => { try { setSeen(Number(localStorage.getItem(SEASON_KEY) ?? 0) || 0); } catch { setSeen(0); } }, []);
  const last = p.lastSeason;
  const fresh = last !== null && last.seasonId > seen;
  const title = last?.gift ? seasonTitle(last.gift, isEn) : null;
  if (!fresh && p.seasonHistory.length === 0) return null;
  return (
    <div className="rounded-lg bg-cell p-3" data-testid="season-card">
      {fresh && last && (
        <>
          <p className="text-xs font-bold text-fg">{fmtOnline(t.seasonEnded, { id: last.seasonId })}</p>
          <p className="mt-1 text-[11px] text-muted leading-snug">
            {fmtOnline(t.finalTier, { name: isEn ? last.nameEn : last.nameTr })}
            {title ? ` ${fmtOnline(t.titleAdded, { title })}` : ""}
          </p>
          <button type="button" onClick={() => { try { localStorage.setItem(SEASON_KEY, String(last.seasonId)); } catch { /* yerel depo yoksa bu oturumda kalır */ } setSeen(last.seasonId); }} className="mt-1 min-h-[44px] px-3 rounded-lg bg-white/10 text-xs font-bold text-fg">{t.ok}</button>
        </>
      )}
      {p.seasonHistory.length > 0 && (
        <>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="min-h-[44px] w-full flex items-center justify-between text-xs font-bold text-fg">
            <span>{t.seasonHistory}</span>
            <span className="text-[11px] text-muted font-normal">{open ? t.hide : t.show}</span>
          </button>
          {open && (
            <ul className="space-y-1" data-testid="season-history">
              {[...p.seasonHistory].reverse().map((h) => (
                <li key={h.seasonId} className="flex justify-between text-[11px] text-muted"><span>{fmtOnline(t.seasonN, { id: h.seasonId })}</span><span className="text-fg">{isEn ? h.nameEn : h.nameTr}</span></li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function GuideCard({ p, isEn, onHide }: { p: ProgressView; isEn: boolean; onHide: () => void }) {
  const t = getOnlineDict(isEn).sahne;
  const steps = buildGuide(p);
  const done = steps.filter((s) => s.done).length;
  return (
    <div className="rounded-lg bg-cell p-3" data-testid="sahne-guide">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-fg">{t.gettingStarted} <span className="text-muted font-normal tabular-nums">{done}/{steps.length}</span></p>
        <button type="button" onClick={onHide} className="min-h-[44px] px-2 text-[11px] text-muted">{t.hide}</button>
      </div>
      <ul className="space-y-1">
        {steps.map((s) => (
          <li key={s.id} className="flex items-center gap-2 text-[11px]">
            <span aria-hidden="true" className={`w-2 h-2 rounded-full border border-xo-x shrink-0 ${s.done ? "bg-xo-x" : "bg-transparent"}`} />
            <span className={s.done ? "text-muted line-through" : "text-fg"}>{isEn ? s.en : s.tr}</span>
            <span className="sr-only">{s.done ? t.done : t.notDone}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Henüz çevrimiçi kimliği olmayan oyuncu için tek satır: Sahne'nin neyi açacağını söyler. */
export function SahneGuestHint({ isEn }: { isEn: boolean }) {
  const t = getOnlineDict(isEn).sahne;
  return (
    <section aria-label={t.sectionAria} className="mb-3 rounded-xl bg-board border border-white/10 p-3.5 text-left" data-testid="sahne-guest-hint">
      <p className="text-xs font-bold text-fg">{t.guestTitle}</p>
      <p className="mt-1 text-[11px] text-muted leading-snug">{t.guestDesc}</p>
    </section>
  );
}

export function SahnePanel({ isEn, avatarId, name, streak }: { isEn: boolean; avatarId?: string; name?: string; streak?: number }) {
  const t = getOnlineDict(isEn).sahne;
  const [p, setP] = useState<ProgressView | null>(null);
  const [dash, setDash] = useState<DashboardView | null>(null);
  const [achStats, setAchStats] = useState<AchStatsView | null>(null);
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [shopOpen, setShopOpen] = useState(false);
  const [guideHidden, setGuideHidden] = useState(true);
  useEffect(() => { try { setGuideHidden(localStorage.getItem(GUIDE_KEY) === "1"); } catch { setGuideHidden(false); } }, []);

  useEffect(() => {
    let live = true;
    getAchStats().then((v) => live && setAchStats(v)).catch(() => { /* nadirlik yüzdesi opsiyoneldir */ });
    getDashboard().then((v) => live && setDash(v)).catch(() => { /* panel ilerleme olmadan da çalışır */ });
    getProgress().then((v) => { if (live) { setP(v); publishCosmetics(v.equipped, v.shop); writeMilestoneExtra(v.level.level, v.owned.length); } }).catch((e) => { if (live) { setHidden(true); if (e instanceof Error && e.message === "unauthorized") clearCosmetics(); } });
    return () => { live = false; };
  }, []);

  const run = useCallback(async (fn: () => Promise<{ progress: ProgressView; reward?: { makara: number; xp: number } }>, fx?: "claim" | "buy" | "equip") => {
    setBusy(true);
    setMsg("");
    try {
      const r = await fn();
      setP(r.progress);
      writeMilestoneExtra(r.progress.level.level, r.progress.owned.length);
      // Ses ve titreşim yalnız sunucu işlemi başarılı olunca, tek bir sebeple (nedensellik)
      if (fx === "claim") { audio.playSuccess(); void haptic.success(); }
      else if (fx === "buy") { audio.playClapperSnap(); void haptic.purchase(); }
      else if (fx === "equip") { audio.playSelect(); void haptic.light(); }
      getDashboard().then(setDash).catch(() => { /* gösterge paneli yenilemesi kritik değildir */ });
      publishCosmetics(r.progress.equipped, r.progress.shop);
      if (r.reward) setMsg(`+${r.reward.xp} XP, +${r.reward.makara} Makara`);
    } catch (e) {
      setMsg(errText(e instanceof Error ? e.message : "", isEn));
    } finally {
      setBusy(false);
    }
  }, [isEn]);

  if (hidden || !p) return null;
  const guideOpen = !guideHidden && !guideComplete(buildGuide(p));
  const rankName = p.rank ? (isEn ? p.rank.nameEn : p.rank.nameTr) : null;
  const div = p.rank && p.rank.tier < 6 ? ["", "I", "II", "III"][p.rank.division] : "";

  return (
    <section aria-label={t.sectionAria} className="mb-3 rounded-xl bg-board border border-white/10 p-3.5 text-left space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {dash ? (
            <DashboardHero d={dash} isEn={isEn} streak={streak} />
          ) : (
            <>
              <p className="text-xs font-serif font-bold text-fg truncate">
                {rankName ? `${rankName} ${div}`.trim() : `${t.placement} ${p.placement.done}/${p.placement.total}`}
              </p>
              <p className="text-[11px] text-muted">{t.level} {p.level.level}</p>
              <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.level.ratio * 100)} aria-label={t.levelProgressAria}>
                <div className="h-full bg-xo-x" style={{ width: `${Math.round(p.level.ratio * 100)}%` }} />
              </div>
            </>
          )}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-fg shrink-0">
          <span className="inline-flex items-center gap-1" title="Makara"><MakaraIcon className="w-3.5 h-3.5 text-xo-x" />{p.makara}</span>
          <span className="inline-flex items-center gap-1" title={t.streakFreezes}><Snowflake className="w-3.5 h-3.5 text-xo-x" aria-hidden="true" />{p.streakFreezes}</span>
        </div>
      </div>

      <SeasonCard p={p} isEn={isEn} />
      {guideOpen && <GuideCard p={p} isEn={isEn} onHide={() => { try { localStorage.setItem(GUIDE_KEY, "1"); } catch { /* yerel depo yoksa bu oturumda gizle */ } setGuideHidden(true); }} />}

      <div>
        <p className="text-xs font-bold text-fg">{t.questsTitle}</p>
        <ul className="divide-y divide-white/5">
          {p.quests.map((q) => <QuestRow key={q.id} q={q} isEn={isEn} busy={busy} onClaim={() => run(() => claimQuest(q.id), "claim")} onSwap={p.canSwap ? () => run(() => swapQuest(q.id), "equip") : undefined} />)}
          {p.weekly && <QuestRow q={p.weekly} isEn={isEn} busy={busy} onClaim={() => run(() => claimQuest(p.weekly!.id), "claim")} />}
        </ul>
      </div>

      <FavoritesPanel p={p} isEn={isEn} busy={busy} onSave={(ids) => run(() => setFavoriteFilms(ids), "equip")} />

      <AchievementsPanel p={p} stats={achStats} isEn={isEn} busy={busy} onShowcase={(ids) => run(() => setAchievementShowcase(ids), "equip")} />

      <button type="button" onClick={() => setShopOpen((v) => !v)} aria-expanded={shopOpen} className="min-h-[44px] w-full flex items-center justify-between text-xs font-bold text-fg" data-testid="shop-toggle">
        <span>{t.shopTitle}</span>
        <span className="text-[11px] text-muted font-normal">{shopOpen ? t.hide : t.show}</span>
      </button>
      {shopOpen && <ShopPanel p={p} isEn={isEn} avatarId={avatarId} name={name} busy={busy} onEquip={(slot, id) => run(() => equipCosmetic(slot, id), "equip")} onBuy={(id) => run(() => buyCosmetic(id), "buy")} onClearAll={() => run(async () => { let last = { progress: p }; for (const sl of Object.keys(p.equipped)) last = await equipCosmetic(sl, null); return last; }, "equip")} />}
      <p className="text-[11px] text-muted leading-snug">{t.makaraDisclaimer}</p>
      <p role="status" aria-live="polite" className="text-[11px] text-xo-x min-h-[1em]">{msg}</p>
    </section>
  );
}
