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
6. **Öneri:** Sonraki mağaza sürümünü "online" olarak değil **"güven + ritim" sürümü** olarak kes (katalog düzeltmesi, canlı hatalar, mağaza sayfası, günlük ritim). Online'ı **web'de** N≥10 insan sınamasıyla kanıtla, iOS köprüsünü kapılardan sonra aç. Karar Efe'nin; §5'te kapılar var.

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

**Çıkarımlar:**
1. **Bu dokuz rakibin hepsi izleme ya da bağlı veri beyan ediyor. Crosscut "Veri toplanmıyor" diyen tek uygulama.** Bu hem satış cümlesi hem online'ın bedeli: online gelince etiket bozulur (O3).
2. **"Canlı 1v1 + oda kodu" artık ayırt edici değil.** CinemaXOX, FavRadar ve Careo bunu zaten sunuyor. Online'ın ürün değeri 1v1 olması değil, **XOX tahtası ve 12 saniyelik düello hissi** olmak zorunda.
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

## 4. Sonraki mağaza sürümü: "Güven + ritim" (öneri)

**Adlandırma karışıklığı çözümü (öneri):** STATUS.md online'a "1.0.1" diyor; Doc 13/15 sonraki mağaza güncellemesine "v1.0.2/v1.1" diyor; App Store'da `1.0.1` zaten bugün canlı (Lookup: 4 Ara yayın). **Pratik karar: online-olmayan "güven + ritim" paketini 1.0.2 olarak adlandır, online'ı 1.1.0'a ayır.** Bu isim sana ait, değiştirebilirsin.

| Dalga | İçerik | Çıkış kapısı | Kanıt |
|---|---|---|---|
| **W0 — Canlı düzeltmeler** (kod, onay sonrası) | Masaüstü "Play vs Bot"un online kuyruğa gitmesi; iPhone'da açılışta modal; Ex Machina ve temel katalog boşlukları | Hatalar tekrarlanmıyor + `npm run gate` yeşil | Doc 16 §1 |
| **W1 — Mağaza sayfası** | İlk cümle, ilk 3 ekran görüntüsü, "reklam yok / satın alma yok" cümlesi, TR yerelleştirme | 4 rakip karşısında ilk cümle testi (kitle + oyun tek cümlede) | §1.1 |
| **W2 — Günlük ritim** | Haftalık takvim (temalı gün), `?ch=` kanallı düello bağlantısı | N≥10 insanla 7 gün, D1 ölçümü | Doc 16 §4 |
| **W3 — İnsan oyun testi** | 10-20 kişi, 868 film tanınırlık etiketleme | Katalog güven skoru | Doc 15 §9 |

**Yapmayacağım/Önermeyeceğim:** reklam, satın alma, çalma mekaniği. Bunlar AGENTS.md kapsam dışı.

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

**Ölçeklenme yolu `[C]`:** Upstash ücretsiz sınırı dolarsa → Upstash ücretli plan (öngörülebilir) → ya da Cloudflare Durable Objects (WebSocket, tek oda tek nesne). Şimdi karar gerekmez; G3 verisi belirler.

---

## 6. Efe'nin kararları (öncelik sırasıyla)

1. **Adlandırma:** online-olmayan güncelleme 1.0.2, online 1.1.0 mı?
2. **Sonraki sürümün kapsamı:** "güven + ritim" (öneri) mi, yoksa online'ı doğrudan iOS'a mı? `04_45_BOYUT_DENETIMI.md` önerisi: ertele.
3. **Mimari belge tekliği (G1):** `SECURITY_BATTERY_SCALE_AUDIT_NOTES.md` §3B'deki Supabase/Cloudflare planını resmen arşivleyelim mi?
4. **10–20 kişilik küresel tanınırlık/insan testi organizasyonu** (W3, G2).
5. **Kural #8 geçici istisnası** (iOS online köprüsü).

## 7. Bilinmeyenler `[D]`
- CinemaXOX'un gerçek indirme ve aktif oyuncu sayısı (yorum sayısı 0).
- Callback'in kullanıcı tabanı (4 yorum).
- Rakiplerin gelir modeli sayıları (Gridiron aboneliği $5/ay yorumlardan; fiyat listesini mağazadan doğrulamadım).
- Türkiye mağazasında rakip görünürlüğü ve arama sıralaması.
- Reddit/topluluk sinyalleri (Firecrawl Reddit'i desteklemiyor).
- Rapor/engelleme akışı: `grep` ile bulunamadı; UI'da farklı bir adla olabilir, elle doğrulanmadı.
