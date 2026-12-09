# 08 — MARKETING, VIDEO/ADS PRODUCTION, SOCIAL & RELEASE OPS

## 1. Mağaza Vitrin Standardı (5 Kare Kuralı)
App Store ve Google Play ekran görüntüleri özellik dökümü değil, **3 saniyelik sessiz fragmandır**. Arama sonucunda yalnızca ilk 3 kare ~110 px genişlikte yan yana görünür; kare okunurluğu bu boyutta sınanır. Zemin `brand-tokens.json` obsidyen (`#121216` → `#08080A`), başlık kırık beyaz (`#F5F5F7`, en çok 2 kısa satır, 88 px, -0.03em), tek vurgu kelimesi kehribar (`#FF9F0A`). Sahte 3D eğim, konfeti, rozet kalabalığı ve "ÜCRETSİZ/EN İYİ" ibaresi yasaktır. Ekran, tuval genişliğinin ~%86'sı, alt kenardan taşan büyük kadrajdır; ekran içeriği gerçek uygulamadır (sahte bileşen yok, afiş/IP yok).
1. **Kare 1 (Beyni yakalayan kanca):** canlı tahta, sayaç `00:04`, mühürlü iki kehribar kare çaprazda, üçüncü kare seçili (örn. `Tom Hardy × Sci-Fi`; herkesin 2 saniyede çözeceği kesişim) — *"İki ipucu. Tek film."*
2. **Kare 2 (Sürtünmesiz hız):** arama sayfası açık, iki ipucu etiketi net, aramanın ilk sonucu doğru film — *"Hızlı düşün. Kareyi kilitle."*
3. **Kare 3 (Canlı 1v1):** iki gerçek kullanıcı adı, gerçek oda, doğru mühürler (X kehribar, O camgöbeği) — *"Sinefil arkadaşınla canlı kapış."*
4. **Kare 4 (Günlük ritüel):** Günün Kadrajı çözülmüş + spoilersız paylaşım kartı — *"Her gün tek kadraj. Sıfır spoiler."*
5. **Kare 5 (Sessiz lüks):** profil, sinefil kartı ve oynayarak açılan 4 alternatif ikon (`public/shop-icons`) — *"Sıfır reklam. Saf sinema."*

**Üretim:** `npm run build:web && npm run assets:store` → `assets/store/screenshots/{en,tr}/01..05.png` (1206×2622, opak RGB). Yerel sunucu + Playwright, `page.clock` sabit saat, tohumlu `Math.random` (sunucu), doğru cevaplar oyun verisinden hesaplanır; kare 3 yeterli mühür yoksa hat hata verir. Ekran görüntüsü yüklemek (ASC) sahibin onayı gerektirir; test `src/tests/store-screenshots.test.ts` boyut/opaklık/boyut tabanını kapılar.

---

## 2. Apple Kalitesinde Video ve Reklam Prodüksiyonu
Tüm tanıtım ve reklam videoları **yapay AI seslendirmesi, stok video kolajı ve gürültülü arcade efektlerinden uzak**; Apple ürün tanıtımı sadeliğinde üretilir.

### A. App Store App Preview (15–30 Saniye)
- **Apple Kuralı:** Yalnızca gerçek uygulama içi ekran kayıtları kullanılır (el/yaşam tarzı sahnesi veya oyunda olmayan sahte grafik yasak).
- **Sessiz İzleme Tasarımı (Mute-First):** İzleyicilerin çoğu sesi kapalı izler; ilk 3 saniyede 3×3 tahta, akan 12 saniyelik sayaç ve kehribar kazanan kesim tek bakışta anlaşılır.
- **Ritim:**
  - `0–3 sn`: İki ipucu + 12 sn geri sayım + anında doğru film kilidi (Kanca).
  - `3–12 sn`: Rakibin hamlesi + çapraz hattı kesen taktik hamle + kehribar zafer çizgisi.
  - `12–20 sn`: Özel oda linki / `Günün Kadrajı` günlük ritüeli.
  - `20–25 sn`: Saf siyah ekranda kilitli logo ve tek satır slogan.

### B. Kısa Video Reklam ve Organik Formatlar (9:16 Reels / TikTok / Shorts)
Kuru mekanik sesler (klaket kapanışı, son 3 saniye saat tiki), keskin kesimler (*crosscut* kurgusu) ve yüksek kontrast tipografi kullanılır:
1. **Format 1 — "12 Saniyede Sen Hangisini Söylerdin?" (Etkileşim Motoru):** Ekranda iki ipucu ve gerçek 12 saniyelik geri sayım akar; doğru cevap son saniyede gizlenir veya alternatif bırakılır. Yorum tartışması yaratır.
2. **Format 2 — "Son Saniye Comeback":** 11. saniyede rakibin üçlüsünü bozan gerçek 1v1 maç kesiti.
3. **Format 3 — "Farkımız Ne?" (Editoryal Vitrin):** 15 saniyede oyunun hızı, arka plan müziğini kesmemesi ve gürültüsüz arayüzü gösterilir.

---

## 3. Ücretli Reklam (UA) ve Bütçe Disiplini
- **Altın Kural (Sızdıran Kovaya Su Basma):** Çekirdek akış (`F4`), gerçek iPhone kararlılığı ve organik geri dönüş (D1 retention) doğrulanmadan büyük reklam bütçesi harcanmaz.
- **Kanal Öncelik Sırası:**
  1. **Apple Search Ads (ASA):** En yüksek niyetli kanal. Önce marka ve yüksek niyetli tam eşleme (*Exact Match*) kelimelerle (`film oyunu`, `sinema bilgi`, `movie trivia`, `movie grid`) küçük, ölçülebilir test bütçesi açılır.
  2. **Kısa Video Testleri (TikTok / Instagram Reels):** Format 1 ve Format 2 kreatifleriyle haftalık kontrollü test.
  3. **Mikro-İçerik Üreticileri & Topluluklar:** Sinema kanalları, Letterboxd/sinema sayfaları ve üniversite sinema kulüpleriyle "Özel Oda 1v1 Meydan Okuma" iş birlikleri (en düşük maliyetli ve en sadık kitle).
- **Kreatif Test Matrisi ve Kesme Kuralı:** Her testte tek değişken değiştirilir (ilk 3 sn kanca, ipucu çifti veya çağrı metni). Tıklama/kurulum maliyeti (CPI) ve 1. gün geri dönüş (D1) eşiğini tutturamayan kreatif duygusal bağ kurmadan kapatılır.

---

## 4. Sosyal Medya ve Organik Paylaşım Motoru
- **Ürün İçi Viralite (1 Numaralı Büyüme Kaldıracı):**
  - *Günün Kadrajı* ve 1v1 galibiyet sonunda tek dokunuşla kopyalanan, spoiler vermeyen 3×3 kehribar/kırık beyaz paylaşım kartı (`crosscutgame.vercel.app`).
  - Hesap duvarı olmadan direkt lobiye düşüren özel oda linki.
- **Fiziksel Temas:** Kilitlenen mat logonun kaliteli `die-cut` sticker'ları sinema festivalleri, kulüpler ve etkinliklerde organik merak oluşturur.
- **Editoryal Ton:** Yalvaran ("Lütfen indirip 5 yıldız verin!"), aşırı ünlemli veya yapay AI kalıpları yasaktır. Kısa, zeki, sinema referanslı ve sakin bir ses kullanılır.

---

## 5. Sürüm, Lansman ve Kriz Disiplini
Apple oyun stüdyosu güveni **"her gün yamalanan kırık uygulama"** yerine **seyrek, tok ve sorunsuz sürümlerle** kazanılır.

### Sürüm Katmanları
- **Patch (`x.y.Z`):** Yalnızca hata, güvenlik, performans ve film verisi düzeltmeleri.
- **Minor (`x.Y.0`):** Tek bir fazın eksiksiz, cihaz onaylı kapanışı (ör. `F4` başarım motoru canlı entegrasyonu).
- **Major (`X.0.0`):** Büyük yeni mod, sezon veya platform açılımı (ör. Google Play lansmanı).

### Aşamalı Yayın Akışı (Staged Rollout)
1. **Çekirdek Kapanış + 4 Katmanlı Sertleştirme** (`05` dokümanı).
2. **TestFlight / Kapalı Doğrulama:** Gerçek cihazlarda 5 maçlık playtest ve sessiz çökme sıfırlaması.
3. **Kademeli Mağaza Yayını:** iOS'ta *Phased Release* (7 güne yayılan otomatik artış) ve gerektiğinde tek tuşla durdurma; sunucu tarafında kritik hata anı için *kill-switch* hazır bekler.
4. **Anlamlı Sürüm Notları:** "Çeşitli hata düzeltmeleri" şablonu yasaktır; 3–4 kısa, somut ve oyuncunun hissedeceği iyileştirme yazılır.

---

## 6. Canlı Güncelleme Kuralı
Yeni bir reklam kanalı, kreatif bulgu, mağaza etkinlik şablonu veya lansman kuralı ortaya çıktığında ajan somut öğrenimi `08_MARKETING_VIDEO_ADS_SOCIAL_AND_RELEASES.md` içine ekler.

- **Sosyal kit boru hattı (Aralık 2026):** `npm run assets:social` mağaza karelerini ve kilitli logoyu kompozitler (`assets/social/{tr,en}`); metin ve ritim `launch-pack/LAUNCH_PLAYBOOK.md` §1.1. Satır içi `style` niteliğine çift tırnaklı yazı tipi adı koyma (nitelik kırılır, metin küçülür): tek tırnak kullan.
- **App Privacy sürüm kuralı:** sunucuya veri giden her sürümde (çevrimiçi, hesap) ASC App Privacy beyanı canlı `/privacy` ile birebir güncellenir; "No data collected" yalnızca çevrimdışı sürümler içindir.
