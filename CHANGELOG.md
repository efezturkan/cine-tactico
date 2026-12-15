# Changelog

Her yayınlanan sürüm burada tek satırlık bir özetle kayıt altına alınır. Biçim: [Keep a Changelog](https://keepachangelog.com), sürümleme: `MAJOR.MINOR.PATCH` (bkz. `docs/release/ASC_RUNBOOK.md`, "Sürüm ve build numarası").
Mağazadaki "What's New" metinleri (EN/TR) her sürümün altında **Mağaza notu** olarak durur; App Store Connect'e oradan yapıştırılır.

Kural: Bir sürümün satırları yalnızca o sürüm **App Store'a gönderilirken** yazılır; "Yayınlandı" tarihi ise Apple onaylayıp yayına alındığında eklenir. Gelecek sürüm için tek yer `docs/roadmap/VERSION_ROADMAP_AND_GATES.md`.

> **Sürüm adlandırma (2026-11-30):** Eski "v1.0.1" çalışması (ikon, portreler, kural/hata paketi) **1.0.0**'a katlandı; yeni 1.0.0 = `1.0.0 (2)`. Online eşleşme (eski adı "v1.1.0") artık **1.0.1**. Klasör adları (`docs/updates/v1.0.1/`, `docs/updates/v1.1.0/`, `docs/release/V1_0_1_AUDIT.md`) geçmiş referanslar bozulmasın diye aynı kaldı.

## [Unreleased]
- **Sonraki güncelleme (web + iOS aynı):** Sinefil kartında kilometre taşları (düello, galibiyet, seri, kombo, seviye, koleksiyon; Makara vermez, yalnız tanınma) ve ana ekranda sakin bildirim; seviye atlayınca 7 basamakta ücretsiz kozmetik hediyesi; yeni günlük ve haftalık görevler; mağaza tür sekmeleri ve kart ızgarasıyla yenilendi; doğru cevapla dolan hücre kısa bir yerine oturma hareketi yapar; düello sonuç kartı, anlık rövanş serisi, ustalık göstergesi, seviye atlama sahnesi ve rakip avatarı. Hiçbiri gerçek para, reklam ya da oyunda avantaj içermez.
- **Build 5 (`release/v1.0.0-b5`)**: Apple 5.6 (gizlenmiş özellik) retine yanıt. Kapalı özellik kodu fiziksel olarak sökülür: özellik bayrakları, çevrimiçi oda, liderlik, görev, mağaza, bildirim, Supabase istemcisi ve bağımlılığı, uykudaki makara/elmas/VIP/joker alanları, günlük makara ödülü. Depolama anahtarları `cinexox_*` → `crosscut_*`. `release-bundle.test.ts` derlenmiş paketin ham metnini tarar ve gate'te atlanamaz (`--strict`). Online eşleşme 1.0.1'de, açıkça ve eksiksiz gelir (kod git geçmişinde ve `release/v1.0.1` dalında durur).
- **Web sürümü (`feat/web-desktop-shell`, `NEXT_PUBLIC_APP_TARGET=web`; iOS paketine girmez, `release-bundle` 13/13)**: gerçek URL'ler ve SEO, günlük arşiv, istatistik, Cult Skoru, kriter bilgi kartı, hesapsız misafir online (hızlı eşleşme, özel oda `/room/KOD`, açık odalar; oda ayarı yalnızca mod, zorluk şeridi, hamle süresi), sunucu hakemli hamle doğrulama, 45 sn kopma hükmü, ücretsiz plan korumaları (komut bütçesi, günlük maç ve açık oda tavanı, takılı oda yok), profil adıyla tek kimlik, klaket/rakip tanıtımı dokunarak atlanır, sayfa başına kanonik adres, Playwright e2e (chromium + webkit), büyük monitör ölçekleme, yapay zekâ/kopya karşıtı korumalar. Düzen ve uygulamaya geçiş yolu: `docs/web/WEB_FIRST_LANE.md`; online ayrıntısı: `docs/web/GUEST_ONLINE.md`.
- Planlananlar yol haritası belgesindedir; burada yalnızca yazılmış ve `main`'e girmiş değişiklikler tutulur.

## [1.0.0] — Yayınlandı 2026-12-04 (Build 5, `v1.0.0-b5`, App Store Ready for Distribution)
İlk sürüm. Tamamen çevrimdışı; hesap, reklam, satın alma ve veri toplama yok. Güncel build `1.0.0 (4)` (Build 2 ve 3 atlandı: ikon ve kanon ağırlığı), Build 1'in yerine gönderilir; Build 1 geri çekilir ve `v1.0.0` etiketi onaydan sonra Build 2'nin commit'ine taşınır.

### Eklendi
- Klasik Düello: 3×3 tahta, 12 saniyelik sayaç, Kolay/Orta/Zor botlar.
- Ters Kadraj (iki filmin ortak oyuncusu) ve Sinefil Konsept (tema × tür).
- Günün Kadrajı: herkese aynı 9 kare, UTC gününe göre tek hak, spoilersız paylaşım kartı.
- 1.040 film ve dizi, EN + TR hızlı başlık araması, çevrimdışı çalışma.
- Salon Işığı (ambiyans ayarları), TR/EN arayüz.

### Mağaza
- Ad: `Crosscut: Cinema Duel` (EN) / `Crosscut: Sinema Düellosu` (TR). Alt başlık: `Two clues. One film.` / `İki ipucu. Tek film.`
- Kategori: Games → Trivia + Puzzle. Yaş: 4+. Fiyat: ücretsiz, 174 ülke (Çin anakarası hariç). Yayın modu: manuel.
- Mağaza notu (What's New):
  - EN: `First release. Duels against Easy, Medium and Hard bots, Reverse Frame, Daily Reel, Auditorium Ambience.`
  - TR: `İlk sürüm. Kolay, Orta ve Zor botlarla düello, Ters Kadraj, Günün Kadrası, Salon Işığı.`

### Build 4 (`1.0.0 (4)`) · Build 1'e göre değişenler (dal: `release/v1.0.0`, push edilmedi, main'e girmedi)
- Durum (2026-11-30): TestFlight'taki yüklenen paket `1.0.1 (2)` etiketli ve bu içerikten önce alınmıştı; sürüm numarası 1.0.0'a çekildiği için **yeniden arşivlenmeli** (`1.0.0 (2)`). `tsc` ve `npm test` yeşil; `npm run gate` ve gerçek cihaz turu bekliyor. Açık işler: `docs/roadmap/STATUS.md`.
- Son eksikler kapatıldı (2026-11-30): Ters Kadraj/Konsept ipucu klaket kapanınca durum satırında görünür ve yalnızca gösterilince "görüldü" yazılır; Nasıl oynanır'a mod başına tek cümle (Ters Kadraj, Günün Kadrajı, Altın Makara); VoiceOver tahta hücrelerini çevrilmiş etiketle okur ("Suç (Crime)" değil "Suç"); Ayarlar → Lisanslar "ağırlıklı olarak Wikidata" ve Capacitor (MIT); ölü "Kör kadraj" metni "Berabere"ye çevrildi.
- Son cila (2026-11-30, tasarım/erişilebilirlik turu): dokunmatik cihazda alt menüde takılı kalan gri hover kapatıldı (`hoverOnlyWhenSupported`); "Yerel Sıfırla" alt yazısı gerçek davranışı söylüyor (profil ve kayıtları siler, "önbellek" değil); Profil avatar düğmesi ve Ayarlar ses/titreşim anahtarları VoiceOver için adlandırıldı (`role=switch`); tahta başlıklarında parantezli ek kalmadı ("Neo-Noir", "Dark Future", "Artificial Intelligence"); Ters Kadraj açıklaması tek cümle; Günün Kadrajı satırında "UTC 00:00" bölünmez.
- Kanon ağırlığı: NYT (1000 ve 21. yüzyıl 100) ve BBC (21. yüzyıl 100, yabancı dilli 100, kadın yönetmenler 100) listelerindeki filmler ve NYFCC ödüllü yönetmenler tahtalarda daha sık çıkar (kanon yönetmeni satırı Seyirci'de %15,6→23,8; kanon cevaplı hücre %59,5→66,6). Liste ekranda gösterilmez; bot hafızası değişmedi. Günün Kadrajı altın değerleri bilerek güncellendi.
- Uygulama ikonu: klaket tuvali %12 büyütüldü (tam taşma): eski sürümde klaketin etrafında kalın siyah çerçeve kalıyordu (açık duvar kağıdında belirgin). Hiçbir detay kesilmedi; `apply-icon.mjs 3A` ile iOS + web ikonları + favicon yenilendi.
- Yapıldı: yeni splash (eski "CINE·XOX" ekranı kaldırıldı), OG görseli ve Crosscut web meta verisi; yeni klaket ikonu; tier bazlı ayrık avatar setleri; canlı süre çubuğu (SearchClock).
- Hata paketi: Ters Kadraj'ta aynı oyuncu bir tahtada iki kez kullanılamaz (insan + bot, test: `reverse-no-repeat`) ve tükenen son açık hücrede bot sonsuz döngüye girmez (`miss: true`); varsayılan havuz FİLM (dizi artık film modlarında kendiliğinden çıkmaz); yanlış cevapta nedeni söyleyen ipucu (`hintMessage`); ses kapatma kalıcı; MatchFoundModal render sırasında state güncellemesi düzeltildi; Altın Makara'da puan satırı `SHOW_POINTS_SYSTEM` bayrağının arkasında + timeout/`visualViewport`/kullanılmış film koruması; Dune: Part Two `hasOscar`; `ErrorBoundary` 3. hatada native iOS `Preferences` yedeğini temizler; `botRecord` v1.0→v1.0.1 rekor göçü; çıkış onayı (`showSurrenderConfirm`) saati duraklatır; iOS `WKWebView` `/privacy` yönlendirmesi Next `<Link>` ile düzeltildi.
- Oynanış (v1.0.1'e alındı): "Star Power" satır kuralı (oyuncu satırı = ilk 3 kadroda >= 5 film; Kenny Baker gibi figüranlar satır olmaz, Günün Kadrajı altın değerleri bilerek güncellendi), zorluk şeritleri (`LANE_RULES` + `difficulty-lanes`), Zor bot gevşetildi (16/16 yerine yenilebilir), 5 klasik film eklendi (Toy Story, Top Gun: Maverick, Finding Nemo, Shrek, Frozen; Wikidata doğrulamalı) ve katalogdaki 5 Türkçe başlık + `(film)` eki düzeltildi.
- Bilerek yapılmadı: Günün Kadrajı yeniden açılışta bitirme davranışı (tasarım gereği, ikinci şans yok); ünlülük kademeleri, "bilinmeyen kare" sayacı, Up/Coco/Star Wars kayıtları ve online (sonraki adımlar, kullanıcı kararı bekliyor); CinemaIcons/BottomNav/avatars-35mm (tasarım dondu).
- Yerleşim ve cihaz (ikinci tur): iPhone'da sayfanın yukarı aşağı kayması giderildi (güvenli alan dolgusu + `100dvh` taşması; ekranlar artık `h-app`/`min-h-app`), oyunda sayfa kilitli; tahta üste yaslı, saat/başlık/kart tek eksende, REC statik; 320 px düzeltmeleri; sonuç kartı sadeleşti (sahte NADİRLİK % kaldırıldı, kayıp alt yazısı düzeltildi, Paylaş+İncele yan yana, Foto-Finiş ortalama gerekçesi eklendi); düellodan çekil onayında "Devam et" ana buton; rakip tanıtımı 1,5 sn ve tek geri sayım; Ayarlar tek kapatma ve 44 px dokunma alanları; arama ipucu "Film adı yaz..." (havuz yalnızca film); "Günün Kadrası" yazım hatası "Günün Kadrajı"; EN "Cinephile Pass" → "Cinephile Card"; Altın Makara araması dizisiz; sürüm yazısı v1.0.1; 6 EN + 6 TR mağaza görseli (`1320×2868` & `1206×2622`) üretildi.
- Katalog: 1.045 kayıt = 868 film + 177 dizi. Film modlarında yalnızca film çıktığı için mağaza metni "850+ film" der ("1.000+" yanlış olurdu). Ek olarak Ters Kadraj üreticisi yalnızca sinema filmlerinden ve 9 farklı aktör Hall koşuluyla üretim yapacak şekilde sertleştirildi; 10 kayıp Oscar kazananı (*Dune: Part Two*, *Forrest Gump*, *The Big Short*, *Top Gun: Maverick*, *Finding Nemo*, *Shrek*, *Frozen*, *Barbie*, *Ford v Ferrari*, *Little Women*), *The Avengers* (2012) yılı, *Inception* yanlış `AI` teması ve 17 Türkçe sızmış başlık temizlendi.
- Mağaza notu: ilk sürümde "What's New" alanı gösterilmez; yukarıdaki ilk sürüm notu geçerli. Güncelleme olarak gönderilirse taslak:
  - EN: `New app icon and 12 character portraits. Faster opponent picker. Steadier board: no more page scrolling during a duel, and a cleaner layout on small iPhones. Smarter puzzles: real stars as row clues, and each actor can be named once in Reverse Frame. Hard bot is a little easier. Mute stays muted. Small fixes.`
  - TR: `Yeni uygulama ikonu ve 12 karakter portresi. Daha hızlı rakip seçimi. Daha sabit tahta: düello sırasında sayfa kaymıyor, küçük iPhone'larda düzen daha temiz. Daha akıllı bulmacalar: satır ipucu olarak gerçek yıldızlar, Ters Kadraj'da her oyuncu bir kez yazılır. Zor bot biraz daha yenilebilir. Sessiz kip hatırlanır. Küçük düzeltmeler.`
- Mağaza metni değişikliği (ASC > 1.0 sürümü > her iki dil): Açıklamadaki katalog satırı "850+ films." / "850'den fazla film." (`APP_STORE_SUBMISSION.md` bölüm C, işlendi). Ekran görüntüleri 6 EN + 6 TR (`1320×2868` + `1206×2622`) olarak `docs/release/store` altında yenilendi.
- Gönderim: `MARKETING_VERSION 1.0.0`, `CURRENT_PROJECT_VERSION 4` (`package.json` ve `project.pbxproj` yükseltildi). App Review Notes (`3.437/4.000` kr.), canlı `/privacy` (`CA92.1`, 12 portre) ve `/support` Build 2'ye göre güncellendi.

## [1.0.1] — Hazır (Build 6, `feat/v1.0.1-polish`, iOS çevrimdışı güncelleme)
### Eklendi & İyileştirildi
- **KESTİK! / CUT! Projektör Oto-Fokus Bitişi:** 3'lü galibiyet hattı ve Berabere / Foto Finiş için GPU dostu anamorfik ışık, odak halkası, obtüratör flaşı ve 35mm sinematik ses/haptic senkronu.
- **Günlük Arşivi (#1..#30), İstatistikler, Kült Skoru & Kriter Bilgi Kartı:** Web'deki çevrimdışı modlar ve analiz panelleri iOS ile tam eşitlendi (`Data Not Collected` korunur).
- **Kalıcı Oyuncu Etiketi Kopyalama & Tasarım Cilaları:** `#CC-XXXXXX` kodu Sinefil Kartı'nda düzenlenebilir addan ayrılıp kopyalanabilir hâle getirildi; oyun saati/tahta eksen piksel simetrisi (320–430 px) doğrulandı; `HowToPlayModal` projektör huzmesi sızmasına karşı `z-[70]` koyu zeminle ayrıldı.
- **Pil, Ses & Hız Sertleştirmesi:** iOS WKWebView çağrı/Siri sonrası `"interrupted"` `AudioContext` kalıcı ses kesilmesi onarıldı, `ended` düğümleri `disconnect()` edildi, %96 opak gezinme çubuğundaki gereksiz GPU `backdrop-blur` ve `HomeScreen` 110+ DOM sprocket düğümleri CSS deseniyle değiştirildi, `XoxBoard` `React.memo` ile 1 Hz tahta yeniden çizimi durduruldu.
- **Web Kimlik Güvenilirliği (`NEXT_PUBLIC_APP_TARGET=web`):** Şifresiz E-posta 6 haneli OTP + `@handle` sahipliği, 9 sn `AbortController` zaman aşımı, çevrimdışı koruma ve 44 px HIG butonları.

### Mağaza (What's New)
- EN: `New CUT! projector finish and 35mm sound cues. Daily Archive, Stats, Cult Score, and Criterion Info Cards unlocked. Improved iPhone audio resume, cooler battery performance, and crisp board alignment.`
- TR: `Yeni KESTİK! projektör bitişi ve 35mm ses efektleri. Geçmiş Günün Kadrajı Arşivi, İstatistikler, Kült Skoru ve Kriter Bilgi Kartları açıldı. iPhone ses toparlaması, pil/ısınma optimizasyonu ve milimetrik tahta hizalaması iyileştirildi.`

## [1.1.0] — Yayınlandı 2026-12-10 (Build 7, `v1.1.0`, App Store Ready for Distribution)
### Eklendi & İyileştirildi
- **8 Dinamik Seçki (Collections):** Aynı temadan her seferinde yeni tahta üretimi, seçki bazlı ustalık kademeleri ve Aralık ayına özel Kış Seçkisi (*Winter Screening*).
- **Tek Dokunuşla 1v1 Özel Oda Daveti:** Oda oluşturma, kod paylaşımı ve hesapsız katılım; web ile aynı sunucuda çevrimiçi eşleşme, şikâyet, engel ve uygulama içi hesap silme.
- **Yenilenen Salon Işığı (Auditorium Ambience):** Ambiyans kontrolü Ayarlar üstüne ve üst çubuğa tek dokunuşla taşındı.
- **Görsel ve Marka Güncellemeleri:** Yeni CROSSCUT işareti, 4 kademeli seri alevi, sadeleştirilmiş mod çubuğu ve Günün Kadrajı rozeti.
- **Katalog ve Arayüz İyileştirmeleri:** Daha doğru film kadro verileri ve akıcı arayüz; bot düelloları ve Günün Kadrajı tamamen çevrimdışı çalışmaya devam eder.

### Mağaza (What's New)
- EN: `Crosscut 1.1.0 — 8 Dynamic Collections with mastery tiers and a Winter Screening for December; one-tap 1v1 Private Room invite (no account needed); refreshed Auditorium Ambience; new CROSSCUT mark, four-stage streak flame, cleaner mode bar and Daily Reel badge; more accurate film casts and a smoother interface. Bot duels and the Daily Reel still work fully offline.`
