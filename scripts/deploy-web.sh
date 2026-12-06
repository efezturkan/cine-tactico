#!/usr/bin/env bash
# Web üretim yayını. api/*.mjs git'te yok (derleme çıktısı) ve Vercel işlevleri derlemeden ÖNCE kaydeder;
# bu yüzden temiz git arşivinden deploy /api/* için 404 verir. Doğru yol: yerelde derle, --prebuilt ile yayınla.
# Kullanım: bash scripts/deploy-web.sh            (üretime yayınlar; yalnızca sahibin onayıyla çalıştır)
#           bash scripts/deploy-web.sh --dry-run  (derler ve kontrol eder, yayınlamaz)
set -euo pipefail
cd "$(dirname "$0")/.."
DRY=0; [ "${1:-}" = "--dry-run" ] && DRY=1
SITE="${SITE_URL:-https://crosscutgame.vercel.app}"

echo "1/5 Sürüm kapısı (iOS paketi temiz mi)"; npm run gate:fast >/dev/null
# NEXT_PUBLIC_* değerleri derleme anında gömülür; analytics açık kalsın diye burada sabitlenir.
export NEXT_PUBLIC_VERCEL_ANALYTICS="${NEXT_PUBLIC_VERCEL_ANALYTICS:-1}"
echo "2/5 Web derlemesi"; npm run build:web >/dev/null
for f in api/online.mjs api/identity.mjs out/sitemap.xml out/index.html; do [ -s "$f" ] || { echo "HATA: $f yok"; exit 1; }; done
if grep -q 'NEXT_PUBLIC_APP_TARGET' -r out/_next/static 2>/dev/null; then echo "HATA: ham env referansı pakette"; exit 1; fi
echo "3/5 vercel build (yerel, işlevlerle)"; vercel build --prod --yes >/dev/null
[ "$DRY" = 1 ] && { echo "Kuru çalıştırma tamam: yayınlanmadı."; exit 0; }
echo "4/5 Yayın"; URL=$(vercel deploy --prebuilt --prod --yes | tail -1); echo "$URL"
echo "5/5 Doğrulama"; node scripts/verify-deploy.mjs "$SITE"
