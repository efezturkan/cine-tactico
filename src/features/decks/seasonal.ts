/**
 * Süreli seçki (Kış & Yılbaşı) bayrağı: `bootstrap.json` içindeki `seasonal_deck` alanı, varsayılan AÇIK.
 * Ağ kodunu paket içine çekmemek için yalnız bootstrap önbelleğini okur (çevrimdışı derlemede önbellek yoktur, seçki açıktır).
 */
const BOOTSTRAP_CACHE_KEY = "crosscut_bootstrap_v1";
export function isSeasonalDeckOpen(store: Pick<Storage, "getItem"> | undefined = typeof localStorage !== "undefined" ? localStorage : undefined): boolean {
  try {
    const raw = store?.getItem(BOOTSTRAP_CACHE_KEY);
    if (!raw) return true;
    const v = (JSON.parse(raw) as { seasonal_deck?: unknown }).seasonal_deck;
    return v !== false;
  } catch {
    return true;
  }
}
