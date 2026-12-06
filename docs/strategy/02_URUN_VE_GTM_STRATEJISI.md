# Crosscut: Ürün, Büyüme ve Pazara Çıkış (GTM) Stratejisi

**Tarih:** 6 Aralık 2026 (`Yaşayan Tek Ana Strateji Belgesi · Product & GTM Master Strategy`)  
**Kapsam:** [README.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/README.md) · [referans/REKABET_ISTIHBARATI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/referans/REKABET_ISTIHBARATI.md) · [referans/CINEMAXOX_ANALIZI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/referans/CINEMAXOX_ANALIZI.md) · [03_YOL_HARITASI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/03_YOL_HARITASI.md) · [referans/PAZAR_HARITASI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/referans/PAZAR_HARITASI.md) · [04_45_BOYUT_DENETIMI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/04_45_BOYUT_DENETIMI.md)  
**Epistemik Kural:** Her temel bulgu **`[GÖZLEM]`**, **`[YORUM]`** ve **`[HİPOTEZ]`** olarak ayrılmıştır. Ölçülmemiş hiçbir indirme, gelir veya tutunma rakamı uydurulmaz (`BİLGİ YOK / ÖLÇÜLMEDİ`).

---

## 1. Şu An Yaşadığımız Durumun Teknik Adları: 12 Kanonik Teşhis Sözlüğü

Crosscut'ın bugün yaşadığı tablo benzersiz bir talihsizlik değil; ürün yönetimi, davranışsal tasarım ve büyüme mühendisliği literatüründe her birinin net adı, teşhisi ve tedavisi olan 12 klasik sendromun birleşimidir:

| # | Teknik Terim & Kaynak Kitap/Yazar | Bizdeki Somut Belirti (`[GÖZLEM]` / `[YORUM]`) | Somut Tedavi (`Faz 0 → 2`) |
|---|---|---|---|
| **1** | **The Build Trap (İnşa Tuzağı) & `NIHITO` Eksikliği** · *Melissa Perri* + *Pragmatic Institute ("Nothing Important Happens In The Office")* | `[GÖZLEM]` 40+ birim test, 11 bot karakteri, 15 strateji belgesi ama **`N = 0` geliştirici dışı gerçek insan playtesti** ve sıfır canlı huni verisi. Ofis içi masa başı varsayımlarla çıktıyı (kod/özellik) sonuca (insan sevgisi/D7) tercih etme tuzağı. | Yeni hiçbir özellik yazmadan **`N >= 10` yüz yüze `NIHITO` / Mom Test kullanılabilirlik testi** + Web cookie-less huni ölçümü kur (`Faz 0A/1`). |
| **2** | **Trough of Sorrow (Keder Vadisi) & Launch-Day Cliff** · *Paul Graham (YC)* + *Ben Horowitz* | `[GÖZLEM]` iOS `v1.0.1` App Store'a çıktıktan hemen sonra `1` oyda sessizliğe düşmek (`Doc 14`). Lansman günü heyecanının ardından doğal büyüme yoksa yaşanan soğuk çukur. | *"Do Things That Don't Scale"*: Büyük reklam/PR yerine 20–50 gerçek sinefili 1-1 davet et, ilk maçlarını bizzat izle. |
| **3** | **Cold Start Problem & Atomic Network Failure** · *Andrew Chen ("The Cold Start Problem")* | `[GÖZLEM]` Kritik kütleye (*Tipping Point*) ulaşmadan küresel rastgele kuyruk açmak (`~33 maç/gün` Upstash tavanı + `1.000 DAU`'da bile `%77–95` boş kuyruk). *CineQuizz* (`"Serveurs vide"`) örneği. | Canlı küresel kuyruğu beklet; **Atomik Ağ = 2 kişilik mesajlaşma çifti (`?ch=`)** + 15–20 kişilik sinefil topluluk grubu. |
| **4** | **"Come for the Tool, Stay for the Network"** · *Chris Dixon (a16z)* | `[YORUM]` Sosyal oyunlar bile önce tek başına anlamlı değer üreten solo araç olarak kullanıcı çeker, ancak yoğunluk oluştuktan sonra ağa dönüşür (`Instagram`, `Cine2Nerdle`). | Önce **Daily Reel + Temiz Katalog + `ReviewAnswersSheet` Film Keşfi** ile kusursuz solo araç ol; sonra `?ch=` ağına bağla. |
| **5** | **Broken Hook Loop (Kırık Alışkanlık Kancası)** · *Nir Eyal ("Hooked")* | `[GÖZLEM]` 4 halkanın 4'ü de sızdırıyor: *Trigger* (hatırlatıcı yok, UTC 03:00 TR), *Action* (`IosLaunchModal` + Desktop `Botla Oyna` kırık), *Variable Reward* (`HARD` %70 Altın Makara tekdüzeliği + %90.8 boş Rarity), *Investment* (Safari 7g `localStorage` silme + Postgres streak kopukluğu). | 4 halkayı tek tek onar + **LinkedIn Games tarzı izole seri + Streak Freeze** ekle + Native (iOS/Android) kasaya aktar. |
| **6** | **Fogg Behavior Model (`B = MAP`) — Eylem Çizgisinin Altında Kalma** · *BJ Fogg ("Tiny Habits")* | `[YORUM]` Arkadaşın attığı mesajda `"App Store'dan Crosscut indir → oda kodu gir"` adımı düşük Motivasyonda yüksek Yetenek/Zaman ister ve Eylem Çizgisinin altında kalarak %70–90 terk edilir. | **Durumsuz `?ch=` linki:** Arkadaş tarayıcıda hesap açmadan/indirmeden 3 saniyede aynı 9 kareyi oynar (*Ability* tavan yapar). |
| **7** | **SLC Gate İhlali (`Simple, Lovable, Complete`) vs. Feature Creep** · *Jason Cohen* | `[GÖZLEM]` 3 mod vadedilip `CINE_CONCEPT`'in 5 kırılgan tahtada kalması, `REVERSE_CAST`'in mobilde kural gizlemesi + masaüstü `Botla Oyna` hatası ("yarım kalan çok özellik" sendromu). | Önce tek çekirdek döngüyü (`CLASSIC + Daily + ?ch=`) ve açık bugları sıfır hata ile **"Complete & Lovable"** yap. |
| **8** | **Crossing the Chasm & Bowling Alley (İlk Lobut Eksikliği)** · *Geoffrey Moore* + *Peter Thiel ("Zero to One")* | `[YORUM]` `"Film seven herkes"` belirsiz bir kitledir; niş fethedilmeden ana akıma çıkılmaz (*BoxOfficeGame*'in yalnız `r/blankies` ile büyümesi gibi). | **İlk Lobut (Beachhead):** Küresel Google Play `404` boşluğu + `"The Dles"` / Letterboxd / `r/blankies` günlük sinema bulmacacıları. |
| **9** | **Four Fits (Product–Channel–Model Fit) & Linear Funnel Yanılgısı** · *Brian Balfour (Reforge)* | `[YORUM]` `0` reklam / `$4.99` potansiyelli oyun ücretli Meta/Google reklamını (`CAC > LTV`) ödeyemez; doğrusal reklama güvenmek yerine kendi kendini besleyen **PLG Büyüme Döngüsü** zorunludur. | Bileşik döngü = `Daily Bitir → Cult/Nadirlik ?ch= Kartını Paylaş → Arkadaş Tıklar (3 sn) → Karşı ?ch= Atar / Mağazaya Düşer`. |
| **10** | **0/7 Powers Sendromu → Counter-Positioning İnşası** · *Hamilton Helmer ("7 Powers")* | `[YORUM]` Bugün 7 ekonomik hendekten 0'ına sahibiz. *CinemaXOX / Actorle / Cine2Nerdle* reklam ve P2W'ye bağımlı olduğu için **Counter-Positioning** (0 reklam, 0 P2W, 12 sn hile-dirençli düello) taklit edemeyecekleri tek erken güçtür. | Kademeli hendek: (1) **Counter-Positioning**, (2) **Switching Costs** (seri/izleme listesi), (3) **Network Economies** (`?ch=`) + **Process Power** (ampirik `pick %` & `P_greedy`). |
| **11** | **Peak-End Rule & Flow Channel Bozulması** · *Daniel Kahneman* + *Mihaly Csikszentmihalyi* | `[GÖZLEM]` 8.4 tur süren akıllı XOX düellosunun %70 oranında 1.5 sn'lik *"Titanic yaz"* Altın Makara yarışına dönmesi **Tepe-Son (Peak-End)** hafızasını bozar; yeni oyuncuyu 12 sn + 3 mod ruletine sokmak ise **Flow** yerine **Kaygı (Anxiety)** yaratır. | Match #1 `Starter Frame` + ilk dokunuşta başlayan saat (**Flow**); `N>=10` playtestte Altın Makara tepkisini ölçüp gerekirse kriteri daraltma (**Peak-End**). |
| **12** | **Monetization Cannibalization & Mom Test Körlüğü** · *Madhavan Ramanujam* + *Rob Fitzpatrick* + *Rahul Vohra* | `[YORUM]` Ücretsiz sınırsız tahta varken çıplak 365 gün Arşiv satmak kendi kendini yer. Ayrıca eşe dosta *"Beğendin mi?"* diye sormak kibarlık yalanı üretir. | **Fiyat/Değer Tasarımı:** Çıplak Arşiv değil **Kürasyonlu Paketler + Özel 3×3 Tahta Oluşturucu**; **Mom Test + Superhuman ≥ %40 "Çok hayal kırıklığına uğrarım"** skoru gelmeden IAP kodu yazılmaz. |

---

## 2. Derinleştirilmiş Rakip İstihbaratı: Web Sinema Ekosistemi & Büyüme Mekanikleri (`Docs 11 & 14`'ün Ötesi)

Önceki belgelerdeki 15 mobil uygulamayı tekrarlamak yerine, şimdiye dek eksik kalan **Web sinema oyunları, terk otopsileri, büyük platformların retansiyon mühendisliği ve sıfır-CAC dağıtım dizinleri** araştırılmıştır:

### 2.1 `Cine2Nerdle Battle` Oyuncu Terk Otopsisi (`r/CINE2nerdle` · `[GÖZLEM / B]`)
- **4 Gerçek Şikâyet:**
  1. **25 Sn Sürede İkinci Cihaz Hilesi:** Oyuncuların rakiplerinin tam süreyi bekleyip yan telefondan IMDb/Letterboxd açarak imkânsız bağlantılar bulmasından bıkıp bırakması.
  2. **Mobil Performans & Arama Çubuğu Hatası:** Yeni arayüz güncellemelerinde mobilde arama alanının açılmaması, birkaç maçtan sonra kasma ve donma.
  3. **Acemi Ezilme Duvarı & Meta Tıkanması:** Kıdemlilerin aynı ezber kaçış filmleriyle yeni gelenleri 15 saniyede boğması.
  4. **Agresif Reklam Geçişi:** Reklam eklendikçe çekirdek kitlenin ad-blocker'a ve siteyi ana ekrana kısayol atmaya kaçması.
- **Crosscut Stratejik Karşılığı (`[YORUM]`):** Crosscut'ın **12 saniyelik saati**, yalnız heyecan mekaniği değil doğrudan **yapısal bir anti-cheat kalkanıdır** — 12 saniyede başka sekmeden iki kesişim kriterini arayıp geri dönüp yazmak pratikte imkânsızdır. Üstelik 3×3 XOX geometrisi ansiklopedi ezberi yerine pozisyon/blok bilgisiyle yeni oyuncuya şans verir.

### 2.2 `Vulture Cinematrix` × `MovieGrid` (`moviegrid.io`) & `MoviePyramid` (`[GÖZLEM / B]`)
- **Nasıl Kazanıyorlar?** *Cinematrix* (*The Movie Grid* altyapısıyla) abonelik duvarına kapatılmak yerine NYMag/Vulture için üst-huni motoru yapıldı:
  1. **Marka Sponsorlukları:** Criterion Collection, Hulu, Focus Features, Shudder.
  2. **Editoryal Tartışma Motoru (Mailbag):** *"Neden bu film bugün kabul edilmedi?"* tartışma sütunu (kullanıcı şikâyetini sadakate çeviriyor).
  3. **Konuk Üretici/Yönetmen Videoları & Fiziksel Ürün:** Edgar Wright gibi yönetmenlerle ızgara çözme videoları + *"Zero Oscar Nominations"* şapkaları.
- **Zayıf Yönü:** *MovieGrid* tarafında indie/yabancı film eksikleri, sıkı noktalama hassasiyeti, mobilde dar dokunma alanları ve **0 canlı/asenkron 1v1 düello** bulunması.

### 2.3 `Framed.wtf`, `BoxOfficeGame`, `Plotwords`, `Flickle`, `FilmIQ` & 2025–2026 "Choice Paralysis" Trendi (`[GÖZLEM / B]`)
- **Ölçek Kanıtı:** *Framed.wtf* aylık **~3.0M–3.9M ziyaret**, `%54` masaüstü / `%45.5` mobil ve **5+ dakika** oturum ortalamasıyla hafif display reklam + Shopify mağazası döndürüyor.
- **Köprübaşı Dersi (`boxofficega.me`):** Tek bir podcast subreddit'inden (**r/blankies** — *Blank Check*) sıfır reklamla doğup Ko-fi bağışlarıyla arşiv ekonomisi kurdu.
- **2025–2026 Davranışsal İçgörüsü (*Streaming Choice Paralysis*):** Platformlardaki on binlerce içerik arasındaki karar yorgunluğu, kullanıcıları *"bana izleyecek iyi film hatırlatacak"* 3 dakikalık günlük sinema bulmacalarına itiyor (*Filmed Up* ve *Callback* 5★ yorumlarıyla birebir örtüşür). → Crosscut'ta `ReviewAnswersSheet`'in 3 kademeli keşif + izleme listesi sunması sadece "ek özellik" değil **ana tutunma direğidir**.

### 2.4 `Filmed Up` Derin Büyüme Analizi (`3,686` US, `+207/10g`, `0` Reklam · `[GÖZLEM / B]`)
- **Nasıl Büyüdü?**
  1. **FilmTok (TikTok / Instagram Reels) Formatı:** Nadir kart paketlerini açma (*"Collection Flex"*), haftalık düşüşler ve Versus Mode kısa ekran kayıtları FilmTok topluluklarında organik yayıldı.
  2. **Net Güven Duruşu:** Kendini açıkça *"No-NFT / No-Blockchain / Her kart ödeme duvarsız kazanılır"* diye konumlayıp sıfır reklamla 4.5–4.7★ korudu.
  3. **Çift Mağaza Bütünlüğü:** Hem iOS hem Android yayında (`TR 25 oy, 4.36★` dahil).
- *(Hâlâ stüdyo posterlerini ticari loot box içinde satma telif açığı taşıyor; Crosscut 0-poster CC0 avantajını korur.)*

### 2.5 `LinkedIn Games` (`3.5M+ DAU`) & `NYT Games` Retansiyon Mühendisliği (`[GÖZLEM / B]`)
- **LinkedIn'in 3 Ölçülebilir Hamlesi:**
  1. **İzole Mod Bazlı Seriler:** Bir oyunda (ör. *Queens*) seriyi kaybetmek diğerindeki (*Tango*) serini bozmaz — başarısızlığın tüm alışkanlık motivasyonunu zedelemesini önler.
  2. **Streak Freeze (Seri Kalkanı):** Yoğun bir günde serinin sıfırlanma öfkesini keser.
  3. **1. Derece Sosyal Kıyas ("Smart Break"):** Küresel devasa sıralama yerine tanıdığın kişilerin bugünkü süresini/puanını gösterir.
- **Crosscut Uygulaması:** Günlük Kadraj serisi ile Haftalık/Konsept serilerini birbirinden ayır; haftada 1 ücretsiz **"Makara Koruması"** hakkı ver; `?ch=` paylaşımının ucunda küresel tablo yerine yalnız seni davet eden arkadaşının skorunu göster!

### 2.6 Bağımsız Solo Bulmacalar (`Bandle`, `Pokedoku`, `Contexto`) & `"The Dles"` Sıfır-CAC Dizin Çarkı (`[GÖZLEM / A/B]`)
- *"Dağıtım, prodüksiyon değerini yener."* Bağımsız geliştiriciler hyper-niche fandom + sıfır kurulum web + **Günlük Bulmaca Dizinleri** üzerinden sıfır reklam bütçesiyle düzenli taban trafiği aldı.
- **Faz 0B sonrası (`crosscutgame.com` canlıyken) başvurulacak gerçek ücretsiz dizinler:**
  - `dles.aukspot.com` (800+ günlük oyun ana merkezi)
  - `dles.io/submit`
  - `wordleverse.net/submit`
  - `alldle.net` · `dlelist.com` · `dailygames.xyz`
  - Topluluk kanalları: `r/dailygames`, `r/movies`, `r/blankies`, `r/criterion`, küresel Letterboxd toplulukları, `"The Dles"` Twitch/YouTube yayıncıları.
  - **Zorunlu Ön Şart (`directory-submissions` kuralı):** Her dizine aynı kopya metni basmak yerine kategoriye özel açıklama varyantı yaz; landing sayfasında tek `<h1>`, `SoftwareApplication` + `FAQPage` JSON-LD şeması, 60 sn gerçek oynanış videosu ve `/alternatives/cinematrix`, `/alternatives/moviegrid` gibi **3–5 rakip karşılaştırma sayfası** hazır olmadan dizinlere girme.

---

## 3. Altı Kanonik Pazarlama Çerçevesinin Crosscut'a Birebir Uygulanması

### 3.1 April Dunford (`Obviously Awesome`) Konumlandırma Kanvası
| Bileşen | Crosscut Kesin Tanımı |
|---|---|
| **Rekabetçi Alternatifler** | *Cinematrix / MovieGrid* (reklamlı, 0 PvP, yalnız web) · *Cine2Nerdle* (25 sn hile açık, mobilde ağır, dik öğrenme eğrisi) · *CinemaXOX* (`$3.99/ay` P2W joker + AdMob, yalnız iOS) · *Filmed Up* (koleksiyon kartları, taktik XOX değil). |
| **Benzersiz Özellikler** | **12 sn hile-dirençli düello saati** + **kare yakmayan (Option A) 3×3 XOX stratejisi** + **`0` reklam / `0` kalp / `0` P2W** + **`7.6 MB`** hız + **`iOS ↔ Android ↔ Web` durumsuz `?ch=` linki** + **0 telifli Criterion/35mm zanaat**. |
| **Sağladığı Değer** | Hem 3 dakikada günlük ritüel & yeni film keşfi sunar hem de arkadaşına uygulama indirtmeden gerçek sinema + taktik üstünlüğü kanıtlama heyecanı verir. |
| **En İyi Müşteri (HXC)** | Letterboxd/X/WhatsApp kullanan, haftada 2+ film izleyen, *Filmed Up/Wordle/Cinematrix* seven ama reklam ve P2W duvarından nefret eden 18–38 yaş sinefiller. |
| **Pazar Kategorisi** | **Rekabetçi 12 Saniyelik Sinema Strateji Düellosu** *(Quiz değil, düello: dokuz kare, on iki saniye)*. |

### 3.2 Blue Ocean Strategy — ERRC Izgarası
| **YOK ET (Eliminate)** | **AZALT (Reduce)** |
|---|---|
| • Tüm reklamlar, enerji kalpleri (`♥ 5`) ve P2W jokerler<br>• Telifli stüdyo posterleri / ünlü fotoğrafları<br>• Açılışta her platformu kilitleyen `IosLaunchModal`<br>• Boş küresel canlı kuyruk & `35mm Hayalet Makara` | • İlk hamleye çıkış süresi (`12+ sn → <4 sn`)<br>• Match #1 kural yükü (yalnız Classic + `CAYLAK`)<br>• Arkadaş daveti kurulum sürtünmesi (0 indirme)<br>• Sunucu maliyeti (`~500` Redis cmd → `$0` `?ch=`) |
| **YÜKSELT (Raise)** | **YARAT (Create)** |
| • Katalog doğruluğu (`0` vizyonsuz 2026 / `P_greedy >= %95`)<br>• `ReviewAnswersSheet` film keşif ve izleme listesi değeri<br>• 12 sn saatin hile önleyici düello gerilimi<br>• Mobilde Ters Kadraj skor & kural görünürlüğü | • `iPhone ↔ Android` tarayıcıda çalışan `?ch=` 3×3 düello linki<br>• 35mm Criterion paylaşım bileti (Cult + en nadir hamle)<br>• İleride kulüpler/yayıncılar için host-öder Özel 3×3 Tahta Oluşturucu |

### 3.3 Traction (`Bullseye Framework` — 19 Kanaldan 3 İç Halka Seçimi)
- **İç Halka (Yalnız Bu 3 Kanala Odaklan):**
  1. **Mevcut Platformlar & Dizinler:** Google Play `404` boşluğu + `v1.0.2` TR/EN App Store ASO + `"The Dles"` / `Wordleverse` / `Alldle` dizinleri.
  2. **Engineering-as-Marketing (`PLG` & `SEO`):** Durumsuz `?ch=` oynanabilir linkler + `/alternatives/[rakip]` SEO sayfaları + ileride Özel 3×3 Tahta Oluşturucu.
  3. **Topluluk & Mikro-Üreticiler (`community-marketing`):** `20–50` kurucu üyeyi elle kazan → küresel sinefil toplulukları (`r/blankies`, `r/dailygames`, `r/movies`, Letterboxd/X mikro-üreticileri).
- **Dış Halka (Şimdi Kesin Yasak):** Meta/TikTok/Google ücretli reklamlar, PR ajansı, konferans, erken affiliate.

### 3.4 ORB Çerçevesi (`Owned / Rented / Borrowed` · `launch` skill)
- **Rented** (*App Store, Google Play, X, Reddit, FilmTok, The Dles*) ve **Borrowed** (*Sinefil Discord/Reddit toplulukları, sinema podcast/newsletter konuklukları, Twitch mikro-yayıncıları*) üzerindeki her dikkat mutlaka **Owned** varlıklara (`crosscutgame.com`, e-posta / yeni günlük duyuru listesi, iOS/Android `18:00` yerel bildirim izni ve çekirdek kurucu Discord/topluluk halkası) akıtılır.

### 3.5 `The Mom Test` + `Superhuman PMF Engine` (Playtest & Anket Reçetesi)
- **`N >= 10` İlk Playtestte YASAK Sorular:** *"Sence oyun güzel olmuş mu?"*, *"Arkadaşına gönderir misin?"*, *"4.99 dolar verir misin?"* (İltifat verisi çöptür).
- **ZORUNLU Davranış Soruları:**
  1. *"Telefonunu açıp günde 3–5 dakika oynadığın hangi oyunlar var; en son ne zaman açtın?"*
  2. *(Ekrana bakarken müdahale etmeden izle)* *"Tam burada duraksadığında ne olacağını bekledin?"*
  3. *"Son 7 günde bir arkadaşına WhatsApp'tan oyun/test linki attın mı? Hangisiydi?"*
  4. *"Maç bitince şimdi tam olarak ne yapardın? (Kapatır mıydın, yoksa...)"*
- **Superhuman PMF Motoru (`n >= 40` aktif D7+ kullanıcıda):** *"Crosscut artık olmasa nasıl hissederdin?"* sorusunda **≥ %40 "Çok hayal kırıklığına uğrarım"** eşiği aranır; yol haritası tam olarak **%50 HXC'nin sevdiği derinliği güçlendirmeye + %50 "biraz hayal kırıklığına uğrarım" diyenlerin tek blokajını kaldırmaya** ayrılır.

### 3.6 Kurumsal Strateji Çerçeveleri: Sequoia Arc (`PMF Archetypes & 4 Questions`) + Cooper `Stage-Gate` Yönetişimi
- **Sequoia Arc PMF Arketipi (`Hard Fact` / *Consumer Habit*):** Crosscut acil bir B2B sorununu çözen *"Hair on Fire"* ürünü değildir; kimlik, kültürel zevk ve karar yorgunluğu (*Choice Paralysis*) üzerine oturan bir **Tüketici Alışkanlığı ve Sosyal Rekabet** ürünüdür. Bu arketipte değer önerisi uzun anlatımla değil **3 saniyelik sürtünmesiz deneyimle** kanıtlanır.
- **Sequoia'nın 4 Stratejik Sorusu:**
  1. **Unique Advantage (Benzersiz Avantaj):** `12 sn` anti-cheat saati + `7.6 MB` telifsiz CC0 mimari + `0` reklam / `0` P2W disiplini.
  2. **Opportunity (Pazar Fırsatı):** Doğrudan sinema trivia rakiplerinin çoğunda (`CinemaXOX`, `Six Degrees`, `Actorle`, `Callback`, `MovieFan`) Android/Web eksikliği + küresel `"The Dles"` günlük sinema oyuncuları.
  3. **Wedge (Giriş Kaması):** Uygulama indirtmeden tarayıcıda 3 saniyede açılan durumsuz **`?ch=` 3×3 arkadaş meydan okuması** ve **Günlük Kadraj**.
  4. **Velocity (Öğrenme & Uygulama Hızı):** `Robert G. Cooper Stage-Gate (Gate 0 → Gate 3)` disipliniyle çalışan tek odak: her faz yalnız ölçülen örneklem (`N >= 10`, `n >= 200–385`) Go/No-Go eşiklerini geçtiğinde bir sonraki faza açılır.

---

## 4. Sürekli Araştırma & Canlı Takip Defteri *(Yeni Dosya Açmadan Burası Güncellenir)*

### A. Aylık Rakip Nabız Tablosu *(Tam Rekabet İstihbaratı [CI] Profilleri: [referans/REKABET_ISTIHBARATI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/referans/REKABET_ISTIHBARATI.md) · Sonraki Kontrol: 6 Ocak 2027)*
| Rakip | Son Bilinen Taban (`6 Ara 2026`) | Play Store & Web Durumu | Tehdit / Fırsat Sinyali |
|---|---|---|---|
| **Filmed Up** (`6743640328`) | `3,686` US (`+207/10g`), `25` TR, `0` reklam | **Play CANLI (`10K+`, `ads=False`)** · Web ❌ | Reklamsız + Play Store lideri; ancak loot box poster riski var. |
| **CinemaXOX** (`6828127619`) | `3` TR / `0` US, `13 Kasımdan` beri `0` gnc., `$3.99/ay` | **Play `404`** · Web `cinemaxox.com` (`3.3 KB` boş) | Android'e çıkamadan Play boşluğunu & `?ch=`'yi almak kritik. |
| **Gridiron Trivia** (`6744003555`) | `999` US (`+51/10g`), günlük 5 maç duvarı | **Play CANLI (`5K+`, `ads=True`)** · Web ❌ | Arkadaş maçı ödeme duvarı nefreti; inline arama UX'i kıstas. |
| **Six Degrees** (`6759078082`) | `8` US (`5.0★`), `1 Ara` `Scene Stealer` (Reverse rakibi!) | **Play `404`** · Web landing (`tmdb=True`) | 35mm Art-Deco UX & `Easy→Med→Hard` kademesi; 0 PvP, 0 TR. |
| **AMC Movie Trivia** (`6786743524`) | `81` US (`4.86★`), `2 Ara` gnc., `198.6 MB` | **Play `404`** · Web ❌ | Büyük marka hızı ama *"3x uzun reklam"* şikâyeti başlamış. |
| **MovieFan** (`1477372328`) | `3,178` US / `32` TR, `175.8 MB` | **Play `404`** · Web ❌ | $8 abonelikte bile reklam öfkesi (`1★`); reklamsız farkımız net. |
| **FavRadar & Blur Film** | `5` TR / `10` TR + `2` US (`Blur Film` Co-Op 6-kod) | **İkisi de Play `404`** · `favradar` (`tmdb=True`) | TR rakipleri Android'de yok; *Blur Film* `+ Watchlist` fikri iyi. |
| **Callback & Unfocus** | `4` US (`0` track) / `2` US (`Party 2–10`) | *Callback* `404` · *Unfocus* **Play (`100+`, `ads=False`)** | İkisi de `tmdb=True`; *Callback* `"Admit Two"` çift seri kalkanı altın değerinde. |
| **MovieGrid / Cinematrix** | Web 3×3 grid, 0 PvP | Play ❌ · **Web Lider** | `/alternatives/cinematrix` & `/alternatives/moviegrid` hedefi. |
| **Cine2Nerdle Battle** | Web PvP + yayıncı meta | Play ❌ · **Web Lider** | **12 sn saatimizi *"25 sn hile karşıtı + mobil hız"* olarak konumla.** |

### B. Dizin & Topluluk Başvuru Takip Listesi *(Faz 0B Stage-Gate Sonrası Aktifleşir)*
| Kanal / Dizin | Tür | Ön Koşul | Durum (`6 Ara 2026`) |
|---|---|---|---|
| `dles.aukspot.com` · `dles.io/submit` | `"The Dles"` Dizinleri | `crosscutgame.com` + `audit_catalog=0` + Desktop bot fix | `BEKLEMEDE (Faz 0B)` |
| `wordleverse.net/submit` · `alldle.net` · `dlelist.com` | Günlük Oyun Dizinleri | Yukarıdaki + tek H1, JSON-LD, 60s video, alt. sayfaları | `BEKLEMEDE (Faz 0B)` |
| `r/movies`, `r/dailygames`, `r/blankies`, Letterboxd | Organik Topluluk | İlk 3 maç bug'sız + `?ch=` linki hazır | `BEKLEMEDE (Faz 1/2)` |
| 3–5 Küresel Sinema Topluluğu + 5 Mikro-Üretici | Kurucu Atomik Ağ (`20–50` üye) | Özel `?ch=` temalı tahta paketi | `BEKLEMEDE (Faz 2)` |
| Google Play Store Kapalı Test (`12 testçi × 14 gün`) | Android Dağıtımı | Faz 1 klavye/WebView QA | `BEKLEMEDE (Gün 14–21)` |

### C. Playtest, PMF & Sahip Karar Kapısı Günlüğü
- **Mom Test / Gerçek İnsan Playtest Sayısı (`NIHITO`):** `N = 0` *(Hedef: Faz 1'de `N >= 10` yazılı gözlem kaydı buraya eklenir).*
- **Superhuman PMF Anketi (`>= %40` eşiği):** `ÖLÇÜLMEDİ` *(Hedef: Faz 2'de `n >= 40` D7+ kullanıcıda çalıştırılır).*
- **İçerik Kapsamı (`STATUS.md:102` — Kapalı Sahip Kararı):** **Yalnız küresel içerik — yerli sinema katmanı eklenmeyecektir.**
- **Kod Yazmadan Önce Efe Onayı Bekleyen 3 Karar (`Doc 15 §8`):**
  1. `AGENTS.md` Kural #8'in `>3K–5K DAU` + Cloudflare DO eşiğine kadar geçici **"Sıralı 2-Motorlu Hibrit"** olarak güncellenmesi.
  2. `HARD × HARD` %70 Altın Makara çöküşüne şimdi mi müdahale edileceği yoksa `N >= 10` insan playtestinden sonra mı karar verileceği.
  3. Özel alan adı (`crosscutgame.com`) ve `/privacy` güncellenerek cookie-less Web huni ölçümünün açılması.

---

## 5. KRİTİK YOL İYİLEŞTİRME, RİSK YÖNETİMİ VE GTM HAZIRLIK KİTİ *(Critical Path Remediation, Pre-Mortem Risk Register & GTM Launch Enablement)*

### 5.1 Kurumsal Öz-Denetim: `Analiz Felci (Analysis Paralysis)` ve Kapsam Dondurma Kararı (`Scope Freeze`)
- **`[GÖZLEM]` Bugünkü En Büyük İç Riskimiz (`6 Ara 2026`):** Elimizde `18` strateji belgesi, `16` rakip profil klasörü, `37` ekran görüntüsü ve `3` denetlenmiş skill var; buna karşın **canlı `crosscutgame.vercel.app` hâlâ kırık Masaüstü `Botla Oyna`, açılış `IosLaunchModal` duvarı, 8 sn ping, sonsuz `POST_MATCH` poll ve Daily `F5=0/9` yanması yüzünden ziyaretçi kaybediyor.**
- **Resmi Yönetişim Kuralı (`Scope Freeze`):** Yeni araştırma/belge üretimi **DONDURULMUŞTUR**. Sıradaki tek odak, 3 sahip kararının netleşmesiyle birlikte aşağıdaki **72 Saatlik Kritik Yol Stabilizasyon ve P0/P1 İyileştirme Planı**na ve **`N >= 10` Nitel Kullanılabilirlik Testine (`NIHITO`)** girmektir.

### 5.2 72 Saatlik Kritik Yol Stabilizasyonu ve P0/P1 Teknik Borç Giderme Planı (`Critical Path Remediation · ~26 Mühendislik Saati`)
| Saat Penceresi | Öncelik | Tek Hedefli İyileştirme (`Faz 0A + 0B`) | Ölçülebilir Kabul Kriteri (Definition of Done) |
|---|---|---|---|
| **Saat 0–2** | **`P0`** | `IosLaunchModal` Desktop/Android sökümü + Masaüstü **`Botla Oyna`** fixi (`HomeScreen.tsx` ↔ `DesktopHome.tsx`). | PC & Android açılışta kilitlenmez; Masaüstü Bot direkt başlar. |
| **Saat 2–5** | **`P0`** | `DesktopHome` 8s ping & `OnlineGame` sınırsız `POST_MATCH` poll'unu durdur + `ONLINE_DAILY_MATCH_CAP <= 40` kilidi + anonim `op=me` çerez kapısı + statik SPA için **Graceful Degradation** (`503` anında `?ch=`/Daily/Bot çalışmaya devam eder). | Boş tablerde `0` arka plan Redis/Vercel çağrısı. |
| **Saat 5–10** | **`P0`** | Daily `F5 = 0/9` yanma koruması + `ReviewAnswersSheet` kaçırılan kare/tekrar açılış + **`+ İzleme Listeme Ekle`** + `ProfileModal` Postgres/yerel birleştirme + `OnlineGame` `consecutiveMisses`. | Profil rütbe & sicil tutarlı; kaçırılan kareler her zaman incelenir. |
| **Saat 10–13** | **`P0`** | `/privacy` Bölüm 3 & 6 güncellemesi + CSP-temiz Web huni sayacı (Umami Cloud free 100k / cookie-less aggregate) + `catalog:miss:{norm}` + `crosscutgame.com` alan adı yönlendirmesi. | İlk kez ölçümsüz yürütme biter; yasal & temiz Web hunisi ölçülür. |
| **Saat 13–18** | **`P1`** | Durumsuz oynanabilir **`?ch=`** meydan okuma URL'si + 35mm PNG karta Cult Score & paylaşım metnine streak eklenmesi. | `iPhone ↔ Android` `0` sunucu maliyetli anında düello hazır. |
| **Saat 18–26** | **`P1`** | `177` dizi, `36` 2026, `10` Oscar/yıl, `6` boş cast, `P1545` billing sırası, 3-kovalı `isAnchorMovie`, Ters %26 Star Wars yasağı + `P_greedy >= %95` + `sim-helpers.ts` Option A uyumu (küresel katalog, `STATUS.md:102`). | `audit_catalog = 0`, `npm test` gerçek Option A ile %100 yeşil. |

### 5.3 Pre-Mortem Risk Kaydı ve Acil Durum (Contingency) Tetikleyicileri *(Gary Klein Pre-Mortem & Kill-Switch Register)*
1. **Risk Senaryosu 1 (Dağıtım ve Keşif Darboğazı — `Callback` Emsali):**
   - *Tetikleyici (Trigger):* Gün 45'te Web `?ch=` paylaşım oranı `< %5` ve günlük yeni kurulum `< 3` seviyesinde kalırsa.
   - *Acil Durum Planı (Contingency):* **Tüm yeni özellik/mod ekleme durdurulur.** Paylaşım kartı + maç sonu değer önerisi baştan tasarlanır; hedef Letterboxd / Discord sinema toplulukları + `"The Dles"` dizinleri + `/alternatives/cinematrix` SEO sayfalarına tam odaklanılır.
2. **Risk Senaryosu 2 (Altyapı Kota Aşımı ve Trafik Zirvesi — Graceful Degradation):**
   - *Tetikleyici:* Viral trafik anında `/api/online` endpoint'i `429` veya `503` döndürürse.
   - *Acil Durum Planı:* Statik SPA (`?ch=`, Daily, Offline Bot) %100 tarayıcı içinde yaşar. Kullanıcıya hata ekranı yerine *"Canlı salon şu an dolu — aynı tahtayı tek tık `?ch=` meydan okuma linkiyle arkadaşına hemen gönder"* yönlendirme valfi açılır (`0` ziyaretçi kaybı!).
3. **Risk Senaryosu 3 (Rekabetçi Tepki ve Pazar Kayması):**
   - *Tetikleyici & Stratejik Yanıt:*
     - *CinemaXOX* Play Store'a çıkar veya P2W'yi yumuşatırsa → `?ch=` sıfır-kurulum Web köprüsü, `7.6 MB` hız, `0` bulanık fotoğraf ve `12 sn` anti-cheat derinliğiyle konum farkını keskinleştir.
     - *Six Degrees* (`Scene Stealer`) TR veya PvP eklerse → `TMDB`/portre riski ve `71 MB` boyutuna karşı `7.6 MB` + XOX bloklama geometrisiyle ayrış.
     - *Filmed Up* 3×3 Grid eklerse → Şans (`RNG` `0/400`) yerine saf bilgi düellosu + `0` telif kalkanıyla ayrış.

### 5.4 Mağaza İtibar Yönetimi (`App Store Rating Lifecycle`) ve 90 Günlük Operasyonel Gider (`OpEx`) Bütçesi (`~$37`)
- **Etik Mağaza İtibar Motoru (`Rating Recovery`):** `1` oy tuzağından çıkmak için iOS'ta `SKStoreReviewController`, Android'de Play In-App Review **yalnız zirve tatmin anında** (3. maç zaferi VEYA 3 günlük kesintisiz Daily serisi tamamlandığında) tetiklenir; soğuk açılışta, hatada veya yenilgide **asla** sorulmaz.
- **90 Günlük Operasyonel Gider (`OpEx`) ve Altyapı Ölçekleme Bütçesi:** Apple Developer `$99` (ödendi), Google Play `$25` (tek sefer), özel alan adı `crosscutgame.com` `~$10–12/yıl`, Vercel Hobby `$0`, Upstash Free `$0` (`<= 40/gün`), Neon Free `$0` (çerez kapılı), Umami Cloud Free `$0` (`100k/ay`) → **Toplam yeni nakit ihtiyacı `~$35–37`.** Canlı oda ölçekleme sınırı aşıldığında Vercel Pro + Upstash Pay-as-you-go (`$40–$200/ay`) yerine **Cloudflare Workers + Durable Objects (`$5/ay`)** tercih edilir (`5–10×` daha ucuz).

### 5.5 Pazara Çıkış (`GTM`) İletişim ve Uygulama Kiti *(GTM Launch Enablement & Merchandising Brief)*
- **A. App Store Görsel Mağazacılık Özeti (*App Store Merchandising Brief* · `v1.0.2` 5-Ekran TR & EN · Apple `2.3.3` %100 Gerçek UI):**
  1. *Değer Önerisi (`Classic 3×3`):* **TR:** `"İki ipucu. Tek film. 12 saniye."` / **EN:** `"Two clues. One film. 12 seconds."` *(Gerçek canlı 3×3 tahta).*
  2. *Adil Oyun & Anti-Cheat:* **TR:** `"12 sn'de hile yok. Sadece sinema."` / **EN:** `"Too fast to look up. Pure cinema."` *(Gerçek `MovieSearchModal` + `00:08` saat; sahte buton yok!).*
  3. *Günlük Rutin & Keşif:* **TR:** `"Her gün tek ortak kadraj. Yeni filmler."` / **EN:** `"One daily grid. Discover what to watch."` *(Gerçek Daily + `ReviewAnswersSheet`).*
  4. *Ters Kadraj (`Reverse Frame`):* **TR:** `"İki film, ortak oyuncuyu bul."` / **EN:** `"Two films. Name the shared star."` *(Canlı mobil skor göstergeli ekran).*
  5. *Sıfır Sürtünme & Çapraz Paylaşım:* **TR:** `"0 reklam. 0 kalp. 7.6 MB. Çevrimdışı."` / **EN:** `"Zero ads. Zero paywalls. 7.6 MB offline."` *(Çevrimdışı mod + `?ch=` paylaşım kartı).*
- **B. Nitel Kullanılabilirlik ve Keşif Test Protokolü (*Qualitative Usability Testing Protocol · `N = 10` NIHITO / Mom Test*):** Her testçi için şu 6 somut davranış satırı kaydedilir: (1) `0–10 sn` ilk tepki, (2) `Tur 1` 12 sn yazım/seçim yetişti mi, (3) ilk yanlışta tepki/anlama, (4) `Ters Kadraj`'da 3'lü hat olmadığını anladı mı, (5) `Altın Makara` eğlenceli mi sinir bozucu mu geldi, (6) maç bitince kendi isteğiyle tekrar oynama veya `?ch=` atma dürtüsü doğdu mu?
- **C. Dizin Başvuru Özeti ve Kısa Video Kreatif Çerçevesi (*Directory Pitch & Short-Form Creative Brief*):**
  - *Dizin Özeti (EN):* `"Crosscut: Cinema Duel — A fast, zero-ad, zero-login 3x3 movie strategy grid you can play solo daily or challenge any friend in 3 seconds via link. Two intersecting clues, one film, 12-second anti-cheat clock."`
  - *3 Adet 15 Sn Kısa Video Kreatifi (FilmTok / Reels / X):*
    1. `"Sinema trivia oyunlarında 25 saniyede yan telefondan bakanlardan bıktın mı? Crosscut'ta 12 saniyen var."`
    2. `"Reklam yok, enerji kalbi yok, ücretli joker yok. 7.6 MB — uçakta bile tek başına, WhatsApp linkiyle Android–iPhone arkadaşına karşı oynanıyor."`
    3. `"Aynı 9 sinema karesini arkadaşına tek linkle gönder: bakalım o bu kesişime senin kadar nadir film bulabilecek mi?"`
