import { compareSemver, type Bootstrap } from "./bootstrap";

/**
 * iOS çevrimiçi girişinin kapısı: bakım, zorunlu güncelleme, ilk girişte kullanım koşulları ve topluluk kuralları.
 * Web'de kapı yoktur (davranış değişmez); çevrimdışı oyun hiçbir koşulda bu kapıdan geçmez.
 */
export const TERMS_VERSION = "2026-12";
export const TERMS_KEY = "crosscut_terms_accepted_v1";

export type GateResult =
  | { kind: "ok" }
  | { kind: "terms" }
  | { kind: "update" }
  | { kind: "maintenance"; message: string | null };

interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function hasAcceptedTerms(store: KeyValueStore | undefined): boolean {
  try {
    return store?.getItem(TERMS_KEY) === TERMS_VERSION;
  } catch {
    return false;
  }
}

export function acceptTerms(store: KeyValueStore | undefined): boolean {
  try {
    store?.setItem(TERMS_KEY, TERMS_VERSION);
    return hasAcceptedTerms(store);
  } catch {
    return false;
  }
}

export function evaluateGate(args: {
  /** Kapı yalnızca iOS çevrimiçi derlemesinde (yerel uygulama) uygulanır. */
  gated: boolean;
  appVersion: string;
  bootstrap: Pick<Bootstrap, "minVersionIos" | "maintenance" | "maintenanceMessage"> & { onlineEnabled?: boolean };
  store: KeyValueStore | undefined;
}): GateResult {
  if (!args.gated) return { kind: "ok" };
  if (args.bootstrap.maintenance || args.bootstrap.onlineEnabled === false) {
    return { kind: "maintenance", message: args.bootstrap.maintenanceMessage };
  }
  if (compareSemver(args.appVersion, args.bootstrap.minVersionIos) === -1) return { kind: "update" };
  if (!hasAcceptedTerms(args.store)) return { kind: "terms" };
  return { kind: "ok" };
}
