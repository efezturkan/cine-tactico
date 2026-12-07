"use client";

import { useEffect } from "react";
import { getNativeBridge, isNativeApp } from "@/web/identity/client/secureStorage";
import { useCosmetics } from "./cosmeticsStore";

/** Mağaza öğesi -> iOS alternatif ikon adı (Assets.xcassets/AppIcon-*.appiconset ve Swift izin listesiyle aynı). */
export const ICON_NAME: Readonly<Record<string, string>> = {
  icon_light: "AppIcon-Light",
  icon_noir: "AppIcon-Noir",
  icon_gold: "AppIcon-Gold",
  icon_tech: "AppIcon-Tech",
};

export const iconNameFor = (itemId?: string): string | null => (itemId && ICON_NAME[itemId]) || null;
/** Web sekme simgesi dosyası (public/shop-icons/icon-light.png). */
export const faviconFor = (itemId?: string): string | null => (itemId && ICON_NAME[itemId] ? `/shop-icons/${itemId.replace("_", "-")}.png` : null);

let originalFavicon: string | null = null;

function applyFavicon(itemId?: string) {
  if (typeof document === "undefined") return;
  let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  if (originalFavicon === null) originalFavicon = link.getAttribute("href") ?? "";
  const next = faviconFor(itemId);
  if (next) link.setAttribute("href", next);
  else if (originalFavicon) link.setAttribute("href", originalFavicon);
}

/** iOS'ta yalnızca seçili ikon mevcut ikondan farklıysa çağrılır (sistem onay penceresi gereksiz çıkmasın). */
async function applyNativeIcon(itemId?: string) {
  const bridge = getNativeBridge();
  if (!bridge.setAppIcon) return;
  const want = iconNameFor(itemId);
  try {
    const cur = bridge.getAppIcon ? (await bridge.getAppIcon()).name : undefined;
    if (cur !== undefined && cur === want) return;
    await bridge.setAppIcon({ name: want });
  } catch {
    /* ikon değişmezse oyun etkilenmez */
  }
}

/** Takılı ikonu cihaza uygular: iOS'ta uygulama ikonu, web'de sekme simgesi. Hesap yoksa hiçbir şey yapmaz. */
export function useAppIconSync() {
  const { equipped } = useCosmetics();
  const id = equipped.icon;
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_HAS_ONLINE !== "1") return;
    if (isNativeApp()) void applyNativeIcon(id);
    else applyFavicon(id);
  }, [id]);
}
