# CROSSCUT BRAND SYSTEM v1.0

Tek kaynak: bu sayfa, `assets/brand/brand-tokens.json` (v2) ve `scripts/build-brand-assets.mjs` + `scripts/brand-lockups.mjs`. Değer burada ile tokenda çelişirse token kazanır; bu sayfa önce güncellenir, sonra token. Logonun geometrisi kilitlidir: `assets/brand/logo-icon-master.svg` yeniden çizilmez.

## 1. Marka Özü ve Uzun Vadeli Mimari

- Bugün: 1v1 taktiksel 3×3 sinema düellosu. *İki ipucu. Tek film. 12 saniye.*
- Yarın: film ve dizi oyunlarını tek çatı altında toplayan, reklamsız sinefil oyun merkezi.
- **Platform katmanı** (marka kabuğu): renk, tipografi, hareket, ses, profil, seri, Makara. Her yeni oyun bu kabuğun içine girer, kabuğu yeniden icat etmez.
- **Oyun katmanı**: tahta, kurallar, içerik. Oyuna özgü görsel dil platform tokenlarını geçersiz kılamaz, yalnızca onlardan türetilir.
- İmza: tek bir 45° kesim. Amber yarı ve beyaz yarı aynı geometrinin 180° dönüşüdür; marka her yerde bu kesimle tanınır.

## 2. Dört Tasarım İlkesi (Değişmez)

| İlke | Yap | Yasak |
| --- | --- | --- |
| `Cinematic, not cliché` | Karanlık gösterim salonu, tek sıcak ışık kaynağı. | Her yüzeye klaket, film şeridi, patlamış mısır basmak. |
| `Editorial, not generic gaming` | Güçlü tipografi, bilinçli negatif alan, 45° imza ışığı. | Ucuz neon, gradient dalgası, yıldız, kurdele. |
| `Playful, not childish` | Keskin, rekabetçi, 7'den 70'e erişilebilir. | Çocuksu karikatür, kurumsal SaaS kontrol paneli. |
| `Consistent, not repetitive` | Aynı DNA, farklı kompozisyon ritmi. | İki paylaşımın birbirinin fotokopisi olması. |

Renk disiplini (semantik tokenlar): zemin `#08080A` / yükseltilmiş `#121216`; metin `#F5F5F7`, ikincil `#98989D`; tek vurgu kehribar `#FF9F0A`; hata `#FF453A`; başarı `#30D158`. Bir kompozisyonda tek vurgu rengi vardır. Yazı tipi sistem yığınıdır (`-apple-system`, SF Pro; `Inter` yalnızca yedek ad, indirilmez); rakamlar `SF Mono` + `tabular-nums`; display izi `-0.03em`.

## 3. Ses Tonu ve Kopya Kuralları (EN ve TR)

- Ton: sakin, zeki, kendinden emin, editoryal. Bağıran değil, bilen marka.
- Çeviri değil, iki dilde doğal yeniden yazım. Şaka ve kelime oyunu dile göre baştan kurulur.
- **Taşma toleransı zorunlu:** TR başlık EN'den ~%20 uzun varsayılır. Her şablon uzun sürümle test edilir, en çok 2 satır, güvenli kısaltma var.
- Yasaklı klişeler: `ÜCRETSİZ!`, `EN İYİ!`, `HEMEN İNDİR!`, `FREE!`, `BEST EVER!`, ardışık ünlem, emoji, "inanılmaz / şok edici" tipi abartı.
- Doğru kullanım: somut ve kısa. "12 saniyede tek film." Spoiler yok; sonuç kartı sonucu değil duyguyu gösterir.

## 4. Logo Kullanım ve Koruma Kuralları

Dört resmi kilit, hepsi `assets/brand/` altında, hepsi tek geometriden üretilir (`npm run assets:brand`):

| Kilit | Dosya | Kullanım |
| --- | --- | --- |
| Symbol | `logo-mark-{dark,light,monochrome}.svg`, `logo-icon-master.svg` | Avatar, ikon, favicon, dar alan. |
| Horizontal | `lockups/lockup-horizontal-{dark,light,mono}.svg` | Başlık çubuğu, sunum, geniş afiş. |
| Stacked | `lockups/lockup-stacked-{dark,light,mono}.svg` | Kare ve dikey alan, kapak. |
| Wordmark | `lockups/wordmark-{dark,light,mono}.svg` | Amblemin zaten görüldüğü yerde yalnız ad. |

- **Tonlar:** `dark` koyu zemin için (kırık beyaz yazı), `light` açık zemin için (`#121216` yazı), `mono` saf `#FFFFFF` tek renk.
- **Oran:** Horizontal kilitte yazı (büyük harf yüksekliği) amblem yüksekliğinin %36,5'i ve dikey ortalıdır; Stacked kilitte yazı genişliği amblemin 1,9 katıdır.
- **Clearspace:** her kenarda en az 1× film deliği yüksekliği (`clearspaceUnit` = 51, 1024 tuvalde). Lockup dosyaları bu boşluğu kendi viewBox'ında taşır; üzerine ek öğe koyma.
- **Piksel eşikleri (amblem):** `full > 40px`, `compact <= 40px`, `micro <= 24px`. Eşik altında eski varyantı küçültme, doğru varyantı render et.
- **Kesin yasaklar:** esnetme veya sıkıştırma, döndürme, neon parlama veya gölge, amber/beyaz dışında renk değişimi, gradyanlı dolgu, 3B sahne objesine çevirme, kenarlık ekleme, desenli zemin üstüne koyma, harfleri yeniden dizme, wordmark'ı elle yeniden çizme.
- **Açık zeminde amber:** `#FF9F0A` açık zeminde (`#F5F5F7`, `#FFFFFF`) 1.89:1 verir; bu yüzden orada asla metin veya arayüz öğesi olmaz. **Editorial Light** polaritesinde vurgu gerektiğinde derin kehribar `#A85800` kullanılır (`#FFFFFF` üzerinde 5.17:1, `#F5F5F7` üzerinde 4.75:1, WCAG AA >= 4.5:1). Logotipin kendisi (amber amblem) kontrast kapsamı dışındadır; vurgu rengi kuralı yalnızca metin ve arayüz içindir.

## 5. Üç Çekirdek İçerik Formatı (Sosyal Medya)

1. **Etkileşimli 3×3 Kanca:** gerçek bir tahta, tek soru. Amaç yorumda film tahmini. Cevap ilk yorumda değil, ertesi gün.
2. **Zanaat ve Build-in-Public:** tasarım, ses, ikon ve güncelleme kararları; neden-böyle-yaptık. Bitmiş değil, karar anı gösterilir.
3. **Günlük Ritüel ve 1v1 Meydan Okuma:** spoilersız sonuç kartı, rövanş daveti. Her gün aynı yerde, aynı ritimde.

Formatlar şablon değil ritimdir: aynı marka tokenları, farklı kompozisyon. Üst üste iki paylaşım aynı düzeni kullanamaz. Boyut ve güvenli bölgeler tokendaki `platforms` bloğundan okunur (X, Instagram 4:5 ve 9:16, TikTok, LinkedIn, YouTube, sunum, OG).

## 6. Ölçülebilir Apple Kalite Kabul Kriterleri ve Lisans

- **Mobil okunurluk:** `320–375 px` genişlikte başlık ve ana mesaj kırpmasız, dokunma hedefi >= 44 px.
- **Kontrast (WCAG 2.2 AA):** metin >= 4.5:1; büyük başlık ve arayüz öğesi >= 3:1. Çiftler `semantic.pairs` içinde tanımlıdır ve `src/tests/brand-system.test.ts` hesaplar.
- **Hareket:** `fast` 120 ms, `base` 220 ms, `emphasis` 360 ms. Hamleyi bloke eden geçiş 250 ms'yi aşmaz; `emphasis` yalnızca engellemeyen anlarda (sheet, seviye atlama). `reducedMotion` her zaman saygı görür.
- **Ses ve haptik:** oturum `ambient`, arka plan müziğini kesmez ve kısmaz; her olayın haptik seviyesi tokenda sabittir.
- **Platform kırpma testi:** X avatar yuvarlak %66 güvenli alan, Instagram hikâye üst 250 / alt 320 px, YouTube merkez 1546×423. Gerçek platform önizlemesi olmadan varlık onaylanmaz.
- **Dayanıklılık:** her metinli şablon TR ve EN uzun sürümle, viewBox taşma testiyle doğrulanır.
- **Lisans:** belirsiz lisanslı font, görsel, müzik ve ses yasaktır. Yalnızca sistem yazı tipleri, kendi ürettiğimiz vektör ve açık lisanslı (kaynağı kayıtlı) varlıklar girer.
- **Wordmark harfleri:** `Jost` Medium (SIL OFL 1.1, `@fontsource/jost`, yalnızca devDependency). Üretim anında `opentype.js` ile kerning açık, izleme `0.20em` ile saf `<path>`'e çevrilir; hiçbir çıktıda font, `<text>` veya harici referans yoktur. Uygulama paketine font eklenmez.

**Paket 2 üretim hattı:** `npm run assets:brand-system` (vector -> platforms -> social; `--only=` ile tek aşama) tüm platform, OG, Android/iOS kabuk ve basın kiti çıktısını tokenlardan üretir. Polariteler: Signature Dark, Editorial Light, Amber Impact, Pure Monochrome; baskı CMYK `0 / 42 / 100 / 0`. Metinli rasterlar Chromium'da çizilir ve her üretimde `CSS.getPlatformFontsForNode` ile SF Pro (`.SF NS`) kanıtlanır; yedek font, taşma veya güvenli alan ihlali üretimi durdurur. Basın kiti: `assets/brand/press-kit/` (outlined SVG, @3x şeffaf PNG, WebP q=88). `og-room` statiktir; adlı davet metni statik export nedeniyle sunucu fonksiyonu gerektirir.

**Türkçe aksan kuralı:** `İ, Ş, Ğ, Ü, Ö, Ç` harflerinin üst noktası ve çengeli dar satır aralığında kesilebilir. Bu yüzden her başlık ve alt satırda `line-height >= 1.16` (ölçülen mürekkep yüksekliği 1.127em) ve metin kutusunda üstte `0.16em`, altta `0.04em` (çengel payı) güvenli boşluk bırakılır; sınır kutusu testi bunu doğrular.

**Organik büyüme formatları (`npm run assets:brand-system`, aşama `growth`):** `hook-3x3` (satır/sütun ipucu başlıklı 3×3 kanca), `craft-log` (gerçek karar notları; düzen her notta değişir), `ritual-1v1` (Günün Kadrajı sonucu ve 1v1 meydan okuma/rövanş). Boyutlar, polariteler ve yasaklı ifadeler `brand-tokens.json` `growth` bölümünde, TR ve EN metinler `brand-copy.json` içinde ayrı yazılır. Sonuç mozaiğinde `x/9` skoru tam `x` dolu kareyle gösterilir; `manifest.json` her karenin merkezini kaydeder ve test PNG pikselinden sayar. Yasak: `ÜCRETSİZ!`, `EN İYİ!`, `HEMEN İNDİR!`, yayın öncesi "App Store'da" ve doğrulanmamış oda bağlantısı iddiaları.
