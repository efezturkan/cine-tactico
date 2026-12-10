"use client";
import { isNativeApp } from "../../identity/client/secureStorage";

/**
 * Çevrimiçi uç adresleri ve asgari sürüm. Web aynı kaynağı kullanır (`/api/...`); yerel uygulamanın WebView'ı
 * `capacitor://localhost` olduğu için API adresini şu üç basamaktan alır: (1) önbellekteki son geçerli bootstrap,
 * (2) `/v1/bootstrap.json` (canlı, kısa süreli denenir), (3) uygulamaya gömülü varsayılan.
 * Böylece sağlayıcı değişse bile yeni sürüm yayınlamadan adres güncellenir; ağ yoksa uygulama gömülü adresle açılır.
 */
export const BUILTIN_ORIGIN = "https://crosscutgame.vercel.app";
export const BOOTSTRAP_CACHE_KEY = "crosscut_bootstrap_v1";
const FETCH_TIMEOUT_MS = 4000;
/**
 * Bootstrap'ın işaret edebileceği güvenilir API host'ları. Oturum Bearer token'ı `apiRoot`'a gider; bu yüzden uzaktan
 * gelen (ya da önbelleğe yazılmış) bir adres bu listede değilse reddedilir. Sağlayıcı değişirse yeni host'u ÖNCE bu
 * listeye ekleyip uygulama sürümü yayınlayın, sonra bootstrap.json'u çevirin.
 */
export const TRUSTED_API_HOSTS: readonly string[] = [new URL(BUILTIN_ORIGIN).host];

export interface Bootstrap {
  apiRoot: string;
  shareBase: string;
  privacyUrl: string;
  supportUrl: string;
  termsUrl: string;
  minVersionIos: string;
  maintenance: boolean;
  onlineEnabled: boolean;
  /** Süreli seçki (Kış & Yılbaşı) açık mı; bootstrap.json `seasonal_deck`, varsayılan açık */
  seasonalDeck: boolean;
  maintenanceMessage: string | null;
}

export const BUILTIN_BOOTSTRAP: Bootstrap = {
  apiRoot: `${BUILTIN_ORIGIN}/api`,
  shareBase: `${BUILTIN_ORIGIN}/room`,
  privacyUrl: `${BUILTIN_ORIGIN}/privacy`,
  supportUrl: `${BUILTIN_ORIGIN}/support`,
  termsUrl: `${BUILTIN_ORIGIN}/terms`,
  minVersionIos: "1.0.0",
  maintenance: false,
  onlineEnabled: true,
  seasonalDeck: true,
  maintenanceMessage: null,
};

const SEMVER_RE = /^(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/;

/** -1, 0, 1; geçersiz sürüm metni `null` (çağıran "desteklenmiyor" saymaz, engellemez). */
export function compareSemver(a: string, b: string): -1 | 0 | 1 | null {
  const ma = SEMVER_RE.exec(a.trim());
  const mb = SEMVER_RE.exec(b.trim());
  if (!ma || !mb) return null;
  for (let i = 1; i <= 3; i++) {
    const d = Number(ma[i]) - Number(mb[i]);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

/** Uygulama sürümü asgari sürümden küçükse çevrimiçi kapalı (çevrimdışı oyun etkilenmez). Bilinmeyen sürümde engellemez. */
export function isVersionSupported(current: string, minimum: string): boolean {
  const c = compareSemver(current, minimum);
  return c === null ? true : c >= 0;
}

const isHttps = (u: unknown): u is string => {
  if (typeof u !== "string") return false;
  try {
    const x = new URL(u);
    return x.protocol === "https:" && !x.username && !x.password;
  } catch {
    return false;
  }
};

const isTrustedHost = (u: string): boolean => {
  try { return TRUSTED_API_HOSTS.includes(new URL(u).host); } catch { return false; }
};

/** Dış JSON'u doğrular: yalnızca https adresler ve geçerli SemVer kabul edilir; eksik alan gömülü değerle tamamlanır. */
export function parseBootstrap(raw: unknown): Bootstrap | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!isHttps(r.api_base_url) || !isTrustedHost(r.api_base_url)) return null;
  const legal = (r.legal && typeof r.legal === "object" ? r.legal : {}) as Record<string, unknown>;
  const minIos = (r.min_supported_version as Record<string, unknown> | undefined)?.ios;
  const apiUrl = new URL(r.api_base_url);
  const apiRoot = (apiUrl.origin + apiUrl.pathname).replace(/\/+$/, ""); // sorgu/parça atılır
  // Yasal bağlantılar da güvenilir host'a sabit: ele geçirilmiş bir bootstrap kullanıcıyı oltalama sayfasına yönlendiremesin.
  const legalOk = (u: unknown): u is string => isHttps(u) && isTrustedHost(u);
  const privacyUrl = legalOk(legal.privacy_url) ? legal.privacy_url : BUILTIN_BOOTSTRAP.privacyUrl;
  return {
    apiRoot,
    shareBase: isHttps(r.share_base_url) && isTrustedHost(r.share_base_url) ? r.share_base_url.replace(/\/+$/, "") : BUILTIN_BOOTSTRAP.shareBase,
    privacyUrl,
    supportUrl: legalOk(legal.support_url) ? legal.support_url : BUILTIN_BOOTSTRAP.supportUrl,
    termsUrl: legalOk(legal.terms_url) ? legal.terms_url : privacyUrl.replace(/\/privacy$/, "/terms"),
    minVersionIos: typeof minIos === "string" && SEMVER_RE.test(minIos) ? minIos : BUILTIN_BOOTSTRAP.minVersionIos,
    maintenance: r.maintenance === true,
    onlineEnabled: r.online_enabled !== false,
    seasonalDeck: r.seasonal_deck !== false,
    maintenanceMessage: typeof r.maintenance_message === "string" ? r.maintenance_message.slice(0, 280) : null,
  };
}

interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function readCache(store: KeyValueStore | undefined): Bootstrap | null {
  try {
    const raw = store?.getItem(BOOTSTRAP_CACHE_KEY);
    return raw ? parseBootstrap(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

let active: Bootstrap = BUILTIN_BOOTSTRAP;
let loaded = false;

/** Geliştirme: derleme zamanı API kökü (yalnızca https ya da http://localhost). Yayın derlemesinde boş olmalıdır. */
function devApiRoot(): string | null {
  const v = process.env.NEXT_PUBLIC_API_ROOT;
  return v && /^(https:\/\/|http:\/\/localhost[:/])/.test(v) ? v.replace(/\/+$/, "") : null;
}

/**
 * Üç basamaklı çözümleme (önbellek, ağ, gömülü). Ağ hatası ya da geçersiz JSON sessizce bir alt basamağa düşer;
 * bu işlev asla fırlatmaz. `fetchImpl` ve `store` testte verilir.
 */
export async function loadBootstrap(
  fetchImpl: typeof fetch | undefined = typeof fetch === "function" ? fetch : undefined,
  store: KeyValueStore | undefined = typeof localStorage !== "undefined" ? localStorage : undefined
): Promise<Bootstrap> {
  const dev = devApiRoot();
  const cached = readCache(store);
  let next = cached ?? BUILTIN_BOOTSTRAP;
  if (fetchImpl && !dev) {
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ac ? setTimeout(() => ac.abort(), FETCH_TIMEOUT_MS) : null;
    try {
      const res = await fetchImpl(`${BUILTIN_ORIGIN}/v1/bootstrap.json`, { cache: "no-store", signal: ac?.signal });
      if (res.ok) {
        const fresh = parseBootstrap(await res.json());
        if (fresh) {
          next = fresh;
          try { store?.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify({
            api_base_url: fresh.apiRoot, share_base_url: fresh.shareBase,
            legal: { privacy_url: fresh.privacyUrl, support_url: fresh.supportUrl, terms_url: fresh.termsUrl },
            min_supported_version: { ios: fresh.minVersionIos },
            maintenance: fresh.maintenance, online_enabled: fresh.onlineEnabled, seasonal_deck: fresh.seasonalDeck, maintenance_message: fresh.maintenanceMessage,
          })); } catch { /* depolama kapalı: bir sonraki açılışta yeniden denenir */ }
        }
      }
    } catch { /* ağ yok ya da zaman aşımı: önbellek ya da gömülü adres */ } finally {
      if (timer) clearTimeout(timer);
    }
  }
  active = dev ? { ...next, apiRoot: dev } : next;
  loaded = true;
  return active;
}

/** Eşzamanlı okuma: henüz yüklenmediyse önbellek, o da yoksa gömülü adres. */
export function getBootstrap(): Bootstrap {
  if (!loaded) {
    const dev = devApiRoot();
    const cached = readCache(typeof localStorage !== "undefined" ? localStorage : undefined) ?? BUILTIN_BOOTSTRAP;
    return dev ? { ...cached, apiRoot: dev } : cached;
  }
  return active;
}

/** Web: aynı kaynak (`/api/online`). Yerel uygulama: bootstrap'taki mutlak adres. */
export function apiUrl(service: "online" | "identity"): string {
  return isNativeApp() ? `${getBootstrap().apiRoot}/${service}` : `/api/${service}`;
}

/** Çalışan uygulamanın sürümü (derleme zamanında package.json'dan). */
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "0.0.0";

/** Davet bağlantısı: yerel uygulamada `capacitor://localhost` işe yaramaz, paylaşım tabanı bootstrap'tan gelir. */
export function inviteUrl(code: string): string {
  if (isNativeApp()) return `${getBootstrap().shareBase}/${code}`;
  return typeof window !== "undefined" ? `${window.location.origin}/room/${code}` : "";
}
