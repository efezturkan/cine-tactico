# 16 — CEO Raporu: Sorun Ne, Rakipler Nerede, Nasıl Kazanırız, "AI Slop"tan Gerçek Oyuna Nasıl Geçeriz

**Tarih:** 6 Aralık 2026 · **Kapsam:** Yalnız strateji. Uygulama koduna dokunulmadı.
**Önceki belgeler:** [04_45_BOYUT_DENETIMI.md](04_45_BOYUT_DENETIMI.md) (45 boyutlu tablo ve §9 doğrulama), [referans/REKABET_ISTIHBARATI.md](referans/REKABET_ISTIHBARATI.md), [referans/PAZAR_HARITASI.md](referans/PAZAR_HARITASI.md), [02_URUN_VE_GTM_STRATEJISI.md](02_URUN_VE_GTM_STRATEJISI.md). Bu belge onların yerine geçmez, karar katmanıdır.
**Kanıt etiketleri:** `[A]` bu turda canlı üründe veya kodda doğrudan gördüm · `[B]` Aralık 2026 rakip arşivi (docs 11/14/CI) · `[C]` çıkarım · `[D]` bilgi yok.
**Bu turda yaptıklarım:** canlı siteyi 1440 ve 390 px'de açıp oynadım, katalogu 47 ünlü başlıkla yokladım, rakip ekran görüntülerini yan yana okudum; `unslop-ui`, `game-feel`, `competitive-brief`, `lean-analytics`, `cold-start-problem`, `contagious` skill'lerini çalıştırdım. Hareket, ses ve dokunsal hissi ekran görüntüsüyle ölçemedim (§2.4).

---

## 0. Tek Sayfa Özet (CEO Cümlesi)

**Teşhis:** Crosscut'ın motoru ve tasarım disiplini ciddi, ama dört şey onu şu an kazanamaz hale getiriyor: (1) hiçbir gerçek oyuncu oynamadı, (2) oyun, cevabı bilen kişiye "yok" diyor, (3) görsel dil kategorideki herkesle aynı (koyu zemin, altın vurgu, film şeridi) ve ekranlar fazla süslü ve açıklayıcı, (4) dağıtım ve ölçüm yok. Strateji belgeleri bu dört sorundan çok daha geniş duruyor.

**Kazanma tezi (tek cümle):** *"Arkadaşına gönderdiğin 12 saniyelik sinema düellosu."* Rakiplerin hiçbiri bunu hem ücretsiz, hem adil, hem bağlantıyla anında, hem Android ve web'de sunmuyor.

**Üç kural:**
1. **Önce güven, sonra büyüme.** Oyuncunun bildiği filme "yok" diyen bir oyunu kimseye gösterme.
2. **Önce hissiyat, sonra özellik.** Yeni mod, yeni sistem yok; mevcut düelloyu "kesme" hissi veren tek bir kimliğe bağla.
3. **Tek soru.** İlk 14 gün: *iki kişi bu düelloyu ikinci kez ister mi?* Cevap hayırsa hiçbir dağıtım işi açılmaz.

**Kimle savaşmıyoruz:** Filmed Up (ölçek, afiş ekonomisi) ve Cinematrix (Vulture dağıtımı). Onlarla aynı sahada yarışmak kaybettirir.

---

## 1. Asıl Sorun Ne? (Beş Kök Neden)

| # | Kök neden | Canlı kanıt | Etiket |
|---|---|---|---|
| 1 | **Gerçek oyuncu sayısı sıfır.** Oyunun eğlenceli ve anlaşılır olduğuna dair dış kanıt yok; her strateji bunun üstüne kurulu. | STATUS.md ve 4 belge (Doc 15 §0) | A |
| 2 | **Katalog güveni kırık.** Ürünü açıp ilk doğal cevabımı yazdım: *Artificial Intelligence × Sci-Fi* hücresine **Ex Machina**. Canlıda cevap: *"No production found with this name. Check spelling."* Hata katalogda, mesaj ise suçu yazıma atıyor. 47 ünlü başlık yoklamasında (tam başlık eşleşmesi; yazım varyantı riski var) uluslararası 34 başlıktan 5'i yok (Ex Machina, Spirited Away, Coco, Up, Wall-E); 9 Türk klasiğinin 9'u yok. *(Türk filmleri `STATUS.md:102` gereği bilinçli kapsam dışıdır; olgu yine de kayıtlı, karar Efe'de.)* | A (`[C]` varyant riski) |
| 3 | **Canlıda kırık yollar.** (a) Masaüstünde "Play vs Bot" seçip düelloya girince **online eşleşme kuyruğuna** düştüm ("Finding an opponent"); Bot'a yalnız ikinci bir "Play vs Bot Now" düğmesiyle geçilebildi. Kod okuması Doc 15 §9.1'de aynı nedeni gösteriyordu, şimdi canlıda da tekrarlandı. (b) Site her açılışta **iPhone indirme penceresiyle** kilitleniyor; web oyuncusu daha ilk saniyede "git" mesajı alıyor. | A |
| 4 | **Hissiyat jenerik ve fazla açıklayıcı** (§2). | A | 
| 5 | **Dağıtım ve ölçüm yok.** Analitik kapalı, alan adı `*.vercel.app`, paylaşım bağlantısı iOS'ta ölü, Daily UTC 00:00'a bağlı (Türkiye'de gece 03:00). | Doc 15 Boyut 23, 28, 10 | A/B |
| (6) | **Strateji kendi kendine büyüdü.** 45 boyut, 10 aşamalı huni, onlarca eşik. Karar değiştirmeyen metrik karar değil. Aşağıda yoğunlaştırdım. | Doc 15 | C |

---

## 2. "AI Slop" Hissinden Gerçek Oyun Hissine

### 2.1 Slop nedir (bu ürün için tanım)
Slop, kötü görünüm değil; **ekranın oyuncuya değil kendine konuşması**: her başlığın altında açıklama, her öğenin üstünde ikon, her yerde "durum" rozeti, hiçbir şey söylemeyen etiketler. Oyun hissi bunun tersi: **az yazı, çok tepki.** Oyuncu bir şey yapar, ekran anında ve ölçülü karşılık verir.

### 2.2 Canlı ekranlardan slop envanteri (3 ekran: ana ekran masaüstü, ana ekran mobil, düello tahtası)
`unslop-ui` kurallarıyla sayım. Rakamlar bu üç ekrandan, tam site taraması değil.

| Kural | Bulgu (ekranda gördüğüm) | Karar |
|---|---|---|
| U1 eyebrow | "35MM · 24 FPS" logo üstünde; "PICK A MODE (OPTIONAL)" mod listesi üstünde | Sil |
| U9/U10 durum rozeti ve nokta | Sürekli kırmızı **REC** noktası ve "REC · 35MM" (hiçbir canlı duruma bağlı değil); "3 Modes · Random · 12s" ve "3 Modes Random" **aynı bilgi iki rozette** | Sil, bir tane bile gerekmiyor |
| U3 alt başlık refleksi | "Cinema Duel" başlığı + "Classic, Reverse Frame, or Concept — drawn when the board opens."; logo altında "3×3 tactical cinema duel."; Daily'de "One attempt every day at UTC 00:00." | Mod kartları zaten gösteriyor; sil. Daily'de UTC bilgisini yerel saatle ver |
| U4 botsplaining | "Three in a row wins the duel." · "Find the film that fits the theme and genre." · "Click any clue header for details." · "Type at least 2 letters of the title." | Sil (XOX'u herkes biliyor; ilk maçta öğretici zaten var) |
| U11 dekoratif ikon | Düello tahtasında **her ipucu başlığının üstünde ikon** (tür, ödül, tema); mod kartlarında ikon kutuları | Başlık metni yeter; ikon yalnız anlam taşıyorsa kalsın |
| U21 ok | "Create a private room or browse open rooms →", "Private Room / Play a Friend →" | Oku sil |
| Yanlış mesaj | "No production found… **Check spelling.**" | Suçu oyuncuya atma: "Bu film kataloğumuzda yok. Bildir." + sessiz sayaç (§4, Dalga 0) |
| Dil/ton | Anayasa "Gişe, Kadraj, Düello" der (DESIGN.md §1); canlı EN sürümde "Box Office / Cinema Duel / Reverse Frame"; TR tarafı ayrı doğrulanmadı | EN sözlüğü de aynı disiplinle yaz |

**Dokunulmayacaklar (gerçek kimlik):** serif logo, film şeridi kenarı (hafif), bilet biçimli Daily kartı. Bunlar markayı taşıyor; sorun onların *üstüne* binen etiket ve rozet katmanı.

**Sayısal beklenti `[H]`:** Ana ekran bugün yaklaşık 16 ayrı yazı öğesi taşıyor (logo, 2 eyebrow, 2 rozet, başlık, alt başlık, anahtar, 2 buton, ipucu satırı, 3 mod başlığı + 3 alt satır, Daily 3 satır). Hedef: ≤ 8. Ölçüt: yeni oyuncu ilk 5 saniyede ne yapacağını bir tek eylemle anlıyor mu (playtest).

### 2.2b AI görünümü yapan ikinci katman: görseller
- Canlıda profil avatarı **fotogerçekçi bir AI portresi** (gözlüklü yüz, klaket desenli çerçeve). Bunu da slop sayarım: jenerik AI yüzü, bir de gerçek bir kişiye benzeme riski var. Benzerlik ve kişilik hakkı açısından gözden geçirilmeli `[C]`; kimlik kararı için §2.3.
- Rastgele takma adlar ("SceneFox", "SandWanderer") makine üretimi hissi veriyor; arkadaşla oynarken gerçek isim/kullanıcı adı çok daha iyi çalışır.

### 2.3 Gerçek oyun hissi: kimlik (tek fikir)
**Kategori klişesi:** Koyu zemin + altın vurgu + film şeridi. CinemaXOX (koyu + sarı + film şeridi tahta), Six Degrees (altın sinema), Filmed Up (siyah + kırmızı) aynı kodu kullanıyor `[B]`. Yalnız **Callback** (krem kâğıt, serif, pastel bilet kartları) ayrışıyor ve bunu fark ediyor `[B]`. Crosscut'ın koyu+altın dili bu yüzden "tasarımlı" ama **ayırt edilebilir değil**.

**Öneri: "Kesme" (the cut) kimliği.** Marka adı zaten montajdan geliyor. Oyun hissi şuna dayansın: *her hamle bir kesme.*
- **Hamle = kesme.** Film seçilince hücre sönük yerine bir "tak" ile kesilir: kısa (≤ 120 ms) sert geçiş, film adı hücrede **jenerik kartı tipografisiyle** belirir (afiş yok, IP riski yok; tipografi kimliği yaratır).
- **Sayaç = leader geri sayımı.** Düz "00:12" yerine film başı sayacı hissi (son 3 saniyede titreyen, kâğıt yanığı gibi sıcaklaşan renk). Sesle eşlen.
- **Çizgi (kazanma) = büyük kesme.** Kazanan hat tek hamlede birleşir, ekran bir kare "perde kararması" yapar; "Sahne senin!" bu an için.
- **Altın Makara (golden reel) = ödül anı, yarış değil.** Doc 15 Boyut 11: HARD×HARD maçların %70'i buna gidiyor `[A, 600 maç simülasyonu]`. Bunu tasarım olarak *nadir ve büyük* an yapmak gerekiyor; şu an sık ve hız yarışı.
- **Renk:** altını bırakmak zorunda değiliz ama zorunlu da değil. Karar için iki prototip: (a) mevcut koyu zemin + **tek** vurgu rengi (film stoku sıcak amber, altın değil), (b) Callback'e karşı koyu değil *açık kâğıt* denemesi. Playtest kazananı seçer; kafa kararı değil.

### 2.4 `game-feel` katmanı: olay → tepki tablosu (öneri, uygulanmadı)
Skill'in kademeleriyle (small/medium/large). Sayılar skill'in aralıklarından, bizim ölçümümüz değil `[H]`.

| Olay | Kademe | Tepki paketi |
|---|---|---|
| Arama kutusunda harf yazma | small | Yalnız ince tık sesi |
| Geçerli hamle | medium | 120 ms kesme geçişi + hücre jeneriği + tek "tak" sesi; sarsıntı yok |
| Geçersiz film / yanlış hücre | small | Hücre kenarında kısa kırmızı titreme, **neden uymadığını** söyle (Boyut 8) |
| Son 3 saniye | medium | Sayaç renk/titreşim, kalp atışı gibi ses |
| Süre doldu | medium | Kâğıt yanığı, "hamle kaçtı" |
| Hat tamamlama (kazanma) | large | Hat parlaması + ≤ 0.1 s duraklama + perde kararması |
| Altın Makara | large | Aynı, ayrıca benzersiz ses; nadir tutulursa değer kazanır |
| Rakip hamlesi | small | Karşı hücrede kesme, hafif farklı ton |

**Erişilebilirlik:** "azaltılmış hareket" ve "yanıp sönmeyi azalt" anahtarları zorunlu (WCAG 2.3.1: saniyede 3 flaştan fazlası yok).
**Ölçüt:** 12 saniyelik düelloda oyuncu **sesi kapalı** bile olsa hangi anın hamle, hangisinin kazanma olduğunu ayırt eder. Bu bir playtest sorusu, kod sorusu değil.

**Ölçemediklerim `[D]`:** Hareket akıcılığı, ses, dokunsal geri bildirim, geçişlerin süresi. Tarayıcı aracının gecikmesi 12 saniyelik saati oynanamaz yaptı (kendi turumda süre 12→6→3'e düştü). Gerçek bir cihazda **ekran kaydı** ile ayrıca değerlendirilmeli.

---

## 3. Rakipler: Konum, Yaptıkları, Zaafları, Yenme Planı

### 3.1 Konum haritası (iki eksen)
- **Yatay:** Tek başına bilgi sınavı ↔ İki kişilik düello.
- **Dikey:** Jenerik kimlik ↔ Güçlü kimlik.

| | Tek başına | Düello |
|---|---|---|
| **Güçlü kimlik** | **Callback** (krem editoryal + takvim + yaratıcı devralma), Filmed Up (afiş kimliği) | *Boş alan* |
| **Jenerik kimlik** | Cinematrix, Framed, Gridiron, Actorle (portal), Six Degrees | **CinemaXOX, CineNerdle Battle, Crosscut (bugün)** |

**Okuma `[C]`:** "Güçlü kimlikli düello" hücresi boş; ama bu haritanın ikinci boyutu eksikti: **ritim**. En iyi rakipler (Callback, CineNerdle, Actorle) tek mekanik değil, **takvimi olan portföy**. Crosscut'ın tek günlük tahtası ve arşivi bu yüzden çok ince kalıyor (§3.5).

### 3.2 Rakip kartları (`competitive-brief` biçimi; veriler [14](referans/PAZAR_HARITASI.md) ve [CI raporu](referans/REKABET_ISTIHBARATI.md), 6 Ara 2026, `[B]`)

| Rakip | Ne yapıyor | Güçlü yanı | Zaafı | Yenme planı |
|---|---|---|---|---|
| **CinemaXOX** (doğrudan; aynı mekanik) | Film XOX, günlük tahta, canlı eşleşme, World Cinema (TR bayrağı dahil), 18:00 seri bildirimi. AdMob ödüllü reklam, `$3.99/ay` joker aboneliği, yenilgi koruması. | Aynı kategori, TR ASO (EN+TR), seri bildirim kancası, ürün içi "+4 answers" ipucu. | 65 MB, Play Store 404, web "yakında", **P2W joker**, bulanık yüz portreler, "1 playing today" ile boş kuyruğu kendi ilan ediyor, arkadaş maçında skor yok, 23 gündür güncelleme yok (`v1.0`, 13 Kas). | "**Aynı oyun, ama adil ve her yerde**": 0 reklam, 0 P2W, web + Android, arkadaşla oynanan maç **tam sayılır**. TR'de ilk günden gerçek yerel katalog (onlar bayrak koyuyor; biz 0/9 Türk filmi yüzünden şu an gerçeği vermiyoruz, önce bunu kapatmalıyız). |
| **Filmed Up** (ölçekli lider) | Afiş koleksiyonu, loot box, Season Pass `$4.99`/Pro `$9.99`, iOS+Android, 0 reklam. | En büyük kitle (3.686 ABD oyu, `+207`/10 gün), sürekli içerik. | Stüdyo afişlerini ticari paket olarak satıyor (IP riski, Guideline 5.2.2 uyarısı belgede); koleksiyon oyunu, **rekabet oyunu değil**. | Çarpışma yok: biz rekabet, onlar koleksiyon. Afiş kullanmayarak IP riskinden avantaj. |
| **Cinematrix / MovieGrid** (web devi) | Vulture'ın günlük ızgarası: 9 tahmin, hücre yüzdeleri, **Rarity Score**. | Vulture dağıtımı, paylaşılabilir günlük alışkanlık. | Solo; arkadaşla karşılaşma yok; mobil uygulama yok. | Rarity'yi *bahis* olarak al (arkadaşın nadir filmi sen bilir misin?), tek başına özellik yapma. |
| **CineNerdle** (web platformu; Battle 2.0 dahil) | **6 günlük bulmaca türü** (Original #1495, Reversal, Critical, Assemble, Logical, Burgle) + Battle 2.0 (**kit/loadout**, Classic ve **Royale**, sezon ve yama notları, özel arenalar) + **Create** (topluluk bulmacaları, puanlı "Top Community") + liderlik ve analitik. Misafir olarak oynanır. Discord, Reddit, Bluesky. Reklamsız abonelik. `[A, bu turda gördüm]` | Platform: günlük ritüel + canlı PvP + topluluk yapımı içerik. **Canlı kuyruk likiditesini takvimle çözmüş:** "NEXT ROYALE 00:24:31 · JOIN" geri sayımı oyuncuları aynı pencerede toplar. 1495+ günlük bulmaca (yıllar), topluluk bulmaca kimlikleri `S27xxx` düzeyinde. | TMDb tabanlı jenerik arayüz, reklam bandı, karmaşık menü; ilk bakışta "ne oynayacağım" belirsiz. Kimlik zayıf. | **Aynı sahada kafa kafaya girmeyiz.** Ondan al: *zamanlanmış pencere* (canlı düelloyu belirli saatte topla), *oyuncu yapımı tahta* (Create). Bizim üstünlüğümüz: kimlik, hız (7.6 MB), tek cümlelik vaat, arkadaş bağlantısı.
| **Callback** (şablon rakip) | **7 günlük oyun, haftalık takvim** (Pzt Screen Test, Sal+Cum Six Degrees, Çar Spotlight, Per Ranked, hafta sonu Plotlines, her gün Movie Grid ve Odd One Out); **20 tematik paket** ("Snowed In" 3 Oca'ya kadar, "Intermission" 11 Ara'da açılıyor); **yaratıcı devralma** ("Take over a day of Callback": bir yaratıcı filmleri seçer, o gün tüm bulmacalar onun temasında oynanır); web ücretsiz, hesapsız, reklamsız; uygulama = seri, widget, hatırlatma, arşiv, paketler. `[A, bu turda gördüm]` | Kategorinin en kimlikli görseli **ve** en olgun **ritim + yaratıcı dağıtımı + web→uygulama hunisi**; bizim önerdiğim strateji büyük ölçüde burada çalışıyor. | Düello yok; sosyal bağ yok (yarışma Per "Ranked" tek başına); App Store'da çok az oy (belgelerde 4). | **Kopyalamayız, öğreniriz:** takvim, sezonluk paket, yaratıcı devralma (bizde `?ch=` temalı gün). Üstünlüğümüz: iki kişilik düello. Tehdit: Callback düello eklerse en yakın rakip olur; izleme listesine al.
| **Six Degrees** | Oyuncu zinciri, altın sinema estetiği. | Güçlü başlık ve görsel. | Solo. | Çarpışma yok. |
| **Gridiron Trivia** (spor, benzer mekanik) | Taktik ızgara, Pro abonelik, canlı sezon verisi. | `4.81★`, 999 oy, güncel veri. | **Arkadaş maçı günlük limitli ve ücret duvarlı** (yorumlar öfkeli), "yeni başlayana acımasız". | Arkadaşla oynamayı **ücretsiz ve sınırsız** yap ve bunu anlat; Starter Frame ile yeni başlayana nazik ol. |
| **Actorle** (web portal) | Tek oyun değil **11+ oyunluk site**: Fill the Grid, Storyboard, StarWords, Cinections, Moviedle, Moviemoji, PickOrPick; mevsimsel etkinlik **"Advent of Movies"**; "Cinephile mode". `[A, bu turda gördüm]` | Hub etkisi, mevsimsel etkinlik, marka bilinirliği. | Mobilde ivme kaybı (122 oy), ağır reklam (belge `[B]`). | Etkinlik takvimi fikrini al; reklamsız ve hafif kal.
| **FavRadar / Blur Film** (TR yerel) | Türkiye'de sinema oyunları. | TR'de yerel varlık, FavRadar+ `₺89,99`. | Düşük hacim (TR 5 oy), Android/web yok. | TR'de ilk büyük yerel oyun olma boşluğu açık; ama kataloğumuz önce Türk filmlerini içermeli. |
| **Başarısızlar** (Sportrix, Careo, CineQuizz) | — | — | Sportrix: veri çürümesi, son yorumların **%92'si ≤3★**; CineQuizz: boş canlı kuyruk (`"Serveurs vide"`). | İki ders: veriyi taze/doğru tut, boş kuyruğa güvenme. |

### 3.3 Rakiplerin ortak yapısı `[C]`
Hepsi aynı üç şeyden birine yaslanıyor: **afiş/yüz** (Filmed Up, CinemaXOX), **dağıtım** (Cinematrix/Vulture), **kimlik** (Callback). Bunların hiçbirinde **"düelloya bağlantıyla anında girmek"** yok. CinemaXOX canlı kuyruk kuruyor ama kendi ilanıyla "1 playing today": canlı eşleşme küçük tabanda çalışmıyor `[B]`.

### 3.4 Yenemeyeceğimiz yerler (açıkça kabul)
- **Afiş ve yüz kütüphanesi:** Filmed Up'ın milyon ölçeği; biz IP kuralı nedeniyle afiş kullanmıyoruz (Anayasa #6). Bu zayıflık değil, tercih; ama görsel zenginlik açığını kimlik ve tipografiyle kapatmak zorundayız.
- **Vulture dağıtımı:** Cinematrix'in günlük trafiğiyle yarışmayız.
- **Canlı kuyrukta ölçek:** Küçük tabanda kuyruk boş; kazanamayacağımız oyun bu.

### 3.5 Rakip Okuma Defteri (dürüstlük: neyi nasıl okudum)

| Rakip | Bu turda ne yaptım | Güven |
|---|---|---|
| CineNerdle (Battle dahil) | Ana sayfa ve Battle sayfasını canlı açıp metni okudum; Battle'ı **oynamadım** (tutorial/kuyruk) | A (içerik), D (oyun hissi) |
| Callback web | Canlı ana sayfa metni (takvim, paketler, yaratıcı devralma) | A |
| Actorle web | Canlı ana sayfa (portal, etkinlik) | A |
| Framed, MovieGrid | Yalnız açılış ekranı metni; **oynamadım** | C |
| CinemaXOX | Mağaza görselleri ve belge arşivi (6 Ara) + `cinemaxox.com` metni; **uygulamayı indirip oynamadım** | B |
| Filmed Up, Gridiron, Six Degrees, FavRadar, Blur Film, AMC, MovieFan, Careo, Sportrix, CineQuizz | Yalnız önceki turun 6 Ara arşivi ve birkaç ekran görüntüsü; **kendim doğrulamadım** | B/C |
| Cinematrix (Vulture) | Arama sonucu özetinden kuralları okudum; oynamadım | C |

**Cevap: yeterli değil.** 15 rakibin 3'ünü canlı gördüm; hiçbirini baştan sona oynamadım; hiçbir rakibin ilk 60 saniyesini zaman tutarak ölçmedim; hiçbirinin edinim kanalını (trafik kaynağı) görmedim. Aşağıdaki dersler gördüğüm 3 sitenin ve arşivin derslerdir.

### 3.6 Rakiplerden Çıkan 7 Ders

1. **Kazananlar tek mekanik değil, takvimli portföy.** Callback haftalık rotasyon + sezonluk paket + devralma günleri; Actorle "Advent of Movies"; CineNerdle sezonlar ve Royale pencereleri. Ritim, geri dönüş nedenidir. Crosscut'ta tek günlük tahta var `[A]`.
2. **Canlı düello likiditesi takvimle çözülür.** CineNerdle "NEXT ROYALE 00:24:31 · JOIN" ile oyuncuları aynı pencerede topluyor; CinemaXOX'un "1 playing today" itirafı ve CineQuizz'in "Serveurs vide"si tersini gösteriyor. Bizim 2 kişilik canlı kuyruğumuz bu yüzden ana CTA olmamalı; **"Perşembe Salon Gecesi" gibi sabit saatli pencere** denenebilir `[H]`.
3. **Yaratıcı = dağıtım.** Callback yaratıcıya bir günü devrediyor; CineNerdle'da topluluk bulmacaları (`Create`, "Top Community") içeriğin kendisini üretiyor. Bizde karşılık: **`?ch=` temalı gün** ve ileride özel 3×3 tahta oluşturucu (zaten Doc 15'te vardı; CineNerdle bunu **doğruluyor**).
4. **Web ücretsiz, hesapsız, hemen oyun; uygulama = alışkanlık araçları.** Callback "Free. No ads. No account." web'de, uygulamada seri/widget/hatırlatma/arşiv/paketler. Crosscut'ın açılıştaki iPhone penceresi bunun tam tersi.
5. **İlk ekran = oyun.** Framed ilk ekranda doğrudan 6 kare ve tahmin kutusu veriyor; MovieGrid doğrudan ızgara. Crosscut ana ekranı oyuna girmeden mod/rozet/açıklama katmanından geçiyor.
6. **Platformlaşan rakip ağır kalıyor.** CineNerdle'ın ekranı reklam bandı + çok menü + jenerik tasarım. Hız ve netlik, kimlik ve tek cümlelik vaat bizim açık kapımız; ama onların topluluk ve içerik derinliğini kısa vadede yakalayamayız.
7. **Güven içerikle başlar.** Callback ve Framed, kendi günlük cevabını 1700+ kez doğru vermiş; Crosscut ilk denememde bilinen bir filme "yok" dedi. Bu, kimlikten önce çözülecek şey (§1 madde 2).

---

## 4. Nasıl Kazanırız: Tek Strateji (Kontrollü Hibrit, Keskinleştirilmiş)

Doc 15 §6 hibriti seçmişti (web üst huni + native alışkanlık). Kabul; ama CEO kararı olarak **sırayı ve odağı** değiştiriyorum.

**Konumlandırma (Dunford biçimi):** *Sinema bilgisini arkadaşlarıyla sınamak isteyen sinefiller için Crosscut, bağlantıyla anında başlayan 12 saniyelik taktik düellodur. Tek başına çözülen bulmacaların (Framed, Cinematrix) ve reklam/joker duvarlı XOX'ların (CinemaXOX) aksine ücretsiz, adil ve iki kişiyle oynanır.*

**Neden çalışabilir `[Y]`:** Düello doğası gereği iki kişi ister, yani ürün **doğal viral uçta** (`referrals` skill'i). Wordle dersi: paylaşım ızgarasını oyuncular icat etti, Wardle sonradan ekledi `[B, Game Developer/GDC]`. Bizde de paylaşılan şey "sonuç kartı" değil **düello daveti** olmalı; ama ilk 50 oyuncunun gerçekte ne paylaştığını görmeden tasarlama.

**Neden tek başına yetmez `[C]`:** `?ch=` başarı eşiklerimizle K ≈ 0,06 (Doc 15 §9.3). Bu bir çarpan değil, ek bir halka. Yani büyütücü **kanal** gerekir: sinema kulüpleri, mikro üreticiler, Letterboxd/Reddit toplulukları. Atomik ağ (Cold Start Problem): **8–10 sinefil arkadaş çifti**; zor taraf = düelloyu gönderen organizatör.

### 4.1 Dört Dalga (her biri kanıtlı çıkış kapısıyla)

| Dalga | Süre | Ne | Çıkış kapısı (kaçırırsan ne olur) |
|---|---|---|---|
| **0 — Güven** | Gün 1–7 | **(1)** Masaüstü "Botla Oyna" yolunu düzelt; **(2)** açılıştaki iPhone penceresini kaldır; **(3)** "bulunamadı" mesajını dürüst yap ve sessiz **film-eksik sayacı** (anonim) ekle; **(4)** `/privacy` ile tutarlı, çerezsiz ölçüm; **(5)** 868 film için **insan tanıma etiketi** oturumu (Wardle yöntemi: "bildim / bilmedim / tanıdık", 10–20 küresel oyuncu); **(6)** eksik küresel klasikleri ve 2020–2025 filmlerini tamamla (`STATUS.md:102` gereği yerel sinema eklenmez). | `audit_catalog` 0 hata, küresel başlık yoklamasında kayıp ≤ %5, masaüstü Botla Oyna tarayıcıda doğrulanmış. Geçilmezse **hiçbir tanıtım yok**. |
| **1 — Hissiyat** | Gün 8–21 | §2 slop temizliği (ana ekran ≤ 8 yazı öğesi), "kesme" kimliği iki prototip (koyu-amber / açık-kâğıt), §2.4 geri bildirim paketi, azaltılmış hareket anahtarları. **N ≥ 10** yüz yüze playtest, **gerçek cihazda ekran kaydı**. | N ≥ 10 içinde ≥ 8 kişi yardımsız ilk maçı bitirir **ve** ≥ 5 çift "ikinci düello" ister. Geçilmezse çekirdek döngü yeniden tasarlanır; dağıtım yok. |
| **2 — Davet ve ritim** | Gün 22–60 | Durumsuz `?ch=` asenkron düello, **haftalık takvim** (ör. hafta içi Klasik, hafta sonu Ters Kadraj; Callback örneği), **`?ch=` temalı gün / yaratıcı devralma** (3–5 yaratıcıyla), isteğe bağlı sabit saatli canlı "Salon Gecesi" denemesi (CineNerdle Royale örneği),  özel alan adı, TR/EN yerelleştirme, Daily yerel saat, Android kapalı test (12 testçi × 14 gün). 3–5 sinema topluluğuna tohumlama. | `?ch=` tamamlama ve D1 (hipotez eşikleri Doc 15 §4); eşik kaçırılırsa hangi adımın kırıldığı izole edilir, para ve canlı sunucu açılmaz. |
| **3 — Koşullu** | Gün 61–90+ | Yalnız Dalga 2 tutarsa: kürasyonlu paketler, özel 3×3 tahta oluşturucu talep testi. | Ödeme kodu yok; D7 ve davet kanıtlanmadan IAP yok. |

### 4.2 Tek OMTM (Lean Analytics)
- **Gün 1–14 OMTM:** *Yeni oyuncunun yardımsız ilk maçı bitirme oranı* (karşı-metrik: ilk maç notlarındaki sürtünme).
- **Gün 15–60 OMTM:** *`?ch=` ile gelen davetlinin düelloyu bitirip karşı düello atma oranı.*
- Diğer metrikler arka planda toplanır, duvara asılmaz. Hiçbir eşik "sektör standardı" olarak sunulmaz; hepsi hipotezdir (Doc 15 §9.2).

### 4.3 İptal / Erteleme (CEO kararı)
**İptal:** 35mm Hayalet Makara · iOS canlı online köprü (v1.1.0) · 4–8 kişilik salon kupası · global Hızlı Eşleşmeyi ana CTA yapmak · manuel `sitelinksCount` düzeltme tablosu.
**Ertele:** her türlü IAP/ödeme kodu · Cloudflare Durable Objects · global sıralı lig · `CINE_CONCEPT` genişletmesi (5 statik tahta; mod ya paketlenir ya "3 mod" vaadinden çıkar).
**Yeni iptal önerisi:** "3 Mod, Rastgele" vaadini ana ekranda bu kadar yüksek tutma; ilk maç tek mod (Classic + Starter Frame), mod çeşitliliği 2. maçta keşif olsun.

---

## 5. 45 Boyut Tablosu (Tek Satırda Karar)

Renk: 🔴 acil/kırık · 🟡 riskli ya da ölçülmedi · 🟢 güçlü. Ayrıntı, kaynak ve deney Doc 15 §1'de; burada yalnız CEO hükmü. Etiket `[D]` = bilgi yok.

**I. Pazar ve talep**
1. 🟡 Kategori talebi: ABD/UK'ta kanıtlı (Filmed Up), TR'de `[D]`. → ASO ve küçük arama testi.
2. 🟢 Rekabet yoğunluğu: doğrudan rakiplerin çoğu Play'de 404, web yok. → Web+Android fırsatı.
3. 🟡 Zamanlama: CinemaXOX 23 gün güncellemesiz, Actorle durgun. → Pencere açık ama ürün hazır değil.
4. 🟡 Segmentler (gündelik vs sert sinefil): ölçülmedi `[D]`. → Starter Frame + şerit seçimi.
5. 🟡 TR vs Tier-1: Android ~%76–78 (belge); WTP farkı `[D]`. → Web+Android hacim, iOS kasa.

**II. Kullanıcı psikolojisi**
6. 🔴 İlk 30 sn bilişsel yük: iPhone penceresi + 3 mod ruleti + 12 sn. → Pencereyi kaldır, tek mod.
7. 🟡 12 sn baskısı: masaüstü heyecan, mobil sınırda `[D]`. → İlk dokunuşta saat; Ters Kadraj'da uzat.
8. 🔴 Yenilgi ve adalet: "neden uymadı" söylenmiyor, **yanlışlıkla suçlanma** (Ex Machina). → Dürüst mesaj, neden uymadı.
9. 🟡 Statü/sosyal para: Rarity Cinematrix'te var; bizde skoru nadiren etkiliyor. → Bahis olarak kullan.
10. 🟡 Alışkanlık: Daily UTC, iOS 7 gün silme, bildirim yok. → Yerel saat, Neon senkron, native bildirim.

**III. Ürün ve oyun tasarımı**
11. 🟡 Çekirdek döngü: motor güçlü; HARD×HARD %70 Altın Makara (hız yarışı). → Nadirleştir.
12. 🟡 Üç mod: Concept 5 statik tahta, Reverse mobilde anlaşılmaz. → Tek mod önce.
13. 🟡 Bot adaleti: Medium≈Easy, bot hiç süre aşmıyor (kod okuması). → Kalibrasyon.
14. 🔴 Offline-online tutarlılık: masaüstü Botla Oyna online'a atıyor (canlıda doğrulandı). → Dalga 0.
15. 🟡 Cihaz uyumu: masaüstü güçlü; tablet ölü bölge; gerçek cihaz test edilmedi. → Cihaz QA.

**IV. İçerik ve veri**
16. 🔴 Katalog güveni: Ex Machina, Spirited Away, Coco, Up, WALL-E gibi küresel yapımlar eksik. → İnsan etiketi + eksik sayacı.
17. 🔴 Bilinirlik/çapa: `isAnchorMovie` formülü dünya klasiklerini "obscure" sayıyor (Doc 15, `788/868` boş alan; bu turda yeniden hesaplamadım). → Wardle yöntemi.
18. 🟡 Tahta üretimi (Hall teoremi vs gerçek oyuncu): `P_greedy ≥ %95` şartı. → Üretici kuralı.
19. 🟡 Yerel kültür: ölçülen olgu, katalogda 9 Türk klasiğinin 9'u yok (Hababam Sınıfı, Kış Uykusu, Eşkıya, Babam ve Oğlum, Vizontele, G.O.R.A., Organize İşler, Uzak, Ayla). Kapsam kararı `STATUS.md:102` (yalnız küresel) **Efe'nin kararıdır**; bu rapor değiştirmeyi önermiyor, yalnız olguyu ve rakip CinemaXOX'un "World Cinema" (TR bayrağı) sunduğunu kaydediyor. → Karar Efe'de.
20. 🟡 Veri hattı: Wikidata cast sırası güvenilmez. → Billing doğrulamasız merge yok.

**V. Retention ve sosyal ağ**
21. 🟡 D1/D7/D30: ölçülmüyor `[D]`. → Önce ölçüm.
22. 🟡 Daily 2. gün gücü: sosyal ortalama ve inceleme zayıf. → Review + streak sync.
23. 🔴 Paylaşım ve davet: iOS'ta ölü link, web'de `?ch=` yok. → `?ch=` birinci iş.
24. 🟡 Rövanş: online'da var, offline'da yok; senkron şart. → Asenkron karşı-düello.
25. 🟡 Soğuk başlangıç: küçük tabanda kuyruk boş; CinemaXOX bunu kendi ilan ediyor. → Kuyruk ana CTA olmasın.

**VI. Dağıtım ve büyüme**
26. 🟡 App Store ASO: TR yok, başlıkta XOX/Movie yok. → v1.0.2 ASO.
27. 🟡 Google Play: 12×14 gün kuralı. → Gün 21'de başlat.
28. 🔴 Web ve alan adı: `*.vercel.app`; HTML `no-store`. → Özel alan adı.
29. 🔴 Web→uygulama: tam ekran iPhone penceresi. → Kaldır; maç sonu nazik banner.
30. 🟡 Topluluk ve yayıncılar: ürün hazır değil, erken. → Katalog onarımından sonra 5 mikro üretici.

**VII. İş modeli ve ekonomi**
31. 🟡 WTP: `[D]`. → Ödeme kodu yazma.
32. 🟡 Ücretsiz katman yamyamlığı: çıplak "Arşiv" satmak. → Kürasyon + özel tahta.
33. 🟡 Birim ekonomi: canlı sunucu maliyeti gelirden önce gelebilir. → Gelir üreten özellik sunucusuz olsun.
34. 🟢 Reklamsız/P2W'siz değer: rakiplerin zaafı, bizim vaadimiz (Anayasa #5). → Merkezî mesaj.
35. 🟡 Bölgesel fiyat: tek etiket TR'de çok yüksek. → İleride bölgesel kademe.

**VIII. Teknoloji ve operasyon**
36. 🟡 Upstash/Vercel kotası: ~33 maç/gün hesabı kod okumasından; canlı panel ölçümü `[D]`. → Panelden ölç, sonra kapak koy.
37. 🟡 Neon uyanma/senkron. → İstemci kapısı.
38. 🟢 Motor/test altyapısı: çok sayıda test, tek çekirdek. → Koru.
39. 🟡 Gizlilik/telemetri çelişkisi: `/privacy` "analitik yok" diyor. → Politika güncelle, çerezsiz ölçüm.
40. 🟡 Moderasyon ve UGC (Apple 1.2): web adları/oda başlıkları. → iOS'a taşıma.

**IX. Marka ve savunulabilirlik**
41. 🟡 Marka adı: "Crosscut" montaj kavramını taşıyor, mağazada keşfedilebilirlik düşük. → Alt başlıkta "Movie XOX".
42. 🔴 Görsel kimlik: kategori klişesi, süslü ve açıklayıcı. → §2.
43. 🟢 Anayasa ve ton disiplini: DESIGN.md güçlü. → Canlı ürüne tam uygula.
44. 🟡 IP/hukuk: afişsiz tercih güçlü; AI portre benzerlik riski `[C]`. → Avatarları gözden geçir.
45. 🟡 Savunulabilirlik: kod kopyalanır; savunma = topluluk + katalog + kimlik. → İnsan etiketli katalog ve gerçek oyuncu çevresi.

**Skor özeti (satırlar sayıldı):** 🔴 9 · 🟡 32 · 🟢 4. Kırmızıların çoğu ilk 21 günde kapanabilir; çoğu büyük kod değil karar, içerik ve temizlik işi (14, 28, 29 kod; 16, 17 içerik; 6, 8, 42 tasarım; 23 `?ch=`). Boyut 19 sarı: veri olgusu kayıtlı, karar Efe'de.

---

## 6. Kimden Ne İstiyorum (Efe Kararları)

1. **"Kesme" kimliği ve iki prototip** (koyu-amber / açık-kâğıt) deneyimini onaylıyor musun? (Kod yazılmadan önce.)
2. **İnsan tanıma etiketi oturumu:** 10–20 küresel oyuncudan oluşan 1–2 saatlik etiketleme. Bu Faz 0'ın en ucuz ve en değerli işi.
3. **AGENTS.md Kural #8** (online-first) geçici güncellemesi (Doc 15 §8 madde 1; `STATUS.md:102` küresel içerik kuralı kapalı sahip kararı olarak korunur).
4. **Özel alan adı** ve çerezsiz ölçüm + `/privacy` güncellemesi (Doc 15 §8 madde 3).
5. **Altın Makara:** önce insan playtest, sonra karar (benim önerim) mi, yoksa şimdiden daraltma mı?

---

## 7. Kanıt Defteri ve Sınırlar

- **A (bu turda gördüm):** canlıda Ex Machina "yok"; iPhone penceresi açılışta; masaüstü Botla Oyna online kuyruğa düşüyor; ana ekran ve tahta öğeleri; rakip ekran görüntüleri; 47 başlıklık yoklama.
- **B:** rakip rakamları ve yorumları (docs 14/CI, 6 Ara 2026); Wardle/GDC, Chen viral döngü yazısı, Lenny retention tablosu (Doc 15 §9).
- **C:** pozisyon haritası, "güçlü kimlikli düello boş" hükmü, K hesabı, kimlik önerileri.
- **D (bilmiyorum):** hareket/ses/dokunsal his, gerçek D1/D7, TR kitle büyüklüğü, canlı Upstash/Neon kullanımı, `boxOfficeCategory` oranının yeniden hesabı, rakiplerin gerçek edinim kanalları (SimilarWeb yetkisi yok), Reddit "retention düşük" vakasının içeriği (sayfa okunamadı).
- **Yoklama sınırı:** 47 başlık tam başlık eşleşmesiyle arandı; "Up", "Coco" gibi kısa/yerelleştirilmiş başlıklarda varyant kaçırma olabilir. Ex Machina canlı arayüzde de reddedildiği için o `[A]`.
- **Yönteme itiraz:** Bu raporun kendisi de "çok sayıda karar" üretme riski taşıyor. Önceliklendirme kuralı: §0'daki üç kural ve §4.2'deki tek OMTM dışında kalan her şey bunlara hizmet etmiyorsa ertelenir.
