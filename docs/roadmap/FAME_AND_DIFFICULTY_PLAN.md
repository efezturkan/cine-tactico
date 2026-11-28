# Bilinirlik ve Zorluk Planı: "Ben bu filmi bilmiyorum" sorununun çözümü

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

### 5.1 Veri: iki bilinirlik puanı
- `fame.canon` = Wikidata `sitelinks` sayısının yüzdelik dilimi (dünya çapı, kalıcı klasikler).
- `fame.tr` / `fame.en` = son 365 gün Vikipedi sayfa görüntülemesinin yüzdelik dilimi (kitle bilgisi: Türkiye'de ne biliniyor, global ne).
- Katman: **S** (herkes bilir, ~150), **A** (genel izleyici bilir, ~300), **B** (meraklı bilir), **C** (derin kesim). Elle düzenlenebilir "kanon listesi" (animasyon, Disney/Pixar/DreamWorks, Top Gun: Maverick) üstten ezer.
- Oyuncu bilinirliği = en bilinen 3 filminin ortalaması. Satır/sütun ölçütleri (oyuncu, yönetmen) bu puana göre seçilir.
- Sidecar dosya (`fame.json`), betik yeniden çalıştırılabilir; katalog 2 yılda bir değil, her sürümde tazelenir.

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
