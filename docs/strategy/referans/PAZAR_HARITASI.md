# 14 — Kategori Pazar Haritası ve 15 Uygulamalı Kıyaslama Çalışması (`Market Landscape & Benchmark · 26 Kas → 6 Ara 2026`)

**Tarih:** 6 Aralık 2026  
**Yöntem & Güven Seviyeleri:** Apple iTunes Lookup API (`US`, `TR`, `GB`, `FR`), Apple RSS Müşteri Yorumları (veriler birebir çekildi), App Store Ürün/Gizlilik/IAP sayfaları, Google Play durum sorguları, web adreslerinin HTML kontrolü ve 14 indirilen mağaza ekran görüntüsünün doğrudan görsel incelemesi (`docs/strategy/rakipler/kanit/market-2026-12/`).  
- **A:** Doğrudan resmi API / mağaza / görsel / kaynak kontrolü  
- **B:** Çoklu bağımsız kaynak (örn. 26 Kas arşivi + 6 Ara canlı ölçüm kıyaslaması)  
- **C:** Tek kaynak veya yapısal çıkarım  
- **D:** Ölçülemedi (indirme geliri, DAU/D7 vb. — asla uydurulmadı)

---

## 1. 15 Uygulamalık Canlı Pazar & 10 Günlük Büyüme Hızı Kıyaslaması (`26 Kas → 6 Ara 2026`, A/B)

> **Not (`26 Kas` tabanı = `01_COMPETITOR_FORENSICS` [tarihsel arşiv] ve `00_FINAL_STRATEGY`; `6 Ara` = bugünkü canlı iTunes Lookup API):**

| # | Uygulama (`App ID`) | Sürüm / Son Güncelleme | Boyut · Yaş · Dil | US Oy (`10g Δ`) | TR Oy | GB / FR Oy | Android (`Play`) | Oynanabilir Web | Gelir Modeli & Gizlilik Etiketi |
|---|---|---|---|---:|---:|---:|---|---|---|
| 1 | **Filmed Up** (`6743640328`) | `v2.0.23` (`2026-12-05`) | `97.2 MB` · `4+` (Loot Boxes) · `EN` | **`3,686`** (`+207`, `4.66★`) | `25` (`4.36★`) | `994` / `263` | **CANLI (`ads=False`, `iap=True`)** | ❌ | **0 Reklam**, Season Pass `$4.99`, Pro `$9.99`, Gems `$2.99–$19.99` · *Tracked+Linked* |
| 2 | **Gridiron Trivia** (`6744003555`) | `v4.1.2` (`2026-12-01`) | `83.1 MB` · `4+` · `EN` | **`999`** (`+51`, `4.81★`) | `0` | `1` / `0` | ❌ (`404`) | ❌ (Landing) | Pro `$4.99/ay · $39.99/yıl · $59.99 Lifetime`, Coins `$0.99–$7.99`, Tickets · *Tracked* |
| 3 | **Sportrix** (`6451090273`) | `v2.28` (`2024-03-13` **donuk**) | `26.1 MB` · `17+` · `EN` | `2,281` (`+4`, `4.6★` — **%92 son yorum ≤3★**) | `0` | `0` / `0` | N/A | ❌ | **2024'te güncellemeyi kesti, verisi çürüdüğü için 1★ yağmuru** |
| 4 | **Actorle** (`1620858489`) | `v2.0.4` (`2026-11-28`) | `44.7 MB` · `4+` · `EN` | `122` (`+0`, `4.39★`) | `2` (`5★`) | `28` / `0` | ❌ | ✅ (`actorle.com`) | Ağır reklam + `Remove Ads $4.99` + `Plus $2.99/ay · $24.99/yıl` + Stars · *Tracked+Linked* |
| 5 | **CinemaXOX** (`6828127619`) | `v1.0` (`2026-11-13`, 0 gnc.) | `65.1 MB` · `12+/13+` · `EN, TR` | **`0`** | **`3`** (`5★`) | `0` / `0` | ❌ (`404`) | ❌ (`"Coming soon"`) | AdMob ödüllü (yenilgi koruma!) + `$3.99/ay` P2W jokerler + Coins · *Tracked+Linked* |
| 6 | **FavRadar** (`6817384314`) | `v1.3.1` (`2026-11-08`) | `14.9 MB` · `12+` · `EN, JA, TR` | **`0`** | **`5`** (`5★`) | `0` / `0` | ❌ (`404`) | ⚠️ (`favradar.com/en` var) | `FavRadar+ ₺89,99` + reklam takibi · *Tracked+Linked* |
| 7 | **Callback** (`6790211885`) | `v1.1.7` (`2026-11-16`) | `20.6 MB` · `4+` · `EN` | **`4`** (`+0`, `5★`) | `0` | `0` / `0` | ❌ | ✅ (`playcallback.com`) | Tip Jar (`$1.99 / $4.99 / $9.99`) · **0 Tracking** |
| 8 | **Movie Quiz (Careo)** (`6798573490`) | `v1.0.4` (`2026-10-19`) | `63.3 MB` · `12+` · `10 dil` | **`0`** | **`4`** (`4.75★`) | `0` / `0` | **CANLI (`ads=True`, `iap=False`)** | ❌ (Şirket sitesi) | Reklam + `♥ 5` enerji kalbi · *Tracked+Linked* |
| 9 | **Unfocus** (`6763316142`) | `v2.0.2` (`2026-09-27`) | `45.3 MB` · `12+` (5 uyarı) · `EN` | **`2`** (`5★`) | `0` | `0` / `0` | ❌ (`404`) | ⚠️ Mini demo widget | IAP yok · *Linked+Not Linked* |
| 10 | **Absolute Popcorn** (`6759967919`) | `v2.0.4` (`2026-11-15`) | `86.7 MB` · `4+` · `8 dil` | **`0`** | `0` | `0` / `7` | CANLI (`>50`) | ❌ | Ağır IAP (`Stop Ads $3.99/ay · $44.99/yıl`, Packs `$2.99–$22.99`, Tickets `$2.99–$24.99`) |
| 11 | **CineQuizz** (`6739583664`) | `v1.0.1` (`2025-03-29` **terk**) | `43.7 MB` · `12+` · `EN, FR` | **`0`** | `0` | `0` / `17` | CANLI (`ads+iap`) | ❌ | **10 günde terk edildi, canlı kuyruklar boş (`"Serveurs vide"`)** |
| 12 | **MovieGuessr** (`6764073165`) | `v2026.10.2` (`2026-10-04`) | `47.2 MB` · `4+` · `EN` | **`0`** | `1` (`5★`) | `1` / `0` | ❌ | ⚠️ | Solo günlük tahmin |
| 13 | **Cine Trivia** (`6807158041`) | `v1.0.7` (`2026-11-19`) | `79.9 MB` · `4+` · `EN` | **`0`** | `1` (`5★`) | `0` / `0` | ❌ | ❌ | Reklamsız klasik quiz |
| 14 | **Movie Trivia (Oakridge)** (`6827434286`) | `v1.0.6` (`2026-11-19`) | `21.6 MB` · `9+` · `EN` | **`0`** | `0` | `0` / `0` | ❌ | ❌ | Özel boyalı sahne çizimleriyle teliften kaçış taktiği |
| 15 | **Crosscut (Tabanımız)** (`6840294898`) | `v1.0.1` (`2026-12-05`) | **`7.6 MB`** · `4+` · **`EN` (!)** | **`0`** | **`1`** (`5★`) | `0` / `0` | Web'le kapsamlı | ✅ (`crosscutgame.vercel.app`) | **0 Reklam · 0 P2W · 0 Tracking · `Data Not Collected`** |

**Tek Cümlelik Teşhis (`A`):** Mobilde *Film Grid / Taktik Düello* kategorisinde **hiçbir oyun henüz kazanmamış**. Ama kazananın kim olacağını belirleyen 4 büyük uçurum var: (1) veri tazeliği/doğruluğu, (2) ilk-oyun erişilebilirliği, (3) reklamsız/ödeme-duvarsız adalet, (4) uygulama dışı yayılma mekaniği.

---

## 2. Segment Bazlı Rekabet Analizleri (Görsel Kanıt + Birebir Kullanıcı Geri Bildirimi)

### A. Büyüyen Kazananlar — Neyi Doğru Yapıyorlar, Nerede Kırılıyorlar?

#### 1. **Filmed Up (`+207` ABD oyu / 10 günde! · `v2.0.23`)**
- **Kanıt:** [FilmedUp_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/FilmedUp_01.jpg) · [FilmedUp_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/FilmedUp_02.jpg)
- **Neyi Doğru Yapıyor?**
  - **Sıfır Reklam (`ads=False` Play Store + iOS):** Pazarın en yüksek gelirli/en çok oylanan sinema uygulaması **tek bir reklam bile göstermeden** büyüyor.
  - **Haftalık Canlı İçerik & Keşif Değeri:** 19 ayda `v2.0.23`'e güncellendi. Yorum (*30 Kas 2026, 5★*): *"So cool to collect your favourite movies and also gives you ideas of new watches."* (Oyuncu yeni izleyecek film keşfetmekten mutlu!).
  - **Platform Bütünlüğü:** Hem iOS hem Android yayında (`TR 25 oy, 4.36★` dahil — Türk kullanıcı yorumunda *dizilerin de eklenmesi* istenmiş).
- **Kritik Hukuki ve Ürün Riski (`IP & Yasal Risk`):** Ekran görüntülerinde `Jurassic World`, `Spider-Man 3`, `Ratatouille`, `Inception` orijinal stüdyo afişlerini doğrudan ticari Loot Box (`Ultimate Pack`, `$4.99–$19.99`) ve takas kartı olarak satıyor (Guideline `5.2.2` / stüdyo telif riski).

#### 2. **Gridiron Trivia (`+51` ABD oyu / 10 günde · `999 oy`, `4.81★` · `v4.1.2`)**
- **Kanıt:** [GridironTrivia_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/GridironTrivia_01.jpg)
- **Neyi Doğru Yapıyor?** `Weeks 1-10 2026` gibi **güncel sezon verisini** canlı tutuyor (4 gün önce güncellendi). Tahta içi klavye ve net `Score / Strikes 0/3` gösterimi temiz.
- **Kullanıcılarının Nefret Ettiği 2 Şey (Birebir 1★–3★ US Yorumları):**
  1. **Arkadaş Maçı & Günlük Limit Ödeme Duvarı:** *"It was Saturday afternoon and my friend wanted me to play the game with him but it said I've reached my daily limit. I paid the $5 to continue playing with my friend..."* (`1★`, 7 Kas 2026); *"Can only play a limited amount of games a day without paying for pro... horrible app"* (`1★`, 30 Ağu 2026). → **Crosscut Kuralı:** Arkadaş davetleri ve temel oyun hakkı ASLA günlük sayıyla kilitlenmez!
  2. **Yeni Başlayan Duvarı:** *"brutal for beginners. Lots and lots of obscure knowledge is needed."* (`3★`, 16 Eyl 2026). → Crosscut Match #1 `Starter Frame` gerekliliğini doğrudan doğrular.

---

### B. İvme Kaybeden ve Kapanan Emsaller — Yapısal Risk Dersleri

#### 3. **Sportrix (`2,281` oy · `v2.28`, Mart 2024'ten beri donuk — Veri Güncelliği Kaybı)**
- **Şok Veri (`A`):** Son 25 ABD yorumunun **23'ü `≤ 3★` (%92 negatif!)**.
- **Birebir Yorum Alıntıları:**
  - *"You get all your correct answers wrong because the app doesn't really know if a player works for both squares."* (`1★`, 23 Nis 2026 — *"Garbage"*)
  - *"played a 4x4 MLB and it was for a Mariners Silver Slugger and neither Ichiro or Griffey would work."* (`2★`, 21 Ağu 2026)
  - *"As of 2026 the data doesn't show updates for the past 3 seasons."* (`1★`, 10 May 2026)
- **Crosscut İkazı (Kritik):** Bizim kendi `audit_catalog.ts` raporumuzda **`10` Oscar/yıl hatası**, **`6` boş cast**, **%90.8 eksik `boxOfficeCategory`**, **`2/2` çözülemeyen Ters Kadraj preset'i (`7/9`, `5/9`)** ve **`40/40` devam filmi çarpışması** varken pazarlamaya çıkmak = **yüksek itibar ve tutunma riski (*Sportrix* emsali)**. Pazarlamadan önce katalog ve tahta motoru temizlenmek ZORUNDA.

#### 4. **Actorle (`122` ABD oyu, 10 günde `+0` büyüme · `v2.0.4`)**
- **Kanıt:** [Actorle_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Actorle_01.jpg)
- **Şok Veri (`A`):** Son 25 ABD yorumunun **`15`'i**, son 6 İngiltere yorumunun **`5`'i `≤ 3★`**. Yorumlar arasında: *"after three guesses it gives you an ad after every guess"*, *"Ad is blocking the settings button"*, *"daily challenge is just black"*, *"All the films essentially stem from 80's to early 00's. Be fun to have more recent films"* (`3★`, 24 Şub 2026 — **bizdeki 2020–2025 güncel film eksiğiyle aynı dönem çarpıklığı dersi!**).
- **Yeni Aldığı 3 Doğru Önlem (`v2.0.4` sürüm notu, 28 Kas 2026):** (1) İlk açılışta pratik turu (`practice round`) ile öğretme, (2) biten oyunun hemen altında bir sonraki oyunu sunma, (3) sessiz günlük hatırlatıcıları baştan sunma.

---

### C. Şık Ama Büyüyemeyenler — Neden 0–5 Oyda Takıldılar?

#### 5. **Callback (`id6790211885` · `4` ABD oyu, 10 günde `+0` · `v1.1.7`)**
- **Kanıt:** [Callback_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Callback_01.jpg) · [Callback_02.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Callback_02.jpg)
- **Teşhis:** Tasarım harika, ilk 4 yorumun tamamı 5★ (*"Kind of like NYT games for movies"*, *"my new favorite escape on my commute"*, *"inspiration of other films to watch"*). Buna rağmen **3 ayda 4 oyda kaldı**.
- **Neden Tıkandı?** (1) Yalnız tek kişilik bulmaca — **PvP veya kafa kafaya arkadaş meydan okuması yok**, (2) Android yok, (3) yalnız EN, (4) TMDB/poster kullanımı (`Callback_02.jpg`: film afişleri + ünlü fotoğrafları) yüzünden ticari gelir kuramayıp `Tip Jar`'a sıkışmış, (5) `Callback` adı mağaza aramasında kategoriyi yakalamıyor.

#### 6. **FavRadar (`id6817384314` · `5` TR oyu, `0` ABD · `v1.3.1`)**
- **Kanıt:** [FavRadar_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/FavRadar_01.jpg)
- **Adli Bulgular:**
  - Hero ekran görüntüsünde kendi istatistiğinde **`WORLD · 5 PLAYERS`** yazıyor — canlı kullanıcı yokluğunu bizzat vitrinde ifşa etmiş!
  - `favradar.com/en` ve uygulama `image.tmdb.org` film afişlerini doğrudan gösterip üzerine **`FavRadar+ ₺89,99`** ve Ad Tracking koymuş (ticari TMDB/stüdyo telif riski).
  - Tüm TR yorumları çıkış günü (`5 Ekim 2026`), 2 aydır yeni yorum yok; Android `404`. Değerli tek kullanıcı talebi sinyali: *"Arkadaşlarımla lig yarışı yapmak istiyorum"* ve *"yeni filmler keşfetmek içinde güzel"*.

#### 7. **Unfocus (`id6763316142` · `2` ABD oyu, `0` TR · `v2.0.2`)**
- **Kanıt:** [Unfocus_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/Unfocus_01.jpg)
- **Adli Bulgular:** Afişi bulanıklaştırıp tahmin ettiriyor; `playunfocus.com`'da akıllı etkileşimli mini-demo widget'ı (`Timeline` sürükle-bırak) ve parti modu sonunda komik rozetler (*Quickest draw · 2.1 s*, *Trigger happy · Wrong in 1.0 s*) üretiyor. **Ancak 7 ayda yalnız 2 oy!** Kök nedenler: (1) Android `404`, (2) web sitesi tam oyun değil reklam vitrini, (3) 5 şiddet/korku/uygunsuz içerik uyarısıyla `12+`, (4) stüdyo posterlerine tam bağımlılık.

#### 8. **Movie Quiz Careo (`id6798573490` · `4` TR oyu, `0` ABD · `v1.0.4`)**
- **Kanıt:** [MovieQuiz_Careo_01.jpg](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/rakipler/kanit/market-2026-12/MovieQuiz_Careo_01.jpg)
- **Adli Bulgular:** 10 dil + Android yayında (`ads=True`), fakat sol üstte **`♥ 5` enerji kalbi** koymuş, ünlü yüzlerini çizgi/karikatüre çevirmiş (Guideline `5.2.1` riski), reklamlı, klasik 4 şıklı statik soru havuzu. 21–26 Eylül lansman haftasındaki 4 TR yorumundan beri **0 yeni oy**.

---

### D. Uzun Kuyruk ve Düşük Etkileşimli Emsaller (Dağıtım ve Eşleşme Darboğazları)
- **CineQuizz (`id6739583664`):** `FR 17 oy`, Mart 2025'te terk. En önemli yorum (`24 Tem 2026`): ***"Serveurs vide — il n'y a personne sur le jeu donc les duels ne servent à rien"*** (Boş sunucular — canlı düello tek başına bırakılınca etkileşimi sıfırlar).
- **Absolute Popcorn (`id6759967919`):** `86.7 MB`, `$2.99–$44.99` agresif IAP + bilet ekonomisi + sahne kareleri — `0` ABD oyu.
- **MovieGuessr / Cine Trivia / Movie Trivia Oakridge:** `0`, `0`, `0` ABD oyu (`Cine Trivia` 1 TR yorumu: *"Zırt pırt reklam çıkmıyor"* → Türk kullanıcı reklamsızlığa özellikle dikkat ediyor!).

---

## 3. 15 Uygulamadan Çıkan 5 Demir Pazar Yasası & Enjeksiyon Tablosu

1. **Veri Hatası = Güven ve Tutunma Kaybı (`Sportrix` Emsali):** Kullanıcı doğru bildiği filme/oyuncuya "Yanlış" diyen uygulamayı anında siler. Katalog temizliği (`audit_catalog.ts`) ve Ters Kadraj çözülebilirliği her pazarlama ve özellikten **önce** gelir.
2. **Reklam + Kalp/Limit Duvarı Büyümeyi Yavaşlatır (`FilmedUp` vs `Gridiron` / `Actorle`):** Kazanan *Filmed Up* 0 reklamla koşuyor; *Gridiron*'un tek 1★ sebebi "arkadaşımla oynamak için günlük limit/para duvarı". Crosscut temel oyunu ve arkadaş davetini asla kilitlemez.
3. **Sadece iOS + Çevrimdışı/Solo = 0–5 Oyluk Niş Kapsam (`Callback` / `Unfocus` / `FavRadar`):** Ne kadar şık olursa olsun, tarayıcıda oynanmayan veya arkadaşa kafa kafaya atılamayan solo sinema oyunları yayılamıyor. **iPhone + Oynanabilir Web Linki (`?ch=` + `/room/`)** Crosscut'ın en yüksek kaldıraçlı dağıtım kaldıracıdır.
4. **Telifli Poster/Fotoğraf Çıkmazı (`CinemaXOX` Bulanık Yüzleri vs `FilmedUp`/`FavRadar` Riski):** Poster ve ünlü yüzü kullananlar ya DMCA/5.2.2 altında yaşıyor, ya TMDB Tip-Jar tuzağına sıkışıyor, ya CinemaXOX gibi yüzleri bulanıklaştırıp CC BY-SA künyesi basıyor. Crosscut'ın 0-poster 35mm tipografik disiplini hem 7.6 MB hız hem %100 yasal güvenlik sağlar.
5. **Boş Oda / Düşük Sayı İfşası Kullanıcı Güvenini Zayıflatır (`CinemaXOX 1 playing today` / `FavRadar WORLD 5 PLAYERS` / `CineQuizz Serveurs vide`):** Gerçek sayı azken rakam gösterme; sahte bot da sunma. Şeffaf Bot + WhatsApp direkt `?ch=` arkadaş linki kullan (`v3` yol haritasında Hayalet Makara da kaldırılmıştır).

### Rakiplerden Clean-Room Adapte Edilecek 5 Somut Fikir
| Kaynak Rakip | Doğrulanmış Pozitif Mekanik | Crosscut Karşılığı (`Faz`) |
|---|---|---|
| `Actorle v2.0.4` | İlk açılışta kısa pratik / düşük sürtünmeli 1. oyun | Match #1 `Starter Frame` (`CAYLAK`, ilk dokunuşta saat) — `Faz 1` |
| `Callback` & `Filmed Up` | *"İzleyecek yeni film fikri verdi"* keşif tatmini | Çalışan `ReviewAnswersSheet` (3 kademe + yerel izlenecekler yer imi) — `Faz 0A/0B` |
| `Unfocus` (Party Podium) | Maç sonu akılda kalan keskin unvan (*2.1 s*) | Foto-Finiş / paylaşım kartında tek satırlık 35mm maç unvanı (*"Son Saniye Kurtarıcısı · 0.8 sn"*) — `Faz 1/2` |
| `Gridiron` | Tahtayı bozmayan hızlı klavye akışı + güncel 2025/2026 veri | Bi-weekly insan onaylı Wikidata PR + sıfır gecikmeli arama — `Faz 0B/1` |
| `CinemaXOX` | `TR+EN` mağaza yerelleştirmesi & başlıkta `XOX`, 18:00 hatırlatıcı | `Info.plist` (`en, tr`), `Sinema XOX Düellosu`, Daily sonu isteğe bağlı `18:00` yerel bildirim — `Faz 1` |
