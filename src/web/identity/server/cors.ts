/**
 * Yerel (Capacitor) uygulamanın kaynağı için ortak CORS kuralı: kimlik ve çevrimiçi işlevler aynı listeyi kullanır.
 * Yerel istemci çerez değil `Authorization: Bearer` kullanır (`credentials: omit`), bu yüzden CSRF yüzeyi açılmaz.
 */
const ALLOWED_CORS_ORIGIN_RE = /^(capacitor:\/\/localhost|https:\/\/localhost(:\d+)?)$/i;
// Düz http localhost / 127.0.0.1 yalnızca geliştirmede: üretimde başka bir yerel sunucudan uçlara erişimi engeller.
const DEV_CORS_ORIGIN_RE = /^(http:\/\/localhost(:\d+)?|http:\/\/127\.0\.0\.1(:\d+)?)$/i;

export function resolveCorsOrigin(origin: string | null, reqOrigin: string, isProd: boolean): string | null {
  if (!origin) return null;
  if (origin === reqOrigin || ALLOWED_CORS_ORIGIN_RE.test(origin)) return origin;
  if (!isProd && DEV_CORS_ORIGIN_RE.test(origin)) return origin;
  return null;
}

export function isNativeCorsOrigin(origin: string | null): boolean {
  return Boolean(origin && ALLOWED_CORS_ORIGIN_RE.test(origin));
}

/** Yanıta CORS başlıklarını ekler (başlıklar değiştirilebilir bir `Headers` olmalı). */
export function applyCorsHeaders(h: Headers, corsOrigin: string | null): void {
  if (!corsOrigin) return;
  h.set("access-control-allow-origin", corsOrigin);
  h.set("access-control-allow-methods", "GET, POST, OPTIONS");
  h.set("access-control-allow-headers", "content-type, authorization, x-client-platform");
  h.set("vary", "Origin");
}
