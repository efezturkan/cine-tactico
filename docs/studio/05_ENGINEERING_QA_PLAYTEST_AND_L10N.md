# 05 — ENGINEERING, REPO HYGIENE, QA, PLAYTEST & LOCALIZATION

## 1. Bozulmaz Klasör ve Mimari İskeleti
Kullanıcı klasör düzenini elle takip etmek zorunda kalmamalıdır; mimari hijyeni korumak ajanın sürekli görevidir.

### Temel Sınırlar ve Tek Doğruluk Kaynağı
- **Net katman ayrımı:** Web arayüzü, iOS uygulaması (ve ileride Android), sunucu/API, paylaşılan oyun mantığı/şemaları, medya varlıkları ve stüdyo dokümanları birbirine karışmayan açık dizinlerde yaşar.
- **Mevcut repoya saygılı sadeleştirme:** Mevcut klasör yapısı farklıysa körlemesine büyük dosya taşıması yapılmaz; önce harita çıkarılır, dağınıklık testli ve kırılmayan adımlarla sadeleştirilir.
- **Tek doğruluk kaynağı (Single Source of Truth):** Oyun kuralları, başarım tanımları, tasarım token'ları, API sözleşmeleri ve dil anahtarları birden fazla yerde elle çoğaltılmaz; tek paylaşılan kaynaktan beslenir.
- **Varlık (Asset) ve Dosya Hijyeni:** Kullanılmayan ikon, eski logo denemesi, sahipsiz ses dosyası, ölü bileşen, `v2` / `final` / `backup` kopyaları ve geçici `.md` raporları repoda barındırılmaz.

---

## 2. Clean Code, Basitlik ve Teknoloji Güncelliği
- **En basit güvenilir çözüm kazanır:** 30 satır saf, okunabilir ve testli kodla çözülen iş için soyutlama katmanı, gereksiz tasarım deseni veya ağır harici paket eklenmez.
- **Uluslararası mühendislik standardı:**
  - Katı tip güvenliği (`strict` TypeScript / Swift strict concurrency / Kotlin null-safety), `any` ve sessiz `catch {}` bloklarına sıfır tolerans.
  - İş mantığı (Elo, başarım, kesişim doğrulama, tur kuralları) UI ve veritabanından tamamen bağımsız **saf fonksiyonlar** olarak yazılır.
  - Tutarlı formatlama, linting ve kendini anlatan isimlendirme zorunludur; karmaşık kod yerine okunabilir kod tercih edilir.
- **Geriye Dönük Kırılmazlık (Patch-to-Patch Safety):**
  - Hiçbir yeni patch; eski maç kayıtlarını, yerel depolamadaki *Günün Kadrajı* geçmişini, kozmetik sahipliğini veya aktif oturumları sessizce bozamaz.
  - Veritabanı ve yerel depolama şemaları versiyonlanır; eksik/eski alanlar (`undefined`) güvenli varsayılanlarla veya atomik migrasyonlarla karşılanır.
- **Teknoloji ve Bağımlılık Güncelliği:**
  - Terk edilmiş, bakımı durmuş veya lisans/güvenlik riski taşıyan paketler projeye alınmaz.
  - Kilit dosyaları (`lockfile`) tek ve temiz tutulur; framework, runtime, iOS/Xcode SDK ve güvenlik güncellemeleri körlemesine toplu yükseltme yerine kontrollü, test kapısından geçen küçük adımlarla güncel tutulur.

---

## 3. Apple Standardında Yerelleştirme (TR / EN ve Gelecek Diller)
Dil desteği "sonradan çeviri yapıştırmak" değil, ürün kalitesinin ayrılmaz bir parçasıdır.

### Kod ve Mimari Kuralları
- **Sıfır sabit metin (Zero Hardcoded Copy):** Hiçbir buton, başlık, ipucu etiketi, hata mesajı, başarım adı, paylaşım kartı veya bildirim metni kodun içine çıplak yazılamaz; tümü merkezi dil kataloglarından gelir.
- **Otomatik Eksik Anahtar Kapısı:** TR kataloğunda olup EN kataloğunda olmayan (veya tersi) tek bir anahtar ya da bozuk yer tutucu (`{seconds}`, `{count}`) varsa CI/test kapısı kırmızı yanar.
- **Gelecek Dillere Hazırlık:** İleride üçüncü bir dil (ör. DE, ES, FR) eklendiğinde iş mantığına dokunmadan yalnızca yeni dil kataloğu ve film başlık eşleşmesi eklenmesi yeterli olmalıdır.

### Çeviri Değil, Doğal Uyarlama (Transcreation)
- **Türkçe (TR):** Keskin, akıcı, editoryal ve sinema kültürüne hâkim. Çeviri kokan edilgen veya yapay cümleler yasaktır.
- **İngilizce (EN):** Apple TV+ ve NYT Games tonunda; kısa, idiomatik, özgüvenli ve doğal.
- **Tasarım Taşma Dayanıklılığı:** TR ve EN arasındaki %20–30 uzunluk farkları hiçbir 3×3 eksen başlığını, butonu, maç sonu başarım satırını veya dar iPhone ekranını taşırmaz.
- **Yerel Biçimlendirme & Karakter Eşitliği:** Sayılar, tarihler, çoğul ekleri, Türkçe büyük/küçük harf dönüşümü (`i/İ`, `ı/I`) ve aksan/diyakritik normalizasyonu her iki dilde de hatasız çalışır.

---

## 4. Otomatik Test Kapısı (CI Gate) ve Regresyon Disiplini
Her commit ve her sürüm öncesi şu test katmanları yeşil olmadan "tamamlandı" raporu verilemez:
1. **Saf Domain Testleri:** Başarım motoru, Elo hesabı, idempotensi, gizli başarım maskelemesi, Game Center puan tavanı ($\le 1000$) ve `undefined` maç olgusu dayanıklılığı.
2. **Sözleşme ve Şema Testleri:** Web, iOS ve API arasındaki maç/oda/arama payload uyumu.
3. **Veri ve İçerik Testleri:** 3×3 ipucu kesişimlerinin çözülebilirliği, film arama normalizasyonu ve TR/EN eksik anahtar taraması.
4. **Regresyon Kuralı (Self-Correcting Loop):** Canlıda veya playtestte yakalanan her bug, kapatılırken mutlaka bir daha yaşanmasını engelleyen otomatik testle mühürlenir.

### Adversarial TDD Protokolü (`Red → Green → Break → Refactor`)
1. **Red First:** Yeni iş mantığı, API/motor, anti-cheat veya bug düzeltmesinde önce beklenen başarısız (kırmızı) test yazılır ve fail çıktısı görülür.
2. **Adversarial Cases:** Happy-path yetmez; yarış koşulu (11.9s/12.0s), bozuk payload, çift gönderim, yetkisiz erişim, Türkçe karakter/diyakritik ve sınır değerler zorunlu eklenir.
3. **Green:** Kırmızı testi geçecek en basit, temiz kod yazılır.
4. **Break & Refactor:** Yeşil testten sonra kodu kırmayı dene, bulunan açığı yeni kırmızı teste çevir ve gereksiz karmaşıklığı sadeleştir.
5. **Anti-Overengineering Sınırı:** Saf görsel CSS, renk, boşluk veya statik metin ayarları için yapay unit test yazılmaz; bunlar viewport/ekran görüntüsü ve L10N eşlik testiyle doğrulanır.
6. **Raporlama Kanıtı:** Her teslimatta 2 satırda `Red → Green` kanıtı (tam test dosya/senaryo adlarıyla) verilir.

---

## 5. Düşmanca Bug Hunt (Adversarial QA) Protokolü
Ajan yazdığı kodu "çalışıyor" kabul etmez; kodu kırmak için kasıtlı arıza senaryoları çalıştırır:
- **Zaman & Yarış:** 11.9. saniyedeki geçerli hamle ile 12.0 timeout tetikleyicisinin çakışması; arka plana atıp 6 saniye sonra dönme.
- **Lobi & Oda Kenar Durumları:** `Ready` verdikten sonra çıkma, aynı odaya 3. kişinin girmeye çalışması, tek tarafın `Rematch` basması, çift tıklama ile iki kez hamle gönderme.
- **Ağ & Depolama:** Maç ortasında Wi-Fi → hücresel geçiş, uçak modunda *Günün Kadrajı* oynayıp sonra internete bağlanma, gece yarısı saat dilimi geçişi.
- **Girdi Kırma:** Çok uzun film adları, emojiler, boşluk/noktalama yağmuru, bozuk/eksik JSON payload'ları.
- **State-Machine Fuzz / Soft-Lock Testi:** 500+ rastgele/düşmanca aksiyon dizisi (çift hücre basımı, sıra dışı hamle, 11.9s/12.0s yarışı, eşzamanlı `Rematch`/`forfeit`, Altın Makara yarışı) ile **sıfır soft-lock** ve monoton `version` kanıtı.
- **Headless Monte Carlo Simülasyonu (1.000 Tahta / Maç):** Arayüzsüz 1.000 tahta + 1.000 maç/ilerleme koşumuyla çözülemez kesişim, berabere/Elo sapması, negatif Makara veya başarım tavanı ihlali taraması.
- **Deterministik Replay İlkesi:** Tohum (*seed*) + zaman damgalı hamle dizisiyle herhangi bir maçın sunucu motorunda birebir yeniden oynatılabilirliği; canlıda yakalanan her bug anında kırmızı regresyon testine çevrilir.

---

## 6. Çoklu Cihaz Playtest Kapısı (Device Gate)
**Kural:** "Unit testler ve build yeşil" demek güncelleme bitti demek değildir. Her majör güncellemede gerçek cihaz doğrulaması zorunludur.

| Ortam | Zorunlu Doğrulama Noktaları |
| :--- | :--- |
| **Gerçek iPhone (Native iOS)** | Arka plan müziğinin kesilmemesi, haptik tokluğu, klavye açılınca iki ipucu + kalan sürenin görünmesi, Dynamic Island / alt çubuk güvenliği, native paylaşım kartı. |
| **Mobil Web (iOS Safari / Android Chrome)** | `100dvh` / `visualViewport` dengesi, `input` odaklanınca ekranın zoom yapmaması, özel oda linkiyle 3 saniyede oyuna giriş. |
| **Masaüstü Web (Geniş & Dar Ekran)** | Kaydırmasız tek ekran 3×3 tahta, klavye akışı (`Enter`/`Esc`), hover netliği, `tabular-nums` geri sayım stabilitesi. |
| **Gelecek Android Cihazları** | Farklı ekran oranları, sistem geri hareketi (`predictive back`), 16 KB sayfa uyumu ve orta segment cihazda takılmasız kare hızı. |

### Zorunlu 5 Maçlık Çıkış Playtesti
1. Tam Hızlı Online Maç (eşleşmeden maç sonu başarım satırına kadar).
2. Özel Oda + Link Paylaşımı + `Ready` + art arda 2 `Rematch`.
3. Uçak Modunda Çevrimdışı Bot Maçı.
4. *Günün Kadrajı* tamamlama, yerel kayıt ve paylaşım kartı önizlemesi.
5. Kasıtlı Kırma Testi (sıra kendindeyken bağlantı kesme, süre dolumu, boş arama).

### Mobil Kesinti Matrisi (TRC / Lotcheck — Zorunlu 5 Senaryo)
1. Maçın 6. saniyesinde gelen telefon araması / bildirim merkezi çekilmesi.
2. 5 saniye vs. 40 saniye arka plana atıp dönüş (sunucu saati senkronu).
3. AirPods / Bluetooth kulaklık bağlanıp çıkması + arka plan Spotify/Apple Music kesintisizliği.
4. Maç ortasında Wi-Fi → 4G/5G ağ geçişi.
5. Cihaz saatini elle geri/ileri alma karşısında sunucu saat otoritesinin korunması.

---

## 7. Geçmişten Son Güncellemeye 4 Katmanlı Sertleştirme Denetimi
Aktif çekirdek kapanışı (`F4`) sonrası yeni faz açılmadan şu 4 katman sırayla denetlenir:
1. **Veri, Güvenlik ve Sunucu Bütünlüğü:** API doğrulama, idempotensi, hız sınırı, yarış koşulları ve gizli bilgi sızıntısı taraması.
2. **Çapraz Platform ve Dil Eşitliği:** Web + iOS aynı maç kuralı, aynı skor/başarım sonucu ve eksiksiz TR/EN metin kalitesi.
3. **Performans, Kod ve Dosya Hijyeni:** Gereksiz render'lar, ağır paketler, ölü kod, kopya dosyalar ve bağımlılık zafiyetlerinin temizliği.
4. **Canlı ve Mağaza Hazırlığı:** `og-image`, ikon setleri, hata sınırları (*error boundary*), sessiz çökme taraması ve gerçek iPhone kontrol listesi.

---

## 8. Canlı Güncelleme Kuralı
Yeni bir test aracı, yeni bir desteklenen dil, yeni bir platform (Android) veya tekrar eden bir hata sınıfı ortaya çıktığında ajan bunu kalıcı regresyon kuralı olarak `05_ENGINEERING_QA_PLAYTEST_AND_L10N.md` içine işler.
