# v1.0.1 Denetim Raporu (çevrimdışı kapsam)

> **Adlandırma:** Bu belge artık **1.0.0** (Build 2) denetimidir; dosya adı değişmedi. Dal: `release/v1.0.0`.
>
> **Durum notu (2026-11-30):** Bu belge 2026-11-29 tarihli ölçüm kaydıdır. Güncel iş durumu için `docs/roadmap/AGENT_HANDOFF.md`. Eskiyenler: §9 "Build numarası 2 ile arşiv" yapıldı (Build 2 TestFlight'ta, commit'siz ağaçtan); §10-11'deki "saat onay penceresinde durmuyor" eskidi, saat kodda duraklatılıyor (hissi telefonda ölçülmedi).

Dal: `release/v1.0.1` (yerel, push yok). Bu turdaki değişiklikler **commit edilmedi**; çalışma ağacında duruyor.
Kapsam kararı: v1.0.1 çevrimdışı kalır, online ayrı sürümdür (NO-GO).

## 1. Mevcut sürümün ağ/hesap/veri davranışı (gizlilik beyanıyla tutarlılık)
Bulgu: **tutarlı.**
- `src/backend/index.ts` Supabase katmanını yalnızca `NEXT_PUBLIC_ENABLE_ONLINE=1` ile derler; `client.ts` ayrıca `FLAGS.SHOW_ONLINE_ROOM` ister. İkisi de kapalı.
- Gönderilen iOS paketinde (`ios/App/App/public`) `supabase`, `createClient`, `realtime-js` ve proje URL'si **yok** (grep ile doğrulandı).
- Yazı tipleri `next/font` ile pakete gömülü (`_next/static/media/*.woff2`); `index.html` içinde Google Fonts isteği yok. Ana chunk'taki `fonts.googleapis.com` metni Next'in iç tablosudur, istek değildir.
- Yalnızca `localStorage` + Capacitor Preferences (cihaz içi yedek). Analitik, reklam, çerez yok. `Info.plist`'te ATS istisnası ve hassas izin açıklaması yok.
- Gizlilik sayfası ("hesap yok, sunucuya veri gitmez") bu davranışla uyumlu.
- **Dikkat:** `.env.local` gerçek bir Supabase URL/anahtarı içeriyor; `build:ios` betiği bunları boşaltarak derler. Online sürüme kadar bu betik kullanılmalı (elle `next build` ile yerel env'li derleme paketi ağlı yapmaz ama alışkanlık olarak riskli).

## 2. Profil kaybı ve "Yerel Verileri Sıfırla"
İki gerçek kusur bulundu ve düzeltildi:
1. **Sıfırlama eksikti.** Yalnızca 8 anahtarı siliyordu; `cinexox_bot_records`, `cinexox_daily_*`, ses/titreşim/dil tercihleri kalıyordu. Gizlilik metni "bot geçmişi, tercihler, istatistikler silinir" diyor. Ayrıca `durableStore` yedeği (Capacitor Preferences) silinmiyordu: WebView verisi temizlenirse **silinen veri geri dirilebilirdi**.
   Düzeltme: `wipeLocalData` bütün `cinexox_` anahtarlarını ve yerel yedeği siler (`ProfileModal` artık `wipeAllLocalData` çağırır). Test: `durable-store.test.ts` (4 yeni iddia).
2. **Profil kaydı yarışı.** `page.tsx`'te profil yazma efekti, kayıtlı profil okunmadan ilk render'da varsayılan profili diske yazabiliyordu (uygulama bu pencerede kapanırsa profil ezilirdi). Düzeltme: `profileHydrated` bayrağı; okuma bitmeden yazma yok. **Birim testi yok** (React efekt sırası); kod incelemesi + tsc ile doğrulandı. Cihazda doğrulanmalı.
- Doğrulanmadı: sıfırlamanın gerçek iOS'ta Preferences'ı sildiği (yalnızca birim testi, sahte backend ile).

## 3. Günlük tahta altın değerleri
- Günlük tahta tarihten türetilir; sonuçlar yalnızca **hücre cevaplarıyla** saklanır (`cinexox_daily_result_v2`, son 14 gün); geçmiş günleri yeniden üreten bir arşiv/görünüm yok. Eski sonuçlar ve paylaşım kartları bozulmaz.
- Yeniden oynanabilirlik değişmez: hak, tarih anahtarına bağlı kayıtla tüketiliyor.
- **Kalan risk (geçiş günü):** v1.0'da bugünkü kadrajı oynamış biri v1.0.1'e geçerse sonucu görür (kayıtlı hücreler), ama o günün tahtası farklı üretilir. İki sürüm aynı gün farklı tahta gösterir; paylaşılan sonuçlar o gün karşılaştırılamaz. Çözüm: yayın günü kabul et ya da geçiş tarihine kadar eski üretimi koru (yapılmadı).
- Altın değerler son tasarıma göre güncellendi (film havuzu + Star Power + Seyirci şeridi).

## 4. Zorluk şeritleri (artık gerçek tahtayı değiştirir)
`generatedBoards.ts` → `LANE_RULES`; `getBoardForMode(mode, exclude, difficulty)`; Günün Kadrajı = Seyirci.
Ölçüm (`difficulty-lanes.test.ts`, 120 tahta/şerit): hücre başına çapa (genel izleyicinin bildiği film) Çaylak 3.68, Seyirci 2.44, Sinefil 1.74. Çaylak/Seyirci'de çapasız hücre 0; Sinefil'de tahtada en çok 2 çapasız, en az 3 derin hücre. Film havuzu: tahtalar artık yalnızca filmle cevaplanabilir; bot da dizi ile cevap vermez.
Sınırlar: Ters Kadraj'ta şerit yok (kendi şöhret sıralaması var); "çapa" ölçüsü `movieFame` sezgisine (gişe/Oscar/yıl) dayanır, Wikidata sitelinks/pageviews ile ölçülmüş şöhret değildir.

## 5. "Bilinmeyen kare" sayacı
Uygulama içinde böyle bir sayaç **yok**; rapordaki sayaç analiz aracının metriği. Kök neden: "bilinmeyen" yalnızca **cevaplara** bakıyordu, satır başlığındaki figüranı (Kenny Baker) saymıyordu. Düzeltme kaynağında: Star Power (başlık ilk-3 kadroda >= 5 film) + şerit çapa garantisi. Kuralın doğruluğu: 200 tahtada figüran satır yok; önemli oyuncular dışlanmadı (74 farklı oyuncu satırı, Tom Cruise, De Niro, Tom Hanks, DiCaprio dahil). Bilinen yan etki: Samuel L. Jackson 200 tahtanın 42'sinde (%21) satır; çeşitlilik için ileride oyuncu başına tavan konabilir.

## 6. Bot zorluğu (insan becerisi simülasyonu)
`src/tests/sim-human-skill.ts` (analiz aracı; gate'te değil). N=300/hücre, şeritli gerçek tahtalar.
| İnsan modeli | Kolay | Orta | Zor |
|---|---|---|---|
| Gündelik | %66 | %41 | %15 |
| Düzenli seyirci | %84 | %56 | %27 |
| Sinefil | %90 | %63 | %36 |
Ters Kadraj: Gündelik %65/%39/%11, Düzenli %78/%56/%20, Sinefil %86/%71/%36. Zor bot eski→yeni karşısında Düzenli seyirci: %20 → %27.
**Sınırlar:** "insan" modeli bot hafıza modeliyle kurulu (şöhrete bağlı hatırlama); gerçek sezgi, yorgunluk, süre baskısı yok. Bu, gerçek oyuncu verisi değildir. Zor, gündelik oyuncu için çok sert (%15, Ters Kadraj %11); TestFlight geri bildirimine göre yumuşatılabilir. **Gerçek insan doğrulaması yapılmadı.**

## 7. Güvenlik / performans / kalite / asset
- `npx tsc --noEmit`: temiz. `npm run lint`: 1 uyarı (AvatarIcon `<img>`, zararsız, statik dışa aktarımda `next/image` optimizasyonu yok). `npm run gate`: yeşil (8 kapı).
- `npm audit --omit=dev`: `next@14.2.15` (kritik) ve içindeki `postcss` (yüksek). Tüm danışmanlıklar Next **sunucu** özellikleri (Server Actions DoS, dev sunucu, image optimizer önbelleği, postcss stringify/sourcemap). Uygulama `output: "export"` statik; sunucu, image optimizer, Server Actions yok; postcss yalnızca derleme zamanı. **Gönderilen pakette sömürülebilir yüzey yok.** Yine de `next@14.2.35` (aynı ana sürüm) mevcut; yükseltme `package.json` değişikliği olduğundan ayrı karar (yapılmadı).
- Kod: `dangerouslySetInnerHTML` yalnızca sabit JSON-LD; `eval`/`new Function` yok.
- Performans: ana sayfa chunk'ı 2.0 MB ham / 388 KB gz (katalog gömülü; cihazdan okunur). Tahta üretimi ~20 ms/tahta (şerit başına 120 tahta ≈ 2-4 sn). Gerçek cihazda soğuk açılış/FPS **ölçülmedi**.
- Asset: AppIcon 1024 RGB (alfa yok, App Store uygun), splash 2732² x3, og-image 1200x630, avatar webp'ler. v1.0.1 paketi henüz derlenmedi/cihazda görülmedi.

## 8. Bu turda değişen dosyalar (commit edilmedi)
`src/data/generatedBoards.ts`, `src/data/boards.ts`, `src/app/page.tsx`, `src/core/engine/bot-ai.ts`, `src/utils/durableStore.ts`, `src/features/profile/components/ProfileModal.tsx`, `package.json` (test zinciri), testler: `durable-store`, `daily-board-golden`, yeni `difficulty-lanes`, yeni `sim-human-skill.ts` (araç).

## 9. Sürüm engelleri (GO için kalanlar)
1. Gerçek cihazda/TestFlight'ta oynanış doğrulaması (şeritli tahtalar, bot hissi, sıfırlama, profil kalıcılığı).
2. Build numarası 2 ile arşiv, yeni ikon + splash'ı cihazda görmek.
3. Geçiş günü günlük tahta farkı kararı (bölüm 3).
4. (İsteğe bağlı) Next 14.2.35 yükseltmesi.

## 10. Cursor denetiminin doğrulaması (2026-11-29)
Doğrulanan ve açık kalan (karar bekleyen): Foto-finiş hücre başına ORTALAMA kıyaslıyor, spec TOPLAM diyor (`rules.ts: resolveFotoFinish`; kod, "toplam puan ilk oyuncuyu ~%90 öne geçirir" ölçümüyle bilerek ayrışmış). Sonuç kartı gerekçeyi yazmıyor. Ters kadrajda eşit puanda kod X'i, spec süreyi seçiyor. Saat onay penceresi açıkken durmuyor. Nasıl oynanır yalnızca klasik hattı öğretiyor. Ters kadraj üreticisi eşik 1 / aynı seri tekrarı. Konsept raf küçük. `Kör kadraj` ölü metin (beraberlik yok).
Bu dalda ZATEN kapalı olan (Cursor eski durumu görmüş): Ters kadrajda aynı oyuncu kilidi (6f0d950), Altın Makara puan satırı bayrak arkasında (6473785), figüran satır başlığı (Star Power), zorluk şeritleri.
Bu turda düzeltilen: iki farklı saat biçimi (`00:00:12`/`00:12` → `00:SS`), Altın Makara sırasında "Rakip hamlede" yerine "Altın Makara · ikiniz de yazabilirsiniz", dolu tahtada incelemenin "boş kareye dokun" ipucu.
Test borcu (kendi hatam): Zor botu yumuşatmak iki testi dalgalı yapmıştı (taktik testleri beceriyi sabitlemiyordu; Zor>Orta eşiği %65'e çok yakındı). Taktik testleri sabit beceriyle çalışıyor; Zor bot biraz geri sıkılaştırıldı; eşik %60'a çekildi. `npm test` art arda 6 kez yeşil.

## 11. Adalet analizleri ve ürün kararı bekleyen kurallar (2026-11-29, kural/spec DEĞİŞTİRİLMEDİ)
Araçlar (gate dışı, yeniden çalıştırılabilir): `src/tests/analysis-fotofinish.ts`, `analysis-reverse-diversity.ts`, `analysis-bot-fairness.ts`, `sim-human-skill.ts`. Oyuncular botlardır; "insan doğrulaması" değildir.

**Foto-finiş (spec: TOPLAM, kod: hücre başına ORTALAMA).** Foto-finiş Klasik maçların ~%5'i (35/700, Orta×Orta); gerçek-motor örneklemleri küçük (20–75 maç), sentetik ızgara 20 000 çekim.
- Eşit beceride ilk oynayan kazanır: TOPLAM %95 [87–98] (n=75) · ORTALAMA %49 [38–60]. Zor×Zor: TOPLAM %95 · ORTALAMA %40.
- Daha çok kare alan kazanır: TOPLAM %97 · ORTALAMA %45 (yazı-tura). Sentetik: 5-4, 4-3, 3-2 kare farkında TOPLAM %90–96, ORTALAMA %50; 4-1'de ORTALAMA az kare alanı %58 öne geçirir (bölmenin yan etkisi).
- Güçlü bot kazanır (Orta ilk × Zor ikinci): TOPLAM %26 [16–40] (zayıf ilk oynayan kazanıyor) · ORTALAMA %63 [49–75]. Zor ilk × Orta: TOPLAM %97, ORTALAMA %77.
- Okuma: TOPLAM fiilen "5 kare alan (ilk oynayan) kazanır"a dönüşür, beceri sinyali yok; ORTALAMA ilk-oynayan yanlılığını siler ve beceriyi korur, ama sonucu anlatması zor ("çok kare aldım, kaybettim"). Kural seçimi ürün kararıdır; bu sayılar ORTALAMA'yı adalet açısından, TOPLAM'ı anlaşılırlık açısından destekler. Üçüncü yol (ölçülmedi): hat yoksa önce çok kare, eşitte toplam (Ters Kadraj mantığı).
**Ters Kadraj eşitlik.** Spec: eşit kare → toplam puan → toplam doğru cevap SÜRESİ. Kod: puan eşitse X (ilk oynayan). Orta×Orta 1102 maçta kare ve puan birlikte eşit: %7 [5–8]; spec'teki süre dalı uygulanmamış.
**İlk oynayan yanlılığı (eşit beceride X kazanma):** Klasik %62,9 ±3,6 · Ters Kadraj %67,6 ±4,1. Güçlü bot ikinci oynarken: Zor>Orta Klasik %69, Ters %64; ilk oynarken %87 / %97. Önceki "Zor>Orta %67–81" aralığının geniş olmasının nedeni budur (ilk/ikinci karışımı).
**Ters Kadraj üretici (600 tohum, 448 tahta).** Aynı seriden >=2 film %6,7; başlık kökü tekrarı (Avengers…) %56,9; aynı yönetmenden >=3 film %23,2; hücre başına ortalama 2,08 cevap, %65 hücrede <=1 cevap. **Önemli: "aynı oyuncu bir kez" kuralıyla 9 hücreyi 9 farklı oyuncuyla doldurmak %99,3 tahtada imkânsız** (RDJ/S.L. Jackson/Johansson gibi yıldızlar çoğu hücrenin tek cevabı). Eşik artırmak çözmüyor: minShared=2 tahtaların yalnızca %2'sini üretiyor (5/300). Aynı oyuncu en çok 2× kullanılabilirse tahtaların %15'i, 3× ise %64'ü doldurulabilir. Yani no-repeat kuralı çökertmez (kilitli sahipsiz kare güvenliği var) ama "yıldızı ilk basan rakibin karesini öldürür" bir taktik oluşturur. Karar seçenekleri: (a) böyle bırak (taktik), (b) kural "en çok 2×", (c) üreticiyi 9-farklı-oyuncu Hall koşuluyla yeniden tasarla (katalog yetmiyor, büyük iş).
**Bot kalibrasyonu.** Kazanma (3 tohum bloğu × 250, Wilson %95; güçlü ilk/ikinci): Klasik Zor>Orta %87/%69, Orta>Kolay %88/%71, Zor>Kolay %98/%91. Ters: Zor>Orta %97/%64, Orta>Kolay %86/%70, Zor>Kolay %100/%86. Taktik doğruluk (maçtan ayrı, 600 konum): kazanan hamleyi görme Kolay %45, Orta %87, Zor %98; hattı kesme Kolay %36, Orta %76, Zor %95. Sınır: botlar insan değil.
**Nasıl oynanır vs gerçek kurallar.** Kartta yalnızca Klasik var ("ortak film", 12 sn, üçlü hat = Sahne senin). Eksik: Ters Kadraj (oyuncu adı yazılır, üçlü hat yok, çok kare kazanır), Günün Kadrajı (rakipsiz, kare başına tek hak, >=5 kare), Altın Makara (hat yoksa tek soru), yanlış/sürenin hak yakması, sahipsiz kare. Önerilen mod başına tek cümle yazıldı, uygulanmadı (üretim UI'ı).
**Cihaz testi gerektirenler (otomatik testle kapatılamaz):** 320/375 px'te satır ve film adı kesilmesi; saatin çıkış onayı penceresinde durması (hook değişikliği + cihazda his); iki saat biçimi ve rozetin okunurluğu; Hamle/Altın Makara etiketi; kaydırma ve klavye altında arama kâğıdı; profil kalıcılığı ve Yerel Sıfırla (iOS Preferences); şeritli tahtaların oyun hissi.
**Bu turda uygulanan küçük düzeltmeler (Gemini'nin gerçek-DOM bulguları):** GameView ve PostGameAnalysisModal'da (X)/(O) etiketleri `font-mono` → `font-sans` (O rakam 0 gibi çiziliyordu; `a11y-ownership.test.ts` aynı nedenle XoxBoard'da sans şart koşuyor); SettingsModal dil satırına `gap-3`.
