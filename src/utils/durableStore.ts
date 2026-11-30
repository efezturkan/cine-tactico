import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

/**
 * Seri, profil ve Günlük Kadraj sonucu WebView'ın localStorage'ında durur. iOS, depolama
 * sıkışınca WebView verisini sessizce silebilir. Bu modül anahtarların bir kopyasını
 * yerel Preferences'ta (UserDefaults) tutar ve localStorage boş kalmışsa geri yükler.
 * Ağ yoktur; veri cihazdan çıkmaz. Uygulama silinirse ikisi de silinir (beklenen davranış).
 */
export const SNAPSHOT_KEY = "crosscut_snapshot_v1";
const PREFIX = "crosscut_";

export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SnapshotBackend {
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
  remove?(): Promise<void>;
  /** Önceki sağlam anlık görüntü (yazma sırasında bozulma/yarım yazma olursa geri dönüş) */
  readPrev?(): Promise<string | null>;
  writePrev?(value: string): Promise<void>;
  removePrev?(): Promise<void>;
}

/**
 * "Yerel Verileri Sıfırla": crosscut_ önekli TÜM anahtarlar (profil, geçmiş, bot kayıtları, günlük kadraj,
 * tercihler) ve yerel yedek silinir. Yedek kalırsa WebView temizlendiğinde silinen veri geri dirilirdi.
 */
export async function wipeLocalData(
  storage: StorageLike & { removeItem(key: string): void },
  backend?: SnapshotBackend
): Promise<void> {
  const keys = Object.keys(collectSnapshot(storage));
  for (const key of keys) storage.removeItem(key);
  if (backend?.remove) await backend.remove();
  if (backend?.removePrev) await backend.removePrev();
}

export function collectSnapshot(storage: StorageLike): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key || !key.startsWith(PREFIX)) continue;
    const value = storage.getItem(key);
    if (value !== null) out[key] = value;
  }
  return out;
}

export async function saveSnapshot(storage: StorageLike, backend: SnapshotBackend): Promise<void> {
  const snapshot = collectSnapshot(storage);
  // Boş durumu kopyalama: aksi halde silinmiş localStorage, sağlam yedeğin üstüne yazılırdı.
  if (Object.keys(snapshot).length === 0) return;
  const next = JSON.stringify(snapshot);
  if (backend.writePrev) {
    // Yeni yazımdan önce mevcut sağlam kopya "önceki" olarak saklanır; yalnızca geçerli JSON nesnesi saklanır.
    const current = await backend.read();
    if (current && current !== next && isRestorableSnapshot(current)) await backend.writePrev(current);
  }
  await backend.write(next);
}

function isRestorableSnapshot(raw: string): boolean {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return !!parsed && typeof parsed === "object" && Object.keys(parsed as object).some((k) => k.startsWith(PREFIX));
  } catch {
    return false;
  }
}

/** localStorage'ta hiç uygulama anahtarı yoksa ve yedek varsa geri yükler. Yüklediyse true döner. */
export async function restoreIfEmpty(storage: StorageLike, backend: SnapshotBackend): Promise<boolean> {
  if (Object.keys(collectSnapshot(storage)).length > 0) return false;
  // Önce son yedek; bozuksa ya da geri yüklenecek anahtar yoksa önceki sağlam kopya denenir.
  const candidates = [await backend.read(), backend.readPrev ? await backend.readPrev() : null];
  for (const raw of candidates) {
    if (!raw) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue; // bozuk yedek yok sayılır; sıradaki denenir, hiçbiri yoksa oyun temiz başlar
    }
    if (!parsed || typeof parsed !== "object") continue;
    let restored = 0;
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (key.startsWith(PREFIX) && typeof value === "string") {
        storage.setItem(key, value);
        restored++;
      }
    }
    if (restored > 0) return true;
  }
  return false;
}

const nativeBackend: SnapshotBackend = {
  read: async () => (await Preferences.get({ key: SNAPSHOT_KEY })).value,
  write: async (value) => {
    await Preferences.set({ key: SNAPSHOT_KEY, value });
  },
  remove: async () => {
    await Preferences.remove({ key: SNAPSHOT_KEY });
  },
  readPrev: async () => (await Preferences.get({ key: SNAPSHOT_KEY + "_prev" })).value,
  writePrev: async (value) => {
    await Preferences.set({ key: SNAPSHOT_KEY + "_prev", value });
  },
  removePrev: async () => {
    await Preferences.remove({ key: SNAPSHOT_KEY + "_prev" });
  },
};

/** Arayüzden çağrılır: yerelde yedek de silinir (web'de yalnızca localStorage). */
export async function wipeAllLocalData(): Promise<void> {
  const backend = typeof window !== "undefined" && Capacitor.isNativePlatform() ? nativeBackend : undefined;
  await wipeLocalData(window.localStorage, backend);
}

/** Yalnızca yerel (iOS/Android) uygulamada çalışır. Geri yükleme olduysa sayfayı bir kez yeniler. */
export function startDurableStore(onReady?: () => void): () => void {
  if (typeof window === "undefined" || !Capacitor.isNativePlatform()) {
    onReady?.();
    return () => {};
  }
  let cancelled = false;
  const save = () => {
    saveSnapshot(window.localStorage, nativeBackend).catch((error) =>
      console.warn("[durableStore] yedek yazılamadı", error)
    );
  };
  restoreIfEmpty(window.localStorage, nativeBackend)
    .then((restored) => {
      if (cancelled) return;
      if (restored) {
        window.location.reload();
        return;
      }
      onReady?.();
      window.setTimeout(save, 3000);
    })
    .catch((error) => {
      console.warn("[durableStore] yedek okunamadı", error);
      if (!cancelled) onReady?.();
    });
  const onHide = () => {
    if (document.visibilityState === "hidden") save();
  };
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", save);
  return () => {
    cancelled = true;
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", save);
  };
}
