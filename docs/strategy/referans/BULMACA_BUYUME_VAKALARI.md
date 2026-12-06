# 12 — Bağımsız Bulmaca/Trivia Vaka Analizleri, Büyüme Skorları ve TRIZ Çelişki Çözümleri

**Tarih:** 6 Aralık 2026  
**Kullanılan Çerçeveler:** `deep-research-and-reverse-intel`, `growth-seo-aso-and-pricing`, `cold-start-problem`, `contagious` (STEPPS), `lean-analytics`, `marketing-loops`, `referrals`, TRIZ Çelişki Matrisi.  
**Epistemik Kural:** Yalnızca doğrulanmış mekanizmalar ve birincil kaynak verileri karar dayanağıdır; doğrulanamayan sektör tahminleri açıkça hipotez olarak ayrılmıştır.

---

## 1. 8 Gerçek Dünya Vaka Analizi (Başarı + Çöküş Otopsileri)

### Vaka 1 — Immaculate Grid → Sports Reference (`2023–2026`) `[A/B]`
- **Ne Oldu:** Bağımsız geliştirici Brian Minter Nisan 2023'te 3×3 spor ızgarası çıkardı; haftalar içinde >100.000 günlük oyuncuya ulaştı ve Temmuz 2023'te Sports Reference LLC tarafından satın alındı.
- **Büyüme Mekaniği (3 Kilit Parça):**
  1. 10 saniyede anlaşılan 3×3 kural (Satır A × Sütun B), ama yüksek ustalık tavanı (**Rarity Score** — daha nadir doğru cevap = statü).
  2. Spoiler'sız 3×3 emoji ızgarası + nadirlik özeti (sosyal medyada övünme / öz-alaycı paylaşım parası).
  3. **Kısa günlük kıtlık + sonsuz arşiv + veri derinliği:** 3 dakikalık günlük ritüel bittiğinde kaçırılan karelerin geçerli cevap listesi ve oyuncu arşivleri keşif tavşan deliği yaratır.
- **Crosscut Çevirisi:** Şu an Crosscut'ta Daily Reel kaçırılan karelerde `ReviewAnswersSheet` kilitli olduğu için bu keşif döngüsü **tamamen kırık** (`GameView.tsx:288-294`, `XoxBoard.tsx:279`). Üstelik `boxOfficeCategory` %90.8 boş olduğu için Rarity/Cult katmanı çöküyor. Onarım = Daily Review + CC0 `sitelinksCount` nadirlik + arşiv.

### Vaka 2 — Cine2Nerdle Battle & Northernlion / Twitch (`2023–2026`) `[A/B]`
- **Ne Oldu:** Tek kişilik günlük sinema oyunu *Cine2Nerdle*, gerçek zamanlı 1v1 film bağlama (`Battle`) modunu açtıktan sonra Twitch yayıncısı Northernlion ("The Dles" yayın kuşağı) ve diğer yayıncılar (Ludwig, Squeex) üzerinden patladı. Ortalama oturum süresi **8 dk 15 sn** (tek kişilik *Actorle* 1 dk 57 sn, *MovieGrid* 2 dk 30 sn).
- **Neden Yayıncı Dostu Oldu?** Kısa süre baskısı, rakibi köşeye sıkıştırma ("kill-shot"), yanlış hamlede panik klipleri ve izleyicinin sohbetten *"Şunu yaz!"* diye katılabilmesi.
- **Bıraktığı Dev Boşluk:** Native iOS/Android uygulaması yok, web reklam yığınıyla dolu, yeni gelenler ansiklopedik oyuncular karşısında 15 saniyede eziliyor.
- **Crosscut Çevirisi:** 12 saniyelik saat zaten aynı Twitch/Reels panik enerjisine sahip. Maskeli yayıncı oda kodu + iOS/Web çapraz düellosu + taktik 3×3 geometri (sadece köşeleri ve bloklamayı bilen oyuncu ansiklopedi kurdunu yenebilir) ile bu boşluğu doğrudan doldururuz.

### Vaka 3 — Cinematrix (Vulture) & Framed.wtf (`2022–2026`) `[A/B]`
- **Ne Oldu:** *Framed.wtf* aylık 3.1M–4.8M ziyaret bandında günlük 2–5 dakikalık kahve/metro ritüeli kurdu. *Vulture Cinematrix* (3×3 film ızgarası + Rarity Score), yönetmen/oyuncu konuk videolarıyla (ör. Edgar Wright videosuyla çift haneli trafik sıçraması) ve yüksek nitelikli sinefil sponsorluklarıyla (Criterion Collection, Hulu, Focus Features, Shudder) medya motoruna dönüştü.
- **Crosscut Çevirisi:** Tek tek film isimlerinin tartışıldığı kısa sinema videoları ve Letterboxd/X sinefil içerik üreticilerinin günlük/özel tahta oynaması en düşük maliyetli organik kaldıraçtır.

### Vaka 4 — Wordle & NYT Games (`Connections` Çapraz Döngüsü) `[A]`
- **Ne Oldu:** Josh Wardle'ın 90 oyuncudan milyonlara sıfır pazarlama bütçesiyle çıkışı üç direğe oturuyordu: (1) günde tek ortak bulmaca (yanmayı önleyen yapay kıtlık), (2) 3 dakikada biten döngü, (3) cevabı belli etmeden mücadele hikâyesini anlatan spoiler'sız paylaşım kartı. NYT sonrasında `Connections` ile haftalık oyuncuların yarısından fazlasını tek günde birden fazla oyuna taşıdı.
- **Crosscut Çevirisi:** Crosscut'ta da *Daily Reel (1 hak/gün) → 12 sn Düello → Ters Kadraj → Konsept* zinciri hazır. Eksik olan, paylaşım kartının **tıklandığı anda aynı tahtayı oynatması**.

### Vaka 5 — Lichess vs. Chess.com (Anti-Reklam / Anti-P2W Topluluk Kalesi) `[A/B]`
- **Ne Oldu:** Chess.com ölçek, yayıncı sponsorlukları, abonelik duvarı ve reklamlı ücretsiz katmanla liderleşirken; Lichess sıfır reklam, sıfır paywall, sıfır takip ve hesap açmadan tıklayıp oynanan `/game/<id>` linkleriyle kopyalanamaz bir sadakat kalesi kurdu.
- **Kritik Stratejik Ders:** Kâr marjını reklama, coin'e ve ücretli jokere bağlamış rakipler (CinemaXOX, Actorle, CineNerdle), Lichess'in "sıfır reklam, sıfır P2W" vaadini iş modelleri bozulmadan **taklit edemez**. Bu konumlandırmayı coin veya reklam ekleyerek bozmak sürdürülemez maliyet ve itibar riskidir.

### Vaka 6 — Gartic Phone / Codenames.game / Skribbl.io / JKLM.fun (Sıfır Kurulum Link Yayılımı) `[A]`
- **Ne Oldu:** Hiçbiri App Store reklamına bağımlı kalmadan patladı. Tek mekanizma: Ev sahibi 1 oda açar → URL'yi Discord/WhatsApp/yayın sohbetine bırakır → masadaki 2–10 kişi uygulama indirmeden **3–5 saniyede** maça girer (K-faktörü sıfırdan mevcut sohbet grafiğiyle beslenir).
- **Küresel Platform Gerçeği (`B`):** Küresel mobil kullanıcıların büyük çoğunluğu Android kullanır; iki arkadaşın aynı marka telefona sahip olmaması çok yaygındır. Yalnız iOS oda linki yarım kalır; **iPhone + Oynanabilir Web Linki (`?ch=` + `/room/`)** doğrudan çapraz yayılım motorudur.

### Vaka 7 — QuizUp (`2013–2021`), Sportrix (`2023–2024`) ve CineQuizz (`2025`) Başarısızlık Analizleri `[A/B]`
Üç yapısal büyüme riskini kanıtlayan üç gerçek vaka:
1. **QuizUp (70–100M kayıt, $27M yatırım → kapanış):** Aşırı parçalanmış canlı kuyruklarda (<niş kategoriler>) kullanıcılar **boş eşleşme ekranına** düştü; boşluğu gizlice botlarla doldurunca topluluk güveni zedelendi; canlı sunucu maliyeti monetizasyonu aştı ve ürün kapandı.
2. **Sportrix (2.277 ABD oyu → 1★ düşüşü):** Veri tabanı güncellenmeyip 2024–2026 cevaplarını "Yanlış" saymaya başlayınca oyuncular *"doğru cevabımı yanlış saydı, sildim"* diyerek terk etti. **Doğrudan Uyarı:** Crosscut'taki `10` Oscar/yıl hatası ve `%90.8` boş `boxOfficeCategory` bizim kendi Sportrix riskimizdir!
3. **CineQuizz (v1.0.1 → 10 günde terk):** Bot/asenkron yedeği olmayan saf canlı kuyruk açılışta `"Serveurs vide"` (boş sunucu) verip etkileşimini yitirdi.

### Vaka 8 — App Store Yerelleştirme & Apple Review (`2.3.3`, `4.8`, `5.1.1(v)`, `1.2`) `[A]`
- **Yerelleştirme:** Native Başlık (30 karakter) ve Alt Başlık (30 karakter) Apple arama algoritmasının en yüksek ağırlıklı alanlarıdır; İngilizce kopyala-yapıştır bırakan uygulamalar yerel arama niyetini rakiplere hediye eder.
- **Guideline 2.3.3:** Her desteklenen cihaz boyutu için ekran görüntülerinin yarısından fazlası **gerçek uygulama UI'ını** göstermeli; uygulamada olmayan buton/meta veri eklenmiş mockup'lar ret riskidir (bizim `02-clock.png`).
- **Guideline 4.8:** Uygulama içinde herhangi bir 3. parti/sosyal giriş (Google vb.) sunulursa eşdeğer **Sign in with Apple** zorunludur (`Ios` pakette Google OAuth UI olmaması bu kilidi sıfırlar).
- **Guideline 5.1.1(v):** Hesap/sunucu kimliği oluşturan her uygulama içinde kalıcı hesap silme adımı bulunmalıdır.
- **Guideline 1.2 (UGC):** Kullanıcıların birbirine açık alanda serbest metin (oda başlığı, serbest takma ad) göstermesi raporla/engelle + moderasyon + `12+/13+` yaş sınırı doğurur.

---

## 2. Aktive Edilen Büyüme Çerçeveleriyle Mevcut Durum Skorlaması

### 2.1 `cold-start-problem` Skoru: **`3 / 10` → Hedef `9 / 10`**
- **Neden 3/10?** Ürün genel pazara atılmış; iOS oyuncusu Web arkadaşıyla bağlanamıyor; Web'de Android/Masaüstü ziyaretçiye `IosLaunchModal` duvarı çıkıyor; hızlı eşleşme 4 kuyruğa bölünmüş durumda (`q:CLASSIC`, `q:REVERSE_CAST`, `q:CINE_CONCEPT`, `q:RANDOM`), soğuk başlangıçta boş kuyruk üretiyor.
- **9/10 Reçetesi:**
  - **Atomik Ağ:** WhatsApp/iMessage'da **2 kişilik sinema arkadaşı çifti** (genellikle 1 iOS + 1 Android/Desktop) veya küçük 5–10 kişilik film grubu.
  - **Zor Taraf (Hard Side):** Odayı veya Günlük meydan okumayı başlatıp linki atan **"Ev Sahibi Sinefil"**.
  - **Sihirli An (Magic Moment):** Linke tıklayan arkadaş <4 saniyede sıfır üyelik duvarıyla tahtaya girer, 12 sn baskıyla oynar ve maç sonu **Rövanş** tuşuna basar.

### 2.2 `contagious` (STEPPS) Skoru: **`4 / 12` (`4-5 / 10`) → Hedef `10 / 12` (`9 / 10`)**

| STEPPS Sürücüsü | Bugün (`0–2`) | Kök Neden | Dalga 0–2 Yükseltme Hamlesi → Hedef `2` |
|---|---|---|---|
| **S — Social Currency** (Sosyal Para Birimi) | `1` | Cult Score var ama PNG kartında yok; paylaşım metninde seri yok | PNG'de + metinde `Cult Score` + `Seri` + *"Nadir Seçim"* damgası (`2`) |
| **T — Triggers** (Tetikleyiciler) | `1` | Günlük sayaç yalnız uygulama içinde; hatırlatıcı yok | `18:00 / 21:00` yerel günlük bildirim seçeneği + `"Akşam Seansı"` canlı penceresi (`2`) |
| **E — Emotion** (Yüksek Uyarım) | `1` | İlk maçta panik/kafa karışıklığı, zafer dışı bağ kurulamıyor | `?ch=` ile **"Arkadaşını Yendin mi?"** kafa kafaya skor düellosu & son saniye gerilimi (`2`) |
| **P — Public** (Görünürlük) | `1` | Spoiler'sız 3×3 ızgara var ama iOS paylaşım linki oynanamıyor | Tıklanabilir `?ch=` / `/room/CODE` oynanabilir önizlemeli OG linki (`2`) |
| **P — Practical Value** (Pratik Fayda) | `0` | Yanlış cevap öğretici değil; `ReviewAnswersSheet` Daily'de kırık | Kriter-bazlı yanlış cevabı açıklama + çalışır `ReviewAnswersSheet` film önerisi (`2`) |
| **S — Stories** (Hikâye) | `0` | Paylaşımda sadece skor var, maç hikâyesi yok | *"Kıran kırana Foto-Finiş"* / *"9/9 Taktik Kilit"* tek satır maç anlatısı (`0→1`) |

### 2.3 `lean-analytics` Skoru: **`1 / 10` (Kör Uçuş) → Hedef `9 / 10`**
- **Mevcut Aşama:** **Stickiness (Tutunma).** *(Şu an Virality veya Revenue aşamasında DEĞİLİZ — tutunma kanıtlanmadan ücretli kullanıcı çekmek delik kovaya su doldurmaktır.)*
- **Kör Nokta:** Vercel Web Analytics hâlâ prod'da kapalı (`"webAnalytics": false`); `IosLaunchModal` dönüşüm verisini zehirliyor; ilk 60 saniye tamamlama oranı bilinmiyor.
- **Dalga 0–2 OMTM (One Metric That Matters):**
  - **OMTM #1 (Aktivasyon — Dalga 0):** **İlk Maçı Tamamlama Oranı** *(İlk ziyaretten 1. maç bitişine ulaşan ziyaretçi %'si)* · **Karşı Metrik:** Hemen çıkma / sayfa terk süresi · **Kumda Çizgi:** ≥ %45 (altındaysa onboarding/ilk tahta sadeleştirilir).
  - **OMTM #2 (Tutunma — Dalga 1):** **D1 & D7 Geri Dönüş Oranı** (Daily Reel veya 2. gün tekrar oturumu) · **Karşı Metrik:** `ReviewAnswersSheet` kullanımı + hatalı yanıt terk oranı · **Kumda Çizgi:** D1 ≥ %30, D7 ≥ %12.
  - **OMTM #3 (Viral Döngü — Dalga 2):** **Davet/Meydan Okuma Bağlantısı K-Dönüşümü** (`?ch=` veya `/room/` linkini açıp en az 1 hamle yapan / tamamlayan davetli oranı) · **Karşı Metrik:** HTTP 429 / Redis `busy` hata oranı (%0.5 altı).

---

## 3. 5 Çelişkili TRIZ Buluşsal Çözüm Matrisi (Sıfır Taviz Mimarisi)

Aşağıdaki 5 çelişki *"ya o ya bu"* uzlaşmasıyla değil, ayrıştırma ilkeleri (zaman, mekân, parça-bütün, tersine çevirme, kendi kendine hizmet) ile çözülmüştür:

| # | Çelişki | Reddedilen Zayıf Uzlaşma | TRIZ Buluşsal Çözümü (Crosscut Mimari Karşılığı) |
|---|---|---|---|
| **1** | **Derin Sinefil İtibarı** ↔ **İlk 60 Sn Erişilebilirlik** | CinemaXOX tarzı çoktan seçmeli buton (`Multiple Choice` koltuk değneği) koyup taktik ruhunu zedelemek | **Zaman & Parça-Bütün Ayrıştırması:** <br>1) `career_matches === 0` iken `RANDOM` kilidi kapalı: 1. maç yalnız `CLASSIC` + `CAYLAK` önceden doğrulanmış **10 "Starter Frame" tohumu**.<br>2) `ShotClock` bileşenini bozmadan yalnız 1. maç 1. turda sayaç **ilk hücre dokunuşunda başlar**.<br>3) Kırık `boxOfficeCategory` (%90.8 boş) yerine **Wikidata CC0 `sitelinksCount`** ile aynı kare hem 10p gişe filmiyle kazanılabilir hem 22p kült filmle Foto-Finiş çevirir.<br>4) Arızalı `ReviewAnswersSheet` onarılıp kaçırılan karelerde 3 kademeli (`Gişe Çapası / Festival / Kült Efsane`) keşif sunarak yenilgiyi film önerisine dönüştürür. |
| **2** | **<50 DAU Boş Lobi** ↔ **<4 Sn Canlı Rekabetçi Vaat** | QuizUp/CineQuizz gibi sonsuz boş bekleme odası VEYA botları insan diye yutturma hilesi (Anayasa/etik ihlali) | **Zaman Ayrıştırması + Tersine Çevirme ("35mm Hayalet Makara"):**<br>1) 4 ayrı hızlı kuyruk (`q:CLASSIC`, `q:REVERSE_CAST`, `q:CINE_CONCEPT`, `q:RANDOM`) yerine <500 DAU'da tek **`q:ANY`** kuyruk.<br>2) **4 saniye içinde** canlı rakip çıkmazsa 1 tek hafif okuma ile önceki gerçek insan maçlarından kaydedilmiş ~400 B **"35mm Hayalet Makara" (`[KAYITLI SİNEFİL · @handle]`)** başlatılır — gerçek insan zevki ve `answerSeconds` temposu istemcide `src/core` üstünde oynar, Redis'te 650 komut yerine **1 okuma** harcar!<br>3) Günde **2×15 dk "Akşam Seansı"** canlı penceresi ile küçük kitle aynı anda buluşturulur.<br>4) `winner !== null` anında polling durur, `rooms-list` CDN'de 4 sn cache'lenir, CGNAT `allow()` IP yerine oturum özetine (`sid:${h}`) taşınır. |
| **3** | **0 Reklam / 0 P2W Lichess Kalesi** ↔ **Sürdürülebilir Gelir (`v1.2+`)** | Coin, enerji barı, zorunlu reklam, abonelik duvarı veya `+15s` P2W joker satmak | **Sistem/Üst-Sistem Ayrıştırması ("35mm Arşiv & Salon Ev Sahibi Kartı"):**<br>Çekirdek düello, bugünkü Günlük, 1v1 odalar ve adalet sonsuza dek %100 ücretsiz. Tek seferlik **`$4.99` Ömür Boyu Kart** (sıfır abonelik, sıfır ad-SDK):<br>1) 2 KB CSS + WebAudio Film-Stoğu temaları (*Ilford HP5 Siyah-Beyaz, Technicolor 1954, Criterion Mat* + özel 35mm paylaşım çerçevesi).<br>2) **365 Günlük "Günün Kadrajı" Arşivi + Derin İstatistik** (deterministik üretildiği için 0 sunucu maliyeti!).<br>3) **Jackbox Modeli Salon Ev Sahibi:** 4–8 kişilik arkadaş turnuvası/kupa odası açma — **davet edilen tüm arkadaşlar %100 ücretsiz girer** (monetizasyon viral kanala dönüşür). |
| **4** | **iOS `4+` & Sert Apple Review (`4.8` / `1.2`)** ↔ **iPhone ↔ Android/Web Viralliği** | iOS'a Google OAuth + serbest metin sohbet/oda adı sokup 13+/4.8/1.2 retleri yemek | **Mekân Ayrıştırması + Aracı Köprü:**<br>1) iOS paketten Google OAuth fiziksel olarak dışarıda tutulur (Keychain misafir veya ileride yalnız Sign in with Apple → `4.8` sıfır).<br>2) iOS + açık odalarda **serbest metin oda adı kaldırılır**; yapısal rozetler (`CLASSIC · SEYİRCİ · 12s · #CODE`) + küratörlü sinefil çağrı adları kullanılır → **Apple 1.2 UGC muafiyeti + `4+` korunur**.<br>3) Web'de Android/Masaüstü ziyaretçiyi kilitleyen `IosLaunchModal` kaldırılır; yerine `?ch=` durumsuz meydan okuma köprüsü konur (iOS `v1.0.1` offline oyuncusu bile Android arkadaşına oynanabilir düello atar). |
| **5** | **Haftalık İçerik Tazeliği (`2020–2026` Küresel Vizyon)** ↔ **Tek Geliştirici + Wikidata CC0** | Elle film dosyası yazmak veya IMDb/TMDB lisanslı veriye bulaşmak | **Kendi Kendine Hizmet + Doğrulanmış Küresel Çekim:**<br>1) İki haftada bir çalışan GitHub Action **`sync-wikidata-catalog.mjs`** SPARQL (CC0) ile: doğrulanmış küresel vizyon filmlerini (`P577>=2020`, `sitelinks>=15`) ve `sitelinksCount` + nesnel Konsept etiketlerini çeker, `npm test` çalıştırıp PR açar (**5 dk incele-birleştir**; `STATUS.md:102` gereği küresel katalog korunur).<br>2) Web'de sonuçsuz aramalar anonim **`catalog:miss:{norm}`** sayacına düşer; bir sonraki derleyici Top 25 eksik küresel filmi otomatik tamamlar.<br>3) 30 günlük önceden pişirilmiş Günlük manifesti ile sürüm desync'i sıfırlanır. |
