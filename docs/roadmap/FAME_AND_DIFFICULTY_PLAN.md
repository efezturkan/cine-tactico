# Bilinirlik ve Zorluk Planı: "Ben bu filmi bilmiyorum" sorununun çözümü

Adlandırma (2026-11-30): bu plandaki "v1.0.1" = 1.0.0, "v1.1" = 1.0.1 (online).

Durum: PLAN (kod yok). Kapsam: v1.0.1 → v1.1. v1.0 (Build 1) incelemede, dokunulmaz. Ölçümler 2026-11-28, `main` @ `d34312a` kataloğu üzerinde, salt-okunur.

## 1. Sorun
Oyuncular "bu filmi bilmiyorum" diyor. Çeşit ve rekabet için katalog büyütüldü ama **kimin neyi bileceği** hiçbir yerde ölçülmüyor. Sonuç: bazı kareler yalnızca derin sinefilin çözebileceği cevaplara sahip, yeni oyuncu ilk dakikada duvara çarpıyor, online'da rastgele tahta bir tarafı kayırabilir.

## 2. Kanıtlar (ölçüldü)
1. **Katalogda bilinirlik alanı yok.** Wikidata çekim betikleri filmleri `sitelinks` sayısına göre sıralıyor ama `item.pop("sitelinks")` ile değeri **siliyor** (`scripts/fetch_wikidata_catalog.py:503`, `fetch_wikidata_recent.py:94`). Seçim bilinirlikle yapılıyor, bilgi kayboluyor; oyun zorluğu ayarlayamıyor.
2. **`boxOfficeCategory` 863 filmin yalnızca 75'inde dolu** (56 blockbuster, 5 indie, 14 standart, 788 boş). `hasOscar`/`franchise` de eksik: *Dune: Part Two* iki Oscar'lı olduğu hâlde `hasOscar:false`.
3. **Kanon boşluğu:** 50 ikonik filmlik kontrol listesinden 42'si katalogda; *Toy Story, Top Gun: Maverick, Finding Nemo, Shrek, Frozen, Up, Coco* yok (Star Wars adı farklı olabilir). Animasyon neredeyse tamamen eksik.
4. **Son dönem kayması:** 863 filmin **346'sı 2020'ler** (%40); 2026 tarihli ~36 yapım var (*Backrooms, Digger, Fjord, Hope, Mercy, The Rip, Apex, Verity …*). Hype ile eklenen, genel kitlenin bilmediği başlıklar tam "bilmiyorum" duygusunun kaynağı. Türkçe etiket sızıntıları da var (*Korkunç Bir Film (2026)*, *İfşa Günü*, *Uğultulu Tepeler*).
5. **Kaba ölçüm uyarısı:** 120 günlük günlük tahtada hücrelerin %29'unda "Oscar/blockbuster/franchise" etiketli cevap yok; ama etiket kapsaması çok düşük (Spielberg × 2000'ler bile 0 çıktı), bu yüzden **bu sayı gerçek "bilinmez" oranı değildir**. Gerçek ölçüm için bilinirlik verisi şart.

## 3. Teşhis
1. Veri: bilinirlik yok → seçilemiyor.
2. Üretici: her hücrede "en az 3 cevap" kuralı var, ama cevapların **kaç tanesi tanınır** diye bakmıyor.
3. Zorluk oyuncuya göre değil: yeni oyuncu ile derin sinefil aynı havuzdan çekiliyor; botlar da oyuncunun "bilebileceği" dağılımdan seçmiyor.

## 4. İlkeler
- **Cevap kabulü her zaman açık:** kataloğdaki her film geçerli. Sinefili kısıtlamıyoruz; yalnızca **tahta seçimi** oyuncu seviyesine göre ayarlanır.
- Zorluk **adil ve açıklanabilir:** gizli hile yok; sonuç "rank/salon" olarak oyuncuya gösterilir.
- Çevrimdışı çalışır, hesap/izleme yok (v1.0.1). Ölçüm yerel ve cihazda.
- Lisans: yalnızca Wikidata (CC0) ve Wikimedia sayfa görüntüleme sayıları (kamuya açık). IMDb/TMDb alanı **yok** (anayasa madde 6). Kullanmadan önce kaynak lisansı bir kez teyit edilir.

## 5. Çözüm mimarisi

### 5.1 Veri: küresel bilinirlik puanları (karar: içerik tamamen küresel)
- `fame.canon` = Wikidata `sitelinks` sayısının yüzdelik dilimi (dünya çapı, kalıcı klasikler).
- `fame.now` = son 365 gün **İngilizce Vikipedi** sayfa görüntülemesinin yüzdelik dilimi (bugün kim/ne biliniyor).
- Ek işaretler (Wikidata, CC0): Oscar adaylığı/ödülü, tüm zamanların gişe sırası, seri/franchise üyeliği.
- **İnsan kürasyonu için açık kaynaklı listeler** (yalnızca "bu başlık kanonda mı?" kontrolü, toplu içe aktarma yok): AFI 100, Sight & Sound, Oscar En İyi Film listeleri, yayımlanmış tüm zamanların gişe tabloları. **Letterboxd/NYT gibi ticari sitelerin sıralamaları çekilmez** (kullanım koşulları ve anayasa madde 6); ancak bir insan bunlara bakıp elle tutulan "kanon listesi"ni sağlamlaştırabilir.
- Katman: **S** (~150 film + ~80 kişi, herkes bilir), **A** (genel izleyici bilir), **B** (meraklı bilir), **C** (derin kesim). Elle düzenlenebilir kanon listesi (animasyon, *Toy Story, Top Gun: Maverick*…) üstten ezer.
- **Kişi bilinirliği = "Başrol gücü":** bir oyuncunun satır başlığı olabilmesi için katalogda **en az 5 filmde ilk 3 oyuncu sırasında** olması gerekir (`ACTOR_ROW_MIN_FILMS = 7` şu an *herhangi* bir rolü sayıyor; bu yüzden *Bernard Lee, Michael Stuhlbarg* gibi yan rol rekortmenleri *DiCaprio* ile eşit olasılıkla satır oluyor). Yan roller **Tier C**: asla satır olmaz, ama cevap olarak yazılırsa kabul edilir ve (Rarity) ödüllendirir.
- Sidecar dosya (`fame.json`), betik yeniden çalıştırılabilir.
- **Türkçe:** içerik küresel; Türkçe yalnızca arayüz ve **film adı takma adları** (oyuncu *Dövüş Kulübü* yazınca *Fight Club* bulunsun). Yerli sinema ayrı paket/katman değil.

### 5.2 Tahta üretici: "adil tahta" kuralı (şeritler)
| Şerit | Her hücrede en az | Ölçüt/sütun kuralı |
|---|---|---|
| **Çaylak** | 2 cevap S/A katmanında | Satırlar yalnızca S/A oyuncu; dönem sütunu yalnızca yeterli S/A cevap varsa |
| **Seyirci** | 1 cevap S/A | Karışık |
| **Sinefil** | 1 cevap (her katman) | Derin hücrelere izin var |
- Her hücrede **"N film uyuyor"** sayacı (zaten `validCounts` var; Çaylak/Günlük'te gösterilir). "Bu hücre çözülebilir mi?" kaygısını bitirir.

### 5.3 Modlar
- **Günün Kadrajı:** herkese aynı tahta ⇒ **Seyirci şeridi garantisi** (her hücrede ≥1 S/A cevap) + hafta içi rampa: Pzt-Çar kolay, Per-Cum orta, Cmt-Paz zor, ama alt sınır hiç inmez.
- **Klasik Düello (tek oyunculu):** şerit, oyuncunun **bilgi puanı K**'dan gelir.
- **Ters Kadraj:** ortak oyuncuyu bulmak, iki film de S/A olmalı; aynı oyuncu tekrar yasak (P0-1).
- **Sinefil Konsept:** tema havuzu elle seçilmiş, etiketler doğrulanmış; konsept için "cevap sayısı" yerine "tema tutarlılığı".
- **Dizi/miks havuz:** film modlarında varsayılan **yalnızca film**; diziler ayrı, isteğe bağlı bir "Dizi" paketi (v1.1+).

### 5.4 Tek oyunculu gizli ayar: **Bilgi puanı K** (yerel)
- Her hücre sonucu K'yi günceller: kolay (S/A) hücrede süre aşımı/yanlış ⇒ K düşer; zor (B/C) cevabı bilmek ⇒ K yükselir; hızlı ve doğru ⇒ küçük bonus.
- K, şeridi belirler (histerezisle, sürekli oynamaz). **Şeffaflık:** şerit, Sinefil Kartı'ndaki rütbe ile birebir (Bilet Kontrolörü → Seyirci → … → Usta Yönetmen). Oyuncu "neden böyle?"yi görür; kimse ceza almaz.
- Yeni oyuncu K=düşük ⇒ ilk maçlar Çaylak. Yukarı kayma kendiliğinden.
- Cihazda saklanır (`profileStore`), sürüm damgalı; v1.0'dan gelen kayıtlar K'yi sıfırdan başlatır.

### 5.5 Botlar
- Seçim **bilinirlik ağırlıklı:** Kolay bot S/A'dan, Zor bot tüm katmanlardan; asla dizi (film modunda), asla yayınlanmamış/gelecek tarihli, Ters Kadraj'da tekrar yok.
- Bot "hatırlama" olasılığı katmana bağlı (bilinen filmi daha sık hatırlar). Böylece "bot bana Skins koydu" tarzı şok biter.

### 5.6 Online (v1.1)
- Eşleşme: Elo + K birlikte; **tahta şeridi = iki oyuncunun K'sinin düşüğü** (kimse cevapsız kalmaz); sıralı maçta iki tarafa aynı şerit.
- Oda kodu (arkadaşlar): ev sahibi "Salon" seçer (Gişe/Festival/Arşiv = Çaylak/Seyirci/Sinefil); iki taraf da görür.
- Her iki oyuncu için hücrede **en az bir S/A cevap** zorunlu ⇒ "rastgele geldi, Nolan'cı değilim" biter.

### 5.7 Veri düzeltmeleri (şerit kalitesi için önkoşul)
1. Kanon ekleme (~150 başlık): animasyon, Disney/Pixar/DreamWorks, *Top Gun: Maverick*, *Star Wars* serisi, *Toy Story*, *Frozen*.
2. 2026 tarihli ve düşük bilinirlikli yeni başlıklar **C katmanına** düşer (silinmez; Çaylak/Seyirci'de çıkmaz); duyurulmuş-yayınlanmamış olanlar katalogdan düşer (yayın tarihi alanı ile).
3. Oscar/franchise/boxOffice bayrakları Wikidata'dan toplu doldurulur (kısmi doldurma hatalı).
4. Türkçe etiket sızıntıları temizlenir; çok kullanılan filmlere TR takma adı (*Dövüş Kulübü, Şindler'in Listesi …*).

## 6. Acil eylem planı (v1.0 onayından sonra, sırayla)
| # | İş | Sürüm | Efor | Doğrulama |
|---|---|---|---|---|
| 1 | Bilinirlik verisi: betik düzeltme (`sitelinks`'i sakla), Vikipedi görüntüleme, katmanlar, `fame.json` | 1.0.1 | 1 gün | Kanon listesi %100 S/A'da; dağılım raporu |
| 2 | Katalog onarımı (§5.7) | 1.0.1 | 1-2 gün | `catalog-*` testleri, kanon kapsaması ≥ %95 |
| 3 | Hata düzeltmeleri (playtest): dizi→yalnızca film, Ters Kadraj tekrar yasağı, yanlış cevap geri bildirimi, ses/mute kaydı, F5'te günlük devam, P0-2 profil kaybı | 1.0.1 | 2-3 gün | Her biri için önce kırılan test |
| 4 | Tahta üretici şeritleri + "N film uyuyor" + günlük garanti | 1.0.1 | 2 gün | Yeni test: 365 günlük tahtada her hücre ≥1 S/A; golden değerleri güncellenir (**Günlük havuz sürümü**) |
| 5 | Bot bilinirlik ağırlığı | 1.0.1 | 1 gün | Bot kalibrasyon testi + 200 maç simülasyonu |
| 6 | Bilgi puanı K + şerit + rütbe bağı | 1.0.2 | 3 gün | Simülasyon: yeni oyuncu 5 maçta ≥%50 kare; uzman 10 maçta Sinefil şeridi |
| 7 | Online şerit mantığı | 1.1.0 | v1.1 tasarımında | İki K'li simülasyon |
- Her adım ayrı dalda, `npm run gate` yeşil olmadan birleşmez. Günlük tahta değişimi (4. adım) **bilinçli ve sürüm notuna yazılı** olmalı: önceki sürümle aynı gün farklı tahta olmasın (`DAILY_POOL_VERSION`).

## 7. Başarı ölçütleri
- Çaylak şeridinde kare başına ortalama **≥2 tanınır cevap**; Günlük'te her hücrede ≥1 S/A (%100).
- İlk 5 maçta yeni oyuncunun doğru kare oranı ≥%50 (simülasyon), TestFlight'ta "bilmiyorum" geri bildirim sayısı belirgin düşer (arkadaş testinde sor: "Kaç kare bilmediğin filmdi?").
- Uzman oyuncu 10 maçta Sinefil şeridine çıkar; ona rahat tahta çıkmaz.

## 8. Yapılmayacaklar
- Cevap kabulünü daraltmak (cinefil kısıtlanmaz).
- IMDb/TMDb puan/popülerlik alanı veya afiş CDN'i.
- Gizli, açıklanmayan zorluk. Şerit her zaman rütbe olarak görünür.
- v1.0 Build 1'e dokunmak.

## 9. Playtest günlüğü (`playtest_gunlugu.md`) için karar önerileri
1. **Dizi havuzu:** film modlarında varsayılan **yalnızca film**; dizi ayrı paket.
2. **Ters Kadraj kuralı:** kuralı **değiştirme, anlat**: "9 kare sonunda en çok kareyi alan kazanır" (rehber + oyun içi ipucu); aynı oyuncu tekrar yasak.
3. **Günlük F5:** kaldığı yerden devam; yalnızca o an açık kare yanar (yenileyip yeniden denemeyi önler, günü kurtarır).
4. **Yanlış cevap:** modal ~1,2 sn kırmızı hata gösterip kapansın; hücrede belirgin kırmızı vurgu.

## 10. Kesin kararlar ve Gemini'nin önerileriyle uzlaşma (2026-11-28)
Girdi: `katalog_ve_zorluk_stratejisi.md` (Gemini) + kullanıcı kararı "TR sinemasını yok et, küresel ol". Kod incelemesiyle doğrulandı: `getBoardForMode`'da CLASSIC ve REVERSE **her zaman prosedürel üretici**; elle seçilmiş `PRESET_BOARDS` yalnızca üretici başarısız olursa kullanılıyor; `ACTOR_ROW_MIN_FILMS = 7` rol sırasına bakmıyor. Gemini'nin bu teşhisi doğru.

**Kabul edilenler:** Başrol gücü kuralı; hücre başına "çapa cevap" garantisi (şeritler); aynı tahtada aynı seriden en fazla 1 film (Ters Kadraj); Ters Kadraj'da ortak oyuncu iki filmde de ilk 6 oyuncudan olsun; aynı oyuncu tekrar yasağı (insan + bot); Kolay bot S, Orta bot S+A'dan seçer; 2+1 kuralı (en zor tahtada bile satırlardan biri Tier S); Sinefil Konsept için tema başına ~25 ikonik film beyaz listesi; günün tahtasında "kolay köşeden zora" merdiven; lig adları ve oda "kitle seçici".
**Reddedilenler (neden):**
- *Yerli sinema katmanı / Vizyondakiler'de TR seçkisi*: kullanıcı kararı, kapsam dışı.
- *Sabit 10 tahtalık "Kırmızı Halı" havuzu*: ezberlenir, sıkıcı; yerine ilk 3 maç **Çaylak şeridi garantisi** (üretici, çeşitli), sonra K belirler.
- *"year ≤ 2025" kesimi*: tarih bugünden (2026-11-28) önce kalmış; doğru kural **yayın tarihi ≤ bugün + Wikidata doğrulaması**.
- *Elo ile tahta zorluğu (0.7 min + 0.3 max)*: Elo beceri, bilgi değil; tahta şeridi iki oyuncunun **bilgi puanı K'sinin düşüğüne** göre seçilir, Elo yalnızca eşleştirmede.
- *Tamamen görünmez uyarlama*: şerit, oyuncunun gördüğü rütbeyle bağlı.

**Cevaplar:**
1. Diziler: v1.0.1'de **tüm modlardan pasif** (veri silinmez, `SERIES` işaretli); ayrı paket v1.1+.
2. Yerli sinema: **yok**; içerik küresel (§5.1).
3. İlk maçlar: **3 maç** Çaylak şeridi, sonra K.
4. Online oda: ev sahibi **Popüler Gişe / Festival / Arşiv** seçer; eşleşmede şerit = min(K); Elo yalnızca eşleştirme.

## 11. Nihai sıra (v1.0 onayından sonra)
1. **Veri hijyeni** (`FAME` veri + katalog): `sitelinks`'i sakla, Vikipedi görüntüleme, kanon/animasyon ekleme, Oscar/yıl/tema bayrakları, dizi pasif, yayın tarihi ≤ bugün, çok bilinen filmlere TR takma ad. *(Önkoşul; bundan önce hiçbir üretici değişmez.)*
2. **Hata paketi** (playtest P0/P1): Ters Kadraj tekrar yasağı, yanlış cevap geri bildirimi, ses/mute kaydı, günlük F5 devam, profil kaybı, `MatchFoundModal` setState hatası, puan sızıntısı.
3. **Üretici şeritleri** (Başrol gücü, çapa garantisi, seri tekilleştirme, Ters Kadraj ortak oyuncu kuralı, günlük garanti + "N film uyuyor"); `DAILY_POOL_VERSION` güncellemesi ve golden testlerin bilerek yenilenmesi.
4. **Botlar** bilinirlik ağırlığı.
5. **K puanı + rütbe bağı** (v1.0.2).
6. **Online** şerit ve oda kitle seçici (v1.1 tasarımıyla).
Her adım kendi dalında, önce kırılan test, `npm run gate` yeşil.

## 12. Kanon listeleri ile bilinçli ağırlıklandırma (istek: Efe, 2026-11-30) — UYGULANDI (1.0.0 Build 4)
İstek: NYT "Best 1000 Movies Ever Made", NYT 21. yüzyılın en iyi filmleri, BBC listeleri ve NYFCC En İyi Yönetmen ödülü sahipleri tahtalarda daha sık çıksın; oyuncu tanıdık şeyle karşılaşsın.
- **Okunan kaynaklar (2026-11-30):** NYT 1000 (Letterboxd derlemesi, 11 sayfa, 1970 sonrası kullanıldı), NYT 21. yüzyıl 100 (Vikipedi; ilk 50 + metinde adı geçenler), BBC 21. yüzyıl 100 (Ağustos 2016, yönetmen+yıl anahtarı), BBC tüm zamanların 100 yabancı dilli filmi (BBC Türkçe, 1970 sonrası), BBC kadın yönetmenlerin 100 filmi (2019, 1970 sonrası), NYFCC En İyi Yönetmen sahipleri. BBC Türkçe 37222603 (21. yüzyıl 25) zaten BBC21 listesindedir.
- **Kod:** `src/content/canon/index.ts` (ham liste yalnızca başlık/yıl/yönetmen; `canonListCount`, `isCanonDirector`). `Movie.canonLists` kataloğa `gameCatalog.ts` içinde eklenir. Liste metni pakette ekranda gösterilmez.
- **Etki:** (a) `generatedBoards.ts` satır seçimi ağırlıklıdır: kanon yönetmeni ×5, kanon filmlerinde baş rol alan oyuncu ×3; (b) kanon filmleri çapa sayılır (`canonFameBonus`: 1 liste +0.1, ≥2 liste +0.2). **Bot hafıza modeli (`movieFame`) değişmedi**: eklenince Kolay bot ıskalama testi bozuluyordu (bot-calibration).
- **Ölçüm (300 tahta/şerit, 2026-11-30):** kanon yönetmeni satır payı Çaylak %31,6→36,7; Seyirci %15,6→23,8; Sinefil %12,9→21,9. Kanon cevabı olan hücre payı Çaylak %75,9→79,5; Seyirci %59,5→66,6; Sinefil %52,0→61,0. Satır çeşitliliği değişmedi (71 farklı satır, en sık satır %8). Katalogda 868 filmin 104'ü (%12) bir kanon listesinde; 28'i birden çok listede. Test: `canon-weighting.test.ts`.
- **Sınır:** katalog 868 film ve ağırlıklı modern; NYT 1000'in çoğu (klasikler) katalogda yok. Kanon kapsamını artırmak için katalog genişletmesi (Wikidata) gerekir, ayrı iş. Oyuncu kanonu yok (yalnızca "kanon filmde baş rol" sinyali). Sight and Sound yönetmen anketi okunmadı.
- **Günlük tahta:** altın değerler kasıtlı güncellendi (3 gün). 1.0.0 henüz yayında olmadığı için geçiş günü sorunu doğmaz.
