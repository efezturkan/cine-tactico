# 11 — Doğrudan Rakip İncelemesi: `CinemaXOX` (`id6828127619`) — Ürün, UX ve İş Modeli Analizi

**Tarih:** 6 Aralık 2026  
**Güven Seviyeleri:** **A** = Doğrudan resmi API / mağaza / görsel / kaynak kodu incelemesi; **B** = Çoklu kaynak doğrulaması; **C** = Tek kaynak veya makul çıkarım; **D** = Bilinmiyor (karar dayanağı yapılmaz).  
**Kanıt Klasörü:** [kanit/cinemaxox-v1.0/](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0) (7 resmi App Store ekran görüntüsü arşivlendi).

---

## 1. Yönetici Özeti (Kısayol Yok, Panik Yok)

**Doğrudan rakip korkusu yapay, ancak mağaza konumlandırması alarm veriyor:**
1. **CinemaXOX büyük veya kategoriyi kapatmış bir rakip DEĞİL (A):** 13 Kasım 2026'da çıktı, o günden beri tek bir güncelleme (`v1.0`) yayınlamadı. 6 Aralık 2026 itibarıyla App Store TR'de toplam **3 oy**, ABD'de **0 oy**, İngiltere'de **0 oy** aldı; son yorum **22 Kasım 2026** tarihli (`THIN_SAMPLE n=3`).
2. **Mobil ve Web'e HİÇ ULAŞAMIYOR (A):** `cinemaxox.com` oynanabilir web oyunu değil, *"Coming soon to the App Store"* yazan 4 satırlık statik sayfa. Google Play kaydı `com.cinemaxox.app` **`HTTP 404`** (Android uygulaması yok). Küresel akıllı telefon pazarının ~%70+'sı Android olduğundan, yalnız iPhone'a kilitli kalması arkadaş içi çapraz paylaşımı engelliyor.
3. **Bize Karşı Gerçek Üstünlükleri Nerede? (A):** İki alanda bizden daha temiz ve agresif konumlanmış:
   - **Mağaza ASO & Dil:** Binary ve mağaza `EN, TR` destekli, adı doğrudan `"CinemaXOX: Movie Tic-Tac-Toe"`. Crosscut ise `Info.plist` hatası yüzünden App Store'da yalnız **`EN`** görünüyor ve `"Sinema XOX"` / `"Movie Grid"` arama niyetini boş bırakıyor.
   - **Dünya Sineması & Görsel Akış (`[GÖZLEM]`):** CinemaXOX kendi ekranında `World Cinema` (TR, UK, FR, IT, ES, IN bayrakları) ve günlük sonu yerel hatırlatıcı kancası eklemiş. *(Crosscut `STATUS.md:102` gereği yerel sinema katmanı eklemez, tamamen küresel katalogla yarışır.)*
4. **4 Kritik Ürün ve Dağıtım Zafiyeti (A):** `68.3 MB` şişkin paket (Crosscut `7.6 MB`), `13+` yaş sınırı + ağır veri takibi + AdMob ödüllü reklamlar, `$3.99/ay` **pay-to-win joker** aboneliği (*Retake, Sneak Peek, Audition, +15s, Time Attack, Multiple Choice*), ve telif yüzünden tüm ünlü fotoğraflarını **bulanıklaştırmak zorunda kaldığı** kareler.

---

## 2. Doğrulanmış Teknik, Mağaza ve Hukuki Profil (Apple iTunes Lookup API + Store + `cinemaxox.com`)

| Ölçüt | CinemaXOX (`id6828127619`) | Crosscut (`id6840294898`) — 6 Ara 2026 | Avantaj |
|---|---|---|---|
| **Geliştirici / Paket** | Yunusemre YIKILMAZ (Bursa) · `com.cinemaxox.app` | EFE OZTURKAN · `com.crosscutgame.app` | Eşit |
| **Sürüm & Güncelleme Hızı** | `1.0` (13 Kas 2026) — 23 günde **0 güncelleme** | `1.0.1` (5 Ara 2026) — hızlı iterasyon + Web canlı | **Crosscut** |
| **Boyut / Minimum iOS** | **`68.3 MB`** (`68,263,936 B`) · `iOS 16.4+` | **`7.6 MB`** (`7,956,480 B`, ~9× küçük) · `iOS 15.0+` | **Crosscut** |
| **Mağaza Puan & Oy** | TR: `5.0★ / 3 oy` · US: **`0 oy`** · GB: **`0 oy`** | TR: `0 oy` · US: `0 oy` | İkisi de taze |
| **Mağaza Dilleri** | **`EN, TR`** (A) | Yalnız **`EN`** (**iOS `Info.plist` bug'ı**, A) | **CinemaXOX** |
| **Yaş Sınırı & Nedenleri** | **`13+`** (Contests, **Advertising**, **UGC**) | **`4+`** (temiz) | **Crosscut** |
| **App Privacy Etiketi** | Tracked (`Location, ID, Usage, Diag`), Linked (`Purchases, User Content, ID...`) | **`Data Not Collected`** | **Crosscut** |
| **Çekirdek Mekanik** | Satır × sütuna **Aktör** bul | **Film** bul + **Ters Kadraj** (Aktör) + **Konsept** | **Crosscut** |
| **Oynanabilir Web / Android** | **YOK** (`cinemaxox.com` placeholder; Play Store `404`) | **CANLI WEB** (`crosscutgame.vercel.app`: Lobi/Oda/Rövanş/QR'sız link → Android & Masaüstü anında) | **Crosscut (Asimetrik)** |
| **Ekonomi & Adalet** | Coin (`$0.99–$6.99`), AdMob (yenilgi koruma!), **`$3.99/ay` P2W jokerler** | **0 Reklam · 0 P2W · 0 Abonelik · %100 Çevrimdışı** | **Crosscut (Lichess Kalesi)** |

### 2.1 Doğrulanmış TR Müşteri Yorumları (Apple RSS, 6 Aralık 2026)
- `Ali can inan` (22 Kas 2026, 5★): *"Oyun aşırı sarıyor herkese tavsiye ederim evde ailem ile birlikte oynuyoruz..."* → **Not (`B`):** Türkiye'de aile/arkadaş ortamında birlikte oynama davranışı var.
- `elifffmerve` (14 Kas 2026, 5★): *"Genel kültür bilgimi artırdı, teşekkürler"*
- `Bilgi Ö.` (14 Kas 2026, 5★): Çift dilli (TR+EN) uzun övgü yorumu; muhtemelen erken lansman çevresi (`THIN_SAMPLE n=3`).

### 2.2 Gizlilik Politikasından Çıkarılan Gerçek Mimari (`cinemaxox.com/privacy`, A)
- **İstemci & Bildirim:** React Native + Expo Push SDK (68.3 MB boyutu ve Expo veri işleyicisi açıklamasıyla doğrulandı).
- **Sunucu & Veri:** Hetzner (Almanya EU), Cloudflare proxy/backup, Wikidata (CC0 film verisi) + **Wikimedia Commons** (aktör görselleri), Sentry (90 gün çökme), PostHog EU (opt-in analitik), RevenueCat (`$0.99–$6.99` IAP + `$3.99/ay`), Google AdMob (ödüllü reklam: ücretsiz coin, günlük hediye 2×, **yenilgi koruma / protecting a loss**).
- **Hukuki & KVKK Yüzeyi:** Gerçek kişi geliştirici olarak GDPR + Türkiye 6698 KVKK Madde 9/11 uyumu beyan edilmiş; açık adreste Bursa/Nilüfer yer alıyor. Hesap silme ve veri indirme eklenmiş (Apple 5.1.1 uyumu için zorunlu).

---

## 3. 7 Resmi Ekran Görüntüsünün Görsel & UX İncelemesi (`docs/strategy/rakipler/kanit/cinemaxox-v1.0/`)

Tüm 7 görsel doğrudan açılıp piksel piksel incelenmiştir:

| Dosya | Ekranda Görünen Gerçek UI | Güçlü Yönü (Referans Desen) | Zayıf Yönü / Kusuru (Farklılaştırma Fırsatı) |
|---|---|---|---|
| [01-hero.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/01-hero.jpg) | `FILM TRIVIA, PLAYED AS XOX.` başlığı altında canlı 3×3 düello (`guest_411124` vs `guest_200468`); altta `Retake`, `+15s`, `Time Attack`, `Offer draw`, `Leave`. | Dev 4 kelimelik tipografik kanca; boş karelerde **`+ 4 answers`** / **`+ 10 answers`** ipucu sayısı (yeni oyuncuyu panikten koruyor). | Oyuncu yüzlerinin tamamı **bulanık daire** (telif/kişilik hakkı korkusu). Rekabetçi maç ekranının altında pay-to-win joker çubuğu var. |
| [02-device-bottom.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/02-device-bottom.jpg) | Arama çekmecesi (`Who are you casting?` — `Jared`). `Sneak Peek` & `Multiple Choice` joker butonları; sonuçların altında `Photo: Gage Skidmore · CC BY-SA 3.0` + `Audition` butonu. | Temiz koyu arka plan, net kriter pill'leri (`Golden Globe Nominee & Sony's Spider-Man Universe`). | Her arama satırında dev **Wikimedia lisans metni** göz kalabalığı yaratıyor; **`Multiple Choice` ve `Sneak Peek` para/reklam arkasına konmuş**. |
| [03-device-top.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/03-device-top.jpg) | Maç sonu zafer ekranı: `Victory · XP +42 · Score 0 · Coins 0`. Altında **`Friendly match: XP only, no coins or score`** + **`Report player`** + **`Block`**! | Temiz `Rematch` / `Back to Home` hiyerarşisi. | 1) **Arkadaş maçını cezalandırıyor** (*coin ve skor yok*). 2) `Report` / `Block` zorunluluğu Apple `1.2` + `13+` yükü. |
| [04-hero.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/04-hero.jpg) | `Daily Grid #21`: `0 left`, sağ üstte **`1 playing today`**, `9/9 · Rarity 900 · lower is rarer`, `View poster`, alt banner **`Don't lose your 1-day streak — A reminder at 6 pm...`** | Daily Grid sonrası **`View poster`** paylaşım CTA'sı ve bağlamsal **saat 18:00 yerel bildirim** isteği (soğuk izin duvarı yerine oyun sonu). | Kendi ekran görüntüsünde **`1 playing today`** basarak boş uygulamayı ifşa etmiş! Ayrıca `Rarity 900` açıklaması belirsiz. |
| [05-two-devices.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/05-two-devices.jpg) | `Hall of Stars` (`Titles` / `Cards` koleksiyon ızgarası): Stan Lee, Woody Harrelson, Tommy Lee Jones, Brie Larson vb. | Koleksiyon/keşif hissi yaratmaya çalışıyor. | Tüm aktör portreleri **tamamen bulanıklaştırılmış** + altında 4 satırlık `"Photo: Mass Communication Specialist 2nd Class..."` metni var — koleksiyon arzusunu zedeliyor. |
| [06-device-bottom.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/06-device-bottom.jpg) | Ana Hub: Üstte `Emma Lv 2 · Score 0 · 515 coins`, modlar (`Classic`, `Movie vs Movie EXPERT`, `Series vs Movie EXPERT`, `World Cinema` 6 bayrak), `Easy/Normal/Hard`, `Single / Best of 3`, merkezde film makarası **`Find match`** + `Private screening` + `Join with code`, `Daily gift is ready`, `Daily Grid #21`, `Ranking / Box Office / Rules`. | Görsel odak merkezi (makara) güçlü; **`World Cinema`** (TR dahil 6 ülke) ve `Single / Best of 3` net. | Aşırı UI yoğunluğu (coin, XP seviye barı, günlük hediye, 5 alt sekme, reklamlı ödül butonları). Küçük tabanda (`3` oy) `Tournaments` ve `Ranking` boş kalır. |
| [07-no-device.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/07-no-device.jpg) | Kapanış kartı: `PLAY. LEARN. REMEMBER.` ve renkli `XOX` film karesi ikonu. | Güçlü bitiş sloganı ve tutarlı sarı/kehribar-turkuaz-mercana palet. | Gerçek cihaz UI'ı göstermediği için Apple `2.3.3` kuralında tek başına değer taşımaz. |

---

## 4. Rekabetçi Kıyaslama ve 5 Temel Pozisyonlama Avantajı

### 4.1 Crosscut'ın Yapısal Avantajları (Korunacak Değer Önerisi)
1. **Çapraz Platform Asimetrisi:** Crosscut Web canlıda; iPhone'dan çıkan bir özel oda veya Günlük meydan okuma linki Android ve Masaüstü kullanıcılarına **sıfır indirme, 4 saniyede tarayıcıda oyun** olarak ulaşır. CinemaXOX yalnız iPhone'da kapalı bir adadır.
2. **Sıfır Reklam, Sıfır Coin, Sıfır P2W:** CinemaXOX'ta para veren oyuncu **ek süre (`+15s`), ikinci deneme (`Retake`), ipucu (`Sneak Peek`, `Audition`)** ve hatta **reklam izleyerek yenilgiden korunma** satın alıyor. Crosscut gerçek bir adalet oyunu olarak konumlanır: **"12 saniye, 0 joker, 0 reklam — sadece sinema bilgisi ve taktik."**
3. **Tipografik 35mm Estetik vs. Bulanık Wikimedia Yüzleri:** Crosscut sıfır fotoğraf/posterle (Criterion / 35mm baskı disiplini) teliften tamamen arınmış, 7.6 MB boyutunda keskin bir görsel dünya kurar; bulanıklaştırma veya fotoğrafçı lisansı kalabalığı yaşamaz.
4. **Mekanik Zenginlik:** Crosscut **Film tahminini** (Classic + Cinephile Concept) hem de **Aktör tahminini** (Reverse Frame) tek çatı altında tutuyor; CinemaXOX özünde tek eksenli aktör tahminine kilitli.

### 4.2 CinemaXOX'tan Clean-Room Adapte Edilecek 3 Akıllı UX Deseni
*(Hiçbir kod, görsel veya metin kopyalanmadan, yalnız tasarım ilkesi olarak)*
1. **`CAYLAK` Modunda İpucu Yoğunluğu Göstergesi:** Zorluğa başlarken veya `CAYLAK` şeridinde boş hücrede küçük *"≥8 film"* / *"çoklu seçenek"* sinyali vermek (sayıyı veya cevapları ifşa etmeden) yeni oyuncunun ilk 10 saniye felcini azaltır.
2. **Oyun Sonu Bağlamsal Günlük Hatırlatıcı Kancası:** `Günün Kadrajı` tamamlandığında (asla ilk açılışta değil!) isteğe bağlı tek tık yerel bildirim (`18:00 / 21:00`, iOS native `UNUserNotificationCenter` ile `Data Not Collected` etiketini bozmadan).
3. **Cesur 3–5 Kelimelik Store Başlıkları + Gerçek UI:** Sahte mockup yerine gerçek iOS/Web ekranları üzerinde `3x3`, `12 sn`, `Reklamsız Düello`, `Arkadaşla Web+iOS` mesajını tek bakışta okutmak.

### 4.3 Öncelikli 5 Stratejik Pozisyonlama ve Ürün Hamlesi
1. **TR + EN App Store'da "Sinema XOX" ve "Movie Grid" Arama Niyetini Geri Al (`Faz 1`):** `Info.plist` (`en, tr`) düzelt ve başlıklara `Sinema XOX Düellosu` / `Cinema XOX & Trivia` ekle.
2. **Küresel Katalog Derinliği & Modern Vizyon (`Faz 0B` · `STATUS.md:102` Küresel Kuralı):** Eksik modern klasikleri (*Ex Machina, Spirited Away, Coco, Up, WALL-E*) ve `2020–2025` vizyon filmlerini ekleyip vizyonsuz 2026 başlıklarını temizleyerek güvenilir küresel havuz kur (yerli sinema katmanı eklenmez).
3. **iPhone ↔ Android/Masaüstü WhatsApp Link Köprüsü (`Faz 0 & 2`):** CinemaXOX yalnız iPhone-iPhone çalışabilirken, Crosscut'ın hem asenkron `?ch=` hem canlı `/room/CODE` düello linkini her paylaşıma koy.
4. **İlk 60 Saniyeyi Sürtünmesiz Hale Getir (`Faz 0 & 1`):** `ReviewAnswersSheet` Daily bug'ını kapat, ilk maçı `Klasik + Çaylak` "Starter Frame"e sabitle, yanlışta hangi kriterin tutmadığını açıkla.
5. **Canlı Oda Sayacı Kuralı:** Asla `1 playing today` gibi düşük canlı sayıyı ekrana basma (`v3` yol haritasında `35mm Hayalet Makara` da iptal edilmiştir; soğuk başlangıçta Bot + `?ch=` kullanılır).
