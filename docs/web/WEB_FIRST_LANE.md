# Web önde gider: klasör düzeni ve uygulamaya geçiş yolu

Kural: web her zaman bir adım önde. Yeni şeyler önce web hedefinde denenir; beğenilen app'e sonraki güncelleme olarak taşınır. iOS 1.0.0 paketi (`ios-offline`) hiçbir web/online koduna dokunmaz.

## Düzen

| Katman | Yol | Tarayıcıya bağlı mı | Hedef |
|---|---|---|---|
| Ortak oyun motoru | `src/core/` | Hayır | web + iOS |
| Web'e özel, platformdan bağımsız mantık | `src/web/online/shared/` (protokol, takma ad), `src/web/online/server/` (eşleşme motoru, işleyici, depo), `src/web/cultScore.ts`, `src/web/stats.ts`, `src/lib/webRoutes.ts` | Hayır (saf TypeScript, DOM/`window` yok) | önce web |
| Tarayıcı bağdaştırıcıları | `src/web/online/client/` (fetch, localStorage, paylaşım), `src/web/useTabPresence.ts`, `src/web/useWebDialogs.ts` | Evet | web |
| Web arayüzü | `src/web/components/`, `src/web/online/client/OnlineLobby.tsx`, `OnlineGame.tsx` | Evet | web |
| Sunucu işlevi | `api-src/online.ts` → `api/online.mjs` (derleme çıktısı, git'te yok) | Hayır | web |
| iOS uygulaması | `src/app`, `src/features`, `src/components` (web dalları satır içi hedef denetimiyle kapalı) | Evet | iOS |

`shared/` ve `server/` içinde `window`, `document`, `localStorage`, `fetch` kullanılmaz. Bunlar `client/` altındadır. Böylece aynı mantık yarın başka bir kabukla (iOS `ios-full`) yeniden yazılmadan çalışır.

## Tek sınır: derleme zamanı

Web kodu yalnızca `process.env.NEXT_PUBLIC_APP_TARGET === "web"` denetimiyle çağrılır. Bu ifade çağrı yerinde satır içi yazılır, çünkü bundler yalnızca doğrudan ifadeyi sabitleyip ölü kodu ayıklar (ortak bir `IS_WEB_TARGET` sabiti iOS paketine sızdırmıştı). Çalışma zamanı bayrağı yoktur.

Kanıt: `src/tests/release-bundle.test.ts` iOS çıktısında çevrimiçi kod, oda, gerçek zamanlı kanal, hesap/lig ifadesi olmadığını tarar (13/13). `npm run gate` bunu her seferinde çalıştırır.

## Bir özelliği iOS'a taşıma (ör. odalar, arşiv, Cult Skoru)

1. Onay: iOS sürümü App Review'dan geçmiş ve sürüm kapısı yeşil olmalı.
2. Yeni hedef: `NEXT_PUBLIC_APP_TARGET=ios-full` (`ios-offline` değişmez). Özelliğin çağrı yerine `=== "web" || === "ios-full"` eklenir; modül aynı kalır.
3. Apple uyumluluk kancaları (yalnızca bu adımda yazılır):
   - Çevrimiçi özellik için gizlilik beyanı, yaş derecesi ve inceleme notları güncellenir.
   - Kullanıcı üretimli içerik (takma ad, oda adı) için bildirme/engelleme gerekiyorsa eklenir; hesap/ödeme/reklam bu adıma dahil değildir.
   - Paylaşım: `navigator.share` yerine Capacitor Share eklentisi (`client/` içinde tek dosya).
   - Davet bağlantısı: `/room/KOD` için Universal Links (ayrı karar).
4. `release-bundle.test.ts` iOS-offline için aynen kalır; `ios-full` için ayrı bir tarama kümesi yazılır.
5. Özellik bayrağı yoktur: karar derleme hedefindedir; iki hedef aynı depodan çıkar, dal karışmaz.

## Web'de denenen, uygulamaya aday olanlar

| Özellik | Durum (web) | Uygulamaya adaylık |
|---|---|---|
| Arşiv + istatistik | yayında | yüksek (çevrimdışı çalışır, hesap yok) |
| Cult Skoru | yayında | yüksek (çevrimdışı) |
| Hızlı eşleşme / özel oda / açık oda | yerelde doğrulandı, Redis bekliyor | orta (App Review: çevrimiçi, kullanıcı adı) |
| Davet bağlantısı | yerelde doğrulandı | düşük (Universal Links gerekir) |

## Lansman ayarları (build-time)
- App Store bağlantısı: iOS onayı gelince Vercel ortam değişkeni `NEXT_PUBLIC_APP_STORE_URL=https://apps.apple.com/...` verilip yeniden derlenir; alt bilgide "iOS uygulamasını indir" bağlantısı çıkar. Boşsa hiçbir şey çıkmaz. `next.config.js` yalnızca `https://apps.apple.com/` ile başlayan değeri kabul eder. Özellik bayrağı yok; iOS paketine girmez (rozet bileşeni web hedefinde).
- Bot politikası tek yerde: `src/data/crawlerPolicy.json` (`trainingBots`, `scraperClients`, `allowedBots`). `robots.txt`, API'nin 403 listesi ve `vercel.json` içindeki kullanıcı ajanı yönlendirmesi buradan beslenir; `vercel.json` regex'i elle eşlenir, `e2e/tests/protection.spec.ts` ikisinin uyumunu denetler.
- Sayfa düzeyinde hız sınırı statik CDN'de yoktur: Vercel Firewall'da (panel) "rate limit" kuralı önerilir; API'de bellek içi sınır vardır.
