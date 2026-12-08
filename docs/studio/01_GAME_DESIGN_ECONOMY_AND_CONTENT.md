# 01 — GAME DESIGN, GAMIFICATION, ECONOMY & CONTENT OPS

## 1. Çekirdek Oyun Döngüsü (Dokunulmaz Çekirdek)
Crosscut bir ansiklopedi testi değil, **zaman baskılı sinema strateji oyunudur**. Her tasarım kararı şu 4 temel taşa hizmet eder:
1. **İki İpucu, Tek Kesişim:** Oyuncu satır ve sütun eksenindeki iki koşulu aynı anda sağlayan tek bir film veya dizi seçer.
2. **12 Saniye Gerilimi:** Düşünmeye yetecek kadar uzun, arama motoruna bakıp hile yapmayı zorlaştıracak kadar kısa süre.
3. **3×3 Taktik Tahta:** Oyuncu yalnızca "bildiği filmi" değil; rakibin kazanma hattını kesecek ve kendi üçlüsünü (yatay, dikey, çapraz) kuracak hücreyi seçer.
4. **Sıfır Sürtünme:** Uygulama açılışından ilk hamleye veya özel oda linkine tıklandıktan maça girişe kadar gereksiz ara ekran bulunmaz.

### Yasaklı Mekanik Kirliliği
Çekirdek döngüyü bölen veya ucuzlaştıran hiçbir mekanik onaysız eklenemez:
- Enerji/can çubuğu, bekleme süresi ("3 saat sonra tekrar oyna"), gacha/çark/sandık mekaniği.
- Maç akışını kesen çok adımlı zorunlu eğitim modalları (öğrenme, ilk hamlede sahne içi tek satırlık ipucuyla olur).
- Yapay kombo çarpanı patlamaları, joker yağmuru veya şansa dayalı kazanma yardımcıları.

---

## 2. Oyun Modları ve Sınırları
Her modun net bir amacı ve tek bir ayırt edici kuralı vardır; birbirinin yerini tutan gereksiz modlar açılmaz.

| Mod | Platform / Ağ | Amaç ve Kritik Kural |
| :--- | :--- | :--- |
| **Hızlı Online Düello** | Online (Cross-play) | Dereceli 1v1 eşleşme. Sıra, süre ve sonuç tamamen sunucu otoritelidir. |
| **Özel Oda (Arkadaşla)** | Online (Cross-play) | İsimli/kodlu oda, `Ready` lobisi, tek tık link paylaşımı ve maç sonu `Rematch`. Dereceli Elo'yu suistimal etmeyecek şekilde ayrı istatistik tutar. |
| **Günün Kadrajı** | Offline + Online Senkron | Her gün tüm oyuncular için aynı tek bulmaca. Çevrimdışı tamamlanabilir; bağlantı gelince güvenle senkronize olur, aynı gün ikinci kez skor yazmaz. |
| **Botla (Tek Kişilik)** | Tam Çevrimdışı | İnternet yokken veya ısınmak için oynanır. Bot zorluğu insansı tepki süresi ve gerçekçi film havuzu kullanır; yapay biçimde hileli/anlık cevap vermez. |
| **Kural Varyantları** *(Klasik / Ters Kadraj / Sinefil Konsept)* | Kontrollü | Yalnızca çekirdek döngü ve `F4` taş gibi oturduktan sonra devreye alınır; her varyant tek bir açık kural farkına dayanır. |

---

## 3. Eşleştirme (Matchmaking), Elo/MMR ve Adil Rekabet
- **Dereceli Bütünlük:** Elo/MMR yalnızca Hızlı Online maçlarda değişir. Özel oda, bot ve günlük bulmaca dereceli puanı şişiremez.
- **K-Faktörü ve Stabilite:** İlk 10 maçta (yerleştirme) kalibrasyon hızlı, sonrasında istikrarlı olur; yeni oyuncular deneyimli oyuncularla ilk maçta ezilmemesi için genişleyen aralıkla eşleştirilir.
- **Şeffaf Bot Yedeği (Eğer Kullanılırsa):** Eşleşme belirli bir eşiği (ör. 15–20 sn) aştığında oyuncu sonsuz bekletilmez; ancak oyuncuya sahte insan profili gibi gizli bot dayatılmaz veya bu durum Elo ekonomisini bozmaz.
- **Terk ve Kopma Kuralları:** Kasıtlı maçtan çıkışta rakip mağdur edilmez; kısa bağlantı kopmalarında (ör. 10–15 sn) yeniden bağlanma penceresi tanınır, süre dolarsa hükmen sonuç uygulanır.
- **Aynı Rakip Suistimali:** Aynı iki hesabın art arda maç yapıp puan/başarım kasmasını engelleyen soğuma (diminishing returns / `sameOppStreak` denetimi) kuralları sunucuda çalışır.

---

## 4. Etik Oyunlaştırma, İlerleme ve Sinefil Kimliği
İlerleme sistemi oyuncuyu manipüle etmek için değil, **sinema bilgisini ve ustalığını onurlandırmak** için tasarlanır.

- **İlerleme Katmanları:** Seviye, EXP, Makara (oyun içi kozmetik birim), Görevler, Başarımlar ve Kozmetikler tek bir tutarlı şemadan beslenir.
- **Başarım Motoru Standartları:**
  - Tüm maç olguları (`flawless`, `foto`, `comeback`, `goldenCells`, `lastSecond`, `sameOppStreak`) sunucuda türetilir.
  - Toplam başarım puanı platform kotalarına (iOS Game Center $\le 1000$ puan) uyumlu kalır.
  - Gizli başarımların adı ve koşulu açılana kadar istemciye sızmaz.
  - Maç sonu özeti tek satırda, sakin ve tatmin edici geri bildirim verir; ekranı pop-up'a boğmaz.
- **Günlük Seri (Streak) Etiği:** *Günün Kadrajı* serisi oyuncuyu cezalandıran agresif bildirimlerle ("Serin yanıyor!") taciz etmez; gerekirse sınırlı ve kazanılmış/adil seri koruma mekanizması sunar.
- **Kapsam Sınırı (Bilinçli Alınmayanlar):** Film incelemesi, kullanıcı listeleri, beğeni/yorum akışı veya sosyal feed **kesinlikle eklenmez**. Crosscut bir film kataloğu veya sosyal ağ değil, keskin bir oyundur.
- **İkinci Dalga Kimlik Özellikleri:** *Dört Favori Film* (yalnız metin kartı, telif riskli afiş yok), *Sinefil Yılı* (yerel geçmişten çevrimdışı özet), profil modül görünürlüğü (`herkes / yalnız ben`) ve ek uygulama ikonları yalnızca çekirdek sürüm ve sertleştirme kapandıktan sonra kademeli açılır.

---

## 5. İş Modeli ve Etik Gelir Stratejisi (Monetization)
- **Temel Söz:** Çekirdek oynanış (Online, Özel Oda, Bot, *Günün Kadrajı*) sonsuza kadar ücretsiz ve %100 adildir. **Sıfır Pay-to-Win:** Hiçbir ödeme veya kozmetik süre, ipucu, eşleşme veya puan avantajı sağlamaz.
- **Birincil Gelir Modeli:**
  - **Kozmetik Paketler ve Destekçi Paketi:** Token tabanlı çerçeveler (Bilet kenarı, Altın levha, Neon tabela vb.), mühür setleri, temalar (Lobi kartı, Teknikolor) ve özel uygulama ikonları.
  - **Kazanılabilirlik Dengesi:** Oyuncu oynayarak (Makara ve başarımlarla) anlamlı kozmetiklere erişebilir; ücretli paketler "mecburiyet" değil, estetik tercih ve stüdyoya destek niteliğindedir.
- **Platform Ödeme Uyumu ve Kapsam Aşaması:** Mevcut `v1.x` sürümlerinde **sıfır IAP ve sıfır gerçek para** uygulanır; Makara yalnızca oynayarak kazanılır. İleride destekçi/kozmetik paketleri açılırsa iOS'ta native `StoreKit 2`, Android'de `Google Play Billing` kullanılır ve **Satın Alımları Geri Yükle (Restore Purchases)** butonu görünür ve sorunsuz çalışır. Web'den mobil uygulamaya yönlendirmede ilgili mağaza kuralları ihlal edilmez.
- **Reklam Politikası:** Maç ortasını veya maç sonu akışını zorla bölen geçiş reklamları (`interstitial`) ve ekranı çirkinleştiren banner'lar **yasaktır**. Reklam ileride düşünülürse yalnızca oyuncunun tamamen kendi isteğiyle başlattığı, adaleti bozmayan (yalnız kozmetik/Makara) ödüllü format değerlendirilir.
- **Karanlık Desen Yasağı:** Sahte geri sayım indirimleri, "son 5 dakika" panik pencereleri veya gizli abonelik tuzakları yasaktır.

---

## 6. Film, Dizi ve İpucu Veri Hattı (Content Ops)
Crosscut'ın gerçek oyun kalitesi veritabanının doğruluğu ve adaletidir. Kusursuz arayüz, hatalı bir film verisini kurtaramaz.

### Kesişim ve Çözülebilirlik Garantisi
- **Sıfır İmkânsız Hücre:** Üretilen her 3×3 tahtadaki 9 kesişimin tamamı otomatik doğrulama testinden geçer.
- **Minimum Cevap Eşiği:** Standart modda her kesişimin yalnızca 1 niş cevabı değil, oyuncu kitlesinin bilebileceği makul sayıda (ör. popülerlik eşiği geçmiş en az 3–5) geçerli cevabı olmalıdır. "Tek cevaplı tuzak" yalnızca bilinçli olarak *Sinefil* zorluk seviyesinde kontrollü kullanılır.
- **Çelişkisiz İpucu Tanımı:** "2000'ler" (`2000–2009` dahil), "Oscar'lı" (aday mı, kazanan mı? Net olmalı), "Yönetmen" / "Oyuncu" sınırları hem TR hem EN ipucu metninde sıfır muğlaklık taşır.

### Arama, Başlık Normalizasyonu ve Çoklu Dil Eşleşmesi
- **Esnek Eşleşme:** Kullanıcı bir filmi ister Türkçe vizyon adıyla (*Esaretin Bedeli*), ister orijinal adıyla (*The Shawshank Redemption*), ister küçük/büyük harf veya noktalama eksikleriyle (`s`, `i`, `o`, `u`, kesme işareti, "The" öneki olmadan) yazsın anında doğru kaydı bulabilmelidir.
- **Aynı Adlı Yapım Ayrımı:** Aynı isme sahip filmler/remake'ler (ör. *Dune (1984)* vs *Dune (2021)*) arama sonucunda mutlaka **yayın yılı** (ve gerekirse yönetmen) ile ayrıştırılır.
- **Arama Hızı Hedefi:** 12 saniyelik sürede klavye vuruşundan sonuç listelenmesine kadar gecikme hissedilmeyecek düzeyde (`< 100 ms` yerel/önbellekli) tutulur.

### Veri Tazeliği, Telif ve Hata Bildirimi
- **Veri Kaynağı & Atıf (Wikidata CC0):** IMDb/TMDb lisanslı alanları veya afiş CDN'leri **kesinlikle kullanılmaz**; film ve kişi olguları ağırlıklı olarak kamusal kayıtlardan (**Wikidata, CC0 1.0**) derlenir ve Hakkında/Gizlilik sayfasında belirtilir. İçerik metin/tipografi odaklıdır.
- **Yapılandırılmış Hata Bildirimi:** Oyuncu "bu film bu kesişimi sağlamalıydı" veya "bu bilgi yanlış" diyebilmek için maç sonu özetinden serbest metin moderasyon yükü doğurmayan, tek dokunuşlu yapılandırılmış bir **"Veri Bildir"** (hücre + film ID + sebep kodu) akışına sahip olmalıdır.

---

## 7. Bu Dokümanın Canlı Güncelleme Kuralı
Yeni bir oyun modu, Elo formül değişikliği, para birimi/paket kalemi, ipucu kategorisi veya veri doğrulama kuralı eklendiğinde ajan bu değişikliği kodla birlikte `01_GAME_DESIGN_ECONOMY_AND_CONTENT.md` içine işlemek zorundadır.
