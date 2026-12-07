"use client";

import React, { useMemo, useState } from "react";
import { Disc, Lock } from "lucide-react";
import type { ProgressView } from "../../../core/progression/view";
import { FrameRing, SealBadge, themeStyle } from "../../../features/profile/cosmetics/CosmeticArt";

type Item = ProgressView["shop"][number];
type Slot = Item["slot"];

const SLOTS: { id: Slot; tr: string; en: string }[] = [
  { id: "frame", tr: "Çerçeve", en: "Frames" },
  { id: "seal", tr: "Mühür", en: "Seals" },
  { id: "theme", tr: "Tema", en: "Themes" },
  { id: "title", tr: "Unvan", en: "Titles" },
  { id: "icon", tr: "İkon", en: "Icons" },
];

function Preview({ it }: { it: Item }) {
  return (
    <span className="relative w-14 h-14 flex items-center justify-center" aria-hidden="true">
      {it.slot === "frame" && (<><span className="w-11 h-11 rounded-xl bg-cell border border-white/15" /><FrameRing frameId={it.id} rounded="rounded-xl" /></>)}
      {it.slot === "seal" && <SealBadge sealId={it.id} size={48} />}
      {it.slot === "theme" && <span className="w-14 h-14 rounded-xl" style={themeStyle(it.id)} />}
      {it.slot === "title" && <span className="font-serif italic text-[#e8c060] text-2xl leading-none">Aa</span>}
      {it.slot === "icon" && <img src={`/shop-icons/${it.id.replace("_", "-")}.png`} alt="" width={56} height={56} draggable={false} className="w-14 h-14 rounded-[14px]" />}
    </span>
  );
}

export function ShopPanel({ p, isEn, busy, onEquip, onBuy }: {
  p: ProgressView;
  isEn: boolean;
  busy: boolean;
  onEquip: (slot: Slot, id: string | null) => void;
  onBuy: (id: string) => void;
}) {
  const [slot, setSlot] = useState<Slot>("frame");
  const giftLevel = useMemo(() => new Map(p.gifts.map((g) => [g.id, g.level])), [p.gifts]);
  const items = p.shop.filter((it) => it.slot === slot);
  const nextGift = p.gifts.find((g) => g.level > p.level.level);
  const nextGiftItem = nextGift ? p.shop.find((i) => i.id === nextGift.id) : undefined;
  const ownedCount = (s: Slot) => p.shop.filter((i) => i.slot === s && p.owned.includes(i.id)).length;
  const totalCount = (s: Slot) => p.shop.filter((i) => i.slot === s).length;

  return (
    <div data-testid="shop-panel">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-muted">{isEn ? "Cosmetics only. No advantage in play." : "Yalnızca kozmetik. Oyunda avantaj vermez."}</p>
        <span className="inline-flex items-center gap-1 text-xs text-fg" aria-label={`Makara ${p.makara}`}>
          <Disc className="w-3.5 h-3.5 text-xo-x" aria-hidden="true" />{p.makara}
        </span>
      </div>

      {nextGift && nextGiftItem && (
        <p className="mt-1 text-[11px] text-muted leading-snug" data-testid="shop-next-gift">
          {isEn ? `Level ${nextGift.level} gift: ${nextGiftItem.en}` : `Seviye ${nextGift.level} hediyesi: ${nextGiftItem.tr}`}
        </p>
      )}

      <div role="tablist" aria-label={isEn ? "Cosmetic type" : "Kozmetik türü"} className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar -mx-0.5 px-0.5">
        {SLOTS.map((s) => {
          const on = s.id === slot;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setSlot(s.id)}
              className={`min-h-[44px] px-3 rounded-lg text-xs font-bold shrink-0 flex-1 active:scale-[0.97] transition-transform duration-100 ${on ? "bg-xo-x text-canvas" : "bg-white/5 text-fg"}`}
            >
              {isEn ? s.en : s.tr}
              <span className="sr-only">{`, ${ownedCount(s.id)}/${totalCount(s.id)}`}</span>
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
              <Preview it={it} />
              <p className="mt-2 text-xs text-fg leading-tight min-h-[2.2em]">{isEn ? it.en : it.tr}</p>
              <p className="mt-0.5 text-[11px] text-muted leading-tight min-h-[1.1em]">
                {owned
                  ? ""
                  : gift
                    ? (isEn ? `Gift at level ${gift}` : `Seviye ${gift} hediyesi`)
                    : lockedLevel
                      ? (isEn ? `Opens at level ${it.minLevel}` : `Seviye ${it.minLevel}'de açılır`)
                      : ""}
              </p>
              {owned ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onEquip(it.slot, equipped ? null : it.id)}
                  className={`mt-2 min-h-[44px] w-full rounded-lg text-xs font-bold active:scale-[0.97] transition-transform duration-100 ${equipped ? "bg-white/10 text-xo-x" : "bg-white/10 text-fg"}`}
                >
                  {equipped ? (isEn ? "Equipped" : "Takılı") : (isEn ? "Equip" : "Tak")}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy || lockedLevel || !afford}
                  onClick={() => onBuy(it.id)}
                  className="mt-2 min-h-[44px] w-full rounded-lg bg-xo-x text-canvas text-xs font-bold disabled:opacity-35 inline-flex items-center justify-center gap-1 active:scale-[0.97] transition-transform duration-100"
                  aria-label={`${isEn ? it.en : it.tr}, ${it.price} Makara`}
                >
                  {lockedLevel ? <Lock className="w-3.5 h-3.5" aria-hidden="true" /> : <Disc className="w-3.5 h-3.5" aria-hidden="true" />}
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
