"use client";
import { Capacitor, registerPlugin } from "@capacitor/core";

export interface CrosscutNativeBridge {
  requestReview?: () => Promise<{ presented: boolean }>;
  shareImage?: (opts: { base64: string; filename?: string; text?: string }) => Promise<{ shared: boolean }>;
  keychainSet?: (opts: { key: string; value: string }) => Promise<{ ok: boolean }>;
  keychainGet?: (opts: { key: string }) => Promise<{ value: string | null }>;
  keychainDelete?: (opts: { key: string }) => Promise<{ ok: boolean }>;
  addListener?: (event: "universalLink", cb: (e: { url: string }) => void) => Promise<{ remove: () => Promise<void> }>;
  setAppIcon?: (opts: { name: string | null }) => Promise<{ changed: boolean }>;
  getAppIcon?: () => Promise<{ name: string | null }>;
  signInWithApple?: (opts?: { nonce?: string }) => Promise<{ identityToken: string; authorizationCode?: string; user: string }>;
}

const nativePlugin = registerPlugin<CrosscutNativeBridge>("CrosscutNative");
const TOKEN_KEY = "crosscut_session_token_v1";

let memToken: string | null = null;

export function isNativeApp(): boolean {
  try {
    return typeof window !== "undefined" && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNativeBridge(): CrosscutNativeBridge {
  return nativePlugin;
}

/**
 * Tek güvenli oturum deposu sözleşmesi:
 * - Web: Tarayıcı HttpOnly çerez (`cc_sid`) kullandığı için client token tutulmaz (`null`).
 * - Native (iOS Keychain / gelecek Android Keystore): `localStorage` ASLA kullanılmaz, yerel köprüde saklanır.
 */
export async function getSessionToken(): Promise<string | null> {
  if (!isNativeApp()) return null;
  if (memToken) return memToken;
  try {
    const res = await nativePlugin.keychainGet?.({ key: TOKEN_KEY });
    memToken = res?.value || null;
    return memToken;
  } catch {
    return null;
  }
}

export async function setSessionToken(token: string | null | undefined): Promise<void> {
  if (!isNativeApp()) return;
  if (!token) {
    await clearSessionToken();
    return;
  }
  memToken = token;
  try {
    await nativePlugin.keychainSet?.({ key: TOKEN_KEY, value: token });
  } catch {
    // Keychain yazımı başarısız olursa oturum yalnızca bellekte korunur
  }
}

export async function clearSessionToken(): Promise<void> {
  memToken = null;
  if (!isNativeApp()) return;
  try {
    await nativePlugin.keychainDelete?.({ key: TOKEN_KEY });
  } catch {
    // sessizce yoksay
  }
}
