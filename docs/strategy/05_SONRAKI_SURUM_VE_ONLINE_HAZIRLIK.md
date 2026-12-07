# 05 — Rakip Mağazaları, Sonraki Sürüm ve Online Hazırlığı

**Tarih:** 6 Aralık 2026 · **Durum:** Taslak, karar Efe'de · **Uygulama kodu:** değiştirilmedi (`git diff -- src ios android api-src public package.json vercel.json scripts AGENTS.md docs/roadmap` boş)
**Kanıt etiketleri:** `[A]` bu oturumda ölçüldü/okundu · `[B]` rakibin kendi sayfası · `[C]` tahmin/benzetme · `[D]` bilinmiyor. [01_CEO_RAPORU_REKABET_VE_OYUN_HISSI.md](01_CEO_RAPORU_REKABET_VE_OYUN_HISSI.md) etiketleriyle aynı.

Ham veri (oturum geçici klasörü, kalıcı değil): iTunes Lookup (US+TR, 17 uygulama) ve Apple RSS yorumları (7 uygulama). 6 Aralık 2026'da çekildi. Sayılar bir gün içinde değişir.

---

## 0. Özet (BLUF)

1. **Mağaza sayfası düzeyinde kimse bizi 1 saniyede geçmiyor, ama biz de görünmüyoruz.** Crosscut 8,0 MB, 0 yorum, tek dil, 4+. CinemaXOX 68,3 MB, 0 yorum (US), 2 dil, 12+. Yani ikimiz de kanıtsızız. `[A]`
2. **Rakip yorumlarının şikayeti neredeyse tek konu: para duvarı ve reklam.** Gridiron'da 50 yorumun çoğu "ödeme/enerji sınırı", Actorle ve MovieFan'da "reklam + bozuk günlük", FilmedUp'ta "RNG". Bizim yapısal avantajımız (reklamsız, P2W yok, 8 MB) pazarlama cümlesine çevrilebilir. `[A]`
3. **Callback (21,6 MB, 9 ekran görüntüsü, Game Center, "Admit Two" davet mekaniği) tasarım ve ürün olarak en yakın disiplinli rakip.** Mağaza dili sakin, günlük ritimli. Yorumu az (4) olduğu için ölçek `[D]`.
4. **Sonraki sürüm (online) için en önemli bulgu, kodun kendi belgesinde:** `docs/updates/v1.1.0/SECURITY_BATTERY_SCALE_AUDIT_NOTES.md` hâlâ Supabase + Cloudflare Worker + Turnstile planını anlatıyor. Gerçekte yazılan şey Vercel işlevi + Upstash Redis + Neon kimlik. **İki belge birbirini yalanlıyor; hangisinin geçerli olduğu yazılı değil.** `[A]`
5. **iOS'ta online bugün çalışamaz:** `handler.ts:329-331` `sec-fetch-site: cross-site` ve `origin !== url.origin` isteklerini 403 ile reddediyor. Capacitor kabuğu `capacitor://localhost` kökünden çağırır. iOS'a online getirmek, bu kuralı gevşetmeyi (yani güvenlik yüzeyini açmayı) gerektirir. `[A]`
6. **Karar (Efe, 6 Aralık):** Sonraki güncellemede **online kesin girecek; web + iOS tam çapraz ve entegre.** Önceki önerim (iOS'u ertele) geçersiz; plan §4 bu karara göre yazıldı. Riskler (O1-O8) ortadan kalkmadı, iş paketlerine ve kapılara çevrildi. Teknoloji seçimi §5.4'te: **teslimat hattı HTTP, hız hattı WebSocket (Cloudflare Durable Objects) kıyaslaması.**

---

## 1. Rakip mağaza karşılaştırması özeti `[A]` (iTunes Lookup, ABD mağazası)

Tam 15+ uygulamanın mağaza rakamları, boyutları ve Play Store durumları tek kaynak olarak [`rakipler/INDEX.md`](rakipler/INDEX.md) ve [`referans/PAZAR_HARITASI.md`](referans/PAZAR_HARITASI.md) dosyalarında tutulmaktadır (tekrar edilmez). `6 Ara 2026` canlı iTunes Lookup kontrolünün 4 kritik özeti:

- **Ölçek ve puan gerçekliği:** Puan ve yorum sayısı yalnızca **FilmedUp (`3.700`), MovieFan (`3.177`) ve Gridiron (`1.000`)** için anlamlı büyüklükte; **Actorle (`122`), AMC (`81`), Six Degrees (`8`), Callback (`4`), Crosscut (`0` US)** ve **CinemaXOX (`0` US, `3` TR)** erken/düşük hacimdedir (`"5,0"` ortalamalar istatistiksel kanıt değildir). `[A]`
- **Paket boyutu ve yaş sınırı:** Crosscut `8,0 MB / 4+ / 1 dil`, doğrudan muadili CinemaXOX `68,3 MB / 12+ / 2 dil`; kategorinin diğer büyük rakipleri `46,8 MB` ile `208,3 MB` arasındadır. Ancak boyut mağazada tek başına arama/indirme gerekçesi üretmez. `[A/C]`
- **Yerelleştirme:** Absolute Popcorn `8`, Careo `10`, CinemaXOX `2` (`EN, TR`) dil desteklerken Crosscut yalnız `1` (`EN`) yayınlıdır (`Info.plist` eksikliği). `[A]`
- **CinemaXOX'un gerçek konumu:** `13 Kas`'ta tek sürüm (`v1.0`) çıktı, ABD'de `0`, Türkiye'de `3` yorumla `5,0` puanlı; `12+` yaş etiketli. İkimiz de mağazada henüz kanıtsızız. `[A]`

### 1.1 Mağaza dili (açıklama ilk satırı, `[B]`)
| Uygulama | İlk cümle | Vaat tipi |
|---|---|---|
| CinemaXOX | "Movie tic-tac-toe for people who know their films." | Kategori + kitle, tek cümle |
| FilmedUp | "a movie-first collectible card game (TCG)…" | Kategori (koleksiyon) |
| Gridiron | "the ultimate NFL trivia app" | Üstünlük iddiası |
| Callback | "Fresh movie puzzles, every day." | Ritim |
| Actorle | "Guess the actor from their films." | Tek eylem |

CinemaXOX'un 1 saniyelik ilk cümlesi, Doc 16'daki gözlemi doğruluyor: kitleyi ("people who know their films") ve oyunu ("tic-tac-toe") aynı cümlede veriyor. Bizim mağaza ilk cümlemizin bu testi geçip geçmediği, sürüm öncesi yeniden yazılacak ilk iş (§4, W0).

### 1.2 Mağaza sayfası kazıması: gelir modeli, izinler, gizlilik etiketi `[A]`
Kaynak: apps.apple.com (ABD) sayfaları, 6 Aralık 2026, Firecrawl ile okundu. Gizlilik etiketleri geliştiricinin beyanıdır, Apple doğrulamaz. Yaş derecesi sayfada CinemaXOX için 13+ (Lookup 12+ vermişti, sayfa esas alındı).

| Uygulama | Reklam / UGC | Satın alma (en yüksek) | Gizlilik etiketi (özet) | Diğer |
|---|---|---|---|---|
| **Crosscut** | yok | yok | **Veri toplanmıyor** | 4+, 8 MB, EN, hesap yok |
| CinemaXOX | **reklam + UGC** | Premium $3,99; jeton $0,99 / $2,99 / $6,99 | Bağlı: satın alma, kullanıcı içeriği, kimlikler, kullanım, tanı. Bağlı değil: konum, kimlik, kullanım | 13+, EN+TR, yarışma (sık) |
| Callback | yok | **yalnız bahşiş** $1,99 / $4,99 / $9,99 | Bağlı: satın alma, yaklaşık konum, kullanıcı içeriği, kimlik, kullanım | Game Center, widget, 7 erişilebilirlik özelliği, iCloud seri eşitleme, hesap yok |
| FilmedUp | **loot box** | $4,99 – **$69,99** (jem paketleri), Pro $9,99 | **İzleme:** kullanım verisi. Bağlı: e-posta, satın alma | 9+, Trivia listesinde **#83** |
| Gridiron | reklam | Pro $4,99 / $39,99 yıl / $59,99 ömür, jeton, bilet | **İzleme:** kimlik + kullanım | 4+, Trivia listesinde **#96** |
| Six Degrees | UGC | Pro $2,99/ay, $19,99/yıl | Bağlı: e-posta, ad, fotoğraf | 13+, hesap eşitleme için |
| Actorle | **reklam + UGC** | Reklamsız $4,99; Plus $2,99/ay, $24,99/yıl; yıldız paketleri | **İzleme:** konum + kimlik + kullanım | 11 günlük oyun, gruplar (50 kişi) |
| FavRadar | **reklam + UGC** | FavRadar+ $3,99 | **İzleme:** kimlik. Bağlı: yaklaşık konum, ad, e-posta, fotoğraf | TR/EN/JA, **canlı savaş, oda kodu, asenkron meydan okuma** |
| Careo Movie Quiz | reklam | yok | **İzleme:** konum + kullanım | 10 dil, 4.800+ soru, **canlı 1v1 ve 2-6 kişilik özel oda** |

Sonradan okunanlar (aynı yöntem, 6 Aralık):

| Uygulama | Reklam / UGC | Satın alma | Gizlilik etiketi | Diğer |
|---|---|---|---|---|
| Absolute Popcorn | reklam | Reklamsız $3,99/ay, $44,99/yıl; paketler $2,99 – $22,99; bilet paketleri $2,99 – **$24,99** | **İzleme:** konum + kimlik + kullanım. Bağlı: satın alma, konum, iletişim | 4+, 10.000+ soru, arkadaş meydan okuma |
| Blur Film | reklam | **Co-op oda paketleri** $0,99 / $3,99 / $8,99 (oda kurmak satılıyor) | **İzleme:** satın alma + konum + kimlik + kullanım | 13+, gerçek zamanlı Co-Op oda (kod paylaş) |
| Unfocus | yok görünüyor | okunamadı `[D]` | Bağlı: iletişim, kimlik | 13+, canlı arkadaş oyunu |
| MovieFan | reklam | VIP $7,99, jeton $1,99 – **$99,99** | **İzleme:** kimlik | 4+, 3,2K puan 4,7 |
| AMC Trivia | reklam | Reklamsız $9,99, ipucu paketleri $0,99 – $19,99 | **İzleme:** konum | **16+**, yaş doğrulama kontrolü |

**Çıkarımlar:**
1. **Okuduğum on dört rakibin hiçbirinde "Veri toplanmıyor" yok (Unfocus hariç hepsi izleme ya da bağlı veri beyan ediyor, Unfocus iletişim/kimlik bağlıyor). Crosscut "Veri toplanmıyor" diyen tek uygulama.** Bu hem satış cümlesi hem online'ın bedeli: online gelince etiket bozulur (O3).
2. **"Canlı 1v1 + oda kodu" artık ayırt edici değil.** CinemaXOX, FavRadar ve Careo bunu zaten sunuyor. Blur Film oda kurmayı bile paraya çeviriyor ($0,99/5 oda), yani oda/lobi talebi var ve bedavası boşluk. Online'ın ürün değeri 1v1 olması değil, **XOX tahtası ve 12 saniyelik düello hissi** olmak zorunda.
3. **Callback'in modeli bizimkine en yakın:** hesapsız, reklamsız, yalnız isteğe bağlı bahşiş. Ondan farkımız: o 2 ayda 9 sürüm çıkardı (1.0 18 Eyl → 1.1.7 16 Kas), "Admit Two" ile arkadaş davet ödülü, spoiler'sız paylaşım bileti, widget ve erişilebilirlik beyanı var. Bizde bunların hiçbiri mağazada görünmüyor.
4. **Para duvarı ölçeği:** FilmedUp'ta $69,99'luk paket ve loot box, Gridiron'da ömür $59,99. Bu "yarışta şans yok, satın alma yok" ilkesini satmak için güçlü karşıt.
5. **Erişilebilirlik beyanı:** Callback 7 özellik beyan ediyor (VoiceOver, Büyük Yazı, Karanlık Arayüz, Azaltılmış Hareket vb.). Bizde ve CinemaXOX'ta boş. Gerçekten destekleniyorsa ASC'de işaretlemek ücretsiz kazanım. Hangi özelliklerin gerçekten desteklendiği doğrulanmadı `[D]`.

### 1.3 Görsel kartlar (ilk ekran görüntüsü okuması) `[A]`
Baktıklarım: Crosscut (ilk 2), CinemaXOX, Callback, FilmedUp, Gridiron, Six Degrees, Actorle ilk kareleri. Bakmadıklarım: FavRadar, Careo, MovieFan, AMC (yalnız metin okundu). Crosscut ve CinemaXOX kareleri 221x480 küçük sürümdü, ince tipografi doğrulanamadı.

| Uygulama | Zemin ve palet | Tipografi | Ana vaat (kare başlığı) | İlk karede ne var |
|---|---|---|---|---|
| **Crosscut** | siyah + altın | italik serif | "Two clues. One film." / "Twelve seconds. One move." | Gerçek tahta ve CUT! anı, arama listesi |
| CinemaXOX | siyah + turuncu/sarı | yoğun büyük harf sans | "FILM TRIVIA, PLAYED AS XOX." | Cihaz çerçevesi içinde tahta |
| Callback | **krem kâğıt + yeşil/mavi/şeftali bilet kartları** | serif başlık | "Daily movie puzzles." | Üç oyun, "Play" düğmesi, bilet desenli kartlar |
| FilmedUp | siyah + kırmızı parıltı | büyük harf kalın | "COLLECT YOUR FAVORITE MOVIES" | Afiş ızgarası, nadirlik çerçeveleri |
| Gridiron | siyah | beyaz sans | "Play Daily NFL Trivia Games" | Gerçek oyun ekranı (ipucu, skor, klavye açık) |
| Six Degrees | siyah + altın film şeridi | süslü serif | "Connect the stars" | Oyuncu zinciri |
| Actorle | **açık pastel + pembe vurgu** | kalın sans | "Guess the actor from their films" | Gerçek oyun ekranı, tahmin noktaları |

**Okuma:**
- **Koyu + altın sinema temasını üç uygulama kullanıyor: Crosscut, CinemaXOX, Six Degrees.** Mağaza sonuç listesinde yan yana göründüğümüzde ayırt edilmiyoruz. Yalnız Callback (krem/bilet) ve Actorle (açık pastel) açık zeminle ayrışıyor. Bu, Doc 01 §2'deki "kategori klişesi" tespitini mağaza düzeyinde doğruluyor `[A]`.
- **Bizim kartlarda süs ögeleri var:** 1. karede üstte "CROSS-CUT · CINEMA DUEL" küçük harf rozeti, 2. karede "CLOCK TICKING · 12 SECONDS" rozeti ve her karede alt başlık satırı. Bunlar `unslop-ui` U1 (eyebrow) ve U3 (alt başlık refleksi) kapsamında. Başlıklar zaten vaadi söylüyor.
- **Güçlü yanımız:** ilk karede gerçek tahta ve ikinci karede gerçek arama listesi var, yani ürün görünüyor. Gridiron ve Actorle de bunu yapıyor, FilmedUp ve Callback ise vaat/menü gösteriyor.
- **CinemaXOX'un kare başlığı** ("FILM TRIVIA, PLAYED AS XOX.") 1 saniyede kategori ve oyunu veriyor. Bizim "Two clues. One film." oyunu veriyor ama **XOX/üç sıra** hakkında bir şey söylemiyor, kategori belirsiz.

---

## 2. Yorumlar ne diyor `[A]` (Apple RSS, en yeni 50'ye kadar)

Sayım elle, ilk 50 (veya mevcut) yorum üzerinden. Örneklem küçük, istatistik değil, yön göstergesi.

| Uygulama | Düşük puanlı (≤3) ana temalar | Örnek |
|---|---|---|
| **Gridiron** (ort. 3,68) | Ödeme duvarı ve enerji sınırı baskın; kötü destek deneyimi; yanlış cevap; çok oyunculu geri gelsin | "5 oyundan sonra kilit", "$5/ay" |
| **Actorle** (ort. 2,96, 26 yorum) | Bozuk günlük (siyah ekran), çok reklam, ayarlar reklam arkasında, katalog hataları (Stallone/M*A*S*H) | "Daily challenge broken" |
| **MovieFan** (ort. 3,0, 15 yorum) | Reklam oyun ortasında, abonelik iptal edilemiyor, açılmıyor | "So many ads!" |
| **FilmedUp** (ort. 4,86) | Neredeyse hepsi 5 yıldız; tek şikayet RNG (kutu), bir hata (web ödülü) | "Too much RNG" |
| Callback (4), AMC (28, 5,0), CinemaXOX US (0) | Düşük puan yok / veri yok | `[D]` |

**Çıkarımlar:**
1. **Para duvarı ve reklam, kategori çapında en çok öfke üreten şey.** Reklamsız ve satın alımsız olmak bir özellik, ama yalnızca biri onu *duyabilirse*: mağaza açıklaması ve ilk ekran bunu söylemeli. `[A]`
2. **Katalog hatası, güven kaybettiriyor** (Actorle'da yanlış film-oyuncu eşleşmesi). Bizim Ex Machina ve modern küresel klasik eksikliği (`Spirited Away, Coco, Up, WALL-E`) aynı sınıfta (`STATUS.md:102` gereği yalnız küresel katalog). `01_CEO_RAPORU` §1 kök neden 2 ile uyumlu. `[A]`
3. **Bozuk günlük = en pahalı hata.** Günlük ritmi vaat edip yüklenmeyen oyun 1 yıldızı doğuruyor. Bizim günlük kadrajımız offline çalıştığı için bu risk düşük, ama online günlük sıralama eklenirse yükselir. `[C]`
4. **FilmedUp'ın 4,86 ortalaması** gerçek bir topluluk ve içerik ritmi (haftalık düşüşler) kanıtı; ama onun RNG şikayeti, bizim "yarışta şans yok" ilkemizin satış cümlesi olabilir. `[C]`

---

## 3. Tasarım dili (arşivlenmiş ekran görüntüleri)

**Durum:** [`rakipler/INDEX.md`](rakipler/INDEX.md) ve [`rakipler/kanit/`](rakipler/kanit/) altında 16 rakip ürüne ait **37 ekran görüntüsü zaten yerel olarak arşivlenmiştir**; ayrıca yeni indirme gerekmez.

**Bilinen (`01_CEO_RAPORU` §2–3'ten):** altın/koyu sinema teması kategori klişesi (CinemaXOX, Six Degrees); Callback sakin ve ayırt edici; Gridiron/FilmedUp oyunlaştırma ağır.

**Açık iş:** Bu yerel arşivdeki 5 kilit rakibin (CinemaXOX, Callback, FilmedUp, Gridiron, Six Degrees) ilk 3 mağaza ekran görüntüsünü yan yana açıp ilk karede ne gösterildiğini (oyun mu, vaat mi, ödül mü), metin yoğunluğunu ve rengi `unslop-ui` / `game-feel` ölçütleriyle puanlamak.

---

## 4. Sonraki güncelleme planı: 1.1.0 "Çevrimiçi Kesme" (karar: online + web/iOS çapraz)

**Kapsam kararı (Efe):** Canlı düello, lobi, oda, tüm modların online hâli; web ve iOS aynı havuzda, aynı hesap, aynı motor. İsim önerisi 1.1.0 (isim sende). Çevrimdışı bot oyunu kalır ve ağsız çalışır (AGENTS.md kural #3). `ios-offline` bayrağı bu sürümde emekliye ayrılır (kural #8: geçiciydi).

### 4.1 Endişelerim (online kararı dahil)
1. **Likidite:** N=0 insan. Boş kuyruk "ölü ürün" hissi verir. Rakipler bunu botla ve zamanlı pencerelerle çözüyor (CinemaXOX: "kimse yoksa birkaç saniye sonra bot girer"; CineNerdle: sabit saatli Royale). Biz de dürüst bot yedeği ve zamanlı pencere olmadan çıkmamalıyız.
2. **Gecikme = oyun hissi:** 12 saniyelik saatte rakip hamlesini ortalama 1,5 sn geç görmek (3 sn yoklama) düelloyu bozar. Kod bugün rakip sırasında 3 sn yokluyor `[A]`. Canlı düello iddiasıyla bağdaşmıyor.
3. **iOS çerez ve origin duvarı:** Capacitor'ın `capacitor://localhost` kökünde WKWebView çerezleri güvenilmez (Capacitor deposunda açık sorun #1143) `[B]`; sunucu cross-site POST'u 403'lüyor `[A]`. Çerezi zorlamak yerine Bearer oturum belirteci gerekir.
4. **Mağaza incelemesi:** Online + kullanıcı adı + hesap = Apple 1.2 (UGC), 4.8 (üçüncü taraf giriş varsa Apple ile giriş), 5.1.1(v) (hesap silme). Üçü de bugün doğrulanmadı `[D]`. Reddedilirse 1-2 hafta kaybederiz; takvim buna pay bırakmalı.
5. **Maliyet tavanı ürünü öldürür:** Bugün günlük 30 maç sınırı var (`ONLINE_DAILY_MATCH_CAP`). 31. maçta "bugün doldu" diyen bir canlı düello ürün değildir. Sınırı kaldırıp bütçe kapağına geçmek zorundayız (§5.4).
6. **Aynı eski endişeler hâlâ geçerli:** AI hissi, katalog güveni, rakip hızı (§4.0'daki işler çıkarılmıyor).

### 4.2 İş paketleri (sıralı ve her birinin "bitti" ölçütü)

| # | Paket | İçerik | Bitti sayılır |
|---|---|---|---|
| **A** | **Taşıma hattı ve gecikme** | **Teslim hattı:** HTTP uyarlamalı yoklama (rakip sırasında 1 sn, benim sıramda 5 sn, arka planda dur), sürüm numarasıyla 304 (boş yanıt Redis'e komut harcatmaz), güvenlik duvarı kuralını 80 → 150 istek/dk. **Hız hattı (paralel spike):** her maç için 1 Cloudflare Durable Object + WebSocket hibernation, `src/core` motoru aynen; HTTP'ye otomatik düşme (iOS arka plana gidince WebSocket kopar) | Rakip hamlesi p95 < 800 ms görünür (iki cihaz, 4G profili); kopma → 5 sn içinde yeniden bağlanma; spike go/no-go 2. hafta sonunda ölçümle |
| **B** | **iOS entegrasyonu** | Yeni derleme hedefi `ios` (online açık); `Authorization: Bearer` oturum belirteci (çerez yerine, Keychain'e), CORS izin listesi yalnız `capacitor://localhost` (+Android `https://localhost`), `*` yok; cross-site kuralı bu iki kökene kadar daralır, web davranışı aynı kalır; API tabanı ortam sabiti; **Universal Links** (`/room/KOD` uygulamayı açar, `apple-app-site-association`); Sign in with Apple (Google girişi varsa şart); uygulama içi hesap silme; `PrivacyInfo.xcprivacy` ve ASC App Privacy; `release-bundle` kapısı yeniden yazılır (yalnız izinli alan adı) | iPhone gerçek cihazda web ile aynı eşleşmeyi oynar; çevrimdışı modda ağ isteği yok; `npm run gate` yeşil |
| **C** | **Kimlik ve çapraz oyun** | Misafir `pid` web ve iOS'ta aynı havuz; Apple/Google/e-posta ile bağlama (kimlik altyapısı var); cihaz değişince istatistik taşınır; takma ad kuralları tek | Aynı hesapla web'de başlayıp iPhone'da devam; çift hesap yok |
| **D** | **Lobi ve eşleşme** | Hızlı Eşleşme mod başına ayrı havuz; **dürüst bot yedeği** (8-10 sn sonra "Rakip bulunamadı, bot ile oynat" açıkça etiketli, dereceye sayılmaz); "şu an oynayan" sayacı (gerçek veri, uydurma yok); oda kodu + QR + paylaşım bağlantısı; hazır kontrolü, rövanş, kopma toleransı 45 sn (mevcut); **gizli beceri puanı** (yalnız eşleştirme için, herkese açık sıralama yok); haftada 2 **zamanlı salon penceresi** (yerel bildirimle hatırlatma, isteğe bağlı) | Kuyrukta ortalama bekleme ölçülür; boş kuyruk ekranı yok (her zaman bir çıkış var) |
| **E** | **Modlar (hepsi çevrimiçi)** | Klasik Düello (var), Sinefil Konsept (var), **Ters Kadraj kalite kapısı** (sunucu hızlı eşleşme ve oda için zaten kabul ediyor `[A]` `handler.ts:50-52`; asıl iş tahta oynanabilirliğini ölçüp kapıya bağlamak), Günlük Kadraj eşzamansız arkadaş karşılaştırma (`?ch=`). Her tahta için sunucu doğrulaması: her hücrenin en az bir geçerli cevabı olması (kilitlenme yok), süre ve hak sunucuda. Altın Makara yerine foto-finiş online'da kalır; kural #1'e uyar | Her mod için iki cihazlı e2e; bozuk tahta üretimi 0 (soak testi) |
| **F** | **Güvenlik ve içerik** | Takma ad + oda adı süzgeci (var); **rapor et / engelle** (yok, eklenir); bot ve istek sağanağı koruması; Apple 1.2 için iletişim ve kaldırma süreci metni | Rapor akışı testli; ASC inceleme notu hazır |
| **G** | **Maliyet** | Upstash ücretsiz plandan **kullandığın kadar öde + aylık bütçe kapağı** (örn. $10, kapaktan sonra hız sınırı, e-posta uyarısı); günlük maç sınırı kalkar, yerine IP/kişi hız sınırı kalır; gerçek komut/maç ölçümü (G3) | 1 hafta canlı ölçüm; bütçe kapağında "yoğun" dürüst mesaj + bot |
| **H** | **Güven ve kimlik (§4.0 işleri)** | Katalog eksikleri ve suçlayıcı mesaj, slop temizliği (ana ekran ≤8 yazı öğesi), "kesme" olay tablosu, mağaza sayfası (kategori cümlesi, rozetsiz kareler, TR) | §4.0 ölçütleri |
| **I** | **Ölçüm ve test** | İzlemesiz: Apple App Analytics (onaylı), sunucu tarafı yalnız toplam sayaçlar (kişi yok); 20-30 kişilik TestFlight + web davet turu; k6 yük testi (var); iOS × web çapraz test matrisi | Test eşikleri §4.4 |

### 4.0 Sürüm öncesi sabit işler (online'dan bağımsız, aynı sürümde)
Katalog güveni (Ex Machina ve eksikler, suçlayıcı mesaj yok), slop temizliği, "kesme" oyun hissi, mağaza sayfası. Ayrıntı ve nedenleri önceki plan paragrafındaki gibi: rakiplerin yorumlarında en sert tepki hata ve para duvarı; koyu+altın kartlar üç rakiple aynı; kategori cümlemiz ("XOX") yok.

### 4.3 Bu sürümde YAPMAYACAKLARIM
- **Reklam, jeton, loot box, oda satışı** (Blur Film oda kurmayı bile satıyor): "reklamsız, hesapsız-zorunlu, adil" duruşu bozulur; kural #5.
- **Herkese açık genel sıralama listesi:** insan yokken boş liste ölü ürün hissi verir. Kişiye görünen rütbe ve ilerleme sistemi VAR (§9); herkese açık liste yalnız §9.6 eşiği geçilince açılır.
- **Sohbet:** kullanıcı içeriği riskini ve moderasyon yükünü sıfırlamak için yok (hazır emoji tepkileri ileride).
- **Türk sineması katmanı:** `STATUS.md:102` kararı geçerli.

### 4.4 Takvim ve eşikler (`[C]` tahmin, endüstri standardı değil)
| Hafta | İş | Çıkış kapısı |
|---|---|---|
| 1 | G1 belge tekliği; B (Bearer, CORS, API tabanı) ve A teslim hattı; H katalog+slop başlar | Gerçek iPhone'da web ile ilk eşleşme |
| 2 | A hız hattı spike'ı; C kimlik; F rapor/engel; G bütçe kapağı | **Spike kararı:** p95 gecikme, yeniden bağlanma, maliyet |
| 3 | D lobi/bot yedeği/pencereler; E Ters Kadraj tahta kalite kapısı; H kesme + mağaza varlıkları | Her mod iki cihazlı e2e yeşil |
| 4 | Dahili TestFlight (≥10 kişi), web davet turu; k6 yük; G3 maliyet ölçümü | ≥20 tamamlanmış çapraz maç; ≥7/10 ikinci maçı oynar; çökme yok `[H]` |
| 5 | Hata düzeltme; gizlilik ve inceleme notları; `gate` | `npm run gate` yeşil; G1-G6 geçti |
| 6 | ASC gönderimi; inceleme (reddedilirse 1 tur pay) | Yayın |

### 4.5 Rekabet hamlesi
Özelliği değil hissi kopyalat. CinemaXOX canlı düello + turnuva + reklam/jeton ekonomisi sunuyor; Careo ve Blur Film oda sunuyor. Biz: aynı tahtada **12 saniyelik kesme hissi**, reklamsız ve adil, web linkiyle 1 tıkta davet, iPhone ve web aynı havuzda, ve rakiplerde olmayan **gizlilik cümlesi** (online sonrası "Veri toplanmıyor" yerine dürüst, kısa bir "yalnız oyun için gereken minimum": gizlilik etiketi gerçeğe göre yazılır).

---

## 5. Online hazırlığı

### 5.1 Kodda ne var `[A]` (okundu: `api-src/online.ts`, `handler.ts` başlıkları, `GUEST_ONLINE.md`)
- Vercel işlevi → Upstash Redis (ücretsiz plan, 500 bin komut/ay). Bellek deposu yalnız yerel/test.
- Misafir kimliği: tarayıcıda gizli `pid`, sunucuda SHA-256 özeti. Neon tabanlı `identityDb` + `sessionSecret` canlı/preview'de zorunlu (fail-closed → 503).
- Sınırlar: günlük 30 maç, 20 açık oda, 15 dk'da 150 oda, IP başına 120 istek/10 sn, Vercel Firewall'da 80 istek/dk kuralı.
- Hakem sunucu: aynı `src/core` motoru; saat sunucunun.
- Testler: `web-online.test.ts` (44-55 kontrol) ve `e2e/tests/online.spec.ts` (11 test, iki tarayıcı).

### 5.2 Bulgular (en kritikten)

| # | Bulgu | Kanıt | Önem |
|---|---|---|---|
| O1 | **Belge çelişkisi:** `SECURITY_BATTERY_SCALE_AUDIT_NOTES.md` (Supabase/RLS/Cloudflare Worker/Turnstile, 200 eşzamanlı bağlantı sınırı, "service_role") ile gerçek mimari (Vercel+Upstash+Neon) uyuşmuyor. `GUEST_ONLINE.md` de "Supabase/RLS kullanılmaz" diyor. App Store gizlilik ve inceleme notları hangisine göre yazılacak? | `docs/updates/v1.1.0/...:§3B` vs `api-src/online.ts` | **Yüksek** (yanlış belge ile sunulan gizlilik formu) |
| O2 | **iOS köprüsü kapalı:** handler cross-site/origin'i 403'lüyor; Capacitor kökeni farklı. Açılırsa CORS+Bearer yüzeyi eklenir (Doc 15'in "iOS online köprüsünü ertele" önerisiyle uyumlu). | `handler.ts:329-331` | **Yüksek** |
| O3 | **Gizlilik uyumsuzluğu:** iOS "Data Not Collected" etiketi, online ile (kimlik özeti, takma ad, IP hız sınırı, maç verisi) bozulur; ASC formu, `PrivacyInfo.xcprivacy` ve `/privacy` birlikte güncellenmeli. | Audit notları §3B.5 + AGENTS.md | **Yüksek** |
| O4 | **UGC (Apple 1.2):** takma ad ve oda adı kullanıcı içeriği. İsim süzgeci kodda var (`protocol.ts`, `identity/shared/handle.ts`, testli); `handler.ts` içinde değil. **Rapor/engelleme akışı** arandı, bulunamadı (`grep` boş) → yok varsayılıyor, App Store 1.2 için gerekebilir. | `grep` (süzgeç: var; rapor/engel: bulunamadı) | **Orta-yüksek** |
| O5 | **Maliyet ölçülmemiş:** maç başı 380-600 (Doc 15) vs 550-700 (`GUEST_ONLINE.md`) komut; iki tahmin de ölçüm değil. 30 maç/gün tavanı ≈ 20 bin komut, ayda ~500 bin; limit sınırında. | İki belge farklı sayı | **Orta** (bütçe `[C]`) |
| O6 | **Likidite:** HTTP yoklama + insan olmadan eşleşme; kuyrukta bekleyen çıkmaz, 90 sn sonra "botla oyna". 0 insan testi (N=0). Doc 16 "zamanlanmış salon gecesi" öneri. | `GUEST_ONLINE.md` + Doc 16 | **Yüksek** (ürün) |
| O7 | **Kapsam:** **belge bayat:** `GUEST_ONLINE.md` Kapsam "yalnız Klasik ve Konsept" diyor, ama kod `RANDOM` havuzuna ve oda ayarına Ters Kadraj'ı zaten koyuyor `[A]` `handler.ts:50-52`. Günlük online değil. Altın Makara yerine foto-finiş. | `GUEST_ONLINE.md` Kapsam | Bilgi |
| O8 | AGENTS.md kural #8 "online-first" ile Doc 15 "iOS online ertele" gerilimi: Efe kararı. | AGENTS.md:8, Doc 15 §6-8 | Karar |

### 5.3 Online için kapılar (öneri; her biri "geçti/kaldı" ölçütlü)

| Kapı | Ölçüt | Geçmeden yapılmayacak |
|---|---|---|
| **G1 Belge tekliği** | Tek mimari belgesi (Vercel+Upstash+Neon). Audit notlarının §3B'si "geçersiz/arşiv" işaretli. | Gizlilik formu, inceleme notu |
| **G2 Web insan testi** | ≥10 gerçek kişi, ≥20 tamamlanmış online maç, eşleşme süresi ve terk oranı ölçülü | iOS köprüsü |
| **G3 Maliyet ölçümü** | 1 hafta canlı: maç başı gerçek Redis komutu (Upstash panosu) | Günlük tavanı artırmak |
| **G4 UGC güvenliği** | Takma ad ve oda adı süzgeci + rapor/engelle akışı mevcut ve testli | App Store online sürümü |
| **G5 Gizlilik** | `PrivacyInfo.xcprivacy`, ASC "App Privacy", `/privacy` ve mağaza metni tek anda güncel | App Store gönderimi |
| **G6 iOS köprü kararı** | Efe: kural #8'in geçici istisnası yazılı; CORS/Bearer tasarımı ayrı güvenlik incelemesinde | iOS'ta online |

### 5.4 Teknoloji araştırması (6 Aralık 2026) `[B]` resmi sayfalar, `[A]` kod

| Seçenek | Ne veriyor | Sınır / maliyet | Bizim için |
|---|---|---|---|
| **Mevcut: Vercel işlevi + Upstash Redis + HTTP yoklama** | Çalışıyor, test var, tek motor | Upstash ücretsiz: **500 bin komut/ay**, 250 MB, 10 GB bant, 10 bin komut/sn. Kullandığın kadar öde: **$0,20 / 100 bin komut**, aylık bütçe kapağı var (kapakta hız sınırı). Maç başı ~380-700 komut `[C]` → 1.000 maç ≈ $0,8-1,4 | Teslim hattı olarak sağlam ve ucuz. Gecikme tabanı yoklama aralığı |
| **Vercel işlevinde WebSocket** | Aynı platform | Bağlantı en çok işlevin süresi kadar yaşar (Hobby 300 sn, Pro 800 sn) `[B]` üçüncü taraf özet; Vercel belgesinden ayrıca doğrulanmadı `[D]`. Durum yine Redis'te | Yeniden bağlanma yükü; kalıcı oda durumu için uygun değil |
| **Cloudflare Durable Objects + WebSocket Hibernation** | Maç başı 1 nesne = o maçın tek yetkili durumu, anlık yayın, kopma anında bilinir | **Ücretsiz plan:** 100 bin istek/gün, 13.000 GB-sn/gün, yalnız SQLite tabanlı; gelen WebSocket mesajı 20:1 oranla faturalanır; giden mesaj ve ping ücretsiz; limit aşılınca işlemler hata verir (yumuşak düşüş gerekir). Ücretli: $5/ay asgari + $0,15/milyon istek + $12,50/milyon GB-sn | Gecikme ve kopma tespiti için en doğru araç. `src/core` TypeScript, motor aynen taşınır. **Maliyet riski:** nesne uyanık kalırsa süre ücreti artar; hibernation şart |
| Hazır gerçek zamanlı servisler (Ably/Pusher/Supabase Realtime) | Yayın kanalı | Bu turda fiyat/limit **doğrulanmadı** `[D]`; yetkili durum yine bizde olmalı | Yedek seçenek, şimdilik gerek yok |
| **Capacitor tarafı** | `capacitor://localhost` kökünde çerezler güvenilmez (Capacitor #1143) `[B]`; `CapacitorHttp` fetch'i yerel kütüphaneyle yönlendirir (CORS dışı) | Origin başlığı değişir; CSRF koruması için Bearer belirteci yine gerekir | **Bearer + izin listeli CORS**; WebSocket'te belirteç ilk mesajda, URL'de değil |

**Öneri (CEO + teknik):** İki hat. **Teslim hattı** (HTTP, mevcut altyapı, uyarlamalı yoklama + bütçe kapağı) lansmanı taşır. **Hız hattı** (Durable Objects WebSocket) 2. hafta sonunda ölçümle seçilir: p95 gecikme, yeniden bağlanma başarısı ve gerçek maliyet. Ölçüm üstünse hız hattı bayrakla açılır, HTTP her zaman yedekte kalır (iOS arka plana atılınca WebSocket zaten kopar). Ölçüm yetmezse 1.1.0 HTTP ile çıkar, WebSocket 1.1.x'e kayar. Platform değiştirmek kararı Efe'nin, çünkü yeni hesap (Cloudflare) ve yeni gizlilik alt işleyicisi demek.

**Ölçeklenme yolu `[C]`:** Upstash ücretsiz sınırı dolarsa → Upstash ücretli plan (öngörülebilir) → ya da Cloudflare Durable Objects (WebSocket, tek oda tek nesne). Şimdi karar gerekmez; G3 verisi belirler.

---

## 6. Efe'nin kararları (öncelik sırasıyla)

Verilmiş karar: **online + web/iOS çapraz sonraki güncellemede.** Açık kalanlar:
1. **Sürüm adı:** 1.1.0 mı?
2. **Hız hattı:** Cloudflare Durable Objects (yeni hesap, yeni alt işleyici) için ön onay; yoksa HTTP ile çıkar.
3. **Bütçe kapağı:** Upstash kullandığın kadar öde için aylık üst sınır ($10 öneri) ve kart bağlama.
4. **Mimari belge tekliği (G1):** `SECURITY_BATTERY_SCALE_AUDIT_NOTES.md` §3B Supabase/Cloudflare-Worker planını "geçersiz" işaretleyelim mi?
5. **Giriş:** Google girişi iOS'ta kalacaksa Sign in with Apple zorunlu (4.8). Hangi giriş yolları açık olsun?
6. **İnsan testi:** 10-30 kişi (TestFlight + web daveti), tanınırlık etiketlemesi (868 film).
7. **Alan adı:** Universal Links ve gizlilik sayfası için özel alan adı (vercel.app üzerinde de çalışır, ama marka ve taşınabilirlik için özel alan adı önerilir).
8. **İlerleme sistemi (§9):** 1.1.0 çekirdeği (gizli puan + rütbe + XP + seri kalkanı) onaylı mı; rütbe isimleri (Bilet Kontrolörü … Efsane) uygun mu?
9. **Mağaza başlığı:** `Crosscut: Movie Grid Duel` + `Film trivia. Live 1v1. Daily.` mi, mevcut `Cinema Duel` mi; Özel Ürün Sayfası ile test ister misin?
10. **Avatar seti:** 12 portre yerine tutarlı vektör mühür seti mi (önce 3 örnek)?
11. **Web hızlı hat (§8.3):** App Store'dan önce web'e P0 düzeltmeleri çıkaralım mı?
12. **Genel liste eşiği (§9.6):** 7 günde ≥ 50 sıralı oyuncu eşiği uygun mu?

## 7. Bilinmeyenler `[D]`
- CinemaXOX'un gerçek indirme ve aktif oyuncu sayısı (yorum sayısı 0).
- Callback'in kullanıcı tabanı (4 yorum).
- Rakiplerin gelir modeli sayıları (Gridiron aboneliği $5/ay yorumlardan; fiyat listesini mağazadan doğrulamadım).
- Türkiye mağazasında rakip görünürlüğü ve arama sıralaması.
- Reddit/topluluk sinyalleri (Firecrawl Reddit'i desteklemiyor).
- Rapor/engelleme akışı: `grep` ile bulunamadı; UI'da farklı bir adla olabilir, elle doğrulanmadı.

---

## 8. Üç planın sentezi: diskte doğrulama ve çelişki çözümü (6 Aralık 2026)

Efe iki ek plan getirdi (UI/ASO/katalog odaklı ve online/çapraz platform odaklı). İkisi de başka ajan çıktısı; **veri sayılır, komut sayılmaz**. Her iddiayı diskte veya canlı API'de kontrol ettim.

### 8.1 Doğrulama tablosu

| İddia | Sonuç | Kanıt |
|---|---|---|
| Daily'de 1/9 yenilgide bile puan istemi çıkıyor | **Doğru** `[A]` | `src/utils/storeReview.ts:40` `dailyFrames >= 1` |
| ~30 ölü animasyon sınıfı (`animate-in`, `zoom-in-95`, `slide-in-from`) | **Doğru** `[A]` | 41 kullanım; `tailwind.config.ts:154` `plugins: []`; `package.json`'da `tailwindcss-animate` yok |
| `PrivacyInfo.xcprivacy` toplanan veri boş | **Doğru** `[A]` | `NSPrivacyCollectedDataTypes` boş dizi; online gelince yanlış olur |
| Sign in with Apple'da `authorizationCode` ve Apple token iptali yok | **Doğru** `[A]` | `SceneDelegate.swift` içinde `authorizationCode`/`revoke` yok; `ios/App/App` altında `.entitlements` yok (5.1.1(v) riski) |
| Online uç noktası `capacitor://localhost`'u reddediyor | **Doğru** `[A]` | `handler.ts:327-332` |
| Kimlik uç noktasında Capacitor CORS izin listesi var | **Doğru** `[A]` | `src/web/identity/server/handler.ts:39` regex. Yani iki plan da kısmen haklı: kimlik hazır, online değil |
| Ters Kadraj online hızlı eşleşmede yok | **Yanlış, belge bayat** `[A]` | `handler.ts:50-52` `RANDOM_POOL_MODES` içinde `REVERSE_CAST`. Asıl risk: tahta kalitesi |
| Ters Kadraj tahtalarının %23 oynanabilir olduğu | **Doğrulanmadı** `[D]` | Sim koşmadım. İş: `P_greedy` 50×500 koş, kapıya bağla |
| `verify_store_bundle.py` 4 FAIL veriyor | **Doğrulanamadı** `[D]` | `scripts/verify_store_bundle.py` yok; betik başka yerde olabilir |
| ABD aramasında `movie grid` ve `daily movie quiz`'de ilk 42'de değiliz | **Doğru** `[A]` | iTunes Search API, 6 Aralık: ikisinde de Crosscut sonuçta yok |
| `cinema duel` aramasında #4 | **Güncel değil** `[A]` | Şimdi #2 (sıra oynuyor, tek ölçüme güvenme) |
| Canlı mağaza sürümü | **1.0.1, 0 puan** `[A]` | iTunes Lookup. Sonraki sürüm 1.1.0 olur; ayrı "1.0.2" gereksiz |
| Masaüstü "Botla Oyna" online kuyruğa atıyor, 8 sn ping, `IosLaunchModal` her platformu kesiyor | **Doğrulanmadı** `[D]` | `IosLaunchModal` ve `ping` kodda var (`HomeApp.tsx:1256`, `DesktopHome.tsx:125`); davranışı ve aralığı henüz çalıştırıp görmedim |
| Avatarlar karikatür, benzerlik riski, 12 adet | **Kısmen** `[A]` | 12 dosya var; görsel yargıyı ben vermedim, `DESIGN.md` ve Efe kararı |

### 8.2 Çelişkiler ve kararım
1. **Ayrı 1.0.2 mi, tek 1.1.0 mı?** Efe'nin kararı: online sonraki güncellemede. Mağaza sürümü 1.0.1 canlı. **Karar: tek iOS sürümü 1.1.0.** Ama web inceleme beklemez: 8.3'teki P0 hatalar **web hızlı hat** olarak 1.1.0'dan önce yayımlanır; iOS'ta düzelmesi gereken kısım 1.1.0 ile gelir.
2. **Mağaza başlığı.** Önerilen `Crosscut: Daily Movie Grid` kelime kazandırır ama vaadi yanlış koyar: ürünün ana CTA'sı çevrimiçi düello (AGENTS #8), Daily çevrimdışı yan mod. Benim önerim `Crosscut: Movie Grid Duel` (25 karakter) + alt başlık `Film trivia. Live 1v1. Daily.` (29). Kelime etkisini tahmin etme, **Ürün Sayfası Optimizasyonu / Özel Ürün Sayfaları** ile ölç. Karar Efe'de (§6, madde 9).
3. **Hız hattı.** İki plan da Cloudflare Durable Objects'ı öneriyor, benimki de. Ortak, çelişki yok. Tek fark: ben spike + go/no-go koyuyorum (iki hafta), ölçmeden kalıcı mimari yazmam.
4. **Avatar tasfiyesi.** Fikir güçlü (tutarlı 35mm mühür seti, sıfır yüz = IP riski yok) ama 12 görseli yargılamadan toplu silmem. Önce `DESIGN.md` ile karşılaştırıp 3 örnekle Efe'ye sunarım (kapı H).

### 8.3 Web hızlı hat (önce çıkar, App Store beklemez)
Küçük, geri alınabilir, her biri testli: (1) puan istemi yalnız galibiyet / seri ≥3 / Daily ≥5/9; (2) ölü animasyonları gerçek CSS'e bağla; (3) masaüstü bot yolunu doğrula ve düzelt (önce yeniden üret); (4) idle ping 8 sn ise 60 sn ve yalnız görünür sekmede; (5) `IosLaunchModal` yalnız iOS Safari'de, ilk maçtan sonra; (6) çift hata sesi/haptic. Her biri için: önce hatayı yeniden üret, sonra düzelt, sonra kanıt.

---

## 9. İlerleme ve rekabet sistemi (Elo, rütbe, seviye, XP, seri, başarım): bizim oyuna göre tasarım

**Amaç:** Chess.com'un adil beceri puanı, Clash Royale'in görünür kupa/arena hissi, Subway Surfers'ın günlük/haftalık görev ritmi, Callback'in iki taraflı seri kalkanı. **Hepsini ayrı kaygılar olarak tut**, karıştırırsan ya eşleşme bozulur ya "grind" olur.

### 9.1 Beş ayrı ray (hiçbiri ötekini kirletmez)

| Ray | Neyi ölçer | Kim görür | Eşleşmeyi etkiler mi | Para/avantaj |
|---|---|---|---|---|
| **1. Beceri puanı** (gizli `mmr`) | Online sıralı maçlarda gerçek beceri | Yalnız kendi rütbesi olarak | **Evet, tek etki bu** | Yok |
| **2. Rütbe** (görünen kademe) | `mmr`'dan türer, 6 kademe | Herkes (rozet) | Hayır (türev) | Yok |
| **3. Seviye / XP** ("Sinefil Seviyesi") | Katılım ve alışkanlık | Herkes | **Hayır** | Yalnız kozmetik |
| **4. Seri** | Günlük düzen (var: `dailyStreak`) | Kendisi | Hayır | Seri kalkanı (ücretsiz) |
| **5. Film Defteri** (koleksiyon ve başarım) | Keşfedilen film, mod ustalığı | Kendisi, profil | Hayır | Yalnız kozmetik |

Kural: **XP asla eşleşmeye girmez, rütbe asla satın alınmaz, kozmetik asla rekabet avantajı vermez** (AGENTS #5).

### 9.2 Beceri puanı (Elo benzeri) `[H]` tüm sayılar başlangıç hipotezi
- **Tek havuz:** Hızlı Eşleşme `RANDOM` (3 mod karışık) tek puan. Mod başına ayrı puan likiditeyi böler (CinemaXOX'un 24 parçalı kuyruk hatası); mod ustalığı ayrı istatistik olur (puan değil).
- **Formül:** Elo, başlangıç 1200, ölçek 400. Beklenen skor `E = 1/(1+10^((Rr-Rp)/400))`. Sonuç: galibiyet 1, beraberlik 0,5, yenilgi 0. Beraberlik XOX'ta sık olur, 0,5 doğru.
- **K çarpanı:** ilk 10 maç K=40 (hızlı yerleşme), 11-30 arası K=24, sonra K=16. Geliştirme: ölçüm sonrası Glicko-2'ye geçilebilir (belirsizlik RD); önce basit Elo, kapıda **kalibrasyon** ölç (tahmin edilen kazanma oranı gerçekle uyuşuyor mu).
- **Yerleştirme ("Kast seçmeleri"):** ilk **3** sıralı insan maçı (likidite düşükken daha fazlası oyuncuyu sıkıştırır; ilk 10 maçta K=40 ile hızlı kalibre olur); bu sürede "Seçmeler 2/3" gösterilir. Bu, Apple incelemecisi ve yeni oyuncu için dürüst ve sinema diline uygun.
- **Sıralıya SAYILMAYAN maçlar:** bot yedeği ("Antrenman"), özel oda, `?ch=` arkadaş düellosu, Daily. Sadece iki gerçek insan, sunucu-otoriteli, hızlı eşleşme maçı puan değiştirir. Bot maçı **puan yazmaz** (dürüst etiket).
- **Kötüye kullanım önlemi (mevcut altyapıyı kullan):** `room_progress_awards` zaten `pair_key`, `valid_moves`, `duration_ms`, `awarded`, `reason` tutuyor `[A]`. Aynı mantığı puana uygula: en az N geçerli hamle (öneri 4) olmadan puan değişmez; aynı çift günde en fazla 3 sıralı maç; maçtan kaçış (45 sn kopma = yenilgi, mevcut kural) puan kaybettirir; şüpheli çift (hep aynı sonuç) `reason` ile işaretlenir.
- **İlk hamle adaleti:** kimin başladığı sunucuda belirlenir; **ölçüm gerekir**: ilk oynayanın galibiyet oranı 0,5'ten sapıyorsa puan hesabına küçük düzeltme (kapı).
- **Denetim izi:** yeni tablo `rating_events (match_id PK, player_id, before, after, k, reason, created_at)`; idempotent (aynı `match_id` iki kez yazılmaz), itiraz ve hata ayıklama için.

### 9.3 Rütbe (görünen) `[H]` eşikler ve isimler öneri, Efe onaylar
Mevcut kod `calculateRank(wins)` ile 4 yerel başlık veriyor (`Bilet Kontrolörü`, `Bağımsız Sinemacı`, `Festival Jürisi`, `Usta Yönetmen`; `src/types/profile.ts:90`) ve `Lv.n` olarak kullanıyor (`MatchFoundModal`, `MatchmakingQueueModal`). Bu, galibiyet sayısına dayanıyor ve cihaza özel; çapraz oyunda yanlış. Yerine:

| Kademe | TR (öneri) | EN (öneri) | `mmr` aralığı `[H]` |
|---|---|---|---|
| 1 | Bilet Kontrolörü | Ticket Taker | < 1100 |
| 2 | Klaket Asistanı | Clapper Assistant | 1100-1199 |
| 3 | Bağımsız Sinemacı | Indie Filmmaker | 1200-1299 |
| 4 | Festival Jürisi | Festival Juror | 1300-1399 |
| 5 | Usta Yönetmen | Master Director | 1400-1499 |
| 6 | Efsane (öneri: **Kanon**, bkz. §11.6) | Legend (Icon) | ≥ 1500 |

- Her kademe 3 bölüm (III-II-I), üst kademe tek. Başlangıç 1200 → herkes **Kademe 3'te** başlar (düşük gözükmez, ilerleme hissi var).
- **Kademe tabanı yalnız GÖRÜNEN rütbede:** ulaşılan kademenin altına rozet düşmez (Clash'in arena tabanı gibi), ama **gizli `mmr` düşmeye devam eder ve eşleşme onu kullanır**. Aksi halde şansla yükselen oyuncu sürekli ustalarla eşleşip bırakır.
- Görünen sayı: **yalnız kademe + bölüm + ilerleme çubuğu**, ham `mmr` sayısı gösterilmez (düşüşte moral bozmasın, sayıyı kovalayan oyunculara yer vermesin). Ham sayı ileride istenirse açılır.
- **Sezon ("Festival sezonu"):** 8 hafta `[H]`. Sezon sonu yumuşak sıfırlama: `yeni = 1200 + 0,75 × (eski − 1200)`. Sezon ödülü yalnız kozmetik (bilet kartı çerçevesi, unvan).

### 9.4 Seviye ve XP ("Sinefil Seviyesi") `[H]`
- **Kaynaklar:** her tamamlanan maç (mod fark etmez) taban XP; galibiyet bonusu küçük; günün ilk maçı; Daily kademeye göre (mevcut `PERFECT/LEAD/WIN/HALF` `dailyTier.ts`); seri günleri; **ilk kez doğru bilinen film** (Film Defteri'ne yazılır).
- **Azalan getiri:** günlük ilk 10 sıralı/sıralısız maç tam XP, sonrası %25. Amaç: oyunu bozuk "grind"a çevirmemek, tükenmeyi önlemek.
- **Seviyeler:** 1-50. Eğri yavaşlayan (ilk 10 seviye ilk hafta içinde, sonrası artan). Sayılar tahmin; ölçüm sonrası ayarlanır.
- **Ödül yalnız kozmetik:** avatar mühürleri, tahta çerçevesi, bilet kartı teması, unvan. Hiçbiri tahtada avantaj vermez.
- **Geçiş (migrasyon):** mevcut galibiyetler XP'ye çevrilir (kimse geriye düşmez). Sunucuda `players.career_wins` ve `legacy_wins_claimed` zaten var `[A]`.
- **Çevrimdışı XP:** bot maçı XP verir ama günlük tavanlı ve eşzamanda sunucuya yazılır; **rekabetçi puan çevrimdışından asla gelmez**.
- **Dil:** TR'de "Seviye", cinema bağlamında anlamlı isimler. "Epic/Legendary/Mythic" slop kelimeleri yok.

### 9.5 Seri, görev, başarım, Film Defteri
- **Seri:** Günlük bitirme serisi var `[A]`. Ekle: **Seri Kalkanı** (kaçırılan 1 günü kurtarır); **"İkiye Bölüşelim"** (arkadaşını `?ch=` ile davet edince **iki tarafa** +1 kalkan; Callback'in "Admit Two" modeli). Seri hatırlatma yerel bildirim, izin ilk Daily/2. maçtan sonra.
- **Günün Görevleri (Subway modeli):** günde 3 küçük görev (örnek: "Bir Ters Kadraj oyna", "Günlük Kadrajı bitir", "Bir arkadaşa meydan oku"); haftalık 1 "Vizyon" görevi. XP + kozmetik. **Kaçırma cezası yok** (kaygı yaratan karanlık desen yok).
- **Film Defteri:** doğru bilinen filmler, on yıl/tür/yönetmen kapsamı, "izleme listem" (hata ekranından tek dokunuşla kaydet). Letterboxd benzeri ama telifsiz: poster yok (AGENTS #6).
- **Başarımlar:** ~30, sinema dilinde ("Üçlü Kesme", "Gece Seansı", "Foto-Finiş", "Altın Makara"). iOS'ta Game Center başarımlarına aynalanır (1.1.x).
- **Sosyal:** arkadaş listesi = oda kodu / `?ch=` ile tanışılanlar, **arkadaşlar arası sıralama** (düşük likidite ile bile çalışır). "Sinema Kulübü" (klan) 1.2 sonrası.

### 9.6 Dürüst liderlik tablosu kuralı (soğuk başlangıç)
Genel sıralama listesi, yalnız son 7 günde ≥ 50 sıralı oyuncu olunca açılır; altında "Salon Defteri" (kişisel rekorlar) ve arkadaş sıralaması gösterilir. Boş liste göstermek CinemaXOX'un "1 playing today" hatasıdır.

### 9.7 Veri modeli ve çapraz platform
- `players` ek: `mmr int DEFAULT 1200`, `mmr_matches int DEFAULT 0`, `peak_mmr int`, `xp bigint DEFAULT 0`, `season_id int`, `streak_freezes int DEFAULT 0`.
- Yeni: `rating_events` (§9.2), `player_season (player_id, season_id, start_mmr, end_mmr, tier, matches)`, `player_blocks`, `player_reports` (§10 güvenlik), `film_notebook (player_id, film_id, first_correct_at)`.
- Her şey **sunucuda tek kaynak** (Neon). Web ve iOS aynı `players.id`. Cihaz yerel önbellek tutar; bağlanınca eşitler. Safari'nin betikle yazılan depolamayı bir süre sonra silme davranışı (ITP) `[C]` doğrulanacak: misafir ilerlemesinin yerel depoda tek kopya kalması riskli, sunucu hesabı bu yüzden önemli.

### 9.8 Neyi kimden alıyoruz, nerede daha iyiyiz
| Kaynak | Aldığımız | Bizdeki karşılığı | Daha iyi çünkü |
|---|---|---|---|
| Chess.com | Tek puan havuzu, yerleştirme, kalibrasyon, 1 tık rövanş | Gizli `mmr`, Kast seçmeleri, rövanş (var) | Yalnız beceri; para yok |
| Clash Royale | Görünen kademe, kademe tabanı, sezon | Rütbe + taban + Festival sezonu | Ham sayı gizli, kaybetme korkusu az |
| Subway Surfers | Günlük/haftalık görev, koleksiyon | Günün Görevleri, Film Defteri | Ceza ve zorunlu satın alma yok |
| Callback | Karşılıklı seri kalkanı, In-App Events, widget | "İkiye Bölüşelim", etkinlikler | Canlı 1v1 de var |
| CinemaXOX | Bot yedeği, Report/Block, 18:00 hatırlatma | Etiketli bot, rapor/engel, hatırlatma | 24 parçalı kuyruk yok; reklam ve P2W yok |
| CineNerdle | Sabit saatli pencere | Salon Gecesi (haftada 2) | Native iOS + web aynı havuz |

### 9.9 Sürümlere dağılım (kapsamı patlatma)
- **1.1.0 (zorunlu çekirdek):** gizli `mmr` + yerleştirme + rütbe rozeti, XP/Sinefil Seviyesi (kozmetik kapılar küçük), seri kalkanı + "İkiye Bölüşelim", rapor/engel, `rating_events` denetimi.
- **1.1.x:** Günün Görevleri, Film Defteri, Game Center başarımları, arkadaş sıralaması.
- **1.2:** Festival sezonları (ödül), Sinema Kulübü, genel liste (eşik §9.6), turnuva penceresi.
- **Sert kural:** bu sistem çevrimiçi kalitenin (gecikme, lobi, tahta güveni) önüne geçmez. Rütbe, kötü bir canlı düelloyu kurtarmaz.

### 9.10 Ölçüm (rütbe sisteminin sağlığı)
Yerleştirmeyi bitirme oranı; `mmr` dağılımı (çan eğrisi mi, yığılma mı); tahmin kalibrasyonu; ortalama kuyruk süresi ve bot yedeğine düşme oranı; aynı rakiple tekrar eşleşme oranı; terk (abandon) oranı; XP tavanına çarpan oyuncu oranı; ilk 7 gün geri dönüş (D1/D7) `[H]` hedef yok, önce taban ölç.

---

## 10. Ana kontrol listesi (uygulamaya geçmeden önce "tam mı?" sorusu)

İşaret: `[ ]` yapılacak, `[x]` var/doğrulandı. Her kutu bir kapıya (G1-G6 veya paket A-I) bağlı. **Plan bitti sayılması için aşağıdakilerin cevabı yazılı olmalı; boş kalan kutu "yok" demektir.**

### 10.1 Ürün ve modlar
- [ ] Ana CTA `Hızlı Düello` (online varsayılan), ikincil: `Salonlar`, `Günün Kadrajı`, `Antrenman (çevrimdışı)`; ana ekran ≤ 8 yazı öğesi (H)
- [ ] Her mod için online + çevrimdışı davranış tablosu (hangisi hangi havuzda, hangisi sıralı)
- [ ] Ters Kadraj tahta oynanabilirlik kapısı: `P_greedy` 50×500 koş, eşik ve sonuç yaz (E)
- [ ] Altın Makara / foto-finiş online davranışı kural #1 ile uyumlu
- [ ] İlk maç deneyimi: "Starter Frame" ve saat ilk dokunuşta başlar (H) `[H]`
- [ ] Rövanş, oda ayarları (mod, şerit, süre, format, açık/gizli), hazır kontrolü
- [ ] Daily sonrası çıkmaz sokak yok: düello / meydan okuma / hatırlat

### 10.2 Online altyapı
- [ ] Taşıma: HTTP uyarlamalı yoklama + 304 (teslim hattı) ve Durable Objects spike (A)
- [ ] Gecikme ölçümü: p50/p95 rakip hamlesi, 4G profili, iki cihaz
- [ ] Kopma/yeniden bağlanma: 45 sn kuralı, arka plan→ön plan, uçak modu
- [ ] Günlük 30 maç sınırı kaldırılır; bütçe kapağı + hız sınırı (G)
- [ ] Bellek-içi hız sınırı Redis'e taşınır (çok örnekli güvenli)
- [ ] Maç sonu Neon yazımı tek işlem + yeniden deneme/outbox
- [ ] Sunucu otoritesi: süre, hak, hücre doğrulama; istemciye güven yok
- [ ] Belge tekliği: eski Supabase/Worker planı "geçersiz" (G1)
- [ ] Çalışma kılavuzu: alarm eşikleri, kota dolunca düşüş, geri alma (rollback) planı
- [ ] Yük testi (k6) + soak: bozuk tahta 0, yarış durumu 0

### 10.3 Kimlik ve çapraz oyun
- [ ] Bearer oturum belirteci (Keychain) + CORS izin listesi (online uç noktası) (B)
- [ ] API tabanı sabiti (iOS'ta göreli yol çalışmaz)
- [ ] Davet bağlantısı kalıcı alan adı (`capacitor://localhost` asla paylaşılmaz)
- [ ] Universal Links: `apple-app-site-association`; `vercel.json` bot-yönlendirme kuralı bu yolu etkilemesin
- [ ] Sign in with Apple: nonce, `authorizationCode`, sunucuda token iptali; entitlements dosyası
- [ ] Google girişi iOS'ta açıksa Apple girişi eşit görünürlükte (4.8)
- [ ] Hesap silme: sunucu + Keychain + yerel durum sıfırlanır
- [ ] Misafir→hesap bağlama, cihaz değişimi, çift hesap yok
- [ ] Bulut→yerel tam eşitleme (ad, etiket, galibiyet, seri, geçmiş)

### 10.4 İlerleme sistemi (§9)
- [ ] `mmr`, yerleştirme, kademe tabanı, kalibrasyon ölçümü
- [ ] `rating_events` + idempotency + kötüye kullanım önlemleri
- [ ] Sıralıya sayılmayan maç türleri açık (bot, oda, `?ch=`, Daily)
- [ ] XP kaynakları, tavan, seviye eğrisi; migrasyon (kimse geriye düşmez)
- [ ] Rütbe isimleri TR/EN onayı (Efe)
- [ ] Seri kalkanı + "İkiye Bölüşelim"
- [ ] Genel liste eşiği (§9.6); boş liste gösterilmez

### 10.5 Güvenlik, politika, hukuk
- [ ] Rapor et / engelle (oyun içi + maç sonu + lobi), engellenenle eşleşmeme (F, Apple 1.2)
- [ ] Kullanıcı adı, oda adı, favori yönetmen süzgeci; EULA/kurallar onayı
- [ ] `PrivacyInfo.xcprivacy` ve ASC App Privacy gerçeğe göre (online sonrası "Veri toplanmıyor" doğru değil)
- [ ] `/privacy`, `/support`, uygulama içi ayar metinleri güncel
- [ ] Alt işleyiciler listesi (Vercel, Neon, Upstash, ± Cloudflare)
- [ ] Yaş derecelendirmesi ve ASC inceleme notları (test hesabı, iki cihazlı oda, bot yedeği talimatı)
- [ ] Katalog lisansı: yeni film eklerken kaynak/provenance (AGENTS #6)
- [ ] Mağaza görselleri gerçek ekran (Apple 2.3.3): sahte düğme/ipucu yok

### 10.6 Katalog ve motor
- [ ] Bilinen eksikler (ör. Ex Machina) ve "arşivde yok" mesajı suçlamasın; yoksa "katalogda yok" sayacı
- [ ] Başrol sırası (billing) hatası: kadro sırası düzeltmesi, doğrulama listesi
- [ ] Çapa dengesi: Çaylak havuzu tek oyuncu/yönetmene yığılmasın (sim ile ölç)
- [ ] Yinelenen film adları yıl/ID ile ayrılır
- [ ] Bot kalibrasyonu: kolay/orta/zor gerçekten farklı; sim testleri güncel kurala eşit

### 10.7 Oyun hissi, ses, UI
- [ ] Ölü animasyonlar çözülür; tek hareket sözlüğü; `prefers-reduced-motion` ve "yanıp sönmeyi azalt" (≤3/sn)
- [ ] Doğru hamle = kısa "kesme" (≤0,12 sn durdurma), yanlış = kriter bazlı teşhis, cevap sızdırmadan
- [ ] Tek otorite ses/haptic (çift hata sesi yok); oyun içi ses tuşu; web ilk tıklamada ses
- [ ] Saat çubuğu ekran sayacıyla senkron
- [ ] X/O hücreleri renge ek olarak şekille ayrılır (WCAG 1.4.1); odak halkası görünür (2.4.7)
- [ ] Slop temizliği: sahte telemetri, çift etiket, şablon kokulu kullanıcı ve bot isimleri (`unslop-ui`)
- [ ] Tek terim: `Salonlar`/`Rooms`; EN/TR sızıntı yok ("1:1 Kare" vb.)
- [ ] Avatar seti kararı (§8.2-4)

### 10.8 Cihaz ve platform matrisi (her mod için)
- [ ] iPhone SE/mini (320-375), standart (390), Pro Max (430-440); iPad dikey/yatay (bugün iPad görseli yok, evrensel mi karar)
- [ ] Safari iOS, uygulama içi tarayıcılar (Instagram/TikTok bağlantıları), Chrome/Android, masaüstü Chrome/Safari/Firefox/Edge, 1440 ve ultra geniş
- [ ] Klavye ile tam oyun, ekran okuyucu (VoiceOver), büyük yazı, düşük güç modu
- [ ] Kötü ağ (3G, %10 kayıp), arka plan/öne gelme, çoklu sekme (`useTabPresence`), uçak modu
- [ ] Yerel depolama silinirse (Safari/ITP `[C]`) hesaptan geri yükleme
- [ ] UI işinde yalnız CSS'e güvenme: 320-440 ve masaüstü ekran görüntüsü kanıtı

### 10.9 ASO ve mağaza
- [ ] Başlık/alt başlık/anahtar kelime kararı (§8.2-2) + `tr` yerelleştirme (`CFBundleLocalizations`, `knownRegions`)
- [ ] 7-8 gerçek simülatör görseli, EN+TR, koyu+altın klişesinden çıkış, iPad seti
- [ ] İlk 2 Apple In-App Event; Özel Ürün Sayfaları ile başlık testi
- [ ] Puan istemi yalnız galibiyet/seri anında; çevrimiçi sonrası yorum akışı
- [ ] OG kartı ve `<title>`/`description` tek dil, temiz EN
- [ ] Android: web/PWA ile başla, Play kapalı test hattı (12 test kullanıcısı × 14 gün) paralel

### 10.10 Ölçüm ve test
- [ ] Olay tablosu (yerleştirme, kuyruk süresi, bot düşüşü, rövanş, paylaşım, D1/D7)
- [ ] Gizlilik uyumlu ölçüm (kişisiz sayaç; Apple App Analytics onaylı)
- [ ] TestFlight ≥ 10 kişi, ≥ 20 çapraz maç, ≥ 7/10 ikinci maç `[H]`
- [ ] `npm run gate`, `npx tsc --noEmit`, `npm test` yeşil; iOS: `npm run ios:sim`
- [ ] Her kapı için "geçti/kaldı" kaydı `STATUS.md`'ye

### 10.11 Karar bekleyenler (Efe)
Bkz. §6 (maddeler 1-7) ve yeni maddeler 8-12.

---

## 11. Sıfır bütçe mimarisi ve Türkiye (6 Aralık 2026 araştırması)

Efe'nin kısıtı: **bütçe yok, her şey ücretsiz katmanda, yönetmesi en kolay sistem, büyük güncelleme.** Aşağıdaki öneri bu kısıta göre §4/§5.4'ü sadeleştirir.

### 11.1 Bulgular (kaynak etiketli)
| Bulgu | Etiket | Kaynak |
|---|---|---|
| Cloudflare Workers **ücretsiz plan**: Durable Objects 100.000 istek/gün, 13.000 GB-sn/gün, yalnız SQLite tabanı, 5 GB depolama. **Limit aşılırsa işlem hata verir, fatura gelmez**; sayaç 00:00 UTC'de sıfırlanır | `[B]` | developers.cloudflare.com/durable-objects/platform/pricing |
| WebSocket: bağlantı kurmak 1 istek; **giden mesaj ve ping ücretsiz**; gelen mesajlar 20:1 oranla faturalanır; hibernation'da boştaki nesne süre ücreti ödemez | `[B]` | aynı sayfa |
| Her `setAlarm()` 1 satır yazımı sayılır; ücretsizde 100.000 satır yazımı/gün | `[B]` | aynı sayfa |
| Supabase ücretsiz: 200 eşzamanlı bağlantı, 2M mesaj/ay, **1 hafta hareketsizlikte proje duruyor** (Apple incelemesi sırasında backend uyursa ret riski) | `[B]` | supabase.com/pricing, ikincil bloglar |
| Vercel Hobby: **yalnız kişisel, ticari olmayan kullanım**; 1M fonksiyon çağrısı | `[B]` | vercel.com/docs/plans/hobby, fair-use |
| Reddit r/CloudFlare: tek geliştirici, çok oyunculu tarayıcı oyunu, ~400 aktif oyuncu, **tamamı ücretsiz katmanda** (Workers, D1, KV, R2, Durable Objects) | `[C]` tek kullanıcı beyanı | r/CloudFlare, 268 oy |
| Reddit r/webdev: Workers + Durable Objects ile gerçek zamanlı masa oyunu örneği | `[C]` | r/webdev |
| r/gamedev "hangi backend" başlıkları: Nakama, Supabase, Firebase, PlayFab, LootLocker anılıyor; **içerikleri okuyamadım** (araç Reddit sayfasını açmıyor, yalnız başlık ve özet) | `[D]` | arama sonucu |
| Türkiye mobil işletim sistemi: **Android %76,8 / iOS %23,2** (başka bir kaynakta Kasım 2026: %78,4 / %21,6) | `[B]` | StatCounter |
| r/sinema 48,6 bin üye; "5 soruluk sinema bilgi yarışması" paylaşımı 13 yorum aldı; r/IMDbFilmGeneral'da "zorlu film trivia oyunu arıyorum" başlığı var | `[A]` | Reddit araması (başlık, skor) |

### 11.2 Karar: bütün çevrimiçi katman $0, kart gerektirmeden
| Parça | Seçim | Maliyet | Neden |
|---|---|---|---|
| Çevrimiçi maç ve lobi | **Cloudflare Workers Ücretsiz + Durable Objects (SQLite) + WebSocket** | $0, kart yok | Limit aşımı **faturalanmaz, hata verir**: "sürpriz fatura" riski sıfır. Upstash PAYG ve kart bağlama gerekmez |
| Kimlik, hesap, rütbe, XP | Neon Postgres ücretsiz (zaten var) | $0 | Mevcut `players`, `room_progress_awards` şeması korunur |
| Site ve statik dosya | Vercel Hobby (mevcut) | $0 | **Ticari olmayan sürece** uygun. Para kazanmaya geçersek Pro ($20) ya da Cloudflare Pages'e taşıma gerekir `[D]` (Pages'in ticari kullanım şartını doğrulamadım) |
| Eski Upstash Redis | Maç durumu için kaldırılır; yalnız küçük hız sınırı için kalır ya da Workers içine alınır | $0 (ücretsiz 500K/ay) | Maç başına ~380-700 komut `[C]`: ücretsizde ayda yalnız ~700-1.300 maç; DO'da günde ~1.700-2.200 maç `[C]` (~50 kat) |
| Giriş | Misafir + Sign in with Apple (ücretsiz). Google yalnız web'de; iOS'ta açılırsa Apple zorunlu. **E-posta OTP'yi 1.1.0'dan çıkar**: ücretsiz e-posta kotası ve kötüye kullanım yükü | $0 | Daha az parça, 4.8 kolay |
| Universal Links | `crosscutgame.vercel.app` üzerinde `apple-app-site-association` (kendi kontrolündeki alt alan adı yeter) | $0 | Özel alan adı şart değil, sonra eklenir |
| Ölçüm | Apple App Analytics + Vercel/Cloudflare Web Analytics (var) | $0 | Kişisiz sayaç |
| Android | Web/PWA önce; Play konsolu bir kez ücretli (tutarı doğrula `[D]`), kapalı test şartı mevcut belgelerde | ~tek seferlik | Türkiye'de Android çoğunluk (aşağıda) |

**Kapasite tahmini `[C]` (ölçülmedi, spike'ta ölçülecek):** bir maç ≈ 2 bağlantı isteği + ~30 gelen mesaj (÷20 ≈ 1,5 istek) + her sıra için 1 alarm (~18) → ~22 istek ve ~46 satır yazımı. Ücretsiz günlük sınırlar: istek ~4.500 maç, satır yazımı ~2.200 maç, süre (128 MB, maç başına 20-60 sn aktif) ~1.700-5.200 maç. **Bağlayıcı sınır ≈ günde 1.700-2.200 maç.** N=0 olan bir üründe bu sınıra yaklaşmak "güzel sorun"dur; yaklaşınca $5/ay Workers Paid yeter. **Önemli:** CF'de HTTP yoklama kullanma (her yoklama 1 istek: 3 dk'lık maç ≈ 360 istek, günde ~280 maç). WebSocket yoklamadan 15 kat ucuz.

**Sınır dolunca (hata verir):** istemci "Salonlar yoğun, antrenman düellosu oyna" der, bot yedeğine düşer; çevrimdışı oyun bundan etkilenmez (AGENTS #3).

### 11.3 Göç yolu: yeniden yazmadan (en ucuz mühendislik)
- Sunucu mantığı zaten ince bir soyutlamanın arkasında: `Store` arayüzü 8 yöntem (`get, mget, set, setNx, del, delIfEq, rpush, lpop, incr`) `[A]` `src/web/online/server/store.ts`. `handler.ts` 1.120 satır, `api-src/online.ts` 45 satır `[A]`.
- Adımlar: (1) `Store`'u Durable Object tabanlı bir uygulamayla yaz (anahtar öneki ile parçala: maç/oda/kuyruk ayrı nesneler, tek nesne darboğazı olmasın; nesne başı yumuşak sınır 1.000 istek/sn `[B]`). (2) `handler.ts`'i bir Worker `fetch` giriş noktasından çağır (45 satırlık Vercel bağdaştırıcısının eşi). (3) İstemci `API_BASE` sabiti Worker adresine gider. (4) Aynı kod HTTP olarak çalışır (hızlı yol, risk düşük). (5) Ardından WebSocket hızlı hattı, maç başına DO. Bu sıra her adımda test edilebilir ve geri alınabilir.
- `memoryStore` zaten var `[A]`: birim ve e2e testleri DO olmadan koşar.
- **Spike kapısı (hafta 2) aynı:** p95 gecikme, yeniden bağlanma, gerçek kota tüketimi. Geçmezse HTTP + mevcut Upstash ücretsiz ile bütçesiz 1.1.0 yine çıkar, günlük 30 maç sınırı korunur (kabul edilen kayıp).

### 11.4 Türkiye (katalog küresel kalır: `STATUS.md:102`)
- **Pazar gerçeği:** Android ≈ %77. iOS uygulaması Türkiye'deki telefonların yaklaşık dörtte birine ulaşır `[B]`. Bu yüzden **web (Android Chrome) birinci sınıf platform** ve **PWA kurulumu** (ana ekrana ekle) bu sürümün parçası olmalı; Play Store ayrı ve ucuz bir ikinci adım.
- **Yerelleştirme (izinli kapsam):** TR arayüz, TR mağaza metni, TR başlık/anahtar kelime (`verify_store_bundle.py` bugün TR anahtar kelimesini 101 bayt buluyor, sınır 100 `[A]`, ve `CFBundleLocalizations`/`knownRegions` `tr` eksik, 4 FAIL doğrulandı). Katalog filmleri küresel; Türk sineması katmanı yok.
- **Kanallar (ücretsiz, organik):** r/sinema (48,6 bin üye), r/IMDbFilmGeneral, r/WebGames ("daily movie" oyunları orada paylaşılıyor), r/TheBigPicture, Letterboxd listeleri. Reddit'te "yaptığım oyun" paylaşımları tek haneli ile ~20 oy arası alıyor `[A]`: büyük patlama beklenmez, **tek iyi paylaşım + dürüst "ücretsiz, reklamsız" cümlesi + oynanabilir bağlantı** yeter. Reddit kurallarına (kendi kendini tanıtma) uyulur; spam yok.
- **KVKK:** kimlik ve oyuncu adı topladığımızda aydınlatma metni gerekir `[D]`; kesin yükümlülük (VERBİS, açık rıza) doğrulanmadı. Hukuk kaynağından teyit edilecek, tahminle yazmıyorum.
- **Ödeme:** bu sürümde yok (reklam, jeton, IAP yok), Türkiye'ye özgü ödeme sorunu çıkmaz.

### 11.5 "Büyük güncelleme" kapsamı: korunur, dilimlenir
Efe büyük güncelleme istiyor. Kapsamı küçültmüyorum; **sırayı** belirliyorum ve her dilim kendi kapısını geçmeden bir sonrakine geçilmiyor:
1. **Dilim 0 (web hızlı hat, hemen):** §8.3 + ek P0'lar (aşağıda 11.6).
2. **Dilim 1 (temel):** `Store`→DO göçü, Bearer + CORS, API tabanı, sınırsız maç, `rating_events`.
3. **Dilim 2 (hız):** WebSocket hızlı hattı + HTTP yedek.
4. **Dilim 3 (oyuncu sistemi):** gizli `mmr`, rütbe, XP (küçük), seri kalkanı, rapor/engel, Apple uyumu.
5. **Dilim 4 (yüz):** katalog, slop temizliği, his, mağaza varlıkları, ASO.
Hepsi 1.1.0 olarak tek mağaza gönderiminde çıkar; içerideki bayraklar eksik dilimin kullanıcıya sızmasını önler.

### 11.6 Diğer planın düzeltmeleri: kabul edilenler ve edilmeyenler
Kabul (diskte doğruladım `[A]` ya da mantıklı):
- `verify_store_bundle.py` yolu `.agents/skills/cine-aso-and-store-release/scripts/`: çalıştırdım, **4 FAIL** (Info.plist yerelleştirme, `knownRegions`, eski "burns your try" metni, TR anahtar kelime 101 bayt). Önceki "doğrulanamadı" notum düzeldi.
- `onlinePostMatchSlot` yalnız `NEXT_PUBLIC_APP_TARGET === "web"` iken çiziliyor (`PostGameAnalysisModal.tsx:282`); iOS'ta rövanş/seri ekranı boş kalır.
- Maç sonu yoklama 2,5 sn sabit (`OnlineGame.tsx:473`), tavan yok; aktif maç yalnız `sessionStorage`'da (`onlineRecord.ts:39-41`), uygulama kapanınca iOS'ta dönüş kopar.
- **Yerleştirme 3 insan maçı** olsun (likidite düşükken 5-10 maç şartı oyuncuyu "Seçmeler 2/5"te tutar). Tamam.
- **Kademe tabanı yalnız görünen rütbe olsun, `mmr` eşleşme için serbest düşsün.** Doğru: aksi halde şişmiş oyuncu ustalarla eşleşip bırakır. §9.3'ü bu yönde değiştirdim.
- **6. kademe adı:** `Efsane` yerine **`Kanon`** (sinema terimi, katalog "kanon listeleri" ile uyumlu) öneriyorum; karar Efe'de.
- Avatar: **`docs/updates/v1.0.1/asset-pack/avatars-35mm/` zaten 12 dosya içeriyor** `[A]`. Sıfırdan çizmeden önce bu klasörü incele, 3 örneği oradan seç.
Kısmen: XP/Seviye'yi tamamen 1.1.1'e atmıyorum. XP bir sütun ve basit bir kural; kozmetik ödül ağacı ve çevrimdışı XP senkronu (karmaşık kısım) 1.1.x'e kayar.
Eklenenler (web hızlı hat için küçük P0): maç sonu yoklamaya 25 sn tavan; `activeMatch`'i `localStorage`'a taşı; `onlinePostMatchSlot` koşulunu iOS hedefini de kapsayacak şekilde genişlet (iOS online açılınca); Daily F5 kaybı; `ActorSearchModal` `Enter` ile yarım metin gönderme; EN'de "1:1 Kare". Bunların her biri **önce yeniden üretilip** sonra düzeltilir (kanıtsız düzeltme yok).

### 11.7 Güncel karar listesi (§6'nın yerine geçer, kısa)
Eski "Upstash PAYG + $10 + kart" ve "Cloudflare yeni ücretli alt işleyici" soruları **geçersiz**: ücretsiz katmanda, kartsız. Kalanlar: (a) Cloudflare ücretsiz hesap açılsın mı (kart gerekmez); (b) rütbe isimleri, 6. kademe `Kanon` mu; (c) mağaza başlığı `Crosscut: Movie Grid Duel`; (d) avatar: mevcut 12 mühürden 3 örnek; (e) web hızlı hat başlasın mı; (f) giriş: Misafir + Apple, e-posta OTP sonra; (g) **Efe doğrulaması:** Türkiye için Play Store ve PWA'yı 1.1.0'a dahil edelim mi?

---

## 12. Özel alan adı kararı ve yasal / mağaza zorunlulukları (6 Aralık 2026)

### 12.1 Karar: özel alan adı alınsın (Efe'nin sezgisi doğru)
Gerekçeler, kanıt etiketiyle:
1. **Universal Links / Android App Links alan adına bağlanır.** iOS'ta `applinks:alan` girdisi uygulama paketine gömülür; alan adı sonradan değişirse yüklü sürümler eski bağlantıyı kaybeder (yeni sürüm gerekir) `[C]` bilinen davranış, bu turda Apple sayfasını yeniden okumadım. İlk yayından önce kalıcı alan adı seçmek en ucuz yol.
2. **Mağaza kayıtları kalıcı URL ister.** Google Play'de hesap oluşturan her uygulama, hesap ve veri silme talebi için **çalışan bir web bağlantısı** vermek zorunda; bağlantı uygulamanın ya da geliştiricinin mağazadaki adını anmalı ve silme yolu sayfada belirgin olmalı `[B]` Google Play Yardım. Apple için gizlilik politikası ve destek URL'si de aynı şekilde kalıcı olmalı `[C]`.
3. **Barındırıcıdan bağımsızlık.** Vercel Hobby yalnız ticari olmayan kullanım içindir `[B]`; ileride Cloudflare Pages ya da Pro'ya geçmek gerekirse alan adı sabit kalır, mağaza kayıtları ve bağlantılar bozulmaz.
4. **Kişisel e-posta sızıntısı.** Gizlilik sayfası bugün iletişim olarak kişisel Gmail adresini gösteriyor (`src/app/privacy/page.tsx:236`) `[A]`. Alan adı adresi (`destek@`, `gizlilik@`) hem profesyonel hem koruyucu.
5. **OAuth ve Sign in with Apple web** yönlendirme adresleri sabit alan adı ister `[C]`.

### 12.2 Hangi alan adı
- **Öneri: `crosscutgame.com`.** Canlı site zaten `crosscutgame.vercel.app`, paket kimliği `com.crosscutgame.app` `[A]`: marka sürekliliği, kullanıcıya tanıdık.
- Boşta mı: 1.1.1.1 DNS sorgusunda `crosscutgame.com`, `crosscutgame.app/.film`, `crosscut.film`, `crosscut.game`, `crosscut.fun` **NXDOMAIN** döndü `[A]` (delegasyon yok = büyük olasılıkla boş, ama **kayıtlı ama NS'siz** olabilir `[C]`). Kesin cevap kayıt şirketinin arama kutusunda; RDAP sorgum hız sınırına takıldı. `crosscut.com` ve `crosscut.app` **dolu** (NS kaydı var) `[A]`, `playcrosscut.com` dolu.
- **Fiyat:** Cloudflare Registrar, kâr payı eklemeden: `.com` 11,17 $/yıl (kayıt = yenileme; 1 Kasım 2026'da Verisign artışıyla 10,46 $'dan çıktı) `[B]`. Porkbun 11,81 $ `[B]`. `.film`/`.game` fiyatını doğrulamadım `[D]`; `.com` tek güvenli ve en ucuz yol.
- **Neden Cloudflare Registrar:** DNS, e-posta yönlendirme ve ileride Workers aynı panelde; DNS ücretsiz. Kayıt kişisel adına, 2 adımlı doğrulama açık, otomatik yenileme açık, kurtarma e-postası ayrı.

### 12.3 Alt alan adı yapısı
| Ad | İş | Not |
|---|---|---|
| `crosscutgame.com` | Site, `/privacy`, `/terms`, `/support`, `/delete-account`, `.well-known/*` | Universal Links burada (`applinks:crosscutgame.com`) |
| `www.` | apex'e yönlendirme | |
| `api.crosscutgame.com` | Cloudflare Worker: çevrimiçi API + WebSocket | Aynı site (same-site) olduğu için web çerezi çalışır; iOS Bearer kullanır; CORS izin listesi yalnız apex ve `capacitor://localhost` |
| `destek@`, `gizlilik@` | Cloudflare E-posta Yönlendirme → Gmail | Ücretsiz özellik `[C]` (doğrulanacak) |
Davet bağlantıları `https://crosscutgame.com/room/KOD`; `capacitor://localhost` hiçbir yerde paylaşılmaz.

### 12.4 Alan adı gelince yapılacak teknik işler (onay sonrası, bugün kod değişmedi)
- Sabit tek kaynak: site ve API kökü (`src/config/brand.ts`, `identityClient.ts` içinde `crosscutgame.vercel.app` sabit kodlanmış `[A]`; testler de ona bakıyor).
- `public/.well-known/apple-app-site-association` (uzantısız, `application/json`, yönlendirme yok) ve `assetlinks.json`. **Efe'den gereken girdiler:** Apple Team ID (Developer → Membership); Android imza SHA-256 (Play App Signing sonrası). Paket kimliği `com.crosscutgame.app` `[A]`.
- `vercel.json`: yapay zekâ botu yönlendirme kuralı yalnız `/api`, `robots.txt`, `ai.txt`, `.well-known/tdmrep.json` hariç tutuyor `[A]` (115. satır); kural listelenmiş bot kullanıcı-aracılarına işler, Apple'ın doğrulayıcısı listede görünmüyor ama **`.well-known` tümünü hariç tut** (ucuz sigorta).
- iOS: `App.entitlements` `applinks:crosscutgame.com` (+ Sign in with Apple); şu an `ios/App/App` altında entitlements dosyası yok `[A]`.
- CSP `connect-src` içine `https://api.crosscutgame.com` ve `wss://api.crosscutgame.com`; CORS izin listesi; OG ve `metadataBase`; OAuth yönlendirme adresleri.
- DNS `Vercel` için Cloudflare'de "yalnız DNS" (proxy kapalı) kaydı önerilir `[C]` (Vercel proxy'yi önermiyor; teyit et).

### 12.5 Yasal ve mağaza matrisi
**Uyarı:** hukuki tavsiye değildir. Türkiye ve AB kuralları için bir avukat teyidi şart; ücretsiz seçenek: KVKK Kurumu'nun yayımladığı rehberler ve kurumun başvuru kanalı. Aşağıda `[B ikincil]` = hukuk bürosu blogu, birincil mevzuat değil.

| Konu | Gereklilik | Bugün | Yapılacak |
|---|---|---|---|
| **Apple 5.1.1(v)** hesap silme | Hesap oluşturan uygulama uygulama içinden silme sunmalı; Sign in with Apple varsa token iptali | Silme sunucuda var; Apple token iptali yok `[A]` | İptal ucu + yerel durum temizliği |
| **Apple 1.2** kullanıcı içeriği | Kullanıcı adı ve oda adı UGC: rapor, engel, kurallar, iletişim | Süzgeç var; rapor/engel bulunamadı `[A]` (UI'da başka adla olabilir `[D]`) | Rapor/engelle + `/terms` + `/community-rules` + yanıt süresi sözü |
| **Apple App Privacy etiketi** | Gerçeği yansıtmalı | Manifest `NSPrivacyCollectedDataTypes` boş `[A]`; online ile yanlış olur | Online öncesi güncelle (kimlik, kullanım verisi, tanımlayıcı) |
| **Apple gizlilik + destek URL** | Zorunlu alanlar `[C]` | `/privacy`, `/support` var `[A]` | Yeni alan adına taşı; iOS bölümü online sonrası güncellenir |
| **Apple EU "trader" beyanı** | AB'de dağıtımda ticari/ticari değil beyanı ve iletişim bilgisi gösterimi `[C]` | Bilinmiyor `[D]` | Hesap sahibi beyan eder |
| **Google Play** | Gizlilik politikası URL; Data safety formu; **hesap silme web bağlantısı** `[B]` | Android sürümü yok | `/delete-account` sayfası, Data safety taslağı |
| **Google Play kişisel hesap** | Üretime çıkmadan kapalı testte en az 12 test kullanıcısı, 14 gün kesintisiz `[B ikincil]` | - | Takvime koy (14 gün). Web/PWA bu beklemeyi aşar |
| **KVKK m.10 aydınlatma** | Veri toplayan herkes bilgilendirmeli | Gizlilik sayfası kısmen kapsıyor `[A]` | Kimlik, amaç, aktarım, haklar, başvuru yolu açıkça |
| **KVKK m.9 yurt dışı aktarım** | 1 Haziran 2024 sonrası yeni rejim: yeterlilik kararı, **standart sözleşme** (imzadan 5 iş günü içinde Kurum'a bildirim), BŞK; aksi halde yalnız arızi istisna. Standart sözleşme bildirimi yapmayana 90.308-1.806.177 TL `[B ikincil]` | Vercel, Neon, Cloudflare ABD'de çalışıyor `[A]` | **Avukat teyidi:** hangi rota (standart sözleşme) bizim için gerekli; sağlayıcı DPA'ları |
| **KVKK cezaları (2026)** | Aydınlatma ihlali 85.437-1.709.200 TL; veri güvenliği ihlali 256.357-17.092.242 TL `[B ikincil]` | - | Minimum veri ilkesi (kozmetik/avantaj yok, konum yok, ad yok zaten) |
| **VERBİS** | 50 çalışan ve 100 milyon TL bilanço eşiği altı genelde muaf; muafiyet aydınlatma/güvenlik/imha yükümlülüklerini kaldırmaz `[B ikincil]` | Tek kişi | Avukat teyidi (şahıs olarak "veri sorumlusu" sayılma ihtimali `[D]`) |
| **GDPR / UK** | AB/UK kullanıcısı varsa: bilgilendirme, işleyici sözleşmeleri, silme hakkı | Silme var | DPA'ları kaydet; yalnız zorunlu oturum çerezi (`cc_sid`) onay penceresi gerektirmez `[C]` |
| **Çocuklar** | 4+ derece ama hesap ve kullanıcı adı var; alt yaş sınırı | Bilinmiyor `[D]` | Şartlarda yaş alt sınırı (öneri 13+, CinemaXOX da 13+), avukat teyidi |
| **Marka** | "Crosscut" adı çakışması: aramada "Crosscut Cam" 1. sırada `[A]`, `crosscut.com/.app` başkasında `[A]` | Tescil/çakışma taraması yok `[D]` | TÜRKPATENT ve USPTO/EUIPO ücretsiz marka aramaları; mağaza adı reddi riski |
| **İçerik hakkı** | Film/oyuncu adları olgusal veri, poster yok, kaynak izi | Kural #6 `[A]` | Yeni filmlerde kaynak kaydı |
| **Vergi / şirket** | Gelir yoksa yok; reklam/IAP gelince Apple/Google vergi formları, Türkiye'de vergi mükellefiyeti | Gelir yok | Gelir kararı gelince danış `[D]` |

### 12.6 Yazılacak sayfalar (alan adında, TR+EN, taslağı ben yazarım, avukat gözden geçirir)
`/privacy` (online sonrası yeniden), `/terms` (kullanım şartları, yaş sınırı, kurallar), `/community-rules` (kullanıcı adı, oda adı, davranış, rapor yolu), `/support` (var), `/delete-account` (adım adım, uygulama adını anan, Play şartına uygun), `/.well-known/*`. Her sayfa mağaza kayıt alanlarına girecek kalıcı adres.

### 12.7 Efe'nin yapacağı kısa sıra
1. Cloudflare hesabı (ücretsiz, kartsız) aç; Registrar'da `crosscutgame.com` ara, boşsa al (~11,17 $/yıl), 2FA ve otomatik yenilemeyi aç. Boş değilse bana yaz, alternatif çıkarırım.
2. Aynı panelde E-posta Yönlendirme: `destek@` ve `gizlilik@` → Gmail.
3. Bana bildir ve iki girdi ver: **Apple Team ID**; hesap türü (bireysel mi şirket mi, EU trader beyanı için).
4. Vercel'de alan adını bağlamayı ben adım adım yazarım (ya da sen Vercel panelinde `crosscutgame.com` ekle); DNS kayıtlarını panel gösterir.
5. Ben bundan sonra: sayfa taslakları, `.well-known` dosyaları, sabit tek kaynak, `vercel.json` istisnası, entitlements ve CORS planını hazırlarım (uygulama kodu için onayını alırım).

### 12.8 Karar listesine ekleme (§11.7)
(h) `crosscutgame.com` onayı ve alım (Efe); (i) hesap türü (bireysel/şirket) ve EU trader beyanı; (j) avukat teyidi için kaynak: KVKK Kurumu rehberleri ücretsiz başlangıç, ücretli danışman bütçeniz yoksa en azından metinleri bu belgeyle uyumlu yazıp ilk 100 kullanıcıdan önce bir kez gözden geçirtmek.

### 12.9 E-posta ve "hepsini nasıl bağlarız": en ucuz ve en kolay seçenek (6 Aralık 2026)

**Gerçek ihtiyaç:** mağazaların ve yasal sayfaların istediği `destek@` ve `gizlilik@` adresine **gelen** postayı almak, mümkünse o adresten **cevap** yazmak. Apple, Google Play ya da KVKK tek kişilik bir posta kutusu, Drive veya Meet istemiyor `[C]`. Tam bir iş paketi bu ihtiyaç için fazla.

| Seçenek | Yıllık maliyet | Alma | Gönderme (adresinden cevap) | Kolaylık | Risk |
|---|---|---|---|---|---|
| **A. Cloudflare E-posta Yönlendirme → Gmail** (önerilen) | **$0** (alan adı hariç) | Evet, Gmail'ine düşer | Gmail "Farklı adres olarak gönder" ile SMTP ayarı; Gmail'in kendi SMTP'siyle gönderince teslim edilebilirlik zayıflayabilir `[C]` | Çok kolay: tek panel, DNS zaten orada | Yalnız yönlendirme, gerçek posta kutusu yok; sınırları ve gönderme güvenilirliğini bu turda doğrulamadım `[D]` |
| **B. Zoho Mail Ücretsiz** | **$0** | Evet, gerçek kutu | Evet, kendi SMTP'si | Orta: ayrı hesap, MX/SPF/DKIM kaydı | Resmî sayfaya göre ücretsiz plan: 5 kullanıcı, 1 alan adı, **yalnız web erişimi**, 5 GB/kullanıcı `[B]`; plan geçmişte kaldırıldı söylentisi var (Reddit, 2024) ve politika değişebilir |
| **C. Google Workspace Business Starter** | **$84/yıl** (aylık $7, yıllık taahhütle; esnek planda $8,40/ay) `[B]` | Evet | Evet, tam Gmail | En kolay ama tek kullanıcı için pahalı | Ek özellikler (Drive, Meet) bu işte gereksiz. Fiyat sayfasında "ilk dönem" indirimi ($3,50) görünüyor, **koşulunu doğrulamadım** `[D]` |
| D. Diğerleri (Fastmail, Proton ücretli, iCloud+ özel alan adı, Migadu) | ~$12-60/yıl `[C]` | Evet | Evet | Orta | Fiyatları bu turda doğrulamadım `[D]`; Proton'un ücretsiz planı özel alan adı vermez `[C]` |

**Kural:** bir alan adının **tek bir posta sağlayıcısı** olur (MX kayıtları yalnız birini gösterir). Cloudflare E-posta Yönlendirme ile Google Workspace aynı alan adında birlikte çalışmaz; ikisinden birini seçersin. Cloudflare'de DNS tutup Workspace kullanmak mümkün (MX kayıtlarını Google'a çevirirsin), ama o durumda yönlendirme kapanır.

**Önerim: A (Cloudflare Yönlendirme + Gmail ile cevap).** Toplam maliyet = yalnız alan adı ≈ **$11,17/yıl**. Gerçek kutuya ya da daha güvenilir göndermeye ihtiyaç doğarsa (yoğun destek yazışması, ortak ya da yeni kişi) **B (Zoho Ücretsiz)**'a geçmek 15 dakikalık MX değişikliği; yılda $84'lık Workspace'e ancak ekip ya da takvim/doküman paylaşımı gerekirse geçilir. Alan adı aynı kaldığı için hiçbir mağaza kaydı bozulmaz.

**Her şeyin tek yerde bağlanması (Cloudflare panelinde DNS):**
| Kayıt | Hedef | Ne işe yarar |
|---|---|---|
| `@` (apex) ve `www` | Vercel (yalnız DNS, proxy kapalı `[C]`) | Site, `/privacy`, `.well-known` |
| `api` | Cloudflare Worker (özel alan adı olarak) | Çevrimiçi API + WebSocket |
| `MX` | Cloudflare E-posta Yönlendirme (otomatik eklenir) ya da Zoho/Google | Gelen posta |
| `TXT` SPF + `DMARC` (`p=none` ile başla) | Seçilen posta sağlayıcısı | Sahte gönderimi önler, cevaplar spam'e düşmez |
| `TXT` doğrulama | Google Search Console, Apple/Google OAuth gerekirse | Alan adı sahipliği |

**Bütçe özeti (ilk yıl):** alan adı $11,17 + e-posta $0 + Cloudflare Workers/DO $0 + Neon $0 + Vercel Hobby $0 = **≈ $11/yıl**. Apple Developer üyeliği zaten ödenmiş sayılıyor; Google Play tek seferlik kayıt ücreti Android'e geçilince `[D]` tutarı doğrulanacak.

### 12.10 Türk hosting firmaları ve Resend kontrolü (6 Aralık 2026)

**Resend ücretsiz plan `[A]` (resmi fiyat sayfası):** $0, günde 100 e-posta; ikincil kaynaklarda aylık ~3.000 `[C]`. Bu bir **posta kutusu değil, uygulamadan giden e-posta servisi** (tek kullanımlık kod, hesap silme onayı gibi). Gelen kutusu ya da `destek@` yerine geçmez. Ne zaman gerekir: e-posta ile giriş (OTP) eklenirse. 1.1.0'da giriş Misafir + Apple olduğu için **şimdi gerekmez**; alan adı zaten Cloudflare'de olacağından sonradan 10 dakikada bağlanır (SPF/DKIM kaydı eklenir).

**Güzel Hosting `[A]` (guzel.net.tr ana sayfası, 6 Aralık 2026):**
| Kalem | Fiyat | Not |
|---|---|---|
| `.com` / `.net` | 99,90 TL+KDV/yıl | Yalnız yeni müşteri kampanyası (kod `AAKAMPANYA`); **yenileme fiyatı sayfada yazmıyor** |
| Kurumsal e-posta XS | 11,53 TL/ay/hesap | 500 MB, web posta, "toplu alım ücreti" |
| Kurumsal e-posta S | 21,42 TL/ay/hesap | 3 GB |
| Hosting Ekonomi-1 | 323,90 TL/yıl | Sitemiz zaten Vercel'de, **gerek yok** |

**Kontrol edemediklerim `[D]`:** "ucuzhosting" ve "cart curt" adlı firmaları kaynaklarda bulamadım (yazım farklı olabilir); Natro, Turhost, İsimtescil, Hostinger yalnız ikincil kaynaktan (hosting.com.tr e-posta ~$0,39, Hostinger e-posta ~$2,99). Natro için yenilemede 1.200 TL istendiğine dair şikâyet var `[C]`.

**Sonuç:** Türk firmaları **ilk yıl kampanyasıyla** ucuz görünür, asıl maliyet yenilemede ortaya çıkar; ayrıca fiyatlar TL/USD ile oynar. Cloudflare Registrar `.com` fiyatı **maliyetine sabit** (~$11,17/yıl, yenileme aynı) ve DNS/Workers/e-posta yönlendirme aynı panelde olduğu için karar değişmez: **alan adı Cloudflare'den, e-posta A seçeneği, Resend ancak OTP gelince.** Türk firması yalnız "TL ile fatura/`.com.tr`" gibi bir zorunluluk çıkarsa gündeme gelir.

### 12.11 Son kontrol: "hepsini yapan ya da Cloudflare'den ucuz/kolay yer var mı?" (6 Aralık 2026)

| Seçenek | `.com` yıllık | Not | Kanıt |
|---|---|---|---|
| **Cloudflare Registrar** | **$11,17** (yenileme aynı) | Maliyetine satış, DNS + Workers + e-posta yönlendirme aynı panel; 5 yıl $55,85 | `[B]` costgoat, Aralık 2026 |
| Spaceship | ~$9,98 yenileme (ilk yıl ~$5) | ~$1/yıl ucuz; DNS'i Cloudflare'e yönlendirerek kullanılır, iki hesap olur; fiyat Kasım 2026 .com zammından önceki kaynaktan olabilir | `[C]` |
| Porkbun | $11,81 | Cloudflare'den biraz pahalı; ücretsiz e-posta yönlendirme var | `[B]` |
| Namecheap | ilk yıl ~$12, sonra ~$20 | Yenileme tuzağı | `[B]` |
| GoDaddy / Squarespace | ~$22 yenileme | Pahalı | `[B]` |
| Türk firmaları | kampanya 99,90 TL, yenileme belirsiz | Bkz. §12.10 | `[A]/[C]` |

Verisign `.com` toptan fiyatını 1 Kasım 2026'da ~$0,71 artırdı; her yerde fiyat buna göre kayar `[B]`.

**Yeni bulgu `[A]` (Cloudflare resmi sayfa, 24 Kasım 2026):** Cloudflare Email Sending artık Workers Free planında açık, ama **yalnız hesabındaki doğrulanmış adreslere** ücretsiz gönderir; herhangi bir kullanıcıya göndermek için Workers Paid ($5/ay) gerekir (3.000 e-posta dahil). Yani: kendimize uyarı/rapor maili **bedava**, kullanıcıya OTP maili için ücretsiz yol **Resend (100/gün)**. 1.1.0'da e-posta ile giriş yok, bu yüzden ikisi de şimdi gerekmez.

**Karar (değişmedi, kanıtla pekişti):** tek hesap, tek panel, ~$11/yıl. Cloudflare'den daha basit **ve** daha ucuz bir "hepsi bir arada" yer bulunmadı; en yakın rakip Spaceship yalnız ~$1/yıl kazandırır ama ikinci bir hesap ve ikinci panel ekler.

## 13. Nihai plan: en ucuz, en basit, profesyonel yol (6 Aralık 2026, planlama burada biter)

Bu bölüm §11 ve §12'nin son hâlidir. Çelişki olursa bu bölüm kazanır. Planlama tamam; uygulama §13.6'daki onaylardan sonra başlar.

### 13.1 Son yığın (tek sağlayıcı, tek panel)
| Katman | Seçim | Maliyet | Kanıt |
|---|---|---|---|
| Alan adı + DNS | Cloudflare Registrar, `crosscutgame.com` | ~$11,17/yıl | `[B]` |
| Statik site (`/`, `/privacy`, `.well-known`) | Cloudflare Workers static assets (Vercel'den **aşamalı** taşıma, §13.3) | $0, statik istek ve çıkış ücreti yok | `[A]` resmi fiyat sayfası |
| Online API + canlı düello | Cloudflare Workers + Durable Objects (SQLite, WebSocket) | $0, limit aşılınca işlem durur, fatura çıkmaz | `[A]` |
| Kimlik veritabanı | Neon ücretsiz (mevcut) | $0 | `[A]` mevcut kurulum |
| Gelen e-posta | Cloudflare E-posta Yönlendirme → Gmail | $0 | `[A]` |
| Giden e-posta (şimdi yok) | Gerekirse Resend (100/gün) | $0 | `[A]` |
| Mağaza hesapları | Apple (ödenmiş sayılıyor), Google Play tek seferlik (~$25 `[D]`, Android'e geçince) | bir kez | `[D]` |

**İlk yıl toplam: ~$11. İkinci yıl: ~$11.** Aylık sunucu, hosting, VPS, ücretli e-posta, kart gerektiren abonelik yok.

### 13.2 "Doğru yoldayız" teyit testleri (para ve koda bağlanmadan önce, hepsi geçer/kalır)
| # | Test | Geçer ölçütü | Kalırsa ne olur |
|---|---|---|---|
| T1 | Alan adı satın alma ekranında `crosscutgame.com` boş mu, toplam tutar ≤ $12 mi | Evet | Yedek ad: `crosscut-game.com` ya da `playcrosscut.com`; ≤ $12 değilse Porkbun/Spaceship karşılaştır |
| T2 | Ücretsiz Workers + DO ile 1 deneme Worker: WebSocket, `Store` benzeri 8 çağrı | 2 hafta, hata oranı < %1 | Kalırsa mevcut Vercel+Upstash yolu (HTTP yoklama) devam, WebSocket hızlı hat ertelenir |
| T3 | 100 eşzamanlı sahte bağlantı, 10 dk yük | DO günlük ücretsiz limitinin < %5'i | Bağlantı sayısı/yoklama sıklığı düşür; yetmezse Workers Paid $5/ay (bilinen tavan) |
| T4 | Statik sitenin Workers static assets'te tam kopyası (önizleme adresinde): tüm sayfalar, yönlendirmeler, `.well-known` | `vercel.json` kurallarının hepsi karşılıklı çalışıyor | Vercel'de kal (Hobby, ticari olmayan sürece) |
| T5 | iOS Capacitor'dan `api.` alt alana Bearer ile giriş + CORS | Gerçek cihazda geçer | Önce bunu çöz; geçmeden iOS çevrimiçi açılmaz |
| T6 | Cloudflare ücretsiz planın ticari kullanım şartı okundu mu | Gelir (reklam/satın alma) öncesi yazılı teyit | Gelire kadar sorun yok (mevcut plan gelirsiz); gelirden önce şart çıkarsa Workers Paid $5/ay |
| T7 | Her ay 1'inde panel kontrolü: Workers/DO kullanım yüzdesi, Neon depolama, Resend sayısı | Hepsi < %60 | §13.4 alarm basamakları |

### 13.3 Vercel kararı
Hedef: tek sağlayıcı (Cloudflare). **Ama kesintisiz geçiş:** T4 geçmeden Vercel'e dokunulmaz; DNS en son çevrilir, eski dağıtım 30 gün açık kalır (geri dönüş = DNS'i geri almak). Vercel Hobby aşılırsa fatura değil **kesinti** (≈30 gün duraklatma) olur `[A]`; bu risk yüzünden ve gelir ihtimali yüzünden uzun vadede Vercel'den çıkış tercih edilir. Taşıma gelir planından bağımsız, küçük iştir (statik dosya + yönlendirme kuralları).

### 13.4 Alarm basamakları ("sonradan kazıklanma" önlemi)
| Eşik `[H]` | Ne yaparız | Aylık maliyet |
|---|---|---|
| Ücretsiz limitlerin %60'ı | Yoklama aralığını uzat, boşta bağlantıyı kapat, günlük maç sınırını koru | $0 |
| %80 | Rastgele eşleşmeyi saatlik pencereye sıkıştır, botla oynamayı öne çıkar | $0 |
| %100 (işlemler reddedilmeye başlar) | Kuyruk "yoğunluk" mesajı gösterir; fatura çıkmaz | $0 |
| Kalıcı olarak > %80 ve oyuncu artıyor | Workers Paid'e geç (bilinçli, tek kalem) | $5 + kullanım (tavanı önceden hesapla) |
| Gelir başlıyor (reklam/IAP) | Cloudflare/Vercel ticari şartlarını yeniden oku (T6), gerekirse ücretli plan | önceden bilinir |

Hiçbir basamakta otomatik ücretli plana geçiş yoktur; kartı yalnız Efe bilerek ekler.

### 13.5 Dürüst kalan riskler
1. Kapasite (1,7-2,2 bin maç/gün) **ölçülmedi** `[C]`; T2/T3 bunu ölçer.
2. Cloudflare ücretsiz planda ticari kullanım şartı **okunmadı** `[D]` (T6).
3. Alan adı müsaitliği DNS ipucundan, **kesin değil** `[C]` (T1).
4. KVKK/yasal metinler avukat gözünden geçmeli; taslağı ben yazarım, hukuki tavsiye değildir.
5. Apple incelemesi (5.1.1(v) hesap silme, 1.2 şikâyet/engelleme, gizlilik etiketi) açık iş.
6. Nüfus yok: likidite (N=0) riski; ilk haftalarda bot ve davetle oynama öne çıkar.

### 13.6 Sıra
**Efe (bu hafta):** (1) Cloudflare hesabı + `crosscutgame.com` satın alma (yalnız alan adı sepette) → T1. (2) Apple Team ID + hesap türü (bireysel/şirket). (3) §6 ve §11.7 açık kararlar: rütbe adları, mağaza başlığı, avatar seti, giriş yöntemleri, Android/PWA.
**Geliştirme (onaydan sonra):** 1. Web düzeltme hattı (§8.3), her hata önce yeniden üretilir. 2. T4 statik kopya. 3. T2/T3 deneme Worker. 4. `Store` → DO uyarlaması, Bearer + CORS (T5), API taban sabiti. 5. `.well-known`, `/terms`, `/community-rules`, `/delete-account`, güncel `/privacy`. 6. İlerleme sistemi (§9) ve 1.1.0 paketleri (§4). Her adım: `npm run gate`, `npx tsc --noEmit`, `npm test`.

**Durum: planlama tamam. Onay gelene kadar uygulama kodu değişmez.**

### 13.7 Karar güncellemesi: "Crosscut ile, alan adı almadan, tamamen ücretsiz deneme" (6 Aralık 2026)
Efe markayı **Crosscut** olarak tuttu ve alan adı satın almadan ücretsiz denemeyle ilerlemeyi seçti. Gerekçe: isim çakışması (`crosscutgames.com` = CrossCut Games, Inc., `crosscut.com` = Cascade PBS) henüz çözülmedi; satın almak 11 $ ile geri alınabilir, ama yanlış adresi iOS sürümüne gömmek geri alınamaz.

**Kural:** alan adı kararı verilene kadar **hiçbir App Store sürümüne** sağlayıcı adresi (`*.workers.dev`, `*.vercel.app`) gömülmez. Deneme yalnız web ve geliştirme ortamında yapılır.

**Alan adsız yapılabilenler:** deneme Worker'ı `workers.dev` alt alanında (T2, T3), statik site kopyası önizleme adresinde (T4), web ↔ web çevrimiçi deneme. **Alan adı gerektirenler:** iOS'a gömülen API adresi (T5'in kalıcı hâli), Universal Links (`.well-known` dosyası yönlendirmesiz HTTP 200 olmalı; mevcut `vercel.json` bot yönlendirmesi `.well-known`'ı dışarıda bırakmalı), `destek@` e-postası.

**Başka bir değerlendirmeden alınan, doğru bulunan fikirler `[C]`:** (1) API adresi sürümlü olsun (`/v1/`); (2) uygulama açılışta hafif bir `bootstrap` yapılandırması çeksin (api tabanı, paylaşım tabanı, asgari sürüm, bakım bayrağı), böylece sunucu taşınınca eski sürümler kırılmaz; (3) davet linkleri sabit `/r/<kod>` yolunda, uygulama yoksa doğrudan web odasına düşsün; (4) uygulama yolu host'a değil path'e baksın. Dikkat: `bootstrap` adresinin kendisi de kalıcı bir adres olmalı, yani alan adı kararı yine iOS sürümünden önce verilmeli. **Doğrulanmadı `[D]`:** Cloudflare ücretsiz planın ticari/reklam kullanımına açıkça izin verdiği (T6 hâlâ açık), Vercel Pro fiyatı, rakip stüdyonun indirme sayısı.

**Web hızlı hat (§8.3) diskte doğrulama:** (1) `src/utils/storeReview.ts` web hedefinde zaten çıkış yapıyor (`APP_TARGET === "web"`), yani puan istemi düzeltmesi **iOS sürümüne** aittir, web hattına değil; mevcut kural `dailyFrames >= 1` (9 kareden 1) hâlâ geçerli. (2) `animate-in` / `fade-in` / `slide-in-from-*` sınıfları 30 yerde kullanılıyor, `tailwind.config.ts` `plugins: []` ve `globals.css`'te karşılığı yok: **ölü sınıf doğrulandı**. (5) `IosLaunchModal` `src/web/components/` altında ve `HomeApp.tsx`'ten çağrılıyor. (3), (4), (6) henüz yeniden üretilmedi. Hiçbir kod değişmedi; arayüz düzeltmeleri `docs/design/DESIGN.md` okunup 320-440 px mobil ve masaüstü görsel doğrulamasıyla yapılacak.

### 13.8 Mağaza uyumu: denetim ve yapılanlar (6 Aralık 2026)
Yapıştırılan "alan adsız mağaza onayı" şartnamesi veri sayıldı; maddeler diskte doğrulandı. Sonuçlar:

**Yapıldı (testli, `npm test` 0 hata, `tsc` temiz):**
- **Şikâyet et ve engelle (Apple 1.2 / Google UGC):** `op=report` (sunucu), iki yönlü engelli çift eşleşmez, bekleyen bilet kuyruğa geri konur, günde 20 şikâyet sınırı, kayıtlar 30 gün saklanır; maç sonu ekranında "Rakibi şikâyet et ve engelle" (`ReportOpponent.tsx`). Önceki durum: şikâyet/engelle yoktu `[A]`.
- **`/v1/bootstrap` (statik JSON):** api/paylaşım/yasal adresleri ve asgari sürüm tek yerde; henüz hiçbir istemci okumuyor (sağlayıcı adresi uygulamaya gömülmeden önce yayında olsun diye).
- **`vercel.json`:** bot yönlendirmesi artık tüm `.well-known/` dosyalarını dışarıda bırakıyor (Universal Links dosyası yönlendirilmesin).
- **Arayüz:** ölü animasyon sınıfları çalışır hâle getirildi; `IosLaunchModal` yalnızca iOS Safari'de ve ilk maçtan sonra.

**Şartnamede doğru bulunan, bizde henüz yapılmayan:** `apple-app-site-association` ve `assetlinks.json` (Team ID ve Play App Signing SHA-256 gerekir, boş yer tutucu yayınlanmaz); `/terms` ve `/delete-account` sayfaları ve uygulama içi hesap silme (giriş yöntemi kararına ve avukat gözden geçirmesine bağlı); `PrivacyInfo.xcprivacy` ve mağaza "App Privacy" beyanı (çevrimiçi sürümde toplanan veriyle birebir yazılacak; 1.0.x'te "toplanmıyor" doğru olduğu için şimdi değiştirilmez); `crosscut://` URL şeması ve Android App Links (Android klasörü var, `AndroidManifest.xml` yalnız `INTERNET` içeriyor); `/v1/` ön ekli tüm API (mevcut API `?op=` biçiminde, büyük yeniden yazım, sunucu Cloudflare'e taşınırken yapılması daha ucuz).

**Şartnamede yanlış ya da bizim için geçersiz bulunan:** "Misafir oturum Apple ile girişi ve hesap silmeyi gereksiz kılar": bizde Google ve Apple girişi var, yani 5.1.1(v) geçerli. "`*.pages.dev` ticari kullanımda Vercel Hobby'den daha güvenli": doğrulanmadı `[D]` (T6). Reklam/izleme SDK'sı repoda yok `[A]` (taradım); gizlilik sayfası bunu söylüyor.

**Eksik harici değerler:** Apple Team ID, Play App Signing SHA-256, destek e-postası (şu an kişisel adres), Android paket adı onayı.

### 13.9 Mağaza beyanları ve hesap silme eşlemesi (6 Aralık 2026, taslak, 1.1.0 koduna göre doğrulanacak)
Kaynak: Apple App Privacy, 5.1.1(v), 1.2, 4.8; Google Play Data safety ve hesap silme politikası. Beyan, **yayına çıkan koda** birebir uymalı; aşağıdaki tablo şimdiki sunucu davranışından türetildi `[A]` (şema: `players`, `player_identities`, `email_auth_challenges`, `room_progress_awards`; IP yalnız hız sınırı için bellekte), ama avukat ve son kod taramasından sonra kesinleşir.

| Veri | Toplanır mı (1.1.0 çevrimiçi) | Kimliğe bağlı | Amaç | Apple türü | Google türü |
|---|---|---|---|---|---|
| Takma ad | Evet | Evet | Uygulama işlevi | User Content > Other | App activity / Other user-generated content |
| Misafir/hesap kimliği | Evet | Evet | Uygulama işlevi, kötüye kullanımı önleme | Identifiers > User ID | Personal info > User IDs |
| E-posta (isteğe bağlı) | Yalnız kullanıcı girerse | Evet | Hesap, giriş kodu | Contact Info > Email Address | Personal info > Email address |
| Maç sonuçları, ilerleme | Evet | Evet | Uygulama işlevi | Gameplay Content | App activity / In-app actions |
| Şikâyet/engel kayıtları | Evet (30 gün) | Evet | Güvenlik | User Content > Other | App activity |
| IP | Sunucuda bellekte, saklanmaz | Hayır | Hız sınırı | Beyan gerekmez (saklanmıyorsa, Apple "kullanılıp atılan" veri tanımı); doğrula | Gerekirse "geçici işleme" notu |
| Reklam/izleme/analitik SDK | Yok `[A]` | | | Tracking: Hayır | |

**1.0.x (çevrimdışı) beyanı değişmez:** "Veri toplanmıyor" doğru. Beyan ve `PrivacyInfo.xcprivacy` yalnızca çevrimiçi sürümle birlikte güncellenir. Şifreleme: yalnız standart HTTPS, ihracat beyanında "muaf" yolu `[D]` (ASC sorusunu Efe işaretler).

**Hesap silme eşlemesi:** Apple 5.1.1(v): hesap oluşturmaya izin veren uygulama, uygulama içinden silme sunmalı; misafir kimlik de buna dahil. Google Play: uygulama içi yol + web kaynağı. Karşılık: web `/delete-account` yayında (bu işte eklendi), uygulama içi yol `Sinefil Kartı > Hesap ve Veri Yönetimi > Hesabı kapat` (`SİL` yazdırma) (`op=delete` sunucuda var). Apple ile giriş açık olursa silmede token iptali gerekir, bu yüzden `appleAuthEnabled=false` kalır.

**iOS giriş kararı (4.8):** iOS'ta yalnız misafir + e-posta kodu; Google düğmesi iOS'ta gizlenir (Google gösterilirse eşdeğer bir gizlilik dostu seçenek, yani Apple ile giriş şart olur). Web'de Google kalabilir.

**Uygulama durumu (7 Aralık 2026):** `PrivacyInfo.ios-online.xcprivacy` yazıldı (OtherUserContent, UserID, EmailAddress, GameplayContent; hepsi Linked=true, Tracking=false, AppFunctionality); `ios-offline` manifesti değişmedi. iOS'ta hesap silme düğmesi simülatörde görüldü (`op=delete` 200, yerel oturum temizlendi). **ASC beyanı (öneri):** App Privacy: Other User Content, User ID, Email Address (isteğe bağlı), Gameplay Content, hepsi "linked to user", izleme yok, amaç App Functionality. Yaş derecesi: sohbet yok; kullanıcı üretimli takma ad/oda adı var (şikâyet+engel ile); kumar yok; web tarama yok.

**Kalan:** `assetlinks.json` (Android, Play SHA-256 bekleniyor), `PrivacyInfo.xcprivacy` (çevrimiçi sürümde), Android App Links/şema, iOS'ta misafir hesap silme düğmesinin doğrulanması, destek e-postası, `/terms` ve `/delete-account` metinlerinin avukat incelemesi.

## 14. Platform denetimi ve resmî kaynak kontrolü (6 Aralık 2026)
**Karar değişikliği (Efe, 6 Aralık):** uygulama Vercel'de kalır; §13'teki Cloudflare taşıması bu karar yerine **bekletilir**, silinmez. Gerekçe ve bedeli aşağıda (§14.3).

### 14.1 Diskte doğrulanan durum `[A]`
| Konu | Değer |
|---|---|
| iOS | bundle `com.crosscutgame.app`, `MARKETING_VERSION 1.0.1`, build 6, dağıtım hedefi iOS 15.0, yalnız iPhone, yalnız dikey, `ITSAppUsesNonExemptEncryption=false`, `PrivacyInfo.xcprivacy`: izleme yok, toplanan veri yok, tek gerekçeli API UserDefaults `CA92.1`. Entitlements dosyası **yok** (Universal Links için `Associated Domains` eklenecek). |
| Android | paket `com.crosscutgame.app`, `versionCode 6`, `versionName 1.0.1`, `minSdk 24`, `compileSdk/targetSdk 36`, tek izin `INTERNET`, `allowBackup=false`, `usesCleartextTraffic=false`. `src/main/assets` boş: **Android hiç derlenip yayınlanmadı**; Play kaydı yok. Manifestte intent filter/App Link yok. |
| iOS paketindeki adresler | gömülü `index.html`, `privacy`, `support` içinde `crosscutgame.vercel.app` geçiyor; App Store gizlilik adresi de bu. Yani sağlayıcı adresi zaten mağaza kaydında (Vercel'de kalma kararıyla tutarlı). |

### 14.2 Resmî kurallar ve bizdeki karşılığı
| Kural | Kaynak | Durum |
|---|---|---|
| Play: yeni uygulama ve güncelleme API 36 hedeflemeli (31 Ağustos 2026'dan beri) | [support.google.com/…/11926878](https://support.google.com/googleplay/android-developer/answer/11926878) | **Uyumlu** (targetSdk 36) |
| Play: kişisel hesap (13 Kasım 2023 sonrası) üretimden önce **kapalı testte en az 12 test kullanıcısı, kesintisiz 14 gün** | [support.google.com/…/14151465](https://support.google.com/googleplay/android-developer/answer/14151465) | **Android yayını en az 14 gün + 12 kişi ister.** Hesap şirketse geçerli değil. |
| Play: tüm paket adları 30 Eylül 2026'dan itibaren kayıtlı olmalı (Android developer verification) | [support.google.com/…/16984799](https://support.google.com/googleplay/android-developer/answer/16984799) | Play Console'da paket adı kaydı **doğrulanacak** |
| Play: hesap oluşturulabiliyorsa uygulama içi silme yolu **ve** web silme kaynağı; Data safety silme soruları | [support.google.com/…/13327111](https://support.google.com/googleplay/android-developer/answer/13327111) | Web `/delete-account` yayında, uygulama içi web'de var. Web kaynağı uygulama/geliştirici adını anmalı: sayfa "Crosscut" ve geliştirici adını gösteriyor |
| Apple: Xcode 26 ve iOS 26 SDK ile yükleme (28 Nisan 2026'dan beri); hedef iOS 13+ (9 Eylül 2026'dan beri) | [developer.apple.com/support/upcoming-requirements](https://developer.apple.com/support/upcoming-requirements/) | Yerelde Xcode 27.2 var; hedef iOS 15 uyumlu |
| Apple 1.2: filtre, şikâyet, engelleme, yayınlanmış iletişim | [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/#user-generated-content) | Şikâyet+engel yapıldı; iletişim `/support`; filtre (takma ad/oda adı) sunucuda doğrulanacak |
| Apple 5.1.1(i): uygulama içinde ve ASC'de gizlilik bağlantısı; saklama/silme açıklaması | aynı sayfa 5.1.1 | Var |
| Apple 5.1.1(v): hesap oluşturma varsa uygulama içi silme | [Apple silme rehberi](https://developer.apple.com/support/offering-account-deletion-in-your-app/) | Web'de var; **iOS 1.1.0'da düğme doğrulanacak** |
| Apple 4.8: üçüncü taraf giriş varsa gizlilik dostu eşdeğeri; **yalnız kendi hesap sisteminiz varsa gerekmez** | aynı sayfa 4.8 | Karar sağlam: iOS'ta misafir + e-posta kodu, Google gizli |
| Apple 4.2: web sitesinin kopyası olmamalı | aynı sayfa 4.2 | Paket yerel, çevrimdışı bot var; çevrimiçi eklenince inceleme notunda anlat |
| Apple 5.1.4 / 1.3: çocuklara yönelik değil; üçüncü taraf analitik/reklam yok | aynı sayfa | Çocuk kategorisi seçilmez; reklam gelirse güncellenir |

### 14.3 Vercel'de kalmanın bedeli `[B]`
- **Hobby planı yalnız kişisel, ticari olmayan kullanım içindir; reklam (AdSense dahil), ödeme alma, kâr amaçlı kullanım "ticari" sayılır** ([Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines), [Hobby planı](https://vercel.com/docs/plans/hobby)). Reklamsız ve gelirsiz ücretsiz oyun için şimdilik sorun yok; **ilk reklam/IAP/gelir kararıyla Pro plana (aylık ücretli) geçmek gerekir.** Bu tutar Efe'nin bütçe kuralına (sıfır bütçe) ters; reklam planı yazılı hâle gelmeden önce karar verilmeli.
- Hobby limit aşımı ~30 gün duraklatma getirir; **gizlilik ve destek adresi aynı sitede olduğundan duraklama mağaza kaydını bozar** (5.1.1(i), Play gizlilik bağlantısı). Vercel kotaları için alarm (§13.4) geçerli.
- `*.vercel.app` adresi bir marka alan adı değildir: Universal Links/App Links çalışır ama sonradan alan adına geçiş her iki mağazada yeni sürüm ve yeni gizlilik adresi gerektirir. Geri alınabilir, bedeli bir güncelleme.
- Online sunucu Vercel'de: `api/online.mjs`, Upstash Redis, Neon. WebSocket yok (HTTP yoklama). Vercel Functions ve Upstash ücretsiz kotaları 1.1.0 yükü için **ölçülmedi `[C]`**: T1-T7 ölçümleri Cloudflare yerine Vercel + Upstash için tekrarlanmalı.

### 14.4 Olası sorunlar (öncelik sırasıyla)
1. **Gelir/reklam ve Vercel Hobby** çakışması (§14.3).
2. **Android 14 gün/12 kişi kuralı:** Android Efe için kişisel hesapsa yayın tarihi en erken kapalı test başlangıcından 14 gün sonradır.
3. **App Privacy beyanı** çevrimiçi sürümde "Data Not Collected"ten çıkar; beyan ile `PrivacyInfo.xcprivacy` ve gizlilik sayfası aynı gün güncellenmeli (§13.9).
4. **UGC:** takma ad/oda adı filtresi sunucu tarafında doğrulanmadan 1.2 incelemesinde risk.
5. **Marka çakışması (CrossCut Games):** mağaza başlığı "Crosscut: Cinema Duel" canlı; reklam/gelir öncesi marka taraması (§12).
6. **KVKK/GDPR metinleri** avukat görmedi.
7. **Apple EU "trader" durumu** ve yaş derecelendirme sorularının güncel olduğu ASC'de bir kez bakılmalı (174 ülke yayında olduğundan büyük olasılıkla tamam, doğrulanmadı `[D]`).

### 14.5 Yapılacaklar sırası (Vercel ile)
1. (Kod) Takma ad/oda adı filtresini sunucuda doğrula, iOS'ta misafir hesap silmeyi doğrula.
2. (Kod) `bootstrap` istemcisi, `/v1/` yerine mevcut `?op=` API'sine ön ek eklemek yerine **bootstrap içinde api tabanı** ile sürümleme.
3. (Efe) Team ID, hesap türü (Android için 12 kişi kuralı), destek e-postası → AASA ve `assetlinks.json`.
4. (Kod) `PrivacyInfo.xcprivacy`, ASC App Privacy ve Play Data safety yalnız çevrimiçi sürümle birlikte.
5. (Kod+Efe) Android: ilk derleme (`cap sync android`), imzalama anahtarı, Play App Signing, kapalı test.
6. Vercel + Upstash yük ölçümü; çıkmadan önce `npm run gate`.

### 14.6 Android yol haritası (yalnız hazırlık, 7 Aralık 2026)
Efe: Android şimdilik yalnız hazırlık; derleme, JDK/SDK kurulumu ve yayın ertelendi, yalnız mağaza kurallarına uyum korunur. İş bölümü: iOS + `ios-online` hedefi ayrı oturumda (`src/`, `scripts/`, `ios/`); `android/` ve bu doküman burada.

**Yapıldı:** `android/app/build.gradle` sürüm imzası artık depo dışı `CROSSCUT_UPLOAD_*` özelliklerinden okunur (parola/anahtar yok); `.jks`, `.keystore`, `keystore.properties` yok sayılır. `targetSdk 36`, tek izin `INTERNET`, `allowBackup=false`, çıplak HTTP kapalı (§14.1).

**Bu Mac'te Android derlenemez:** Java ve Android SDK kurulu değil `[A]` (`java -version` ve `~/Library/Android/sdk` yok). Derleme için JDK 21 + Android komut satırı araçları indirilmeli (yaklaşık birkaç GB, ücretsiz); Efe'nin onayı gerekir. Kurulana kadar Android için "derlendi" denmez.

**Sıra:**
1. (Bağımlı) Oturumdaki çevrimiçi derleme hedefi bitince `cap sync android` ile aynı paket Android'e alınır; Android WebView kökeni `https://localhost` (`androidScheme: https`), sunucu CORS listesinde var.
2. JDK + SDK kurulumu, `./gradlew assembleDebug`, emülatörde misafir çevrimiçi maç, hesap silme.
3. Yükleme anahtarı üret (Efe'de kalır), Play App Signing aç, `./gradlew bundleRelease` ile `.aab`.
4. Play Console (Efe): geliştirici hesabı, uygulama kaydı, paket adı kaydı (30 Eylül 2026 kuralı), mağaza metni, görseller, gizlilik adresi `https://crosscutgame.vercel.app/privacy`, hesap silme adresi `https://crosscutgame.vercel.app/delete-account`, Data safety (§13.9 tablosu), IARC içerik derecelendirme anketi, hedef kitle (çocuklara yönelik değil), reklam: yok, uygulama erişimi: giriş gerekmez (misafir).
5. Kapalı test: kişisel hesapta 12 test kullanıcısı × kesintisiz 14 gün, sonra üretim erişimi başvurusu (§14.2).
6. `assetlinks.json` ve App Links intent filter: yalnız Play App Signing SHA-256 gelince; yer tutucu yayınlanmaz.
7. 16 KB sayfa boyutu uyumu: Capacitor 8 için resmî onay **doğrulanmadı `[D]`**; AAB yüklenirken Play Console uyarısına bakılır.

**Karar (Efe, 7 Aralık 2026):** destek, gizlilik ve hesap silme iletişim adresi `efezturkan@gmail.com`; tek kaynak `src/config/contact.ts`. ASC "Support URL"/iletişim alanları, Play (ileride) ve inceleme notları aynı adresi kullanır. Alan adı alınınca yalnızca o dosya değişir. Hâlâ eksik harici değer: Apple Team ID (AASA ve Associated Domains için).

## 15. 1.1.0 güncelleme kapsamı ve yayın planı (7 Aralık 2026, öneri; karar Efe'de)

### 15.1 İlke: uyum tam, görünürlük düşük
Her zorunluluk karşılanır ama ilk ekranda durmaz; kullanıcı ihtiyaç duyduğu anda bulur.
| Zorunluluk | Nerede durur |
|---|---|
| Kullanım koşulları + topluluk kuralları (Apple 1.2) | İlk çevrimiçi girişte **bir kez**, tek cümle + iki bağlantı + "Kabul et ve devam"; çevrimdışı oyunda hiç çıkmaz |
| Şikâyet et / engelle | Yalnız maç sonu ekranında küçük, altı çizili metin; menüde yok |
| Hesap silme (5.1.1(v)) | Sinefil Kartı > Hesap ve Veri Yönetimi > Hesabı kapat; nötr küçük metin, SİL yazdırma |
| Gizlilik, koşullar, destek | Ayarlar/alt bilgi bağlantıları ve mağaza kaydı; ayrı yasal sayfalar |
| Sunucu takma ad/oda adı filtresi | Görünmez (sunucuda) |

### 15.2 1.1.0 neleri içerir (iOS build 7 ve web)
1. Çevrimiçi eşleşme ve özel/açık odalar (misafir kimliği, isteğe bağlı e-posta kodu), web ile aynı sunucu: iOS ve web birlikte oynar.
2. Oda davet bağlantıları (Universal Links, `/room/<kod>`).
3. Uzaktan `bootstrap` (bakım bayrağı, asgari sürüm, API adresi) ve çevrimdışı bot oyununun hiçbir koşulda bu kapıdan geçmemesi.
4. Güvenlik/uyum: sunucu takma ad süzgeci, şikâyet+engel, uygulama içi hesap silme, güncel `PrivacyInfo.xcprivacy`, yasal sayfalar.
5. Çevrimdışı 1.0.x kullanıcılarının yerel verisi korunur.

### 15.3 1.1.0'a girmez (neden)
- **İlerleme/rütbe/Elo sistemi (§9):** 12 açık karar var ve sunucu maliyeti ölçülmedi; ilk çevrimiçi sürümde riski büyütür. Öneri: **1.2.0**.
- Google/Apple ile giriş, push, reklam, satın alma, Android yayını. Hepsi ayrı inceleme ve beyan değişikliği gerektirir.

### 15.4 Yayın sırası
1. `npm run gate` yeşil + web e2e + iOS simülatörde iki cihaz maçı ve hesap silme.
2. Web ve API'yi Vercel'e dağıt (CORS ve Bearer iOS için şart); `curl` ile `OPTIONS`/bootstrap/AASA (`application/json`, yönlendirmesiz 200) doğrula.
3. Apple Developer Portal: App ID'de Associated Domains aç, profili yenile.
4. `1.1.0 (7)` arşivle, TestFlight, gerçek cihazda davet bağlantısı, uçak modunda çevrimdışı açılış.
5. ASC: App Privacy (§13.9), Yaş Derecesi anketi, inceleme notları (`docs/release/APP_REVIEW_NOTES.md`), "Yenilikler" metni; gönder.
6. Geri alma: `bootstrap` bakım bayrağı çevrimiçi oyunu kapatır, asgari sürüm eski istemcileri uyarır; çevrimdışı oyun etkilenmez.

## 16. Büyük güncelleme: Crosscut "Sahne" sürümü, tüm özellikler tek pakette (7 Aralık 2026, plan; karar Efe'de)

**Efe'nin isteği:** iOS'ta çevrimiçi oyun, iOS'ta e-posta ile giriş, EXP, Elo, seviye, görev, gizli rank, görünen rank, eşleşme sistemi, puan ve oyun içi para ("Makara"). Hepsi iOS ve Android mağaza kurallarına uyumlu, web'de sorunsuz, mümkün olan en güvenli şekilde.

**Dürüst not:** "%100 güvenli" kanıtlanamaz. Hedef: tanımlı kontrollerin hepsi uygulanmış ve testle kanıtlanmış olmak (§16.6). Kalan risk §16.9'da açık yazılır.

### 16.1 Sürüm kararı (öneri)
- **1.1.0 (build 7) olduğu gibi çıkar:** çevrimiçi eşleşme, odalar, misafir kimliği, davet bağlantısı, hesap silme. Kod hazır, canlıda; geriye Apple Developer Portal ve App Store Connect adımları kalıyor (§15.4).
- **"Sahne" sürümü (1.2.0): bu bölümdeki her şey.** Sebep: Elo'nun doğru çalışması için gerçek oyuncu verisi gerekir; 1.1.0 çıkınca veri birikmeye başlar. İki sürümde de Apple incelemesi ayrı geçer; riskler karışmaz.
- Eğer tek pakette istenirse: 1.1.0 gönderimi şu an beklemede olduğu için gecikir ve kontrol listesi iki katına çıkar (öneri değil, Efe'nin kararı).
- Her özellik sunucuda **özellik bayrağı** (`bootstrap.features`) arkasında çıkar: kod mağazada, açma/kapama sunucudan. Hata çıkarsa çevrimdışı oyun etkilenmeden kapatılır.

### 16.2 Özellik tasarımı (özet, ayrıntı §9)
| Özellik | Karar | Kural |
|---|---|---|
| Gizli rank (`mmr`, Elo) | Tek havuz, başlangıç 1200, K 40/24/16 | Yalnız iki gerçek insan, sunucu-otoriteli hızlı eşleşme puan değiştirir. Bot, oda, `?ch=`, Daily puan yazmaz |
| Görünen rank | 6 kademe x 3 bölüm, kademe tabanı | Ham sayı gizli; yerleştirme "Kast seçmeleri" 3 maç |
| EXP + Seviye | Sinefil Seviyesi 1-50 | Eşleşmeye girmez; günlük tavan sonrası %25; ödül kozmetik |
| Görev | Günde 3, haftada 1 | Sunucu üretir, UTC gün; kaçırma cezası yok |
| Seri | Seri Kalkanı, "İkiye Bölüşelim" | Mevcut `dailyStreak` genişler |
| **Makara (oyun içi para)** | **Yalnız kazanılır, yalnız kozmetik harcanır** | Gerçek paraya satılmaz, rekabet avantajı yok (AGENTS #5) |
| Eşleşme | Gizli `mmr` bandı: ±100, bekledikçe genişler (5 sn'de +50), ~15 sn sonra etiketli bot ("Antrenman", puan yazmaz) | Aynı çift günde en çok 3 sıralı maç |

**Makara kaynakları:** maç tamamlama (küçük), galibiyet (küçük), günlük görev, seri günü, ilk kez bilinen film, seviye atlama. **Harcama:** avatar mührü, tahta çerçevesi, bilet kartı teması, unvan. Tüm tablolar sunucuda; istemci hiçbir zaman "bana şu kadar XP/Makara ver" diye sayı göndermez, yalnız "şu maç bitti" der; ödülü sunucu hesaplar.

### 16.3 İş paketleri (sıralı; her birinin "bitti" ölçütü)
| # | Paket | Bitti ölçütü |
|---|---|---|
| P0 | 1.1.0'ı çıkar (Portal, ASC, TestFlight) ve e-posta altyapısını netleştir (§16.5) | Mağazada yayında; e-posta kodu gerçek kutuya düşer |
| P1 | Sunucu temeli: şema göçü (`mmr`, `xp`, `level`, `wallet`, `quests`, `season`, `rating_events`, `reward_ledger`), tek idempotent ödül hattı, bayraklar | Göç geri alınabilir; aynı `match_id` iki kez ödül/puan yazmaz (test) |
| P2 | Elo + yerleştirme + rank + eşleşme bandı + kötüye kullanım kapıları | 10.000 oyunculu simülasyonda tahmin kalibrasyonu ve `mmr` dağılımı kabul sınırında |
| P3 | XP/seviye + Makara cüzdanı + görev + seri kalkanı | Tavanlar ve idempotentlik testleri; çifte talep edilemez |
| P4 | İstemci arayüzü: rank rozeti, "Seçmeler 2/3", seviye çubuğu, görev paneli, cüzdan, kozmetik dükkânı (Makara) | 320-440 px ve masaüstü ekran görüntüsü gözle doğrulandı; ana ekran kalabalıklaşmadı |
| P5 | E-posta ile giriş (iOS + web), misafir→hesap birleştirme | Kod kaba kuvvetle denenemez; hesap sızdırmaz; silme her şeyi siler |
| P6 | Uyum: gizlilik manifesti, ASC App Privacy, Play veri güvenliği hazırlığı, koşullar/topluluk kuralları, hesap silme yeni tabloları kapsar | §16.4 tablosunun her satırı "geçti" |
| P7 | Test ve denetim: birim, simülasyon, web e2e (chromium+webkit), iOS iki cihaz maçı, yük denemesi, güvenlik listesi | §16.6 listesi tam |
| P8 | Kademeli açılış: bayrak kapalı yayın, önce kendi hesaplar, sonra herkes | Geri alma denendi |

### 16.4 Mağaza uyumu (Apple, Google): ne gerekir `[B]` resmî kurallara göre, uygulamadan önce yeniden doğrulanır
| Konu | Karar |
|---|---|
| Oyun içi para | Gerçek parayla satılmadığı sürece uygulama içi satın alma (IAP) gerekmez. **Satın alma eklenirse** Apple 3.1.1 (IAP) ve Google faturalama zorunlu olur; bu sürümde YOK |
| Rastgele ödül | Rastgele kutu yok; ödüller sabit tablo. (Olsaydı olasılık açıklaması gerekirdi) |
| E-posta girişi | Kendi hesap sistemimiz; Apple 4.8 (Apple ile giriş zorunluluğu) yalnız üçüncü taraf sosyal giriş eklenirse doğar. Google/Facebook girişi eklenmez |
| Hesap silme | Uygulama içi, tüm yeni tabloları (`mmr`, `xp`, cüzdan, görev, ödül defteri) siler/anonimleştirir; web silme sayfası aynı |
| Veri beyanı | Yeni veri: oyun içeriği ve kullanıcı kimliği (var), e-posta (var). Reklam/izleme yok. ASC App Privacy ve `PrivacyInfo.xcprivacy` yeniden kontrol; Play "Veri güvenliği" formu aynı beyanla |
| Kullanıcı içeriği | Takma ad süzgeci, şikâyet+engel var (Apple 1.2). Sohbet yok |
| Bildirim | Yalnız yerel bildirim (seri hatırlatma); izin ilk günlük sonrası; sunucu push YOK |
| Yaş derecesi | Değişmez beklenir (şiddet/kumar yok); anket yeniden doldurulur ve sonuç yazılır |
| Android | Bu sürümde yalnız hazırlık: API ve veri modeli platformdan bağımsız, Play kurallarına (hedef API 36, veri güvenliği, hesap silme) uyumlu. Yayın yok |
| Barındırma | Vercel Hobby ticari olmayan kullanım içindir; Makara satılmadığı ve reklam olmadığı sürece sorun yok. Gelir modeli eklenirse Pro veya Cloudflare'e geçiş (§13) |

### 16.5 E-posta ile giriş: bilinmesi gereken engel
Canlıda e-posta kodu şu an **kapalı** (`EMAIL_FROM` yok). E-posta sağlayıcısının ücretsiz katmanı genelde **doğrulanmış alan adı olmadan yalnızca hesap sahibinin kendi adresine** gönderir `[B]` (Resend ve Cloudflare için §12.9-12.11 notları). Yani gerçek kullanıcılara kod göndermek için bir alan adı gerekir (öneri `crosscutgame.com`, yıllık ~11 dolar, §12). §13.7 "alan adı almadan ücretsiz deneme" kararıyla çelişir; **Efe'nin kararı gerekli** (§16.8 Soru 2).
Güvenlik: kod 6 hane, 10 dk geçerli, tek kullanımlık, özetle saklanır; e-posta başına ve IP başına deneme sınırı; kod yanlışsa aynı mesaj (hesap var/yok sızmaz); oturum çerezi/Bearer yenilenir; misafir ilerlemesi hesaba birleşirken sayaçlar çifte sayılmaz.

### 16.6 "Güvenli" ne demek: kontrol listesi (hepsi testle kanıtlanır)
1. Sunucu-otoriteli: puan, XP, Makara, görev tamamlama yalnız sunucu hesaplar; istemci sayı gönderemez (sahte istek testi).
2. İdempotentlik: aynı olay iki kez gelirse tek kez işlenir (eşzamanlı istek testi).
3. Kötüye kullanım: aynı çift günlük 3 sıralı maç; 4'ten az geçerli hamle puan yazmaz; terk = yenilgi; Makara/XP günlük tavan; kendi hesaplarıyla maç (aynı IP/cihaz çifti) işaretlenir.
4. Hız sınırı: giriş, kod gönderme, eşleşme, görev talebi, dükkân; dağıtık (Redis) ve test edilmiş.
5. Gizlilik: PII günlüğe yazılmaz; hesap silme tüm tabloları kapsar (silme testi her yeni tablo için).
6. Taşıma/origin: yalnız izinli kaynaklar (var: `capacitor://localhost`); yabancı kaynak 403 (canlıda doğrulandı).
7. Gizli sayı sızmaz: yanıtlarda ham `mmr` yok (sızıntı testi).
8. Geri alma: bayrakla kapatma + göç geri alma denenir.
9. Bağımlılık ve sır taraması her sürümde (`gate` genişler).
10. Hukuk: koşullar/topluluk kuralları yeni sistemi (rank, yasaklama, Makara değeri yoktur) açıklar; avukat gözden geçirir.

### 16.7 Ölçüm (yayın sonrası, §9.10 ile aynı)
Yerleştirmeyi bitirme, `mmr` dağılımı, kuyruk süresi ve bot yedeğine düşme oranı, aynı rakiple tekrar eşleşme, terk oranı, XP tavanına çarpanlar, D1/D7. Hedef sayı yok; önce taban ölçülür.

### 16.8 Efe'nin kararları
1. **Sürüm bölünmesi:** 1.1.0 şimdi (çevrimiçi + misafir), "Sahne" 1.2.0 (hepsi); mı, yoksa her şey tek sürümde mi?
2. **E-posta girişi için alan adı:** `crosscutgame.com` alınsın mı (~11 dolar/yıl)? Almazsan e-posta girişi gerçek kullanıcıya çalışmaz.
3. **Makara kapsamı:** yalnız kazanılır ve kozmetik harcanır (öneri); gerçek para satışı bu sürümde yok. Onay?
4. §9'daki açık sayısal kararlar (rütbe isimleri, K değerleri, sezon süresi) önerilen değerlerle başlar; ölçüm sonrası ayarlanır.

### 16.9 Kalan riskler (dürüst)
- Düşük oyuncu sayısında Elo anlamsız kalır; çözüm: etiketli bot yedeği ve arkadaş sıralaması (§9.6).
- Misafir hesaplar çok kolay açılır; kötüye kullanım tamamen sıfırlanamaz, yalnız maliyeti artırılır (tavan, çift sınırı).
- Vercel Hobby + Upstash ücretsiz kotaları yük altında yetmeyebilir; yük denemesi P7'de.
- Hiçbir mağaza kuralı "garanti" değildir; inceleme sonucu belirsizdir (`[D]`).

## 17. Sahne uygulama durumu ve mağaza notları (8 Aralık 2026)

**Yapıldı (kodda, testli):** gizli puan + görünür rütbe, XP/seviye, günlük/haftalık görev, Makara cüzdanı, kozmetik mağaza (`src/core/progression`); sunucu kalıcılığı (`player_progress`, `progression_events`, `rating_events`); maç sonu hattı (idempotent, çift başı günlük sınır, yalnız hızlı eşleşmede iki gerçek insan dereceli); eşleşme bandı (±100, bekledikçe +50/5 sn); uçlar `progress`, `quest-claim`, `shop-buy`, `shop-equip`; profil sayfasında Sahne paneli (320/390 px görüldü); hesap silme yeni tabloların hepsini kapsar; gizlilik, silme ve koşullar sayfaları güncellendi.

**Doğrulama:** `progression.test.ts` 59, `progression-server.test.ts` 43 kontrol; ham puan (`mmr`) hiçbir yanıtta yok (testle sabit).

**Mağaza uyumu (özet):**
- Apple: Makara satılmaz, IAP yok, kutu/şans mekaniği yok; e-posta kodu kendi hesap sistemimiz (4.8 tetiklenmez); uygulama içi hesap silme var (5.1.1(v)).
- App Store Connect > Uygulama Gizliliği: "Kullanıcı İçeriği/Kullanım Verisi" ve "Tanımlayıcılar" beyanlarını yeniden gözden geçir (oyun içi ilerleme, rastgele oyuncu kimliği, e-posta); izleme yok.
- Google Play (hazırlık): Data safety formu aynı alanlarla; Makara gerçek parayla satılmadığı için ödeme politikası tetiklenmez.
- İnceleme notuna ekle: "Rütbe/seviye/Makara tamamen oyun içi, nakit değeri yok, satılmaz."

**Efe'nin yapacakları (benim yapamadıklarım):** alan adı satın alma ve `EMAIL_FROM` (e-posta girişini canlıya açar; açılana kadar üretimde e-posta girişi kapalı), Apple Developer Portal Associated Domains, ASC Uygulama Gizliliği/Yaş Derecelendirmesi, hukukçu incelemesi, gerçek cihazda deneme.

**Henüz doğrulanmadı:** gerçek Neon üzerinde `schema.sql` uygulaması ve PG yolu (testler bellek deposunda; PG kodu aynı `ProgTx` mantığını kullanır), yük altında davranış, iki cihazlı iOS eşleşme.

### 17.1 E-posta girişi alan adı olmadan (8 Aralık 2026)
Kod buna hazır: `email.ts` Brevo'yu tek doğrulanmış gönderen adresle kullanır, alan adı gerekmez; gizlilik sayfası Resend/Brevo'yu zaten alt işleyen olarak sayar. Açmak için (Efe, hesap açma ve anahtar senin elinde):
1. Brevo'da ücretsiz hesap aç, Senders bölümünde `efezturkan@gmail.com` adresini doğrula.
2. Brevo'dan API anahtarı al.
3. Vercel (Production) ortam değişkenleri: `BREVO_API_KEY=<anahtar>` ve `EMAIL_FROM=Crosscut <efezturkan@gmail.com>`; sonra yeniden yayınla (`bash scripts/deploy-web.sh`).
4. Kontrol: `/api/identity?op=me` yanıtında `emailOtpEnabled: true`; kendi adresine kod gönder, gelen kutusu ve spam'e bak.

Doğrulanmadı: Gmail adresinden gönderimde teslim edilebilirlik (DMARC nedeniyle spam'e düşebilir). Spam sorunu çıkarsa tek çözüm kendi alan adı; ücretsiz sürüm günlük ~300 e-posta ile sınırlı.
