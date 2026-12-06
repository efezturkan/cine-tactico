# Rekabet İstihbaratı (CI) Raporu — Pazar Kıyaslaması, SWOT ve Pozisyonlama Matrisi

**Tarih:** 6 Aralık 2026  
**Kapsam:** App Store, Google Play ve Web sinema/trivia pazarındaki **10 ana rakip kümesi** (toplam 15+ canlı ürün).  
**Kanıt Arşivi:** `29` mobil ekran görüntüsü ([cinemaxox-v1.0/](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/) `7` görsel + [market-2026-12/](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/) `22` görsel) + `4` web ekran görüntüsü ([evidence/](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/)).  
**Epistemik Kural:** Her iddia **`[GÖZLEM]`** (Apple iTunes Lookup/Search API, Apple RSS yorumları, Google Play canlı sorgusu, canlı HTTP/HTML/TMDB parmak izi, piksel görsel inceleme), **`[YORUM]`** veya **`[HİPOTEZ]`** olarak ayrılmıştır. Ölçülemeyen ciro/DAU için **`BİLGİ YOK / ÖLÇÜLMEDİ`** yazılır.

---

## 0. Rekabet İstihbaratı (CI) Metodolojisi ve 10 Kümelik Kıyaslama Matrisi

### Ölçüm Metodolojisi ve Doğrulanan Düzeltme Notu (`[GÖZLEM]`)
- **Kullanılan Parametreler (`1–10` puanlama):** (1) **ASO / Vitrin Gücü**, (2) **UI/UX & Oyun Döngüsü**, (3) **Veri Tazeliği & Adalet**, (4) **İş Modeli Etiği** *(yüksek puan = reklamsız/P2W'siz adil yapı)*, (5) **Çapraz Platform & Virallik**, (6) **IP / Telif / Gizlilik Güvenliği**, (7) **Soğuk Başlangıç Dayanıklılığı**, (8) **Crosscut'a Tehdit Düzeyi** (`KRİTİK / YÜKSEK / ORTA / DÜŞÜK`).
- **Google Play Doğrulaması (Canlı `bundleId` Kontrolü):** Önceki listelerde `404` sanılan iki rakip canlı `bundleId` taramasında **Google Play'de yayında doğrulandı**: **`Gridiron Trivia`** (`com.cliqinvite.mockmadness`, `5K+` indirme, `ads=True`, `iap=True`) ve **`Unfocus`** (`com.unfocus.app`, `100+` indirme, `ads=False`, `iap=False`). Buna karşılık **`CinemaXOX` (`com.cinemaxox.app`), `Six Degrees`, `FavRadar`, `Blur Film`, `Callback`, `Actorle`, `Sportrix`, `AMC Movie Trivia` ve `MovieFan`** Google Play'de gerçekten **`HTTP 404`** durumundadır.

### Karşılaştırmalı 10 Kümelik Rekabetçi Kıyaslama & Parametre Tablosu (`[GÖZLEM]` + `[YORUM]`)

| Profil # | Ürün / Küme | Ana Pazar & Oy | Android (`Play`) | Web | ASO | UX | Veri | Etik | Çapraz/Viral | IP/Gizlilik | Soğuk Kuyruk | Tehdit |
|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| **#01** | **CinemaXOX** (`id6828127619`) | `3` TR / `0` US | `404` | ❌ (`3.3 KB`) | 8 | 7 | 7 | 3 | 2 | 4 | 3 | **ORTA-YÜKSEK** *(TR direkt)* |
| **#02** | **Filmed Up** (`id6743640328`) | `3,686` US / `25` TR | **Canlı (`10K+`)** | ❌ | 9 | 9 | 8 | 8 | 7 | 3 | 9 | **YÜKSEK** *(Kategoride lider)* |
| **#03** | **Gridiron Trivia** (`id6744003555`) | `999` US (NFL) | **Canlı (`5K+`)** | ❌ | 8 | 9 | 9 | 4 | 5 | 7 | 7 | **ORTA** *(UX kıstası)* |
| **#04** | **Six Degrees** (`id6759078082`) | `8` US (2026 yeni) | `404` | ⚠️ (Landing) | 8 | 9 | 7 | 7 | 4 | 3 | 8 | **ORTA-YÜKSEK** *(Zanaat/TR hariç)* |
| **#05** | **AMC Trivia & MovieFan** | `81` US / `3,178` US | `404` | ❌ | 7 | 5 | 7 | 2 | 2 | 6 | 8 | **DÜŞÜK** *(Yüksek reklam yorgunluğu)* |
| **#06** | **FavRadar & Blur Film** | `5` TR / `10` TR | `404` | ⚠️ / ❌ | 6 | 7 | 6 | 5 | 4 | 3 | 4 | **ORTA** *(TR yerel eşler)* |
| **#07** | **Callback & Unfocus** | `4` US / `2` US | `404` / **Canlı (`100+`)** | ⚠️ | 6 | 8 | 7 | 9 | 4 | 3 | 8 | **DÜŞÜK-ORTA** *(Dağıtım dersi)* |
| **#08** | **Actorle** (`id1620858489`) | `122` US / `2` TR | `404` | ✅ (`11` oyun) | 6 | 6 | 4 | 4 | 6 | 7 | 8 | **ORTA** *(Web güçlü, App zayıf)* |
| **#09** | **Sportrix / Careo / CineQuizz** | `2,282` / `4` / `17` FR | `404` / `100+` / `1K+` | ❌ | 4 | 5 | 1 | 4 | 2 | 4 | 1 | **DÜŞÜK** *(Yapısal başarısızlık vakaları)* |
| **#10** | **Web Devleri** *(Cine2Nerdle / Cinematrix / Framed)* | Milyonlarca Web | ❌ | ✅ | — | 8 | 8 | 6 | 9 | 7 | 9 | **YÜKSEK** *(Web zihin payı)* |

---

## Rakip Profili #01 — `CinemaXOX: Movie Tic-Tac-Toe` (`id6828127619`) · *Doğrudan Kategori Rakibi*

### A. Kimlik & Mağaza Sayfası (`[GÖZLEM]`)
- **Geliştirici & Paket:** Yunusemre YIKILMAZ (Bursa/Nilüfer) · `com.cinemaxox.app` · `iOS 16.4+` · **`65.1–68.3 MB`**.
- **Sürüm & Tempo:** `v1.0` (Çıkış: `2026-11-13` — 23 gündür **0 güncelleme**).
- **Puan & Hacim:** TR `3` oy (`5.0★`), US `0`, GB `0`. **Google Play `404`**, **Web `cinemaxox.com`** (`3,297 B`, Cloudflare arkasında `"Coming soon"` placeholder, `tmdb=False`).
- **Mağaza ASO:** `EN, TR` yerelleştirilmiş; adı doğrudan `"CinemaXOX: Movie Tic-Tac-Toe"`.
- **Yaş Sınırı:** **`12+ / 13+`** (*Frequent/Intense Contests*, reklam + kullanıcı içeriği).

### B. İş Modeli, Monetizasyon & Gizlilik/IP Denetimi (`[GÖZLEM]`)
- **Ekonomi:** **AdMob Ödüllü Reklam** (ücretsiz coin, 2× günlük ödül ve **yenilgi koruma / protecting a loss**) + **RevenueCat IAP** (Coin paketleri `$0.99–$6.99`) + **`$3.99/ay` P2W Joker Aboneliği** (`Retake`, `Sneak Peek`, `Audition`, `+15s`, `Time Attack`, `Multiple Choice`).
- **Gizlilik Etiketi:** `Data Used to Track You` + `Data Linked to You` + `Data Not Linked to You`. KVKK/GDPR uyumu için Sentry, PostHog EU, Expo Push ve Hetzner (Almanya) listelenmiş.
- **IP Stratejisi:** Wikidata CC0 metaverisi + **Wikimedia Commons aktör portreleri**. Telif ve kişilik hakkı korkusuyla tüm ünlü fotoğraflarını **bulanıklaştırıp** altına 4 satırlık `CC BY-SA` künyesi basmak zorunda kalmış.

### C. Teknik & Altyapı Denetimi (`[GÖZLEM]`)
- **Yığın:** React Native + Expo (`65–68 MB` ikili boyut ve Expo Push SDK).
- **Sunucu & Kuyruk:** Hetzner EU + Cloudflare + canlı eşleşme. Küçük tabanda `Tournaments` ve `Ranking` boş kalma riski taşır; arkadaş maçını (`Friendly match`) coin ve skordan dışlayarak sosyal oyunu cezalandırır.

### D. Görseller & UI/UX Değerlendirmesi (`7` Ekran · `[GÖZLEM]`)
- [01-hero.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/01-hero.jpg): `FILM TRIVIA, PLAYED AS XOX.` hero başlığı; boş karelerde **`+ 4 answers`** ipucu (yeni oyuncu paniğini azaltır). Alt çubukta `Retake / +15s / Time Attack` P2W jokerleri ve **bulanık daire portreler** görünür.
- [02-device-bottom.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/02-device-bottom.jpg): Arama çekmecesinde `Sneak Peek` & `Multiple Choice` para/reklam duvarı; sonuç satırlarında uzun `Photo: Gage Skidmore CC BY-SA 3.0` kalabalığı.
- [03-device-top.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/03-device-top.jpg): Maç sonu **`Friendly match: XP only, no coins or score`** + **`Report player` / `Block`** butonları (Apple 1.2 UGC zorunluluğu).
- [04-hero.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/04-hero.jpg): `Daily Grid #21`, sağ üstte **`1 playing today`** ile boşluğu kendi ifşa etmiş; altta akıllı **`Don't lose your 1-day streak — A reminder at 6 pm`** bildirim kancası ve **`View poster`** paylaşımı.
- [05-two-devices.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/05-two-devices.jpg): `Hall of Stars` — bulanık yüzler koleksiyon deneyimini zedeliyor.
- [06-device-bottom.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/06-device-bottom.jpg): Ana hub (`World Cinema` 6 ülke bayrağı: TR dahil, `Single / Best of 3`), ancak coin/XP/günlük hediye/5 sekme ile ekran çok kalabalık.
- [07-no-device.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinemaxox-v1.0/07-no-device.jpg): `PLAY. LEARN. REMEMBER.` tipografik kapanış (Apple 2.3.3 gereği gerçek UI sayılmaz).

### E. Kullanıcı Yorumları (`[GÖZLEM]`, Apple RSS)
- `TR 5★` (22 Kas 2026, `Ali can inan`): *"Oyun aşırı sarıyor herkese tavsiye ederim evde ailem ile birlikte oynuyoruz"* → TR'de aile/arkadaşla oynama talebi gerçek.
- `TR 5★` (14 Kas 2026, `elifffmerve`): *"Genel kültür bilgimi artırdı, teşekkürler"* + `TR 5★` (`Bilgi Ö.`): lansman çevresi övgüsü.

### F. SWOT Analizi
| Güçlü (Strengths) | Zayıf (Weaknesses) |
|---|---|
| `EN+TR` ASO, `World Cinema` (TR bayrağı), `+4 answers` ipucu, oyun sonu `18:00` bildirim kancası | `65–68 MB`, Play Store `404`, Web yok, `$3.99/ay` P2W + AdMob, bulanık yüzler, `1 playing today` ifşası, arkadaş maçına 0 skor |
| **Fırsatlar (Opportunities)** | **Tehditler (Threats)** |
| TR'de marka adı doğrudan `"CinemaXOX"`; erken aile/kültür övgüsü | Play Store'a veya Web'e çıkarsa TR Android kitlesini yakalama ihtimali (`23` gündür 0 update) |

### G. Crosscut Pozisyonlama & Ürün Yanıtı
- **Rekabetçi Farklılaştırma ve Pozisyonlama:** Android + Web `?ch=` erişimiyle yalnızca iOS'ta kalan *CinemaXOX*'tan ayrış; *"0 Reklam, 0 P2W Joker, 7.6 MB, 0 Bulanık Fotoğraf"* değer önerisini netleştir (`STATUS.md:102` gereği yalnız küresel katalog).
- **Clean-Room Ne Alırız?** `CAYLAK` şeridinde sayı/yoğunluk sinyali + Daily sonu `18:00` yerel bildirim izni (`Faz 1`).
- **Neyi ASLA Yapmayız?** P2W joker, AdMob yenilgi koruma, düşük anlık sayı ifşası (`1 playing today`).

---

## Rakip Profili #02 — `Filmed Up: Movie Collector Game` (`id6743640328`) · *Kategoride Ölçekli Lider*

### A. Kimlik & Mağaza Sayfası (`[GÖZLEM]`)
- **Geliştirici & Paket:** Conwov Ltd · `com.conwov.filmedup` · `iOS 15.1+` · `90.1–97.2 MB` · `4+` (`Loot Boxes`).
- **Puan & Hacim:** US **`3,666–3,686`** (`4.66★`, `+207/10g`), TR `25` (`4.36★`), GB `994`, FR `263`. **Google Play CANLI (`10K+`, `ads=False`, `iap=True`).** Web yok.

### B. İş Modeli, Monetizasyon & Gizlilik/IP Denetimi (`[GÖZLEM]`)
- **Ekonomi:** **`0` zorunlu reklam** (Android dahil `ads=False`), **No-NFT** konumu, Season Pass `$4.99`, Pro `$9.99` (+ yeni yıllık plan), Gems `$2.99–$19.99`.
- **IP & Telif Riski:** `FilmedUp_01..02.jpg`'de doğrudan `Jurassic World`, `Spider-Man 3`, `Ratatouille`, `Inception`, `Blade Runner 2049` stüdyo afişlerini seri numaralı (`#9/15`) dijital kart paketleri + `SPIN!` slot mekaniğinde satıyor (`Guideline 5.2.2` / stüdyo riski).
- **Gizlilik:** `Tracked + Linked + Not Linked`.

### C. Teknik & Altyapı Denetimi (`[GÖZLEM]`)
- Canlı açık artırma / takas pazarı, seri numaralı koleksiyon ve **FilmTok** ("Collection Flex") paylaşımı üzerine kurulu backend (`Web rewards` ve watchlist senkron bug'ları TR yorumunda bildirilmiş).

### D. Görseller & UI/UX İncelemesi (`[GÖZLEM]`)
- [FilmedUp_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/FilmedUp_01.jpg): `COLLECT YOUR FAVORITE MOVIES` — parlak kart çerçeveleri, renk kodlu nadirlik ve seri numaraları çok yüksek koleksiyon tatmini veriyor.
- [FilmedUp_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/FilmedUp_02.jpg): `Open rare packs` — `ULTIMATE PACK`, `RARE PULL`, `SPIN!` slot heyecanı.

### E. Kullanıcı Yorumları (`[GÖZLEM]`)
- `US 1★` (29 Kas 2026, `Lazarus430`): *"To much RNG — In 0/400 in boxes for the last 6 limited drops."* (Gacha/RNG bezginliği).
- `TR 3★` (25 Eki 2026, `imgokturk`): *"Web rewards are not showing up on my collection, also auctions sometimes dissapear from watchlist"*
- `TR 5★` (20 Eki 2026, `Nova Steziel`): *"Filmlerle birlikte dizilerde yer almalı..."* + `US 5★` (30 Kas 2026): *"gives you ideas of new watches."*

### F. SWOT Analizi
| Güçlü | Zayıf |
|---|---|
| `0` reklamla `10K+` Play + `3.686` US oyu, 19 ayda `v2.0.22+` güncelleme disiplini, yeni film keşif hissi | `90–97 MB`, Loot-box RNG öfkesi (`0/400`), taktik XOX derinliği yok, Web oynanabilir değil |
| **Fırsatlar** | **Tehditler** |
| FilmTok kısa paket videoları ve No-NFT topluluk sadakati | **Stüdyo afişlerini loot box içinde satma telif/App Store 5.2.2 riski** |

### G. Crosscut Pozisyonlama & Ürün Yanıtı
- **Rekabetçi Farklılaştırma ve Pozisyonlama:** Şans (`RNG`) yerine **saf bilgi + 12 sn taktik** vaat et; 0 telifli 35mm estetikle stüdyo riskinden tamamen arın; Play Store'a biz de çık.
- **Clean-Room Ne Alırız?** `0` reklam disiplini + maç sonu **"İzlenecek Yeni Film Keşfi"** (`ReviewAnswersSheet` + izleme listesi).
- **Neyi ASLA Yapmayız?** Telifli film posteri, `0/400` şans kutusu (`RNG`).

---

## Rakip Profili #03 — `Gridiron Trivia` (`id6744003555`) · *Ödeme Duvarı Hatası & Arama Ergonomisi Kıstası*

### A. Kimlik & Mağaza Sayfası (`[GÖZLEM]`)
- Cliq Invite, LLC · `v4.1.2` (`2026-12-01`) · `83.1 MB` · `iOS 16.4+` · `4+` · `EN` · US `999` (`4.81★`, `+51/10g`) · **Google Play CANLI (`5K+`, `ads=True`, `iap=True`)** · Web landing only (`AmazonS3`).

### B. İş Modeli & Gizlilik (`[GÖZLEM]`)
- Pro `$4.99/ay · $39.99/yıl · $59.99 Lifetime`, Coins/Tickets. Günlük **~5 ücretsiz oyun limiti**; Play Store'da reklamlı. `Tracked + Not Linked`.

### C. Teknik & UI/UX İncelemesi (`[GÖZLEM]`)
- [GridironTrivia_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/GridironTrivia_01.jpg) & [GridironTrivia_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/GridironTrivia_02.jpg): **Tahtayı kapatmayan tam-içi arama çubuğu + özel alt klavye + sağ üst `Score 5 / Strikes 0/3`.** (Spor alanında da olsa mobil grid klavye ergonomisinin en temiz örneği; güncel 2025/2026 sezon verisi canlı tutuluyor.)

### D. Kullanıcı Yorumları (`[GÖZLEM]`)
- `US 1★` (7 Kas 2026, `saltysharkyy`): *"It was Saturday afternoon and my friend wanted me to play the game with him but it said I’ve reached my daily limit. I paid the $5 to continue playing with my friend..."*
- `US 1★` (30 Ağu 2026, `DK3037`): *"Can only play about 5 games before it’s locked behind a paywall for the rest of the day horrible app"*
- `US 3★` (16 Eyl 2026, `HYocum`): *"Extremely fun games... but brutal for beginners. Lots and lots of obscure knowledge is needed."*

### E. SWOT & Crosscut Çözümü
- **Güçlü:** Güncel veri + üstün grid içi klavye UX + `5K+` Play Store. **Zayıf:** Günlük 5 maç/arkadaş ödeme duvarı + yeni başlayana aşırı zor.
- **Crosscut Reçetesi:** Temel oyun & `?ch=` arkadaş daveti **sonsuza dek limitsiz ücretsiz**; Match #1 `Starter Frame` ile yeni başlayan uçurumunu kapat; arama/klavyede tahta görünürlüğünü koruma fikrini incele.

---

## Rakip Profili #04 — `Six Degrees: Daily Movie Quiz` (`id6759078082`) · *YENİ 2026 Doğrudan Estetik & Ters Kadraj Rakibi*

### A. Kimlik & Mağaza (`[GÖZLEM]`)
- Dylan Thibault · `com.sixdegreesapp.ios` · `v1.1.0` (Çıkış: `2026-08-25`, Güncelleme: `2026-12-01`) · `71.2 MB` · `iOS 17.0+` · **`12+`** (5 olgun içerik uyarısı) · `EN` · US `8` (`5.0★`) · TR `0` · **Play `404`** · Web `sixdegrees.app` (`Cloudflare`, yalnız tanıtım/günlük bilgi).

### B. İş Modeli, Gizlilik & IP Denetimi (`[GÖZLEM]`)
- `Data Linked to You`; HTML kaynağı **`tmdb=True`** doğruluyor; `SixDegrees_01..02.jpg` ekranlarında sansürsüz ünlü portreleri (*Amanda Seyfried, Meryl Streep, Florence Pugh*) ve *Mamma Mia!* film afişi kullanılıyor (**App Store `5.2.2` / TMDB ticari telif riski**).
- `1 Ara 2026` `v1.1.0` ile **`Scene Stealer`** ("three films, one actor in common") modunu ekledi — bu doğrudan Crosscut'ın **Ters Kadraj (`REVERSE_CAST`)** alanına giren yeni rakip hamledir!

### C. Görseller & UI/UX İncelemesi (`[GÖZLEM]`)
- [SixDegrees_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/SixDegrees_01.jpg): *"Connect the stars"* — Art-Deco 35mm film şeridi estetiği son derece şık (*INTERMISSION* kartı, bilet dişleri).
- [SixDegrees_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/SixDegrees_02.jpg): *"A new show nightly — TONIGHT · NEW SHOW IN 12H 52M"* + **`EASY (açık) / MED (kilitli) / HARD (kilitli)` progresif kademe kilidi** (`Play Easy` ana CTA)!

### D. Yorumlar & SWOT
- `US 5★` (`Hhood16`, `astoriana`): *"multiple modes, easy to use interface."*
- **Güçlü:** Crosscut kalibresinde Art-Deco 35mm estetik, 4 mod (`Six Degrees, Cast Call, Premiere, Scene Stealer`), progresif `Easy → Med → Hard` akışı. **Zayıf:** `71 MB`, yalnız iOS (`EN`), **0 PvP / 0 arkadaş düellosu**, `12+`, TMDB/ünlü fotoğrafı telif riski.
- **Crosscut Reçetesi:** Estetiği `7.6 MB` & `0` TMDB riskiyle zaten dengeliyoruz; **`Easy → Med → Hard` kademeli açılış / "Bu Akşam Gösterimde" sahne dili** ve `?ch=` PvP üstünlüğümüzle önüne geçeriz.

---

## Rakip Profili #05 — `AMC Theatres Movie Trivia` (`id6786743524`) & `MovieFan` (`id1477372328`) · *YENİ Kurumsal & Reklamlı Devler*

### A. Kimlik, Ekonomi & Gizlilik (`[GÖZLEM]`)
- **AMC Theatres Movie Trivia (Hoyt Games LLP):** `v1.2` (Çıkış: `2026-10-09`, Güncelleme: `2026-12-02`) · **`198.6 MB`** · `17+` · US **`81` (`4.86★`)** · Play `404` · `Tracked + Not Linked`. `AMC Theatres` marka ortaklığıyla 2 ayda 81 oya fırlamış klasik harf-bulma (Çarkıfelek/Adam Asmaca) oyunu.
- **MovieFan (Mauris Games OU):** `v1.56.79` (`2019–2026`) · `175.8 MB` · `4+` · US `3,178` (`4.71★`), TR `32` (`4.75★`) · Play `404` · `Tracked + Not Linked`. Çizgi/pop-kültür şıklı bilgi yarışması.

### B. Görseller & Yorum Otopsisi (`[GÖZLEM]`)
- [AMCMovieTrivia_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/AMCMovieTrivia_01.jpg) & [AMCMovieTrivia_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/AMCMovieTrivia_02.jpg): Harf kutuları (`CHRIS HEMSWORTH...`) + `Use a Vowel (156)` + sepet ikonu (coin/ipucu ekonomisi). **27 Kas 2026 yorumu (`Jonimasker`):** *"very frustrating to play lately because of all the ads. The ads used to be shorter now they are 3 times longer."*
- [MovieFan_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/MovieFan_01.jpg) & [MovieFan_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/MovieFan_02.jpg): *"Which one is Minnie Mouse?"* hiper-basit ekran. **1★–2★ Yorumlar:** `Jon Jamison` (`2★`): *"unplayable because there are so many ads"*; `B3S3RK_P3` (`1★`): *"purchased the $8 subscription (takes away ads) just to have minute long ads."*

### C. SWOT & Crosscut Çözümü
- **Ders:** Büyük marka (AMC) ilk 81 oyu hızla çekebilir ama **uzayan reklamlar ve bozuk abonelik** yıldızları ve güveni içeriden çürütür. Crosscut'ın **`7.6 MB` (`AMC`'nin `1/26`'sı!) + sıfır reklam** yemini bu kullanıcı nefretinin tam panzehiridir.

---

## Rakip Profili #06 — `FavRadar` (`id6817384314`) & `Blur Film` (`id1541127523`) · *TR Yerel Sinema Eşleri*

### A. Kimlik, Ekonomi & Teknik (`[GÖZLEM]`)
- **FavRadar (Ertan Yeni):** `v1.3.1` (`2026-11-08`) · `14.9 MB` · `iOS 17.0+` · `12+` · `EN, JA, TR` · TR **`5` (`5★`)**, US `0` · Play `404` · Web `favradar.com/en` (`Cloudflare`, **`tmdb=True`**). `FavRadar+ ₺89,99` + Ad Tracking (`Tracked+Linked+Not Linked`).
- **Blur Film (Musa Umut Sever / `kakun.co`):** `v1.3.0` (`2020–2026-04-15`) · `18.6 MB` · `iOS 17.0+` · **`12+` (6 içerik uyarısı!)** · `EN, TR` · TR **`10` (`4.5★`)**, US `2` (`5★`) · Play `404` · `Tracked + Not Linked`. Nisan 2026'da **6 haneli oda koduyla gerçek zamanlı Co-Op düello** ekledi.

### B. Görseller & Yorumlar (`[GÖZLEM]`)
- [FavRadar_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/FavRadar_01.jpg) & [FavRadar_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/FavRadar_02.jpg): Asit yeşili cesur bilet UI; ama hero ekranda **`WORLD · 5 PLAYERS`** yazarak boş sunucuyu ifşa etmiş ve `image.tmdb.org` afişi basmış. TR yorumları: `Zebiko` (*"Arkadaşlarımla lig yarışı yapmak istiyorum"*), `gayoskiii` (*"yeni filmler keşfetmek içinde güzel"*).
- [BlurFilm_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/BlurFilm_01.jpg) & [BlurFilm_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/BlurFilm_02.jpg): Temiz kart tasarımı, **`0:20` zamanlayıcı**, **`Get hint` pill'leri** ve film karesinin sağ altında **`+ Add to Watchlist`** düğmesi (çok akıllı keşif kancası!).

### C. SWOT & Crosscut Çözümü
- **Zayıflıkları:** İkisi de Play Store'da `404` ve oynanabilir web oyununa sahip değil (`TR` Android `%78` boşta). *FavRadar* TMDB afişi üzerinde ticari abonelik satıyor.
- **Clean-Room Alınacak:** *Blur Film*'deki **`+ İzleme Listeme Ekle`** tuşunu doğrudan Crosscut'ın `ReviewAnswersSheet` film satırlarına koymak (`Faz 0A`).

---

## Rakip Profili #07 — `Callback` (`id6790211885`) & `Unfocus` (`id6763316142`) · *Şık Tasarım vs Sıfır Dağıtım Emsali*

### A. Kimlik, Ekonomi & Gizlilik (`[GÖZLEM]`)
- **Callback (Ono Kai Investments):** `v1.1.7` (`2026-11-16`) · `20.6 MB` · `4+` · `EN` · US `4` (`5★`) · Play `404` · Web `playcallback.com` (`Vercel`, **`tmdb=True`**) · **`0` Tracking** (`Linked + Not Linked`) · Tip Jar (`$1.99–$9.99`).
  - **Önemli `v1.1.7` Mekaniği ("Admit Two"):** Arkadaşına davet kodu gönder, arkadaş kullandığında **ikiniz de serinizi koruyan bir "Rain Check" (Seri Kalkanı) kazanırsınız!**
- **Unfocus (Mario Gjashta):** `v2.0.2` (`2026-09-27`) · `45.3 MB` · `12+` (5 uyarı) · `EN` · US `2` (`5★`) · **Google Play CANLI (`100+`, `ads=False`, `iap=False`)** · Web `playunfocus.com` (`4.9 MB`, mini demo widget + **`tmdb=True`**).

### B. Görseller & Yorumlar (`[GÖZLEM]`)
- [Callback_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Callback_01.jpg) & [Callback_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Callback_02.jpg): *NYT Games* estetiği, içinde `Movie Grid` modu var ama TMDB afişleri + ünlü yüzleri yüzünden yalnız Tip Jar'a sıkışmış. Yorum: *"Kind of like New York Times games but for movies."*
- [Unfocus_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Unfocus_01.jpg) & [Unfocus_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Unfocus_02.jpg): Şık koyu tema + `Party Mode (2–10 players)` + maç sonu eğlenceli zaman rozetleri (*Quickest draw · 2.1s*).

### C. SWOT & Crosscut Çözümü
- **En Büyük Ders (`Callback` Sendromu):** Kusursuz NYT estetiği + 0 takip + 5★ yorum bile **sadece iOS solo kalınca 3 ayda 4 oyda donuyor!**
- **Clean-Room Alınacak:** *Callback*'in çift taraflı **"Admit Two" (Davet et → ikiniz de Haftalık Makara Koruması kazanın)** viral kancası (`Faz 2`) + *Unfocus*'un maç sonu hız/unvan rozeti.

---

## Rakip Profili #08 — `Actorle` (`id1620858489`) · *Web Başarısının Mobilde İvme Kaybı Emsali*

### A. Kimlik, Ekonomi & UI (`[GÖZLEM]`)
- Laszlo Kiss · `v2.0.4` (`2026-11-28`) · `44.7 MB` · `iOS 16.4+` · `4+` · US `122` (`4.39★`, `+0/10g`), TR `2` · Play `404` · Web `actorle.com` (`11` günlük oyun + *Fill The Grid* + *Groups*).
- **Ekonomi:** Playwire reklamları + `Remove Ads $4.99` + `Actorle Plus $2.99/ay · $24.99/yıl` (şeffaf fiyat). `Tracked + Linked`.
- [Actorle_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Actorle_01.jpg) & [Actorle_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Actorle_02.jpg): Yaş aralığı ibresi (`75 < ? < 93`), gizlenmiş filmografi satırları ve altta sabit arama barı; fakat uygulama içi reklamlar arayüzü bozmuş.

### B. Yorum Otopsisi (`[GÖZLEM]` — `15/25` US Yorum `≤ 3★`)
- `US 2★` (`hagentyw`): *"The daily challenge is just black and support ignored my request for help"*
- `US 1★` (`jefftom`): *"The web version is great, but the app appears to abandoned, things look like they are missing"*
- `US 1★` (`Barneyplayz`): *"Lots of bugs, you can’t remove ads"* · `US 4★` (`ninhoic`): *"The ad at the bottom of the app makes it difficult to go to settings"*
- `US 3★`: *"All the films essentially stem from 80's to early 00's."* (Bizdeki 2020/TR eksiğinin ikiz dersi!).
- `v2.0.4` kurtarma yaması: İlk açılış pratik turu + oyun bitiminin altında sonraki oyun + baştan günlük hatırlatıcı.

---

## Rakip Profili #09 — Üç Yapısal Başarısızlık Vakası: `Sportrix`, `Movie Quiz Careo` & `CineQuizz`

### Otopsi Özeti (`[GÖZLEM]`)
1. **`Sportrix` (`id6451090273` · Veri Güncelliği Kaybı):** `2,282` US (`4.6★` eski puan) ama `v2.28` Mart 2024'ten beri donuk, `17+`, Play `404`. Son 25 US yorumunun **23'ü (`%92`) `≤ 3★`**: *"This app is EOL"*, *"neither Ichiro or Griffey would work"*, *"doesn't show updates for the past 3 seasons"*.
2. **`Movie Quiz Careo` (`id6798573490` · Enerji Kalbi & Takip Duvarı):** `4` TR, `10` dil, `63.3 MB`, Play CANLI (`100+`, `ads=True`). [MovieQuiz_Careo_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/MovieQuiz_Careo_01.jpg) & [02](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/MovieQuiz_Careo_02.jpg): Sol üstte **`♥ 5` enerji kalbi** + karikatürize Brad Pitt/Margot Robbie (`5.2.1` riski). Eylül lansmanından beri `0` yeni oy.
3. **`CineQuizz` (`id6739583664` · Boş Canlı Eşleşme Kuyruğu Sorunu):** `0` US/TR, `17` FR, `v1.0.1` Mart 2025 terk, Play CANLI (`1K+`, `ads+iap`). Kullanıcı yorumu (`SamBnvd`, `24 Tem 2026`): ***"Serveurs vide — il n’y a personne sur le jeu donc les duels ne servent à rien."***
- **Crosscut İkazı:** Kendi kataloğumuzdaki `%90.8` boş `boxOfficeCategory`, `36` vizyonsuz 2026 filmi ve çözülemeyen Ters preset'leri onarmadan çıkmak **Sportrix** sonucuna yol açar; `<1.000 DAU`'da global canlı düelloya yaslanmak ise **CineQuizz** sorununu doğurur.

---

## Rakip Profili #10 — Web Sinema Devleri: `Cine2Nerdle Battle`, `Cinematrix × MovieGrid` & `Framed.wtf`

### Web Benchmark Profili (`[GÖZLEM / B]` · [cinenerdle-battle2.png](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/cinenerdle-battle2.png))
1. **`Cine2Nerdle Battle` (`cinenerdle.app`):** Sezonluk 20-yuvalı *Battle Kit*, *Royale*, 25 sn zamanlayıcı ve *"The Dles"* (Northernlion/Twitch) akımının yıldızı.
   - **Reddit (`r/CINE2nerdle`) Oyuncu Terk Sebepleri:** (a) **25 sn sürede ikinci cihazdan IMDb/Letterboxd hilesi**, (b) mobilde arama çubuğunun açılmaması ve birkaç maçta donma, (c) kıdemli oyuncuların ezber tuzaklarıyla yeni oyuncuyu ezmesi, (d) agresif reklam dönüşümü + hesap arkasına gizlenmiş fiyatlandırma.
2. **`Vulture Cinematrix × MovieGrid` (`moviegrid.io`):** 3×3 film ızgarası + **3 adet 3×3 topluluk nadirlik yüzdesi** + Criterion/Hulu/Focus/Shudder sponsorlukları + Edgar Wright videoları + *"Neden kabul edilmedi?"* mailbag sütunu. Zayıf yanı: 0 PvP düello, mobilde dar hedefler, yabancı/indie film boşlukları ve katı noktalama hassasiyeti.
3. **`Framed.wtf` (`~3M–3.9M/ay`):** `%54` PC / `%45.5` mobil, `5+ dk` oturum; hafif reklam + Shopify mağazası + ShotDeck ortaklığı + emoji ızgarası.

---

## 11. Çapraz Rakip Bulguları ve Ürün Uygulama Matrisi (Crosscut Aksiyon Planı)

| # | Stratejik Çıkarım / Özellik | Kaynak Rakip & Kanıt | Crosscut Somut Uygulaması (`Faz`) |
|---|---|---|---|
| **1** | **YAPISAL ANTİ-CHEAT (12 sn + 3×3 Geometri)** | *Cine2Nerdle* `25s` IMDb hilesi şikâyeti | Crosscut'ın **12 sn saatini** yalnız tempo değil **hile-dirençli adil düello** vaadi olarak vitrine taşı (`v1.0.2 ASO`). |
| **2** | **ÇİFT TARAFLI SERİ KALKANI ("Admit Two")** | *Callback v1.1.7* davet mekaniği + *LinkedIn* Streak Freeze | `?ch=` linki ilk kez açılıp tamamlandığında hem gönderene hem alana haftalık 1 **"Makara Koruması"** (`Faz 2`). |
| **3** | **GOOGLE PLAY `404` BOŞLUĞUNU DEĞERLENDİRME** | 15 mobil rakibin yalnız **5**'i Play'de; TR rakipleri `404` | `v1.1` Android APK/AAB ile Faz 1 sonunda 12-testçi/14-gün kapalı testi başlat (`TR %78 Android` dağıtım fırsatı). |
| **4** | **İZLEME LİSTESİ + 3 KADEMELİ KEŞİF** | *Blur Film* `+ Watchlist` + *Filmed Up/FavRadar* keşif yorumları | Daily & Düello bitiminde `ReviewAnswersSheet` üzerinde tek tık **İzleme Listesi yer imi** (`Faz 0A`). |
| **5** | **TAHTA GÖRÜNÜR MOBİL ARAMA & PROGRESİF ŞERİT** | *Gridiron* grid-içi klavye UX + *Six Degrees* `Easy→Med→Hard` | Match #1 zorunlu `CLASSIC + CAYLAK Starter Frame`; arama çekmecesinin tahta ipucunu unutturmaması (`Faz 1`). |
| **6** | **AMPİRİK NADİRLİK % + `18:00` HATIRLATICI** | *MovieGrid/Cinematrix* + *CinemaXOX `04-hero.jpg`* | Daily bitiminde `18:00` yerel bildirim izni (`Faz 1`); Web >500 Daily/gün sonrası ampirik `pick %` ızgarası (`Faz 2`). |
| **7** | **KIRMIZI ÇİZGİLER (KAÇINILACAK 5 HATA)** | *CinemaXOX / Sportrix / Careo / MovieFan / CineQuizz* | (1) Stüdyo afişi/TMDB/ünlü yüzü, (2) Reklam/kalp/P2W joker/günlük arkadaş limiti, (3) Bayat/yanlış katalog (`Sportrix`), (4) `1 playing today` ifşası, (5) Boş küresel kuyruk (`CineQuizz`). |
