"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, Coins, Flame, Lock } from "lucide-react";
import type { ProgressView, QuestView } from "../../../core/progression/view";
import { buyCosmetic, claimQuest, equipCosmetic, getProgress } from "./identityClient";

const SLOT_LABEL = {
  frame: { tr: "Çerçeve", en: "Frame" },
  theme: { tr: "Tema", en: "Theme" },
  title: { tr: "Unvan", en: "Title" },
  seal: { tr: "Mühür", en: "Seal" },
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
        <p className="text-xs text-[#E8E6E1] leading-snug">{isEn ? q.en : q.tr}</p>
        <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
          <div className="h-full bg-[#D9A441]" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-[10px] text-[#A5A8B0]">
          {Math.min(q.progress, q.target)}/{q.target} · {q.xp} XP · {q.makara} Makara
        </p>
      </div>
      {q.claimed ? (
        <span className="text-[11px] text-[#8EBB70] font-bold shrink-0">{isEn ? "Claimed" : "Alındı"}</span>
      ) : (
        <button
          type="button"
          disabled={!done || busy}
          onClick={onClaim}
          className="min-h-[40px] min-w-[64px] px-3 rounded-lg bg-[#D9A441] text-[#0B0D12] text-xs font-bold disabled:opacity-35 shrink-0"
        >
          {isEn ? "Claim" : "Al"}
        </button>
      )}
    </li>
  );
}

export function SahnePanel({ isEn }: { isEn: boolean }) {
  const [p, setP] = useState<ProgressView | null>(null);
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [shopOpen, setShopOpen] = useState(false);

  useEffect(() => {
    let live = true;
    getProgress().then((v) => live && setP(v)).catch(() => live && setHidden(true));
    return () => { live = false; };
  }, []);

  const run = useCallback(async (fn: () => Promise<{ progress: ProgressView; reward?: { makara: number; xp: number } }>) => {
    setBusy(true);
    setMsg("");
    try {
      const r = await fn();
      setP(r.progress);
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
    <section aria-label={isEn ? "Season progress" : "Sezon ilerlemesi"} className="mb-3 rounded-xl bg-[#14171D] border border-white/10 p-3.5 text-left space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-serif font-bold text-[#F1EEE7] truncate">
            {rankName ? `${rankName} ${div}`.trim() : isEn ? `Placement ${p.placement.done}/${p.placement.total}` : `Seçmeler ${p.placement.done}/${p.placement.total}`}
          </p>
          <p className="text-[11px] text-[#A5A8B0]">{isEn ? "Level" : "Seviye"} {p.level.level}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#E8E6E1] shrink-0">
          <span className="inline-flex items-center gap-1"><Coins className="w-3.5 h-3.5 text-[#D9A441]" aria-hidden="true" />{p.makara}</span>
          <span className="inline-flex items-center gap-1" title={isEn ? "Streak freezes" : "Seri koruma"}><Flame className="w-3.5 h-3.5 text-[#D9A441]" aria-hidden="true" />{p.streakFreezes}</span>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.level.ratio * 100)} aria-label={isEn ? "Level progress" : "Seviye ilerlemesi"}>
        <div className="h-full bg-[#D9A441]" style={{ width: `${Math.round(p.level.ratio * 100)}%` }} />
      </div>

      <div>
        <p className="text-xs font-bold text-[#F1EEE7]">{isEn ? "Quests" : "Görevler"}</p>
        <ul className="divide-y divide-white/5">
          {p.quests.map((q) => <QuestRow key={q.id} q={q} isEn={isEn} busy={busy} onClaim={() => run(() => claimQuest(q.id))} />)}
          {p.weekly && <QuestRow q={p.weekly} isEn={isEn} busy={busy} onClaim={() => run(() => claimQuest(p.weekly!.id))} />}
        </ul>
      </div>

      <div>
        <button type="button" onClick={() => setShopOpen((v) => !v)} aria-expanded={shopOpen} className="min-h-[40px] w-full flex items-center justify-between text-xs font-bold text-[#F1EEE7]">
          <span>{isEn ? "Cosmetics" : "Kozmetikler"}</span>
          <span className="text-[11px] text-[#A5A8B0] font-normal">{shopOpen ? (isEn ? "Hide" : "Gizle") : (isEn ? "Show" : "Göster")}</span>
        </button>
        {shopOpen && (
          <ul className="grid grid-cols-1 gap-2 mt-1">
            {p.shop.map((it) => {
              const owned = p.owned.includes(it.id);
              const equipped = p.equipped[it.slot] === it.id;
              const lockedLevel = p.level.level < it.minLevel;
              return (
                <li key={it.id} className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[#E8E6E1] truncate">{isEn ? it.en : it.tr}</p>
                    <p className="text-[10px] text-[#A5A8B0]">{isEn ? SLOT_LABEL[it.slot].en : SLOT_LABEL[it.slot].tr}{lockedLevel ? ` · ${isEn ? "Level" : "Seviye"} ${it.minLevel}` : ""}</p>
                  </div>
                  {owned ? (
                    <button type="button" disabled={busy} onClick={() => run(() => equipCosmetic(it.slot, equipped ? null : it.id))} className="min-h-[40px] px-3 rounded-lg bg-white/10 text-xs font-bold text-[#E8E6E1] shrink-0 inline-flex items-center gap-1">
                      {equipped && <Award className="w-3.5 h-3.5 text-[#D9A441]" aria-hidden="true" />}
                      {equipped ? (isEn ? "Equipped" : "Takılı") : (isEn ? "Equip" : "Tak")}
                    </button>
                  ) : (
                    <button type="button" disabled={busy || lockedLevel} onClick={() => run(() => buyCosmetic(it.id))} className="min-h-[40px] px-3 rounded-lg bg-[#D9A441] text-[#0B0D12] text-xs font-bold disabled:opacity-35 shrink-0 inline-flex items-center gap-1">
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
      <p className="text-[10px] text-[#A5A8B0] leading-snug">{isEn ? "Makara is earned by playing and only buys cosmetics. It has no cash value." : "Makara oynayarak kazanılır ve yalnızca kozmetik alır. Nakit değeri yoktur."}</p>
      <p role="status" aria-live="polite" className="text-[11px] text-[#D9A441] min-h-[1em]">{msg}</p>
    </section>
  );
}
