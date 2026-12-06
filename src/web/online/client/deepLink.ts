"use client";
import { getNativeBridge, isNativeApp } from "../../identity/client/secureStorage";

/**
 * Oda daveti bağlantısını (`https://<alan adı>/room/KOD` ya da `/r/KOD`) 6 haneli koda çevirir.
 * Alan adından bağımsızdır: iOS yalnızca yetki dosyasındaki alan adının bağlantılarını uygulamaya iletir.
 * Geçersiz biçim `null` döner; çağıran taraf yok sayar (çökme yok).
 */
export function parseInviteLink(raw: string): string | null {
  try {
    const u = new URL(String(raw ?? ""));
    if (u.protocol !== "https:") return null;
    const m = u.pathname.match(/^\/(?:room|r)\/([A-Za-z0-9]{6})\/?$/i);
    return m ? m[1].toUpperCase() : null;
  } catch {
    return null;
  }
}

/** Soğuk ve sıcak açılışta gelen davet bağlantılarını dinler. Yerli uygulama dışında hiçbir şey yapmaz. */
export function subscribeInviteLinks(onCode: (code: string) => void): () => void {
  if (!isNativeApp()) return () => {};
  const bridge = getNativeBridge();
  let handle: { remove: () => Promise<void> } | null = null;
  let stopped = false;
  void bridge.addListener?.("universalLink", (e) => {
    const code = parseInviteLink(e?.url);
    if (code) onCode(code);
  }).then((h) => {
    if (stopped) void h.remove();
    else handle = h;
  }).catch(() => {});
  return () => {
    stopped = true;
    if (handle) void handle.remove();
  };
}
