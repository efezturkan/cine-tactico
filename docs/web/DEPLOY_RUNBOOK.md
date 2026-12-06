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
- Kimlik: `DATABASE_URL` (Neon Postgres, proje `crosscut`, `aws-us-east-2`, dal `production`) ve `SESSION_SECRET` Production'da **2026-12-04'te eklendi** (ikisi de gizli/sensitive). Yoksa `/api/identity` 503 `IDENTITY_UNAVAILABLE` döner; arayüz çökmez ama yeni sürümde online'a girmek için kimlik kartı gerekir, bu yüzden bu iki değişken olmadan yeni sürümü yayınlama.
- Şema: `src/web/identity/server/schema.sql`; Neon'a uygulama `npm run db:apply` (yeniden çalıştırılabilir; `.env.local` içindeki `DATABASE_URL_UNPOOLED` kullanılır: `set -a; . ./.env.local; set +a; npm run db:apply`). Şema değişirse önce bunu çalıştır, sonra deploy et.
- Hız sınırı: IP başına 10 dakikada en fazla 30 yeni misafir oturumu, saatte 60 handle işlemi; oyuncu başına saatte 5 handle işlemi (mobil operatör/okul ağları IP paylaşır, bu yüzden IP sınırı geniş tutuldu). Canlıya karşı e2e çalıştırırken `online.spec.ts` bu sınıra takılabilir; yerelde sınır yok.
- Kullanılmıyor: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (kodda referans yok; Efe onayıyla silinebilir).
- App Store sayfası yayılınca: `NEXT_PUBLIC_APP_STORE_URL=https://apps.apple.com/app/id6840294898`, ardından yeniden yayın.

## 30 günlük yeniden yayın kuralı
Günlük sayfalar (`/daily/N`) bugünden +30 güne kadar önceden üretilir; sitemap yalnızca bugüne kadarki numaraları içerir. Yeniden yayın yapılmazsa:
- `/daily/N` (N üretilenden büyük) yine açılır (Vercel rewrite → `/daily`, istemci hesaplar), yani oyun bozulmaz;
- ama sitemap bayatlar ve yeni günlük sayfalar arama dizinine girmez.
Kural: **en geç her 30 günde bir, ideal olarak her hafta `deploy:web`**. `verify:deploy` bugünkü günlük sayfa sitemap'te yoksa kırmızı verir.
Son bilinen üretim deploy'u: 2026-12-03/04 (en geç 2027-01-02'ye kadar yenile).


## Git push canlıyı ezmez (2026-12-06)
`vercel.json` içindeki `"ignoreCommand": "exit 0"` GitHub push'larının otomatik yayın üretmesini kapatır. Sebep: kaynaktan derlenen yayında `api/*.mjs` olmaz, `/api/*` 404 verir ve canlıyı bozar (2026-12-06'da yaşandı). Canlıya yalnızca `npm run deploy:web` yayınlar. Worktree'den yayınlarken `.vercel/project.json` ana klasördeki `cine-tactico` bağlantısıyla aynı olmalı, yoksa Vercel klasör adıyla yeni bir proje açar.

`scripts/deploy-web.sh` `NEXT_PUBLIC_VERCEL_ANALYTICS=1` değerini derlemeden önce kendisi ayarlar (Vercel Web Analytics projede açık; panel: Vercel → cine-tactico → Analytics). Kapatmak için `NEXT_PUBLIC_VERCEL_ANALYTICS=0 npm run deploy:web`.
