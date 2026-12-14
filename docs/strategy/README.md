# Strateji merkezi (`docs/strategy/`)

**Güncelleme:** 6 Aralık 2026 · Yeni belge açmadan önce aşağıdaki 5 ana belgeden birine ekle. Numaralı dosya açma.

## Ana belgeler (bu sırayla oku)

| # | Belge | Ne için |
|---|---|---|
| 1 | [01_CEO_RAPORU_REKABET_VE_OYUN_HISSI.md](01_CEO_RAPORU_REKABET_VE_OYUN_HISSI.md) | Teşhis, "AI slop" → oyun hissi planı, rakip konum haritası, tek strateji. **Önce bunu oku.** |
| 2 | [02_URUN_VE_GTM_STRATEJISI.md](02_URUN_VE_GTM_STRATEJISI.md) | Ürün, büyüme ve pazara çıkış stratejisi. |
| 3 | [03_YOL_HARITASI.md](03_YOL_HARITASI.md) | Aşamalı ürün ve GTM yol haritası. |
| 4 | [04_45_BOYUT_DENETIMI.md](04_45_BOYUT_DENETIMI.md) | 45 boyutlu denetim, 3 senaryo, 30/60/90 plan, Efe kararları. |
| 5 | [05_SONRAKI_SURUM_VE_ONLINE_HAZIRLIK.md](05_SONRAKI_SURUM_VE_ONLINE_HAZIRLIK.md) | **Güncel plan.** 1.1.0 online + çapraz oyun paketleri, online bulguları (O1-O8), kapılar (G1-G6), planların sentezi (§8), ilerleme/rütbe/XP sistemi (§9), ana kontrol listesi (§10). |

## Klasörler

- `rakipler/`: rakip ekran görüntüleri ve kanıt dosyaları üçüncü taraf telifli içerik olduğu için herkese açık depoda tutulmaz; özetler `referans/` altındadır.
- [`referans/`](referans/): derin okuma, karar kaynağı değil. Rekabet istihbaratı, pazar haritası, CinemaXOX analizi, bulmaca büyüme vakaları, web lobi karşılaştırması.
- [`arsiv/`](arsiv/): Kasım 2026 ilk strateji (`00`) ve ilk yenileme (`03`). Release belgeleri bunlara atıf yapıyor. Eski varsayımlar içerir, karar kaynağı değildir.

## Kurallar

1. Aynı rakipleri baştan taramadan önce `referans/REKABET_ISTIHBARATI.md`'ye bak.
2. Bulgu yol haritasını değiştiriyorsa aynı turda `03_YOL_HARITASI.md`'yi güncelle.
3. Her `docs/strategy` değişikliğinden sonra `node scripts/check-clean.mjs` çalıştır.
4. Kanıt etiketleri: `[A]` ölçüldü · `[B]` rakibin kendi sayfası · `[C]` tahmin · `[D]` bilinmiyor.
