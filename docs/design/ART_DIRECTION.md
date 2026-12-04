# CROSSCUT — ART DIRECTION & ANTI-SLOP SPECIFICATION

Bu doküman Crosscut’ın App Store vitrin kartları, 35mm paylaşım bileti ve `Vizyondakiler` ekranı için bağlayıcı sanat yönetimi standardıdır. Amaç; jenerik dark-mode şablon görüntüsünü tamamen yok edip **Criterion Collection, MUBI, A24, NYT Games ve Letterboxd** kalibresinde keskin, basılı-editoryal ve akılda kalıcı bir sinema oyunu kimliği kurmaktır.

---

## 1. KESİN YASAKLAR (ANTI-SLOP KARA LİSTESİ)

Aşağıdaki kalıplardan **tek biri bile** üretilen görselde veya ekranda varsa çıktı otomatik olarak **RED** sayılır:

1. **Üstteki Minik Hap Rozet (Eyebrow Pill) Yasağı:** Başlığın üstünde yuvarlatılmış çerçeveli `CROSS·CUT · SİNEMA DÜELLOSU` veya `SÜRE İŞLİYOR · 12 SANİYE` gibi hap rozetleri ASLA kullanılmaz.
2. **Ortalanmış 3 Katmanlı Başlık Kalıbı Yasağı:** `Ortalanmış serif başlık` + `alt satır altın italik` + `altında 2 satır soluk gri paragraf` düzeni YASAKTIR. Manşet kendi başına 2–4 kelimede vurur; alt açıklama paragrafı eklenmez.
3. **Siyah Üstüne Çamurlu Altın Radial Glow Yasağı:** Tüm kartlarda aynı `#0B0D12` zemin + tepeden vuran bulanık kahverengi-altın radial gradient kullanılmaz. Kartlar App Store arama şeridinde birbirinden ayrışan **keskin renk blokları (color blocking)** taşır.
4. **Ölü Boşluk & Küçültülmüş Kutu Yasağı:** Başlık ile oyun alanı arasında %20+ boşluk bırakıp oyunu altta yuvarlatılmış bir kutunun (`border-radius: 24px`) içine hapsetmek YASAKTIR. Oyun mekaniği tuvalin **en az %65–75’ini** domine eder; gerekirse alt veya sağ kenardan cesurca taşar (bleed).
5. **Yazının Üstünden Geçen Lazer / Glow Çizgisi Yasağı:** Parlayan, bulanık (`blur`/`drop-shadow`) çapraz lazer ışınları film başlıklarının üstünden ASLA geçmez. Zafer hattı yalnızca net, yüksek kontrastlı kenar kilidi ve okunaklılığı %100 koruyan mimari işaretlerle gösterilir.
6. **Ayar Menüsü Görünümlü Vitrin Kartı Yasağı:** App Store kartlarında alt alta dizilmiş gri metin kutuları ("Üç farklı mod" listesi, "İnternetsiz" ayar listesi) YASAKTIR. Her kart **canlı bir oyun anı** veya **gerçek bir sinema objesi** gösterir.
7. **Kendini Açıklayan Çöp Metin Yasağı:** Paylaşım kartının altına `"Spoiler içermeyen 35mm sinema bileti"` gibi ne olduğunu anlatan metinler veya uzun `apps.apple.com/...` URL’leri YASAKTIR. Tasarım ne olduğunu yazmadan hissettirir.
8. **Sistem Çöpü Yasağı:** `09:41`, pil, Wi-Fi, şebeke, Dynamic Island, telefon çerçevesi ve ticari marka riski taşıyan `Oscar` kelimesi YASAKTIR.

---

## 2. RAKİP BENCHMARK SENTEZİ (NE ALIYORUZ?)

- **NYT Games & Wordle (Dönüşüm & Viralite):** Düz, cesur, sıfır-glow renk blokları; sıcak gazete kâğıdı / yüksek kontrastlı mürekkep dili; ilk saniyede anlaşılan dev ızgara; gereksiz süssüz paylaşım eseri.
- **Criterion Collection / MUBI / A24 (Sinema Kimliği):** Sola yaslı İsviçre/editoryal ızgara, bıçak gibi `1px` ayırıcı çizgiler, iri sıra numaraları (`01`, `02`), keskin köşeler (`0–4px`), poster ciddiyeti.
- **Chess.com & Block Blast! (App Store Vitrini):** Arama sonucunda yan yana duran ilk 3 kartın birbirine karışmaması için **zıt zemin kontrastı** (açık kemik kâğıt ↔ mutlak siyah ↔ sıcak projeksiyon sarısı/bordo) ve ekrana hücum eden yakın plan oyun sahnesi.

---

## 3. TASARIM SİSTEMİ & TOKENLAR (BASKI / EDİTORYAL DİL)

### Renk Paleti (Sıfır Çamurlu Gradient)
- **Archival Paper (Sıcak Kâğıt):** `#F2ECE0` — App Store Dark Mode’da kaydırmayı durduran ana kontrast zemini.
- **Ink Black (Matbaa Siyahı):** `#0B0C10` — Kâğıt üstü jilet tipografi ve koyu kart zemini.
- **Cinema Vermilion (Klaket / REC Kırmızısı):** `#D93829` — Yalnızca aciliyet (`00:03`), kayıt noktası ve kritik vurgu.
- **Projector Ochre (Sinema Altını):** `#D49B2A` — Parlak neon sarı değil, mat baskı altını; `X` taşı ve zafer vurgusu.
- **Celluloid Cobalt (Soğuk Mavi):** `#2E6F95` — Rakip `O` taşı (mat baskı tonu, neon cyan değil).
- **Hairline Rules:** Açık zeminde `rgba(11,12,16,0.16)`, koyu zeminde `rgba(242,236,224,0.16)`.

### Tipografi & Hizalama
- **Başlıklar:** `Newsreader` (Bold/Medium, **sola yaslı**, `line-height: 0.94`, `letter-spacing: -0.03em`). Maksimum **2–4 kelime**. Alt paragraf **YOK** (gerekirse en fazla tek satır `JetBrains Mono` teknik damga, ör. `3×3 · 12 SN`).
- **Teknik / Veri:** `JetBrains Mono` (büyük harf, `0.12em` harf aralığı, tabular-nums).
- **Köşe Yarıçapları:** Dış çerçeve/bilet `0px–4px` (keskin baskı hissi), ızgara karoları `6px–8px`. `rounded-2xl` / `rounded-3xl` yasak.

---

## 4. APP STORE 5 KARTLIK YENİ VİTRİN MİMARİSİ (COLOR-BLOCKED)

İlk 3 kart App Store arama sonucunda yan yana görünür; bu yüzden **Kâğıt → Siyah → Kurşun/Kâğıt** ritmiyle hem Light hem Dark Mode’da maksimum kontrast üretir:

### Kart 1 — Arama Kancası (Zemin: Archival Paper `#F2ECE0`, Metin: `#0B0C10`)
- **Sol üst manşet (sola yaslı, alt paragraf yok):**
  - TR: `İki ipucu.` / `Tek film.`
  - EN: `Two clues.` / `One film.`
- **Görsel (%72 ekran alanı, sağ ve alt kenara taşan cesur yakın plan):**
  - Keskin matbaa siyahı (`#0B0C10`) 3×3 oyun tahtası sağ-alttan kadraja büyük girer.
  - `D. Fincher × 2010+` (`Gone Girl`), `D. Villeneuve × Suç` (`Sicario`), `C. Nolan × Bilim Kurgu` (`Interstellar`) — çapraz 3’lü kareler keskin `#D49B2A` dolgu + siyah tipografi ile kilitli (metnin üstünden geçen lazer **YOK**, %100 okunaklı).
  - Sol üstte ince `1px` çizgi altında tek teknik etiket: `CROSS·CUT · 12 SN`.

### Kart 2 — Zaman Baskısı & Hızlı Arama (Zemin: Ink Black `#0B0C10`, Vurgu: `#D93829`)
- **Sol üst manşet:**
  - TR: `12 saniyen` / `var.`
  - EN: `12 seconds` / `on the clock.`
- **Görsel:**
  - Sağ üstte dev monospaced kırmızı **`00:03`** (`#D93829`) ve `● REC`.
  - Altta büyük, çerçevesiz, kenardan kenara uzanan canlı arama sahnesi: `DENIS VILLENEUVE × BİLİM KURGU` kesişim şeridi, `Bla|` yazılırken anında öne çıkan **`Blade Runner 2049 (2017)`** satırı ve net tek dokunuş onay barı.

### Kart 3 — Ters Kadraj / İki Film Ortak Oyuncu (Zemin: Deep Slate `#141923` + Keskin Kâğıt Kartlar)
- **Sol üst manşet:**
  - TR: `İki film.` / `Ortak yıldız.`
  - EN: `Two films.` / `One star.`
- **Görsel (Ayar listesi DEĞİL — doğrudan mekanik görseli):**
  - İki büyük basılı sinema fişi çapraz/eksenel kesişiyor: **`INCEPTION (2010)`** `×` **`OPPENHEIMER (2023)`**.
  - Kesişim karesinde kalın damga gibi kilitlenmiş sonuç: **`CILLIAN MURPHY`** (altında 2. bir canlı örnek kare daha).

### Kart 4 — Günün Kadrajı & 35mm Bilet (Zemin: Archival Paper `#F2ECE0`)
- **Sol üst manşet:**
  - TR: `Her gün` / `tek tahta.`
  - EN: `One board.` / `Every day.`
- **Görsel:**
  - Arkada kâğıt dokusuna gömülü ince kesikli perforasyon, ortada **gerçek dikey 35mm mat siyah sinema bileti** (`NO. 31`, mimari 3×3 ızgara, büyük `7/9` skoru, `12 GÜN SERİ`).

### Kart 5 — Katalog & Çevrimdışı Manifesto (Zemin: Ink Black `#0B0C10`, Tipografik Poster)
- **Görsel (Ayar listesi DEĞİL — A24/Criterion tipografik duvarı):**
  - Arka planda düşük opaklıklı (`0.12`) dev kaydırılmış film kataloğu dizini (`SE7EN · ARRIVAL · HEAT · PARASITE · CHINATOWN · STALKER · DUNE...`).
  - Ön planda büyük, sola yaslı editoryal manifesto:
    - TR: `1.000+ yapım.` / `Reklam yok.` / `İnternet yok.`
    - EN: `1,000+ titles.` / `No ads.` / `No signal needed.`
  - En altta tek satır keskin `1px` çerçeveli film şeridi özeti: `KLASİK · TERS KADRAJ · KONSEPT · GÜNLÜK`.

---

## 5. 35MM GÜNLÜK PAYLAŞIM KARTI (`dailyCardCanvas.ts` — ZERO SLOP)

- **İki boyut:** `1080×1920` (Story — üst/alt güvenli alan bırakılmış) ve `1080×1080` (Kare).
- **Fiziksel Bilet Estetiği:**
  - Dış zemin: Mat karanlık (`#090A0D`); ortada keskin **Archival Paper (`#F2ECE0`)** dikey sinema bileti (`border-radius: 4px`, sağ-sol ortada gerçek yarım daire bilet çentiği ve perfore kesik çizgi).
  - **Üst şerit (`JetBrains Mono`):** Sol `CROSS·CUT` · Sağ `NO. 31`.
  - **3×3 Izgara (Emoji `X` Yasağı!):** Mimari, keskin köşeli (`4px`) sinema kadrajı kareleri:
    - Doğru kare = dolu `#0B0C10` + ince `#D49B2A` merkez vizör nişangâhı / minimalist köşe işareti.
    - Boş/kaçırılan kare = yalnızca ince `1.5px` çerçeve + ortada küçük `+`.
  - **Alt Koparma Koçanı (Perforasyon altı):**
    - Sol: Dev `Newsreader` skor — **`7/9`**.
    - Sağ (hizalı mono): **`12 GÜN SERİ`** / **`12 DAY STREAK`**.
  - **Yasaklananlar:** `"Spoiler içermeyen 35mm sinema bileti"` satırı YOK. Uzun `apps.apple.com/app/...` URL’si görselde YOK.

---

## 6. `VİZYONDAKİLER` (`GameSelectScreen.tsx`) — EDİTORYAL SİNEMA PROGRAMI

- **Liste Yapısı:** Kart kutuları yerine kenardan kenara **`1px` saç teli çizgilerle (`border-b`)** ayrılan editoryal festival/sinema programı listesi (`0–4px` keskin köşeler).
- **Her Satırın Anatomisi:**
  - **Sol:** `JetBrains Mono` sıra numarası (`01`, `02`, `03`...) — tamamlandıysa `#D49B2A` dolu mühür noktası.
  - **Orta:** Tahtanın **gerçek özgün başlığı** (`Newsreader`, mod adını asla başlık olarak tekrar etmez!) + altında tek satır sade meta (`Klasik · Orta · Nolan vs Tarantino vs Scorsese` — sıfır hap rozet!).
  - **Sağ:** Küçük `3×3` nokta-matrisi (çözülmediyse soluk ızgara, çözüldüyse altın dolu iz) + ince ok.

---

## 7. SELF-CHECK KAPISI (TESLİMDEN ÖNCE ZORUNLU)

1. Üstte hap rozet veya alt paragraf var mı? (Varsa **SİL**.)
2. Tüm 5 App Store kartı aynı koyu renkte mi? (Öyleyse **RED**, Kart 1 ve 4 açık kâğıt `#F2ECE0` olacak.)
3. Herhangi bir çizgi/parıltı film adının üstünden geçiyor mu? (Geçiyorsa **RED**.)
4. Kart 3 veya Kart 5 bir ayar/özellik listesi gibi mi görünüyor? (Öyleyse **RED**.)
5. Paylaşım kartında `"spoiler içermeyen..."` metni, uzun Apple URL’si veya iri karikatürize `X` kutuları var mı? (Varsa **RED**.)
6. `Vizyondakiler` ekranında mod adını başlık olarak tekrar eden tek bir satır veya çift hap rozet var mı? (Varsa **RED**.)
