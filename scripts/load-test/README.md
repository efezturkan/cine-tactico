# Cine-XOX (Crosscut) — Açık Kaynak k6 Yük & Başlık Testi

Tamamen **ücretsiz ve yerel** açık kaynak [Grafana k6](https://k6.io/open-source/) ile çalışır (k6 Cloud veya ücretli abonelik kullanılmaz).

## Kurulum (macOS — Homebrew)

```bash
brew install k6
```

## 1. Yerel Statik Paket Yük Testi (`out/`)

```bash
npm run build
npx serve out -l 3005 &
k6 run -e TARGET_URL=http://127.0.0.1:3005 scripts/load-test/k6-crosscut.js
```

## 2. Cloudflare Pages / Canlı Önizleme Güvenlik Başlığı + Yük Testi

```bash
k6 run \
  -e TARGET_URL=https://<preview-domain>.pages.dev \
  -e MAX_VUS=5 \
  -e CHECK_HEADERS=1 \
  scripts/load-test/k6-crosscut.js
```

> Not: Ücretsiz plan limitlerini aşmamak için `MAX_VUS` betik içinde en fazla `20` ile sınırlandırılmıştır.
