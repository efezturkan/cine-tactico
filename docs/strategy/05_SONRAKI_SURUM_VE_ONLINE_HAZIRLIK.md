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
| **E** | **Modlar (hepsi çevrimiçi)** | Klasik Düello (var), Sinefil Konsept (var), **Ters Kadraj hızlı eşleşmeye** (bugün yalnız odada), Günlük Kadraj eşzamansız arkadaş karşılaştırma (`?ch=`). Her tahta için sunucu doğrulaması: her hücrenin en az bir geçerli cevabı olması (kilitlenme yok), süre ve hak sunucuda. Altın Makara yerine foto-finiş online'da kalır; kural #1'e uyar | Her mod için iki cihazlı e2e; bozuk tahta üretimi 0 (soak testi) |
| **F** | **Güvenlik ve içerik** | Takma ad + oda adı süzgeci (var); **rapor et / engelle** (yok, eklenir); bot ve istek sağanağı koruması; Apple 1.2 için iletişim ve kaldırma süreci metni | Rapor akışı testli; ASC inceleme notu hazır |
| **G** | **Maliyet** | Upstash ücretsiz plandan **kullandığın kadar öde + aylık bütçe kapağı** (örn. $10, kapaktan sonra hız sınırı, e-posta uyarısı); günlük maç sınırı kalkar, yerine IP/kişi hız sınırı kalır; gerçek komut/maç ölçümü (G3) | 1 hafta canlı ölçüm; bütçe kapağında "yoğun" dürüst mesaj + bot |
| **H** | **Güven ve kimlik (§4.0 işleri)** | Katalog eksikleri ve suçlayıcı mesaj, slop temizliği (ana ekran ≤8 yazı öğesi), "kesme" olay tablosu, mağaza sayfası (kategori cümlesi, rozetsiz kareler, TR) | §4.0 ölçütleri |
| **I** | **Ölçüm ve test** | İzlemesiz: Apple App Analytics (onaylı), sunucu tarafı yalnız toplam sayaçlar (kişi yok); 20-30 kişilik TestFlight + web davet turu; k6 yük testi (var); iOS × web çapraz test matrisi | Test eşikleri §4.4 |

### 4.0 Sürüm öncesi sabit işler (online'dan bağımsız, aynı sürümde)
Katalog güveni (Ex Machina ve eksikler, suçlayıcı mesaj yok), slop temizliği, "kesme" oyun hissi, mağaza sayfası. Ayrıntı ve nedenleri önceki plan paragrafındaki gibi: rakiplerin yorumlarında en sert tepki hata ve para duvarı; koyu+altın kartlar üç rakiple aynı; kategori cümlemiz ("XOX") yok.

### 4.3 Bu sürümde YAPMAYACAKLARIM
- **Reklam, jeton, loot box, oda satışı** (Blur Film oda kurmayı bile satıyor): "reklamsız, hesapsız-zorunlu, adil" duruşu bozulur; kural #5.
- **Herkese açık sıralama / lig:** insan yokken boş liste ölü ürün hissi verir; gizli puan yeter, lig ikinci dalga.
- **Sohbet:** kullanıcı içeriği riskini ve moderasyon yükünü sıfırlamak için yok (hazır emoji tepkileri ileride).
- **Türk sineması katmanı:** `STATUS.md:102` kararı geçerli.

### 4.4 Takvim ve eşikler (`[C]` tahmin, endüstri standardı değil)
| Hafta | İş | Çıkış kapısı |
|---|---|---|
| 1 | G1 belge tekliği; B (Bearer, CORS, API tabanı) ve A teslim hattı; H katalog+slop başlar | Gerçek iPhone'da web ile ilk eşleşme |
| 2 | A hız hattı spike'ı; C kimlik; F rapor/engel; G bütçe kapağı | **Spike kararı:** p95 gecikme, yeniden bağlanma, maliyet |
| 3 | D lobi/bot yedeği/pencereler; E Ters Kadraj hızlı eşleşme; H kesme + mağaza varlıkları | Her mod iki cihazlı e2e yeşil |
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
| O7 | **Kapsam:** online yalnız Klasik Düello ve Sinefil Konsept; Ters Kadraj ve Günlük online değil. Altın Makara yerine foto-finiş. | `GUEST_ONLINE.md` Kapsam | Bilgi |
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

## 7. Bilinmeyenler `[D]`
- CinemaXOX'un gerçek indirme ve aktif oyuncu sayısı (yorum sayısı 0).
- Callback'in kullanıcı tabanı (4 yorum).
- Rakiplerin gelir modeli sayıları (Gridiron aboneliği $5/ay yorumlardan; fiyat listesini mağazadan doğrulamadım).
- Türkiye mağazasında rakip görünürlüğü ve arama sıralaması.
- Reddit/topluluk sinyalleri (Firecrawl Reddit'i desteklemiyor).
- Rapor/engelleme akışı: `grep` ile bulunamadı; UI'da farklı bir adla olabilir, elle doğrulanmadı.
