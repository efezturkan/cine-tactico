# Web yayın prosedürü (crosscutgame.vercel.app)

Proje: Vercel `bulveral/cine-tactico`. iOS paketine dokunmaz; web derlemesi `NEXT_PUBLIC_APP_TARGET=web`.

## Neden özel prosedür
`api/online.mjs` ve `api/identity.mjs` git'te yok (derleme çıktısı, `.gitignore`). Vercel işlevleri derlemeden ÖNCE kaydeder; temiz git arşivinden yapılan deploy `/api/*` için **404** verir. Bu yüzden yerelde derleyip `--prebuilt` yayınlıyoruz.

## Komutlar
| Amaç | Komut |
|---|---|
| Derle + doğrula, yayınlama | `npm run deploy:web:dry` |
| Üretime yayınla (yalnızca Efe'nin onayıyla) | `npm run deploy:web` |
| Canlıyı doğrula (sayfalar, `/api/online`, `/api/identity`, bot 403, başlıklar, sitemap güncel mi) | `npm run verify:deploy` |

`deploy:web` sırası: `gate:fast` (iOS paketi temiz mi) → `build:web` → `api/` ve sitemap var mı → `vercel build --prod` → `vercel deploy --prebuilt --prod` → `verify-deploy`.

## Ortam değişkenleri (Vercel Production)
- Var: `REDIS_URL`/`KV_*` (Upstash), `ONLINE_DAILY_MATCH_CAP`.
- **Kimlik özellikleri açılmadan önce şart:** `DATABASE_URL` (Neon Postgres) ve `SESSION_SECRET` (≥32 rastgele bayt). Yoksa `/api/identity` 503 `IDENTITY_UNAVAILABLE` döner; arayüz çökmez, "kullanıcı adı servisi geçici olarak kapalı" der (e2e: identity.spec.ts 503 testi).
- Kullanılmıyor: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (kodda referans yok; Efe onayıyla silinebilir).
- App Store sayfası yayılınca: `NEXT_PUBLIC_APP_STORE_URL=https://apps.apple.com/app/id6840294898`, ardından yeniden yayın.

## 30 günlük yeniden yayın kuralı
Günlük sayfalar (`/daily/N`) bugünden +30 güne kadar önceden üretilir; sitemap yalnızca bugüne kadarki numaraları içerir. Yeniden yayın yapılmazsa:
- `/daily/N` (N üretilenden büyük) yine açılır (Vercel rewrite → `/daily`, istemci hesaplar), yani oyun bozulmaz;
- ama sitemap bayatlar ve yeni günlük sayfalar arama dizinine girmez.
Kural: **en geç her 30 günde bir, ideal olarak her hafta `deploy:web`**. `verify:deploy` bugünkü günlük sayfa sitemap'te yoksa kırmızı verir.
Son bilinen üretim deploy'u: 2026-12-03/04 (en geç 2027-01-02'ye kadar yenile).
