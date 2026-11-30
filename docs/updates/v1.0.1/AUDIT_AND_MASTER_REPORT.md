# Crosscut `v1.0.1` — Kanıta Dayalı Tam Akış UI Denetimi, Eşit Koşul Ölçümleri ve Karar Doğrulama Raporu

> **Denetim Tarihi:** `28 Kasım 2026`
> **İncelenen Dal ve Commit:** `release/v1.0.1` (`HEAD = c5b6295`, izole temiz derleme üzerinden test edildi; `main = d34312a` App Store `v1.0 Build 1` kilitlidir).
> **Üretim Kodu Kuralı:** Bu denetimde `src/`, `public/`, `ios/`, `package.json`, oyun motoru veya `i18n` dosyalarına **hiç dokunulmadı**; `commit` veya `push` yapılmadı. Tüm Before/After görselleri çalışan gerçek `release/v1.0.1` derlemesi üzerinde (`Playwright` canlı DOM ölçümü ile) üretildi; el yapımı HTML maket kullanılmadı.
> **Üç Zorunlu Sınıflandırma Etiketi:** Bu rapordaki her bulgu ve öneri şu üç sınıftan biriyle işaretlenmiştir:
> 1. **`[KANITLANMIŞ SORUN]`** — Gerçek derlemede bayt, piksel veya DOM ölçümüyle kesin olarak gösterilen kusur/tutarsızlık.
> 2. **`[TEST EDİLMESİ GEREKEN HİPOTEZ]`** — Mantıklı görünen ancak kullanıcı faydası henüz kanıtlanmamış veya yan etkisi ölçülmüş, gerçek cihaz testi olmadan üretime alınmaması gereken fikir.
> 3. **`[TAMAMEN İSTEĞE BAĞLI TASARIM TERCİHİ]`** — Mevcut hâli çalışır ve yeterli olan, değiştirilmesi için kanıtlanmış bir başarısızlık bulunmayan estetik tercih.

---

## 1. Metodolojik Düzeltmeler: Ölçüm ile Yorumun Ayrılması

Önceki raporda yer alan bağlamsız yüzdeler (`%99,1 piksel kaybı`, `%45 daha büyük ikon`, `%18 daha küçük ikon`) ve hatalı `WCAG 1.4.1` atfı **rapordan çıkarılmıştır**. Tüm ham ölçüm çıktıları `docs/updates/v1.0.1/full-flow-audit/live_dom_measurements.json` dosyasında saklanmaktadır.

| Önceki İddia | Neden Kusurluydu? | Yeni Eşit Koşul Ölçümü (`live_dom_measurements.json`) |
|---|---|---|
| "`24×24px` portrede `%99,1` piksel kaybı olur" | `256² → 24²` matematiksel örneklem oranıdır; görselin gerçek okunabilirliğini veya vektörün üstünlüğünü kanıtlamaz. | `24×24 CSS px` (`#0B0D12` zemin, `L_bg = 0.0040`) üzerinde 11 bot portresinin hem aktif (`opacity: 1.0`) hem bekleme (`opacity: 0.6`) durumunda **bağıl parlaklık (`L_mean`, `L_p90`), iç RMS kontrast (`σ_L`) ve arka plan kontrast oranı** ölçüldü (bkz. Bölüm 3). |
| "`WCAG 1.4.1` avatar üstünde `X/O` rozetini zorunlu kılar" | `WCAG 1.4.1` yalnızca bilginin **sadece renkle** verilmemesini şart koşar; avatar rozeti zorunluluğu getirmez. | Gerçek renk-dışı ipuçları (sol/sağ sabit konum, farklı kullanıcı/bot adları, `Hamle sende` / `Rakip hamlede` alt metni, `XoxBoard` `::after` `"X"/"O"` damgaları ve `MiniKadrajPreview` kare/daire ayrımı) üzerinden yeniden değerlendirildi. |
| "`Aday 2` `%45` daha büyük, `Aday 1` `%18` daha küçük" | Hangi piksel eşiği, hangi cihaz ölçeği ve hangi maske üzerinden hesaplandığı belirsizdi. | **8 ikonun tamamı aynı `120×120px` (`40pt @3x` App Store Arama) + `r=27px` (`%22,5`) iOS squircle maskesi** altında ölçüldü: hem aktif ön-plan piksel doluluğu (`|RGB - #0B0D12| > 28`) hem ön-plan sınırlayıcı kutusu (`BBox`) hem `#000000` çeper kontrastı ayrı ayrı raporlandı (bkz. Bölüm 4). |

---

## 2. Rakip App Store Verileri (Tam Kaynak, Tarih, Ülke ve Sınırlar)

- **Veri Kaynağı:** Resmi `Apple iTunes Lookup API` (`itunes.apple.com/lookup?id=...&country=us` ve `country=tr`, ham yanıtlar: `scratch/competitors/itunes_us_2026-11-28.json` ve `itunes_tr_2026-11-28.json`).
- **Çekim Tarihi:** `28 Kasım 2026`.
- **Metrik Türü:** `userRatingCount` (ilgili ülke mağazasındaki kümülatif derecelendirme adedi) ve `averageUserRating` (5 üzerinden ortalama puan).
- **Metodolojik Sınır (Önemli):** App Store oy sayısı **indirme adedini, aktif oyuncu sayısını (DAU), elde tutma oranını (retention) veya geliri göstermez.** Ülke büyüklüğü, uygulamanın çıkış tarihi ve oyun içi "oy ver" (SKStoreReviewController) tetikleme sıklığı oy sayısını doğrudan değiştirir.

| Uygulama (`trackId`) | Alt Tür / Mekanik | İlk Çıkış (`releaseDate`) | Son Sürüm (`Tarih`) | ABD Mağazası (`country=us`) | Türkiye Mağazası (`country=tr`) | Ölçümden Çıkarılabilecek Doğrulanmış Sonuç vs. Çıkarılamayacak Yorum |
|---|---|---|---|---|---|---|
| **CinemaXOX** (`6828127619`) | `3×3` Film XOX (Online/Misafir) | `2026-11-13` | `v1.0` (`2026-11-13`) | `0` oy (`N/A`) | `3` oy (`5.00★`) | **Doğrulanmış:** Çok yeni (`15` günlük); mağaza görsellerinde maç içi şerit `guest_411124 vs guest_200468` anonim metninden ibaret. **Çıkarılamaz:** Başarısız olduğu söylenemez; henüz lansman başında. |
| **FilmedUp** (`6743640328`) | Film Kart Koleksiyonu (*Collector*) | `2025-04-03` | `v2.0.22` (`2026-11-04`) | `3.546` oy (`4.66★`) | `25` oy (`4.36★`) | **Doğrulanmış:** `19` aydır yayında; koyu gri zeminde 3 perçinli klaket ikonu kullanıyor; ABD'de TR'nin `141` katı oya sahip. **Çıkarılamaz:** Kart toplama (*collector*) döngüsünde olduğu için `3.546` oyu klaket ikonuna bağlanamaz ve bizim ikonumuzu değiştirmemiz gerektiğini tek başına kanıtlamaz. |
| **Actorle** (`1620858489`) | Günlük Aktör / Film Tahmini | `2022-05-31` | `v2.0.3` (`2026-10-28`) | `122` oy (`4.39★`) | `2` oy (`5.00★`) | **Doğrulanmış:** `4,5` yıllık web kökenli günlük tahmin oyunu; pembe zeminde düz klaket ikonu kullanıyor. |
| **Callback** (`6790211885`) | Günlük Sinema Bulmacaları | `2026-09-17` | `v1.1.7` (`2026-11-16`) | `4` oy (`5.00★`) | `0` oy (`N/A`) | **Doğrulanmış:** `2` aylık yeni uygulama; krem/çam yeşili editoryal tipografi ve çok yalın geometrik mod ikonları kullanıyor. |
| **NYT Games** (`307569751`) | Günlük Editoryal Bulmaca Paketi | `2009-03-27` | `v6.51.0` (`2026-11-24`) | `302.962` oy (`4.80★`) | `98` oy (`4.51★`) | **Doğrulanmış:** Küresel editoryal bulmaca referansı; tam-taşma renk bloklu ızgara ikonu kullanır. |
| **Letterboxd** (`1054271011`) | Sinefil Sosyal Ağ & Günlük | `2016-03-15` | `v4.13.12` (`2026-11-23`) | `88.438` oy (`4.82★`) | `5.878` oy (`4.76★`) | **Doğrulanmış:** Türkiye'de yüksek etkileşimli (`5.878` oy) hedef sinefil kitle referansı; koyu arduvaz zemin (`#14181C`) + yalın tipografi kullanır. |
| **Chess.com** (`329218549`) | Taktik Zihin Sporu & Botlar | `2009-10-29` | `v4.10.40` (`2026-11-27`) | `919.599` oy (`4.81★`) | `59.464` oy (`4.69★`) | **Doğrulanmış:** Kişilikli bot profilleri (isim, derece, alıntı, portre) için mekanik referans. |

---

## 3. KARAR 1 — `GameView` ve `PostGameAnalysisModal` Avatar Sürekliliği

- **Sınıflandırma:** **`[TEST EDİLMESİ GEREKEN HİPOTEZ]`**
- **Önerilen Karar (`v1.0.1`):** **Mevcut metin şeridini KORU (`beklet`).** Üretim koduna dokunulmamalıdır.
- **Canlı Görsel Kanıt:** `docs/updates/v1.0.1/full-flow-audit/sheet_02_karar1_live_dom_before_after.jpg`

### 3.1 Ham Ölçümler (Gerçek `release/v1.0.1` DOM Üzerinde)

| Ölçüm Koşulu (`Sinefil_Efe` vs 11 Botun Tamamı) | Ekran Boyutu | Şerit Yüksekliği (`px`) | Tahta Boyutu (`px`) | Kesilen (`scrollWidth > clientWidth`) Bot Sayısı | En Çok Taşan Botlar (`overflowPx`) |
|---|---|---|---|---|---|
| **Koşul A — Mevcut Metin Şeridi (`release/v1.0.1`)** | `375×667` (iPhone SE) | `20px` | `336.5 × 336.5` | **`0 / 11`** | Yok (`0px`) |
| **Koşul B — `24×24px` WebP Portre + Mevcut `X/O` + `uppercase tracking-wider`** | `375×667` (iPhone SE) | `28px` (`+8px`) | `336.5 × 336.5` | **`5 / 11` (`%45,5`)** | `AltinMakaraAvcisi` (`+21px`), `PopcornCanavari` (`+16px`), `BesYildizEfsanesi` (`+15px`), `FincherDedektif` (`+7px`), `PatlamisMisirci` (`+1px`) |
| **Koşul B — Aynı Prototip Modern iPhone'da** | `390×844` (iPhone 15) | `28px` (`+8px`) | `350.6 × 350.6` | **`3 / 11` (`%27,3`)** | `AltinMakaraAvcisi`, `PopcornCanavari`, `BesYildizEfsanesi` |
| **Koşul C — `24×24px` WebP Portre + `tracking-normal` (Küçük/Normal Harf, Kutucuksuz)** | `375×667` (iPhone SE) | `28px` (`+8px`) | `336.5 × 336.5` | **`0 / 11`** | Yok (`0px`) |

**`24×24 CSS px` Gerçek Boyut Parlaklık ve Kontrast Ölçümü (`#0B0D12` zemin, `L_bg = 0.0040`, sıra rakipte değilken `opacity: 0.6`):**
- **En Koyu 4 Portre:**
  1. `FincherDedektif` (`avatar_noir`): `L_mean = 0.0217`, `L_p90 = 0.0449`, iç RMS kontrast `σ_L = 0.0167` → arka plana karşı 90. yüzdelik kontrast bile **`1.76:1`** (ortalama **`1.33:1`**).
  2. `DuneSeyyahi` (`avatar_scifi`): `L_p90 = 0.0469` → **`1.79:1`** (ortalama **`1.39:1`**).
  3. `TarantinoKult` (`avatar_vhs`): `L_p90 = 0.0656` → **`2.14:1`** (ortalama **`1.44:1`**).
  4. `KubrickBakisli` (`avatar_lens`): `L_p90 = 0.0758` → **`2.33:1`** (ortalama **`1.39:1`**).
- **En Aydınlık Portre (Karşılaştırma için):** `AltinMakaraAvcisi` (`avatar_oscar`): `L_p90 = 0.1797` → **`4.25:1`**.

### 3.2 Erişilebilirlik Düzeltmesi (`WCAG 1.4.1` Yanlış Gerekçesinin Kaldırılması)
- **Doğru Erişilebilirlik Analizi:** Üst oyuncu şeridinde sıranın ve tarafın kimde olduğu zaten **renk dışı 4 bağımsız ipucuyla** aktarılır: **(1)** sabit mekânsal konum (sol her zaman oyuncu, sağ her zaman rakip), **(2)** farklı isimler, **(3)** aktif olmayan tarafın soluklaşması (`opacity-60` vs `font-bold opacity-100`) ve **(4)** alt şeritteki açık durum metni (`"Hamle sende"` / `"Rakip hamlede"`). Dolayısıyla `WCAG 1.4.1` avatar rozeti zorunluluğu **getirmez**.
- **`X` ve `O` Harflerinin Gerçek İşlevi:** Dolu `XoxBoard` karelerinin sağ üst köşesine `globals.css` ile `"X"` ve `"O"` damgası basıldığı için (`05b_gameview_midmatch_se375.png`), üst şeritteki `X` ve `O` harfleri yeni oyuncuya *"Tahtadaki X benim, O rakibim"* eşleşmesini öğretir (**öğrenilebilirlik / zihinsel model ipucu**).

### 3.3 Yorum ve Neden `v1.0.1`'de Bekletilmeli?
1. **Neden başlangıçta metin şeridi yapılmış olabilir?** `12` saniyelik süre baskısı altında oyuncunun gözü tahta kriterleri (`Yönetmen × Dönem`) ve sayaç (`00:00:09`) arasında mekik dokur; yazar üst şeridi kamera vizörü (`REC` + minimal metin) kadar sakin tutmak ve dikey alanı (`20px`) korumak istemiştir.
2. **`PostGameAnalysisModal` Dikey Alan Gerçeği:** Gerçek `08a_postgame_modal_se375.png` ekran görüntüsünde görüldüğü üzere, 4 aksiyon butonlu sonuç kartı `375×667` iPhone SE'de `max-h-[90dvh]` sınırının neredeyse tamamını doldurmaktadır; ek bir rakip satırı eklemek alt butonları kaydırma altına iter.
3. **Sonuç:** Küçük avatarın oyun deneyimini gerçekten iyileştirdiği henüz kanıtlanmamıştır; buna karşılık `5/11` isim kesilmesi (`375px` SE) ve `4/11` koyu portrede düşük kontrast (`1.76:1–2.33:1`) somut olarak ölçülmüştür. **Mevcut metin şeridi korunmalıdır.**

---

## 4. KARAR 2 — Uygulama İkonu (`release/v1.0.1` Üzerinde Koru vs. Değiştir)

- **Sınıflandırma:** **`[TAMAMEN İSTEĞE BAĞLI TASARIM TERCİHİ]`**
- **Mevcut Durum tespiti:** **`Aday 1 (3A)` zaten `release/v1.0.1` dalında (`commit e5ead5c`) tüm iOS ve web hedeflerine uygulanmış durumdadır.** Dolayısıyla burada sıfırdan ikon seçimi değil, **mevcut `Aday 1 (3A)` ikonunu koruma veya değiştirme** kararı verilmektedir.
- **Önerilen Karar (`v1.0.1`):** **`release/v1.0.1` üzerindeki mevcut `Aday 1 (3A)` ikonunu KORU (`0` dosya değişikliği).**
- **Canlı Görsel Kanıt:** `docs/updates/v1.0.1/full-flow-audit/sheet_03_karar2_equal_condition_icons.jpg`

### 4.1 Eşit Koşul Ölçümleri (`120×120px = 40pt @3x` App Store Arama + Aynı `r=27px` Squircle Maskesi)

| İkon | Aktif Ön-Plan Piksel Oranı (`|RGB - #0B0D12| > 28`) | Ön-Plan Sınırlayıcı Kutu (`120×120px` içinde) | Ortalama Bağıl Parlaklık (`L`) | `#000000` Koyu Duvar Kağıdı Çeper Kontrastı |
|---|---|---|---|---|
| **Mevcut `v1.0` (`main d34312a`)** | `%26,1` | `88×104px` (`%63,6`) | `0.0311` | `1.13:1` |
| **`Aday 1 / 3A` (`release/v1.0.1` AKTİF)** | **`%51,5`** | `98×106px` (`%72,1`) | `0.0847` | `1.05:1` |
| **`Aday 2` (Tam-Taşma Editoryal)** | `%27,7` | `120×111px` (`%92,5`) | `0.1367` | `4.34:1` |
| **FilmedUp** (US App Store) | `%90,9` | `120×120px` (`%100,0`) | `0.0531` | `1.47:1` |
| **CinemaXOX** (US App Store) | `%38,9` | `98×104px` (`%70,8`) | `0.0694` | `1.09:1` |
| **Callback** (US App Store) | `%100,0` | `120×120px` (`%100,0`) | `0.2454` | `3.83:1` |
| **Actorle** (US App Store) | `%100,0` | `120×120px` (`%100,0`) | `0.2992` | `6.69:1` |
| **NYT Games** (US App Store) | `%56,9` | `120×120px` (`%100,0`) | `0.2265` | `5.87:1` |

### 4.2 Ölçüm ile Yorumun Ayrılması (Küçük Boyutta Marka & Mekanik Tanınabilirliği)
- **Ham Ölçüm Ne Söylüyor?** Eşit `120×120px` koşullarında `Aday 2`'nin dış sınırlayıcı kutusu `Aday 1`'den `%28,3` daha geniştir (`%92,5 / %72,1`, önceki rapordaki `%45` iddiası yanlıştı) ve siyah duvar kağıdında üst krem şeridi sayesinde çeper kontrastı daha yüksektir (`4.34:1` vs `1.05:1`). **Ancak** squircle içindeki **aktif (siyaha yakın olmayan) yüzey alanında `Aday 1 (3A)` `%51,5` ile `Aday 2`'nin (`%27,7`) neredeyse iki katı dolu yüzey sunar**; çünkü `Aday 1`'in klaket gövdesi ve 9 çukur karosu koyu zeminden ayrışırken `Aday 2`'nin boş karoları `#0B0D12` karanlığına gömülür.
- **Küçük Boyut (`40pt` / `29pt`) Tanınabilirlik Yorumu:** `sheet_03` üzerinde `40pt` ve `29pt` gerçek ölçekte bakıldığında, **`Aday 1 (3A)` sol menteşe üçgeni ve hafif aralık üst klaket kolu sayesinde "sinema klaketi + 3×3 X/O oyunu" birleşimini ilk bakışta anlatır.** `Aday 2`'de ise menteşe kırpıldığı için `29pt` boyutta üstteki 4 diyagonal şerit soyut bir takvim/not defteri başlığı gibi okunabilmektedir.
- **Karar:** `Aday 1 (3A)`'nın başarısız olduğunu gösteren hiçbir kanıt yoktur; `v1.0` (`main`)'a göre parlaklığı `2,7` kat (`0.0847` vs `0.0311`), aktif yüzey doluluğunu `2` kat (`%51,5` vs `%26,1`) artırmakta ve sinema sinyalini net biçimde eklemektedir. **Mevcut `Aday 1 (3A)` korunmalıdır.** *(Apple HIG açısından da tek `1024×1024` opak RGB PNG zorunludur; özel Dark/Tinted varyant eklemeyip iOS 18 sistem otomasyonuna bırakmak en temiz yoldur.)*

---

## 5. Bağımsız Marka ve Teknik Dosya Denetimi (`OG`, `Favicon`, `Manifest`)

Görsel Kanıt: `docs/updates/v1.0.1/full-flow-audit/sheet_04_karar3_independent_brand_diffs.jpg`

### 5.1 `public/og-image.png` — **`[KANITLANMIŞ SORUN]`**
- **Gerçek Dosya Farkı:** `release/v1.0.1` (`commit 6c53bff`, `215.724` bayt, `1200×630` RGB, `hasAlpha: no`) içindeki sağ üst mavi rakip karesinde (`Cillian Murphy × D. Villeneuve`) yuvarlak `O` yerine dar monospace **`0` (sıfır rakamı)** yer almaktadır. Düzeltilmiş aday dosyada (`docs/updates/v1.0.1/asset-pack/brand/og-image-1200x630.png`, `SHA-256: be69b414...`) `756.000` pikselin yalnızca **`745` pikseli (`%0,0985`, kutu: `x:897, y:242, 127×55px`)** değişmiş; görselin kalan `%99,9015`'i bit-bit korunmuştur.
- **Çalışma Ağacı Durumu:** Paralel ajan çalışma ağacında `public/og-image.png` dosyasının `SHA-256` özeti (`be69b414...`) bu düzeltilmiş dosyayla halihazırda eşleşmektedir (henüz commit edilmemiştir).
- **Öneri:** Doğrulandı; ayrı ve tekil bir düzeltme olarak kalmalıdır.

### 5.2 `public/favicon.ico` — **`[KANITLANMIŞ SORUN — Yalnızca Web Sekmesi, iOS Etkisi Sıfır]`**
- **Gerçek Dosya Farkı:** `release/v1.0.1` üzerindeki `public/favicon.ico` (`1.840` bayt, `SHA-256: 5b1e1562...`) iki teknik kusur taşır: **(1)** `e5ead5c` commit'inde güncellenmediği için hâlâ eski `v1.0` düz ızgara ikonunu gösterir (`public/icon-1024.png` ise `3A`'dır); **(2)** `file` ve `sips` doğrulamasına göre gerçek bir `.ico` kapsayıcısı (`00 00 01 00`) değil, `.ico` uzantısı verilmiş ham `32×32` PNG verisidir.
- **İkon Kararıyla Bağlantısı:** İkon kararından **bağımsız bir web tutarlılığı kalemidir**; ancak `Aday 1 (3A)` korunduğu takdirde `3A`'dan üretilmiş gerçek çok-çerçeveli (`16×16` + `32×32`) `.ico` dosyası `docs/updates/v1.0.1/asset-pack/brand/favicon-3A.ico` adresinde hazır doğrulanmıştır. Capacitor iOS paketini hiç etkilemez; yalnızca `crosscutgame.vercel.app` tarayıcı sekmesini etkiler.

### 5.3 `public/manifest.json` (`#0b0d13` → `#0B0D12`) — **`[TAMAMEN İSTEĞE BAĞLI TASARIM TERCİHİ / Teknik Hizalama]`**
- **Gerçek Dosya Farkı:** Commit `c5b6295`'teki `manifest.json` satır 8-9 `"background_color": "#0b0d13"` ve `"theme_color": "#0b0d13"` (`RGB(11, 13, 19)`) değerini taşırken, `src/app/layout.tsx:77` `themeColor: "#0B0D12"` ve `body` `#0B0D12` (`RGB(11, 13, 18)`) kullanır. Fark mavi kanalda yalnızca **`1/255` LSB**'dir.
- **PWA ve iOS Açılış Etkisi Kontrolü:**
  1. **Capacitor Yerel iOS Uygulaması:** **Sıfır etki.** iOS açılış ekranı `manifest.json` okumaz; `ios/App/App/Base.lproj/LaunchScreen.storyboard:18` içindeki `sRGB(0.043, 0.051, 0.071) = #0B0D12` rengini kullanır.
  2. **PWA (`display: standalone`) Açılış Etkisi:** Android Chrome / masaüstü PWA kurulumlarında tarayıcı, JS yüklenene kadar sentetik açılış perdesini (splash screen) `manifest.json` `background_color` rengiyle boyar, ardından `layout.tsx` `body` (`#0B0D12`) devreye girer. `#0b0d13` → `#0B0D12` eşitlemesi bu geçişteki 1 bitlik ton farkını ortadan kaldırır; olumsuz bir yan etkisi yoktur. *(Paralel ajan çalışma ağacında bu 2 satırlık fark halihazırda `#0B0D12` yapılmıştır.)*

---

## 6. Tam Oyun Akışı (12 Canlı Ekran) Adım Adım UI ve Oyun Hissi Denetimi

Görsel Kanıtlar: `docs/updates/v1.0.1/full-flow-audit/sheet_01_full_flow_12_screens.jpg` ve `sheet_02_karar1_live_dom_before_after.jpg` (ham tam çözünürlüklü PNG ekranlar: `docs/updates/v1.0.1/full-flow-audit/screens/`).

Her ekran için **(a) Neden öyle yapılmış olabilir? (*Chesterton's Fence*)**, **(b) Somut öneri** ve **(c) Kendi önerimizi çürütme (*Self-Falsification*)** adımları uygulanmıştır:

### Ekran 01 — İlk Açılış Rehberi (`HowToPlayModal.tsx`)
- **Gözlem:** Mini `3×3` kazanma örneklerinde (`HowToPlayModal.tsx:101-137`) hem `X` (`#D9A441`) hem `O` (`#4FA3C7/65`) aynı `rounded-[2px]` kare şeklindedir; oysa `MiniKadrajPreview.tsx` ve `a11y-ownership.test.ts:23` renk körlüğü için `O` taşlarını `!rounded-full` (daire) yapar.
  - **Neden öyle yapılmış olabilir?** `HowToPlayModal` erken bir turda ("Tur 10C") statik 3 küçük ızgara olarak yazılmış; daha sonra `MiniKadrajPreview` bileşenine renk körlüğü için yuvarlak `O` kuralı eklendiğinde bu statik kutucuklar güncellenmemiştir.
  - **Öneri:** Mavi `O` kutucuklarına `rounded-full` eklemek (`6` satır CSS sınıfı).
  - **Kendi önerimizi çürütme:** Bu pencerede mavi taşlar yalnızca dolgu dekorudur; metin zaten *"Yatay, dikey ya da çapraz üç kare: Sahne senin!"* diyerek kuralı açıkça anlatır (`X` ile `O`'yu ayırt etmek bu diyagramda kuralı anlamak için şart değildir).
  - **Sınıf & Karar:** **`[TAMAMEN İSTEĞE BAĞLI TASARIM TERCİHİ]`** → `v1.0.1` için **gerekli değil, dokunma.**

### Ekran 02 — Gişe (`HomeScreen.tsx`) ve `SalonAtmosphere.tsx` Katman Sırası
- **Gözlem:** `12a_how_to_play_se375.png`, `12b_settings_modal_se375.png` ve `10b_daily_share_modal_se375.png` gerçek ekran görüntülerinde, `SalonAtmosphere` (`z-[45]`) içindeki üstten inen projeksiyon ışık huzmesi **açık modalların (`z-50`) üstüne** düşmektedir; oysa `SalonAtmosphere.tsx:12` yorumu açıkça *"Katmanlar modal'ların (z-50) altında, içerik ve alt barın (z-40) üstündedir"* der.
  - **Kök Neden & Neden öyle yapılmış olabilir?** `src/app/page.tsx:1013` `<main className="... tab-fade-in">` animasyonu CSS `transform`/`opacity` üzerinden yeni bir **yığın bağlamı (*stacking context*)** oluşturur; bu nedenle `<HomeScreen>` içindeki `z-50` modallar kök `<body>` seviyesindeki `<SalonAtmosphere className="z-[45]">` katmanının üstüne çıkamaz. Yazar sekme geçişini yumuşatmak için `.tab-fade-in` eklemiş, bunun iç modalların `z-50` bağlamını hapsedeceğini fark etmemiştir.
  - **Öneri:** `.tab-fade-in` animasyonunda `transform` kullanmamak veya `SalonAtmosphere`'i modal açıkken gizlemek / portal kullanmak (`sheet_02` sağ alt Before/After).
  - **Kendi önerimizi çürütme:** Projeksiyon huzmesinin opaklığı varsayılan ayarda yalnızca `0.09` (`%9`)'dur; modal başlık ve buton kontrastını erişilebilirlik sınırının altına düşürmez, hatta sinema perdesi atmosferini korur. Ayrıca `SalonLightSheet` açıldığında huzmenin görünür kalması canlı önizleme için şarttır (`z` sırasıyla oynamak `SalonLightSheet` canlı önizlemesini bozma riski taşır!).
  - **Sınıf & Karar:** **`[KANITLANMIŞ SORUN — Kozmetik / Düşük Etkili]`** → `SalonLightSheet` önizlemesini kırma riski nedeniyle **`v1.0.1`'de dokunma (`v1.1` teknik borç notu).**

### Ekran 03 — Vizyondakiler (`GameSelectScreen.tsx`)
- **Gözlem:** `02_vizyondakiler_se375.png`'de `375×667` iPhone SE'de `"Epik Bilim Kurgu"` kartının üst yarısı sabit `BottomNav` üstünde görünür (`pb-28` ile kaydırılınca tam açılır).
  - **Neden öyle yapılmış olabilir?** Aslında bu klasik mobil UX'te kasıtlı **"katlama çizgisi (*peek above the fold*)"** etkisidir: kartın yarım görünmesi oyuncuya ekranın aşağı kaydırılabilir olduğunu doğal biçimde anlatır!
  - **Öneri & Çürütme:** Kartları küçültüp ekrana sıkıştırmak dokunma hedeflerini daraltır ve kaydırma ipucunu yok eder. Mevcut düzen doğrudur.
  - **Sınıf & Karar:** **`[TAMAMEN İSTEĞE BAĞLI TASARIM TERCİHİ]`** → **Dokunma.**

### Ekran 04 — Rakip Seçimi (`OpponentPickerSheet.tsx`)
- **Gözlem:** `03b_opponent_picker_hard_se375.png` üzerinde 3'lü portre ızgarası (`Kolay / Orta / Zor`), seçili rakip kartı (`ScorseseAilesi`) ve `KARŞILAŞ` ana butonu `375×667` SE'de tek ekrana kaydırmasız, kesilmesiz ve net hiyerarşiyle oturuyor (`escape` ve `role="radiogroup"` tam çalışıyor).
  - **Sınıf & Karar:** Kusur bulunmadı → **Dokunma.**

### Ekran 05 & 06 — Klaket Geri Sayımı & Aktif Düello (`GameView.tsx` + `XoxBoard.tsx`)
Bu ekranda 3 somut gözlem ölçüldü:

1. **`GameView.tsx:276` (ve `PostGameAnalysisModal.tsx:205`) Mavi `[O]` Rozetinin `[0]` (Sıfır) Gibi Görünmesi:**
   - **Kanıt:** `04b_clapper_action_se375.png`, `05b_gameview_midmatch_se375.png` ve `08a_postgame_modal_se375.png` gerçek ekran görüntülerinde rakip rozeti `font-mono` (`JetBrains Mono`) kullandığı için dar bir **`0` (sıfır rakamı)** gibi çizilmektedir (`POPCORNCANAVARİ [0]`, `RAKİP (0)`). Oysa `src/tests/a11y-ownership.test.ts:22` tam bu yüzden `XoxBoard` üzerinde `"harf sans yazı tipinde (mono'da O sıfıra benzer)"` kuralını zorunlu kılmıştır (`sheet_02` sağ üst Before/After).
   - **Neden öyle yapılmış olabilir?** Yazar timecode/kamera HUD estetiği için rozetlere `font-mono` vermiş; `JetBrains Mono` fontunda büyük `O` harfinin `0` kadar dar ve dikdörtgen göründüğünü fark etmemiştir.
   - **Öneri:** `GameView.tsx:256,276` ve `PostGameAnalysisModal.tsx:196,205` üzerindeki `(X)`/`(O)` etiketlerinde `font-mono` yerine `font-sans` kullanmak (`2` kelimelik sınıf değişikliği).
   - **Kendi önerimizi çürütme:** Oyunu kıran işlevsel bir hata değildir; ancak OG görselindeki `'0' → 'O'` düzeltmesiyle birebir aynı marka/sembol tutarlılığı kusurudur ve riski sıfırdır.
   - **Sınıf & Karar:** **`[KANITLANMIŞ SORUN]`** → Onaylanırsa `v1.0.1`'de yapılabilecek en temiz 2 kelimelik cerrahi düzeltmedir (üretim koduna şu an dokunulmadı).

2. **`GameView.tsx:294` Sayaç Satırı `maxWidth: min(100%, calc(100dvh - 220px))` Formülü (KENDİ ÖNERİMİZİ ÇÜRÜTTÜĞÜMÜZ ÖLÇÜM):**
   - **Neden öyle yapılmış olabilir?** Tahta boyutunu koruyan önceki bir düzende kısa ekranlarda sayaç satırının taşmasını önlemek için bırakılmış eski bir formüldür.
   - **Ham DOM Ölçümü ile Çürütme:** Kod okurken `375×555` Mobil Safari'de `352.5px` ile `335px` arasında `17.5px` fark olacağını varsaymıştık. Canlı DOM'da `getBoundingClientRect()` çalıştırdığımızda üst kapsayıcının `px-2` (`16px` yatay iç boşluk) değeri nedeniyle tahtanın gerçek genişliğinin zaten **`336.5px`** olduğu, dolayısıyla `335px` ile arasındaki farkın yalnızca **`1.5px` (merkez kayması `0.19px`)** olduğu kanıtlandı (`sheet_02`). İnsan gözünün `0.19px` farkı görmesi imkânsızdır.
   - **Sınıf & Karar:** **`[TAMAMEN İSTEĞE BAĞLI TASARIM TERCİHİ]`** → Kendi hipotezimiz ölçümle çürütüldü; **kesinlikle dokunma.**

3. **`XoxBoard.tsx:155` `"Christophe / r Nolan"` Satır Kırılması (`375px` SE):**
   - **Gözlem:** `05b_gameview_midmatch_se375.png` sol alt satır başlığında `break-words` (`overflow-wrap: break-word`) nedeniyle `11` harfli `"Christopher"` kelimesi `375px` SE'de `2px` sığmadığı için son `"r"` harfini alt satıra atar (`390px` iPhone 15'te daha geniştir).
   - **Neden öyle yapılmış olabilir?** `"Schwarzenegger"` gibi tek kelimelik çok uzun soyadlarının hücre dışına taşıp kesilmesini önlemek için bilinçli olarak `break-words` konmuştur.
   - **Kendi önerimizi çürütme:** `AGENTS.md` Kural 7 uyarınca `XoxBoard.tsx` korumalıdır ve `break-words` kaldırılırsa `"Schwarzenegger"` yatayda kesilir.
   - **Sınıf & Karar:** **`[TAMAMEN İSTEĞE BAĞLI TASARIM TERCİHİ]`** → Korumalı bileşen; **dokunma.**

### Ekran 07 & 08 — `MovieSearchModal.tsx` ve `ActorSearchModal.tsx` (Klavye Açık `375×395` Dahil)
- **Gözlem:** `06a_movie_search_modal_se375.png`, `06b_movie_search_keyboard_se375x395.png` ve `07b_actor_search_modal_se375.png` üzerinde `visualViewport` klavye uyumu, üst `SearchClock` (`00:11`) ve kopya-önleme (yıl gizleme: `Inception` satırında `2010` yazmıyor!) kusursuz çalışıyor.
- **Sınıf & Karar:** Kusur bulunmadı → **Dokunma.**

### Ekran 09 & 10 — `PostGameAnalysisModal.tsx` ve `ReviewAnswersSheet.tsx`
- **Gözlem:** `PostGameAnalysisModal` içindeki `RAKİP (0)` `font-mono` bulgusu dışında (`Ekran 05/06 Madde 1`), tüm butonlar `>= 44px`, `MiniKadrajPreview` kare/daire ayrımı tam ve `Kadrajı İncele` akışı temiz.

### Ekran 11 — Günün Kadrajı (`DAILY_SOLO`) ve `DailyShareModal.tsx`
- **Gözlem:** `10a_daily_solo_board_se375.png`'de tek kişilik modda sağdaki `RAKİP (O)` şeridi doğru biçimde gizleniyor; `10b_daily_share_modal_se375.png` paylaşım kartı temiz. *(Geçiş günü tahta farkı zaten `docs/release/V1_0_1_AUDIT.md` Bölüm 3'te belgelenmiştir.)*

### Ekran 12 — `ProfileModal.tsx`, `SettingsModal.tsx` ve `SalonLightSheet.tsx`
1. **`SettingsModal.tsx:173` `"Dil / Language"` Satırında `0px` Metin Çarpışması (`375px` SE):**
   - **Kanıt:** `12b_settings_modal_se375.png` ve `sheet_02` sağ alt Before/After görüntüsünde, `justify-between` kapsayıcısında `gap` olmadığı için `"Türkçe ve English arayüz / desteği"` alt metnindeki `"arayüz"` kelimesi sağdaki `[Türkçe | English]` seçicisinin sol kenarına `0px` mesafeyle yapışmaktadır.
   - **Neden öyle yapılmış olabilir?** `390px+` ekranlarda metin tek satırda kaldığı veya boşluk yettiği için fark edilmemiş; `375px` SE'de ortaya çıkmıştır.
   - **Öneri & Çürütme:** Satıra `gap-3` eklemek (`1` CSS sınıfı) çarpışmayı çözer (`sheet_02` AFTER); ancak kozmetiktir, işlevi bozmaz.
   - **Sınıf:** **`[KANITLANMIŞ SORUN — Küçük Kozmetik]`**.
2. **`ProfileModal.tsx` `"Avatar Seç"` Alt Sayfasında `role="dialog"` ve `Escape` Dinleyicisi Eksikliği:**
   - **Kanıt:** `OpponentPickerSheet` hem `role="dialog"` hem `Escape` tuşu dinleyicisine sahipken, `ProfileModal` içindeki `Avatar Seç` alt katmanı (`11b_profile_avatar_picker_se375.png`) yalnızca `X` butonuna veya arka plan tıklamasına yanıt verir.
   - **Neden öyle yapılmış olabilir?** Mobil dokunmatik öncelikli yazıldığı için fiziksel klavye (`iPad` / web `Escape`) düşünülmemiştir.
   - **Kendi önerimizi çürütme:** iPhone dokunmatik kullanımda oyuncu `X` veya portreye dokunarak çıkar; `ProfileModal.tsx` şu an paralel ajan tarafından yerel sıfırlama düzeltmesi için düzenlendiğinden bu dosyaya dokunmak birleştirme çakışması yaratır.
   - **Sınıf:** **`[KANITLANMIŞ SORUN — Yalnızca Klavye/Erişilebilirlik, v1.1'e Bırak]`**.

---

## 7. Sonuç: Yalnızca Gerçekten Gerekli Değişiklikler Özeti (`v1.0.1` Nihai Öneri)

Amacımız yeni tasarım veya varlık üretmek değil, Crosscut'ın mevcut *Darkroom Editorial Mind-Sport* kimliğini bozmadan `v1.0.1` dalını en temiz ve doğrulanmış hâliyle çıkarmaktır:

| # | Kalem | Zorunlu Sınıf | `v1.0.1` İçin Net Öneri |
|---|---|---|---|
| **1** | **`public/og-image.png` (`'0'` → `'O'`)** | **`[KANITLANMIŞ SORUN]`** | **UYGULA** (`745` piksellik düzeltme paralel ajan çalışma ağacında zaten hazır ve doğrulandı). |
| **2** | **`public/favicon.ico` (`v1.0` ham PNG → `3A` `.ico`)** | **`[KANITLANMIŞ SORUN — Yalnız Web]`** | **İSTEĞE BAĞLI TEK DOSYA EŞİTLEMESİ** (iOS'u etkilemez; web sekmesini `3A` ikonuyla eşitlemek istersen `docs/updates/v1.0.1/asset-pack/brand/favicon-3A.ico` hazır). |
| **3** | **`GameView.tsx` & `PostGameAnalysisModal.tsx` `[0]` → `[O]` (`font-mono` → `font-sans`) + `SettingsModal.tsx:173` `gap-3`** | **`[KANITLANMIŞ SORUN — Küçük Görsel Tutarlılık]`** | **ONAYINA BAĞLI MİNİ DÜZELTME** (Toplam `3` CSS sınıfı; istemezsen bile sürüm engeli değildir). |
| **4** | **`public/manifest.json` (`#0b0d13` → `#0B0D12`)** | **`[TAMAMEN İSTEĞE BAĞLI TASARIM TERCİHİ]`** | Çalışma ağacında zaten `#0B0D12` yapıldı; PWA açılış perdesini `layout.tsx` ile eşitler, iOS'a etkisi sıfırdır. |
| **5** | **Karar 2 — Uygulama İkonu (`Aday 1 / 3A`)** | **`[TAMAMEN İSTEĞE BAĞLI TASARIM TERCİHİ]`** | **MEVCUT `Aday 1 (3A)` İKONUNU KORU** (`release/v1.0.1`'de zaten takılı; `0` değişiklik). |
| **6** | **Karar 1 — `GameView` / `PostGame` Küçük Portreler** | **`[TEST EDİLMESİ GEREKEN HİPOTEZ]`** | **BEKLET (`v1.0.1`'e ALMA)** (`375px` SE'de `5/11` isim kesilmesi ve `4/11` koyu portrede `1.76:1–2.33:1` kontrast düşüşü kanıtlandı; mevcut metin şeridi korunsun). |
| **7** | **`17 CinemaIcons`, `12 Yeni Avatar`, Özel Dark/Tinted İkonlar, `ErrorBoundary` SVG, `GameView:294` Sayaç Genişliği** | **`[TAMAMEN İSTEĞE BAĞLI / ÇÜRÜTÜLDÜ]`** | **DURDURULDU / DOKUNMA.** |

### Üretilen Tüm Kanıt Dosyalarının Yolları
- Tam Akış 12 Gerçek Ekran Paftası: `docs/updates/v1.0.1/full-flow-audit/sheet_01_full_flow_12_screens.jpg`
- Karar 1 & Canlı UI Before/After Paftası: `docs/updates/v1.0.1/full-flow-audit/sheet_02_karar1_live_dom_before_after.jpg`
- Eşit Koşul İkon Ölçüm Paftası: `docs/updates/v1.0.1/full-flow-audit/sheet_03_karar2_equal_condition_icons.jpg`
- Bağımsız Marka Dosyaları Paftası: `docs/updates/v1.0.1/full-flow-audit/sheet_04_karar3_independent_brand_diffs.jpg`
- Ham DOM ve Piksel Ölçüm Verisi: `docs/updates/v1.0.1/full-flow-audit/live_dom_measurements.json`
- Ham Gerçek Ekran Görüntüleri (`29` PNG): `docs/updates/v1.0.1/full-flow-audit/screens/`
- `3A` Uyumlu Gerçek `.ico` Adayı: `docs/updates/v1.0.1/asset-pack/brand/favicon-3A.ico`
