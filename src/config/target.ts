/**
 * Derleme hedefi. Tek kod tabanı, iki çıktı:
 *  - "web":  tarayıcı sürümü (masaüstü kabuğu, SEO içeriği). `npm run build:web`
 *  - tanımsız / "ios-offline": iOS paketi. Web'e özel kod bu hedefte derlenmez (release-bundle testi kanıtlar).
 *
 * `process.env.NEXT_PUBLIC_*` derleme anında sabitle değiştirilir; bu yüzden `if (IS_WEB_TARGET)` dalı
 * iOS paketinde ölü koddur ve ayıklanır. Çalışma zamanı bayrağı DEĞİLDİR.
 */
export const IS_WEB_TARGET: boolean = process.env.NEXT_PUBLIC_APP_TARGET === "web";
