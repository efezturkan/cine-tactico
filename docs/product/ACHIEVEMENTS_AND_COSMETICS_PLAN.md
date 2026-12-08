# Başarımlar, görevler ve kozmetik yeniden tasarımı: plan

Durum: PLAN, kod yok. Tarih 2026-12-08. Karar sahibi Efe. Kural önceliği: `MASTER_SPECIFICATION_v3.md` (kurallar) > `docs/design/DESIGN.md` (görünüm, his, dil) > bu belge.
Kaynak notu: Game Center sınırları Apple belgesinden doğrulandı (bölüm 6). Rakip ayrıntıları hafızadan yazıldı, doğrulanmadı; "ders" olarak okunmalı, sayı olarak değil.

## 0. Karar bekleyenler (Efe)
Güncelleme 2026-12-08: karar 1 (kozmetik yönü) ONAYLANDI ve F2 uygulandı; karar 2: film şeridi kozmetikten çıktı, yerine Bilet kenarı geldi. Kararlar 3, 4, 5 açık.

1. Kozmetik yönü: bölüm 2'deki "gerçek sinema nesneleri, tek malzeme dili" yönü onaylanıyor mu? Onaylanırsa önce 3 ürünlük bir prototip yapılır, beğenilmezse hiçbiri yayına girmez.
2. 35mm delik şeridi: 2026-12-08'de arayüzden kaldırıldı (DESIGN 2.5). "Film şeridi çerçeve" kozmetiği aynı motifi geri getiriyor. Kozmetik olarak kalsın mı, yeniden mi çizilsin, kalksın mı?
3. Başarımlar Game Center'a yansıtılsın mı (bölüm 6)? Yansıtılırsa kimlikler ve puanlar kalıcıdır, geri alınamaz.
4. Başarımla kazanılan, satın alınamayan kozmetikler ("kazanılmış" prestij) onaylanıyor mu? Makara yine yalnız kozmetik alır, avantaj yok (AGENTS #5).
5. Nadirlik yüzdesi ("oyuncuların %4'ü açtı") gösterilsin mi? Sunucuda toplu sayım gerekir, gizlilik ve eşik kuralı bölüm 4.8.

## 1. Kozmetik denetimi: neden Apple kalitesinde hissettirmiyor
Kodu (`CosmeticArt.tsx`, `ShopPanel.tsx`, `shop.ts`, `public/shop-icons`) ve ekran görüntülerini okuyarak çıkan bulgular. Bazıları benim yazdığım koddan.

| # | Bulgu | Kanıt | Ağırlık |
|---|---|---|---|
| K1 | Önizleme bağlamsız: çerçeve kartında içi boş yuvarlak kare görünür, yer tutucu gibi okunur. Oyuncu çerçeveyi kendi avatarında, mührü köşede, temayı bir profil kartında, unvanı adın altında görmeli. | Mağaza ekran görüntüsü (390 px) | Yüksek |
| K2 | DESIGN 2.1 ihlali: "Sabit inline renk yok, `bg-[#hex]` yazma." Kozmetik kodunda `#e8c060`, `#17140f`, `#efe3c6`, `#2a1500`, `#14110a` ve ondalık altınlar elle yazılı. | `CosmeticArt.tsx`, `ShopPanel.tsx` (`text-[#e8c060]`) | Yüksek |
| K3 | DESIGN 2.1 ihlali: "Derinlik gölgeyle değil yüzey parlaklığıyla verilir." Altın ve neon çerçeve `box-shadow` ışıması ile çiziliyor. Konik gradyan + ışıma tipik yapay zekâ parlaması. | `FRAME_STYLE.glow` | Yüksek |
| K4 | DESIGN 2.2 ihlali: "Sahte italik yok." Unvan ve "Aa" önizlemesi `font-serif italic`. Bu yığında serif sistem yazısına bağlı, italik sentetik. Ben yazdım. | `EquippedTitle`, `ShopPanel` Preview | Yüksek |
| K5 | Çerçeve CSS nokta deseni: "film deliği" yuvarlak nokta, gerçek delik yuvarlak köşeli dikdörtgen. Neon "ampul" aynı nokta, yalnız renk. İkisi tek fikrin iki rengi. | `radial-gradient` satırları | Orta |
| K6 | Mühürler iki genel çizgi simgesi (klaket, makara) 24 px dairede, çizim boyu %62. Küçükte ayırt edilmez, benzersizlik yok. | `SealBadge` | Orta |
| K7 | Temalar tek gradyan dolgu. "Teknikolor" üstte 3 px'lik RGB şeridi: gösterişli numara, malzeme değil. | `themeStyle` | Orta |
| K8 | Unvanların hepsi aynı altın italik; önizlemede hepsi "Aa". Hiçbiri diğerinden farklı görünmüyor. | `Preview` title | Orta |
| K9 | İkonlar dört aynı 3x3 çizgi, yalnız renk değişir. Zarif ama çeşitsiz; "Kara film" ile "Gün ışığı" sadece arka plan ters. | `public/shop-icons` | Düşük |
| K10 | Katalog 14 kalem, 5 yuva, hepsi satın alınır. Kazanılmış prestij yok, "emek" ile "para" ayrışmıyor. Fiyat basamakları (150/400/600) hikâyesiz. | `shop.ts` | Yüksek (tasarım) |
| K11 | Takma anında hareket yok, aynı kare ses/titreşim var ama görsel onay yok. | `SahnePanel.run` | Düşük |
| K12 | Hediye olarak verilen `title_extra` (fiyatı 100 Makara) seviye 5 ödülü: hediye, fiyatından değersiz. Hediye kalemleri en az orta fiyatta olmalı ya da özel olmalı. | `LEVEL_GIFTS` | Orta |

Yapay zekâ klişesi ölçütleri (unslop-ui U11, U17, U24 ve DESIGN) açısından: gradyan+ışıma (K3), süs olsun diye simge (K6, K7 ışık şeridi), aynı şeyin renkli kopyaları (K5, K9), içi boş önizleme (K1).

## 2. Kozmetik yeniden tasarım yönü

### 2.1 İlkeler
1. **Gerçek bir nesneyi anlat, süs katma.** Her kalem bir sinema nesnesi: klaket, bilet yırtığı, makara, lobi kartı, kadraj kartı, neon tabela, yönetmen koltuğu. Gradyan yalnız malzemenin kendisinde (pirinç, altın yaldız) ve tek tonlu.
2. **Tek malzeme dili.** Üç malzeme: mat kâğıt/karton (yaygın), pirinç/gümüş (orta), altın yaldız (nadir). Neon yalnız tek işlevsel ışıma (tabela), başka yerde ışıma yok.
3. **SVG ile çiz, CSS gradyan numarası yapma.** Sabit `viewBox`, 1 px hairline, sürekli köşe yarıçapı. 24, 36, 56 ve 120 px'te okunur olmalı (her kalem 4 boyutta ekran görüntüsüyle onaylanır).
4. **Renk token'dan.** Yeni renk gerekirse önce `globals.css` `--c-*` kanalı eklenir (örn. `--c-brass`, `--c-gilt`, `--c-paper`). `#hex` yok.
5. **Bağlamda önizleme.** Çerçeve kullanıcının avatarında, mühür avatar köşesinde, tema mini profil kartında, unvan gerçek ad satırında, ikon gerçek ikon maskesinde.
6. **Yüzeyle derinlik.** Işıma yok, gölge yok; kenarlık ve yüzey parlaklığı. Kalem başına en fazla 2 renk.
7. **Hareket yok ya da tek sefer.** Kalem takılınca 1 kez 200 ms oturma (cell-lock ile aynı dil). Sürekli animasyon yok. `prefers-reduced-motion` ile statik.
8. **Nasıl kazanıldığı görünür.** Etiket: "Satın alınır", "Başarımla kazanılır: <ad>", "Seviye N hediyesi", "Sezon". Nadirlik etiketi (Efsanevi vb.) kullanılmaz: oyun klişesi.
9. **Rekabet avantajı yok** (AGENTS #5). Kozmetik yalnız profilde, kartta, maç sonu kartında ve rakibin gördüğü kimlikte görünür.

### 2.2 Yuva başına yön
| Yuva | Bugün | Yön |
|---|---|---|
| Çerçeve | Nokta deseni, konik altın, ışıma | Yaygın: mat karton bilet kenarı (yırtık çentik). Orta: pirinç levha, tek ince iç hat. Nadir: altın yaldız, yalnız 2 ton. Film şeridi: yalnız karar 2 sonrası, gerçek delik geometrisiyle. Neon tabela: tek ışımalı tel (tek istisna). |
| Mühür | 2 çizgi simgesi | 6 mühür, 3 malzeme, her biri farklı siluet (klaket, makara, bilet, lobi kartı, megafon, yönetmen koltuğu). Daire yerine yuvarlatılmış rozet. |
| Tema | Gradyan | Profil kartı yüzeyi: kâğıt dokusu yerine düz yüzey + tek hairline + köşede küçük baskı (film adı olmayan soyut kadraj çizgisi). IP/afiş görseli yok (AGENTS: lisanslı alan yok). |
| Unvan | Altın italik | Sistem yazısı, ağırlık ve harf aralığı ile; renk yok, yalnız metin. Unvanın kendisi hikâyeyi anlatır (bölüm 4.5). |
| İkon | 4 renk kopyası | Aynı 3x3 çizgi korunur (marka), ama her ikon farklı vurgu çizgisi/desen (diyagonal, köşegen, çerçeve) ve malzeme. 6 ikon. |

### 2.3 Katalog hedefi
14 kalem yerine yaklaşık 40: yuva başına 6-9. Yarısı satın alınır (Makara), yarısı kazanılır (başarım, seviye, sezon). Fiyat eğrisi: 100-150-250-400-600. Toplam satın alınabilir değer ≈ 5.000 Makara; başarımlardan toplam akış 2.800 ile sınırlı (bölüm 4.4).

### 2.4 Uygulama sırası ve kabul
1. Token ekle (`--c-brass`, `--c-gilt`, `--c-paper`), mevcut `#hex` kullanımını kaldır, `FrameRing` ışımasını kaldır. Kabul: `grep '#[0-9a-f]\{6\}'` kozmetik dosyalarında 0, `no-emoji-ui` ve mevcut kozmetik testleri geçer.
2. Önizleme bağlamı (`ShopPanel` Preview). Kabul: 390 px ekran görüntüsünde her yuva kendi bağlamında.
3. Prototip: 3 ürün (1 çerçeve, 1 mühür, 1 tema), 4 boyutta ekran görüntüsü. Efe onayı olmadan devam yok.
4. Kalan katalog, sonra `shop.ts` + sunucu katalog testleri.
5. Hediye kalemleri K12'ye göre yeniden dağıtılır.

## 3. Rakiplerden dersler (hafızadan, doğrulanmadı)
| Oyun | Alınacak | Alınmayacak |
|---|---|---|
| Clash of Clans / Clash Royale | Başarım basamakları (3 yıldız), kupa yolu gibi görünür ilerleme, kozmetik koleksiyon, günlük/haftalık görev, sezon | Premium para birimi satışı, sandık/kumar benzeri açılış, bekleme süresi baskısı, kayıp korkusu |
| Candy Crush | Net ilerleme haritası, yakın hedef hissi ("bir adım kaldı"), günlük ödül | Can/enerji kısıtı, ödemeyle devam, yapay zorluk sıçraması |
| Chess.com / Lichess | Rating ve rütbenin tek sayıya dayalı net olması, günün bulmacası serisi, maç sonrası analiz, rozet/kupa (turnuva), nadir sade ödül | Aşırı rozet enflasyonu |
| Duolingo | Seri + seri dondurma (zaten var), lig, günlük hedef | Suçluluk bildirimleri, kayıp mesajları |
| Wordle / NYT Games | Günlük tek bulmaca, paylaşım kartı, seri | Bildirim ısrarı |
| Xbox / PlayStation / Steam | Gizli başarım, nadirlik yüzdesi, toplam puan (Gamerscore), başarım listesi tek ekranda | Başarım "kasma" listesi (yüzlerce anlamsız madde) |
| Game Center (Apple) | 100 başarım, toplam 1000 puan, gizli başarım, ekran standardı (bölüm 6) | Silinemeyen kimlikler konusunda dikkatsizlik |
| Apple Arcade ilkeleri | Reklamsız, baskısız, gerçek para yok, sakin bildirim | |

Etik çerçeve (Efe'nin "bağımlı olsun" talebine karşı verilen karar): ustalık, açıklık ve iyi anlar. Zorlayıcı döngü, ceza, tükenen sayaç yok. Başarımlar "ne yaptığını gör" aracıdır, "yapmak zorundasın" aracı değil.

## 4. Başarım sistemi

### 4.1 Tasarım ilkeleri
1. **Az ama anlamlı.** İlk sürümde 42 ana madde (aşağıda; basamaklar ayrı sayılmaz). Her biri bir oyun anını ödüllendirir, sayaç şişirmek için değil.
2. **Basamaklı (Bronz/Gümüş/Altın).** Çoğu başarım üç basamaklı merdiven: tek satır, ilerleme çubuğu, 3 basamak işareti. Liste kısa kalır.
3. **Otomatik verilir, "Al" düğmesi yok.** Görevler Al düğmesi ister (var); başarımlar sunucuda değerlendirilir ve maç sonu özetine tek satır düşer. Kuyrukta en fazla 1 bildirim/maç.
4. **Ödül = tanınma + küçük Makara + özel kozmetik.** XP yok (çifte sayım ve seviye enflasyonu olmasın).
5. **Kasma yok.** Yalnız `rewarded` maçlar sayılır (mevcut çift başına günlük sınır ve `progression_events` idempotentliği geçerli). Bot maçları ve çevrimdışı maçlar çevrimiçi başarıma sayılmaz.
6. **Dürüst ilerleme.** "7/10" yazan sayı gerçek sayaçtır, aynı sunucu durumundan gelir.
7. **Gizli en fazla 6.** Sürpriz olsun, listeye "?" satırı olarak yalnız sayısı yazılır.

### 4.2 Katalog (ilk sürüm, 42 ana madde)
Basamak eşikleri B/G/A (Bronz/Gümüş/Altın). "Y" yerel (çevrimdışı çalışır, Makara/özel ödül yok), "S" sunucu (çevrimiçi, ödüllü).

**Düello**
1. Perde Açılışı (Y+S): oynanan düello 10/50/250
2. Kazanan (S): galibiyet 5/25/100
3. Seri Galibiyet (S): üst üste çevrimiçi galibiyet 3/5/10
4. Temiz Kesim (S): hiç ıska yapmadan (yanlış cevap ve süre aşımı dahil) galibiyet 1/5/20
5. Foto Finiş (S): foto finişle karar verilen galibiyet 1/5/15
6. Geri Dönüş (S): rakip bir hamle uzağındayken galibiyet 1/5/15 (kesin tanım motor olaylarına göre spec'te netleşir)
7. Kombo (Y): en yüksek kombo 3/5/7
8. Altın Makara (S): Altın Makara kuralıyla alınan hücre 1/10/30
**Hız**
9. Hızlı Parmak (Y): 3 sn altı doğru cevap 10/50/200 (yerel maç geçmişi; çevrimiçi sunucu cevap süresi tutuyorsa S'e taşınır, doğrulanacak)
10. Soğukkanlı (Y): son 3 saniyede doğru cevap 5/25/100
**Günün Kadrajı**
11. Seri (Y): günlük seri 3/7/30
12. Düzenli (Y): tamamlanan Günün Kadrajı 7/30/100
13. Kusursuz Kadraj (Y): ilk denemede doğru 1/7/30
**Çevrimiçi ve toplum**
14. Salon Sahibi (S): özel odada oynanan maç 1/10/50
15. Rövanş Ustası (S): bir rövanş serisini en az 2 farkla kazanma 1/5/20
16. Konuk (S): ilk çevrimiçi maç (tek)
17. Hesap Bağlandı (S): hesabı bağla (tek)
18. Paylaşım (Y): sonuç kartını paylaş 1/10 (iki basamak, Bronz/Gümüş)
**Rütbe**
19-23. Rütbe (S, tek): rütbe 2, 3, 4, 5, 6'ya ulaş (5 başarım)
24. Seçmeler Tamam (S, tek)
25. Sezon Sonu (S): bir sezonu en az Gümüş rütbede bitir (sezon sonu ödülü gelince)
**Koleksiyon ve görünüm**
26. Koleksiyoner (S): sahip olunan kozmetik 1/5/10 
27. Vitrin (S, tek): 5 yuvanın hepsi dolu
28. Seviye (S): seviye 10/25/50
**Sinema bilgisi (veri alanı doğrulanacak, 3. faz)**
29. On Yılların Gezgini: 5 farklı on yılda doğru cevap 1/3/5 tur
30. Dünya Sineması: ABD dışı filmle doğru cevap 10/50/200
31. Karanlık Salon: kara film/gerilim kriterinde doğru 10/50/200
32. Nokta Atışı: sinema bilgisi kriterlerinde cevap serisi 5/10/20
**Ustalık (yerel istatistik)**
33. Süre Ustası (Y): ortalama cevap süresi 8/6/4 sn (en az 20 maç)
34. İstikrar (Y): 7 gün üst üste en az bir düello
**Sezon ve görev**
35. Görev Düzenli (S): tamamlanan görev 10/50/200
36. Haftalık (S): tamamlanan haftalık görev 1/5/20
**Gizli (6)**
37. Gece Seansı: yerel saatle 02:00-04:00 arasında maç bitir
38. Son Kare: son saniyede ve son hücreyle kazan
39. Üç Kere Aynı: aynı rakibe üst üste 3 maç
40. Perde Arkası: Ayarları ve Nasıl Oynanırı gez (öğrenme ödülü)
41. Tam Kadro: diğer tüm Altın basamakları tamamla
42. Sinefil: toplam Sinefil puanının %50'sine ulaş

Not: 42, ana madde sayısıdır (merdiven = 1). Game Center'a yansıtılırsa her basamak ayrı başarım ya da her merdiven yüzdeli tek başarım olabilir; hangisi olacağı karar 3 ile birlikte seçilir ve toplam 100'ü aşmamalıdır.

### 4.3 Veri modeli
- Sayaçlar `player_progress.state` (jsonb) içinde yeni `ach` alanı: `{ counters: Record<metric, number>, tiers: Record<id, 0|1|2|3>, unlockedAt: Record<id, number>, seen: string[] }`. Yeni tablo gerekmez (Neon değişikliği yok); `newProgress()` varsayılanı ve eski kayıt için güvenli varsayılan testle doğrulanır.
- Başarım tanımları çekirdekte saf dosya: `src/core/progression/achievements.ts` (kimlik, kategori, metrik, eşikler, ödül, gizli, puan). İstemci ve sunucu aynı tanımı okur (kopya yok).
- Değerlendirme saf fonksiyon: `evaluateAchievements(prevState, matchFacts) -> { state, unlocked[] }`. Maç olguları `recordMatchProgression` içinde zaten bilinenlerden gelir (sonuç, rewarded, ranked, oda, foto finiş, kombo, yanlış sayısı). Eksik olgular listelenir ve motor olayından türetilir (Spec'e dokunmadan).
- Yerel başarımlar (Y) bugünkü `milestoneStore` ile birleşir: aynı tanım dosyası, farklı deposu. Çevrimdışı oyuncu Makara/özel ödül almaz, yalnız tanınma görür (bugünkü davranış korunur).

### 4.4 Ödül ekonomisi
Bronz 20, Gümüş 40, Altın 80 Makara. Tek seferlik başarımlar 50. Tüm basamaklar tamamlanınca toplam bu katalogla yaklaşık 2.800 Makara tutar (kesin toplam, kesin katalogdan hesaplanır ve testle sabitlenir; şu an tahmindir). Bu, satın alınabilir kozmetik toplamının (≈5.000) yarısını geçmez: başarım tek başına mağazayı boşaltmaz. Günlük Makara sınırı (120) başarım ödülüne uygulanmaz ama yalnızca bir kez verilir (kimlik+basamak idempotent).
Özel kozmetik: her merdivenin Altın basamağı bir unvan veya mühür verir (satın alınamaz). Örn. Perde Açılışı Altın: "Salon Müdavimi" unvanı.

### 4.5 Unvan dili
Unvan, başarımın hikâyesidir ve DESIGN dil kuralına uyar (SEN dili, kısa, sinema terimi, sahte espri yok): "Figüran", "Kurgu Ustası", "Son Kare". Her unvan 2-3 kelime.

### 4.6 Puan (Sinefil Puanı)
Bronz 10, Gümüş 25, Altın 50, tekil 25-50, gizli 50. Profilde tek sayı. Game Center yansıması istenirse toplam 1000'e normalize edilir (bölüm 6). Puan gizli puan/Elo ile ilgisi yok, rekabet avantajı yok.

### 4.7 Arayüz
- **Konum:** Profil > Başarımlar (tam ekran sayfa, DESIGN 2.4 tip 1) ve Sinefil kartında özet (bugünkü kilometre taşı kartının yerini alır).
- **Liste:** kategori başlıkları (Düello, Hız, Günün Kadrajı, Çevrimiçi, Rütbe, Koleksiyon, Gizli), satır = madalyon + ad + açıklama (tek cümle, ne yapmalı) + ilerleme çubuğu + 3 basamak noktası.
- **Madalyon:** SVG, her kategori için tek siluet, 3 malzeme (kâğıt/pirinç/yaldız), emoji yok, ışıma yok.
- **Durumlar:** kilitli (soluk, ilerleme görünür), basamak N, tamamlandı. Gizliler "?" ve yalnız kilidi açılınca ad.
- **Bildirim:** maç sonu özetinde tek satır ("Başarım: Seri Galibiyet II"), ana ekranda yalnız yeni kilit açılmışsa sakin tek satır. Modal yok. Ses: tek `playSelect` ailesi, titreşim `light`; Altın basamakta `success`.
- **Boş durum:** ilk açılışta tüm liste "başlamak için ilk düelloyu oyna" tek cümlesiyle.
- **Erişilebilirlik:** renkle değil şekille durum (dolu/boş nokta), 44 pt hedef, 11 px+ metin, Dinamik Tip.

### 4.8 Nadirlik yüzdesi (isteğe bağlı, 3. faz)
Sunucu günde bir toplu sayar: "başarımı açan oyuncu / en az 1 maç oynayan oyuncu". Yüzde yalnız en az 200 oyuncu olduğunda gösterilir. Kişi bazlı veri gösterilmez. Karar 5.

### 4.9 Testler
Saf `evaluateAchievements` için: eşik geçişi, çoklu basamak atlama, idempotentlik (aynı maç iki kez), `rewarded=false` sayılmaz, bot/çevrimdışı sayılmaz, eski kayıtta `ach` yok, gizli başarım ad sızdırmaz (istemci görünümünde kilitliyken ad yok), Makara toplam bütçesi tanımlardan hesaplanıp 2.800'ü aşmadığı, tekil kimlik benzersizliği, TR/EN metin tam. Sunucu: aynı maç ikinci kez başarım vermez, hesap silince `ach` gider.

## 5. Görevler sisteminin evrimi
Mevcut: günlük 3 + haftalık 1 (görev türleri play/win/reverse/room/ranked). Eklenecekler:
1. **İlk hafta rehberi (7 adım):** ilk düello, Günün Kadrajı, ipucu ile film bul, çevrimiçi maç, bir kozmetik tak, sonuç kartını paylaş, rövanş. Yeni oyuncuya net yol, Candy Crush/Clash'ın öğretici görev mantığı. Tamamlanınca küçük Makara + bir kozmetik.
2. **Günde bir ücretsiz görev değiştirme:** beğenmediğin görevi değiştir (Clash Royale benzeri). Baskı yok.
3. **Haftalık tema:** "Bu hafta 90'lar" gibi, film verisi doğrulanınca (3. faz).
4. **Sezon yolu (ücretsiz):** sezon XP ile 30 basamak, Makara + sezon kozmetiği. Para yok, geçiş bileti yok. Bugünkü `title_sN_tX` rütbe unvanları devam eder.
5. **Seri ve dondurma:** mevcut `streakFreezes` korunur, mesajlar suçlayıcı değil bilgilendirici.

> Güncelleme 2026-12-08: koddaki gerçek tek seferlik Makara toplamı 2.280'dir (metindeki ≈2.800 tahmindi); puanlar kodda 6/14/30 olarak sabitlendi (bölüm 4.6'daki 10/25/50 eskidir); toplam 1000'in altındadır.

## 6. Game Center (doğrulanmış kısıtlar)
Kaynak: Apple App Store Connect belgesi (2026-12-08'de okundu).
- Uygulama başına en fazla 100 başarım; hepsinin toplam puanı en fazla 1000, tek başarım en fazla 100.
- Bir başarım herhangi bir sürümde kullanıcıya açıldıysa silinemez; yayına çıktıktan sonra puanı değiştirilemez.
- Gizli işaretlenen başarım, kazanılana kadar Game Center'da görünmez.
Sonuç: yansıtılacaksa kimlikler ve puanlar yayından önce dondurulmalı. Yansıtma ayrıca Game Center yeteneği, gizlilik beyanı (App Privacy) ve inceleme notu gerektirir; bunlar Efe'nin App Store Connect işi. Öneri: ilk sürümde yansıtma yok, tanımlar kararlı olunca 2. adımda.

## 7. Fazlar ve kabul kriterleri
| Faz | İçerik | Kabul |
|---|---|---|
| F0 | Bu plan onayı, karar 1-5 | Efe yazılı karar |
| F1 | Kozmetik düzeltme: token, ışıma ve italik kaldır, bağlamda önizleme, hediye dağılımı | tsc, no-emoji-ui, kozmetik testleri, 390 px ekran görüntüsü, `#hex` 0 |
| F2 | Kozmetik prototip (3 ürün, 4 boyut) | Efe beğenisi; beğenilmezse durur |
| F3 | `achievements.ts` + `evaluateAchievements` + testler (UI yok) | yeni test dosyası yeşil, ilerleme testleri bozulmadı, bundle taraması 50/50 ve 46/46 |
| F4 | Sunucu bağlantısı (`ach` durumu, maç sonu özetine satır) | progression-server testleri, canlı poll 0 DB sorgusu korunur |
| F5 | Başarımlar ekranı + Sinefil kartı özeti + bildirim + ses/titreşim | 390 px ekran görüntüleri, cihaz listesi 5. ve 6. bölüm |
| F6 | İlk hafta rehberi, görev değiştirme | testler, cihaz testi |
| F7 | Kalan katalog, özel kozmetikler | katalog testleri |
| F8 | Sezon yolu, nadirlik yüzdesi, sinema bilgisi başarımları (veri alanları doğrulanınca) | ayrı spec |

Her faz sonunda: `tsc`, ilgili testler, iki bundle taraması, `npm run gate`, ekran görüntüsü. Görülmeyen şey açıkça yazılır.

## 8. Efe'ye ait işler
Neon: F3-F7 için şema değişikliği YOK (jsonb içinde). Game Center yansıması, App Privacy beyanı, TestFlight ve cihaz testleri sizde.
