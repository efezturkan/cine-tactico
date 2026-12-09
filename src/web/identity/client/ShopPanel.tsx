"use client";

import React, { useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { MakaraIcon } from "./MakaraIcon";
import type { ProgressView } from "../../../core/progression/view";
import { FrameRing, SealBadge, themeStyle } from "../../../features/profile/cosmetics/CosmeticArt";
import { AvatarIcon } from "../../../components/ui/AvatarIcon";
import { fmtOnline, getOnlineDict } from "../../i18n/onlineDict";

type Item = ProgressView["shop"][number];
type Slot = Item["slot"];
const SLOT_IDS: Slot[] = ["frame", "seal", "theme", "title", "icon"];

/** Önizleme kalemi, takıldığı yerde gösterir: çerçeve avatarda, mühür avatar köşesinde, tema profil kartında, unvan adın altında. */
function Preview({ it, avatarId, name, isEn }: { it: Item; avatarId?: string; name: string; isEn: boolean }) {
  if (it.slot === "frame") {
    return (
      <span className="relative w-14 h-14 flex items-center justify-center" aria-hidden="true">
        <span className="relative w-11 h-11 inline-flex">
          <AvatarIcon id={avatarId} className="w-full h-full rounded-xl" />
          <FrameRing frameId={it.id} rounded="rounded-xl" />
        </span>
      </span>
    );
  }
  if (it.slot === "seal") {
    return (
      <span className="relative w-14 h-14 flex items-center justify-center" aria-hidden="true">
        <span className="relative w-11 h-11 inline-flex">
          <AvatarIcon id={avatarId} className="w-full h-full rounded-xl" />
          <span className="absolute -bottom-1 -left-1"><SealBadge sealId={it.id} size={22} /></span>
        </span>
      </span>
    );
  }
  if (it.slot === "theme") {
    return (
      <span className="w-full h-14 rounded-xl flex items-center gap-2 px-2.5" style={themeStyle(it.id)} aria-hidden="true">
        <AvatarIcon id={avatarId} className="w-8 h-8 rounded-lg" />
        <span className="flex-1 space-y-1.5">
          <span className="block h-1.5 w-3/4 rounded-full bg-white/25" />
          <span className="block h-1.5 w-1/2 rounded-full bg-white/12" />
        </span>
      </span>
    );
  }
  if (it.slot === "title") {
    return (
      <span className="w-full h-14 flex flex-col items-center justify-center leading-tight" aria-hidden="true">
        <span className="text-xs text-fg">{name}</span>
        <span className="mt-0.5 text-[11px] font-semibold tracking-wide text-gilt">{isEn ? it.en : it.tr}</span>
      </span>
    );
  }
  return (
    <span className="relative w-14 h-14 flex items-center justify-center" aria-hidden="true">
      <img src={`/shop-icons/${it.id.replace("_", "-")}.png`} alt="" width={56} height={56} draggable={false} className="w-14 h-14 rounded-[14px]" />
    </span>
  );
}

export function ShopPanel({ p, isEn, busy, onEquip, onBuy, onClearAll, avatarId, name = "Sinefil" }: {
  p: ProgressView;
  avatarId?: string;
  name?: string;
  isEn: boolean;
  busy: boolean;
  onEquip: (slot: Slot, id: string | null) => void;
  onBuy: (id: string) => void;
  /** Takılı her şeyi çıkarır (varsayılan görünüme dön) */
  onClearAll?: () => void;
}) {
  const [slot, setSlot] = useState<Slot>("frame");
  const t = getOnlineDict(isEn).shop;
  const giftLevel = useMemo(() => new Map(p.gifts.map((g) => [g.id, g.level])), [p.gifts]);
  const items = p.shop.filter((it) => it.slot === slot);
  const nextGift = p.gifts.find((g) => g.level > p.level.level);
  const nextGiftItem = nextGift ? p.shop.find((i) => i.id === nextGift.id) : undefined;
  const ownedCount = (s: Slot) => p.shop.filter((i) => i.slot === s && p.owned.includes(i.id)).length;
  const totalCount = (s: Slot) => p.shop.filter((i) => i.slot === s).length;

  return (
    <div data-testid="shop-panel">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-muted">{t.cosmeticsOnly}</p>
        <span className="inline-flex items-center gap-1 text-xs text-fg" aria-label={`Makara ${p.makara}`}>
          <MakaraIcon className="w-3.5 h-3.5 text-xo-x" />{p.makara}
        </span>
      </div>

      {onClearAll && Object.keys(p.equipped).length > 0 && (
        <button type="button" disabled={busy} onClick={onClearAll} data-testid="shop-clear-all" className="mt-1 min-h-[44px] text-[11px] font-semibold text-muted">
          {t.removeAll}
        </button>
      )}

      {nextGift && nextGiftItem && (
        <p className="mt-1 text-[11px] text-muted leading-snug" data-testid="shop-next-gift">
          {fmtOnline(t.nextGift, { level: nextGift.level, name: isEn ? nextGiftItem.en : nextGiftItem.tr })}
        </p>
      )}

      <div role="tablist" aria-label={t.typeAria} className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar -mx-0.5 px-0.5">
        {SLOT_IDS.map((sid) => {
          const on = sid === slot;
          return (
            <button
              key={sid}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setSlot(sid)}
              className={`min-h-[44px] px-3 rounded-lg text-xs font-bold shrink-0 flex-1 active:scale-[0.97] transition-transform duration-100 ${on ? "bg-xo-x text-canvas" : "bg-white/5 text-fg"}`}
            >
              {t.slots[sid]}
              <span className="sr-only">{`, ${ownedCount(sid)}/${totalCount(sid)}`}</span>
            </button>
          );
        })}
      </div>

      <ul role="tabpanel" className="mt-2 grid grid-cols-2 gap-2">
        {items.map((it) => {
          const owned = p.owned.includes(it.id);
          const equipped = p.equipped[it.slot] === it.id;
          const lockedLevel = p.level.level < it.minLevel;
          const gift = giftLevel.get(it.id);
          const afford = p.makara >= it.price;
          return (
            <li key={it.id} className={`rounded-xl px-2.5 pt-3 pb-2.5 flex flex-col items-center text-center ${equipped ? "bg-white/10 border border-xo-x/60" : "bg-white/5 border border-transparent"}`}>
              <Preview it={it} avatarId={avatarId} name={name} isEn={isEn} />
              <p className={it.slot === "title" ? "sr-only" : "mt-2 text-xs text-fg leading-tight min-h-[2.2em]"}>{isEn ? it.en : it.tr}</p>
              <p className="mt-0.5 text-[11px] text-muted leading-tight min-h-[1.1em]">
                {owned
                  ? ""
                  : it.earned
                    ? t.earnedByAchievement
                    : gift
                    ? fmtOnline(t.giftAtLevel, { level: gift })
                    : lockedLevel
                      ? fmtOnline(t.opensAtLevel, { level: it.minLevel })
                      : ""}
              </p>
              {owned ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEquip(it.slot, equipped ? null : it.id)}
                  className={`mt-2 min-h-[44px] w-full rounded-lg text-xs font-bold active:scale-[0.97] transition-transform duration-100 ${equipped ? "bg-white/10 text-xo-x" : "bg-white/10 text-fg"}`}
                >
                  {equipped ? t.equipped : t.equip}
                </button>
              ) : it.earned ? (
                <p className="mt-2 min-h-[44px] w-full rounded-lg bg-white/5 text-[11px] text-muted inline-flex items-center justify-center gap-1" data-testid="shop-earned">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.locked}
                </p>
              ) : (
                <button
                  type="button"
                  disabled={busy || lockedLevel || !afford}
                  onClick={() => onBuy(it.id)}
                  className="mt-2 min-h-[44px] w-full rounded-lg bg-xo-x text-canvas text-xs font-bold disabled:opacity-35 inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-transform duration-100"
                  aria-label={`${isEn ? it.en : it.tr}, ${it.price} Makara`}
                >
                  {lockedLevel ? <Lock className="w-3.5 h-3.5" aria-hidden="true" /> : <MakaraIcon className="w-3.5 h-3.5" />}
                  {it.price}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
