# 17 — Rakip mağazaları, sonraki sürüm ve online hazırlığı

**Tarih:** 6 Aralık 2026 · **Durum:** Taslak, karar Efe'de · **Uygulama kodu:** değiştirilmedi (`git diff -- src ios android api-src public package.json vercel.json scripts AGENTS.md docs/roadmap` boş)
**Kanıt etiketleri:** `[A]` bu oturumda ölçüldü/okundu · `[B]` rakibin kendi sayfası · `[C]` tahmin/benzetme · `[D]` bilinmiyor. Doc 16 etiketleriyle aynı.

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

## 1. Rakip mağaza karşılaştırması `[A]` (iTunes Lookup, ABD mağazası)

| Uygulama | Boyut | Puan (adet) | Yaş | Dil | Ekr. görüntüsü | Son güncelleme | Not |
|---|---|---|---|---|---|---|---|
| **Crosscut** | 8,0 MB | yok (0) | 4+ | 1 | 5 | 5 Ara 2026 | 1.0.1 |
| CinemaXOX | 68,3 MB | yok (0) | 12+ | 2 | 7 | 13 Kas 2026 | Çıkış 13 Kas, tek sürüm |
| FilmedUp | 101,9 MB | 4,66 (3 700) | 4+ | 1 | 8 | 5 Ara 2026 | Koleksiyon + pazar yeri, v2.0.23 |
| Gridiron | 87,2 MB | 4,81 (1 000) | 4+ | 1 | 10 | 1 Ara 2026 | Spor, abonelik duvarı |
| Actorle | 46,8 MB | 4,39 (122) | 4+ | 1 | 10 | 28 Kas 2026 | 11 günlük oyun, reklam |
| Callback | 21,6 MB | 5,0 (4) | 4+ | 1 | 9 | 16 Kas 2026 | Game Center, günlük |
| Six Degrees | 74,7 MB | 5,0 (8) | 12+ | 1 | 7 | 1 Ara 2026 | Tek mekanik |
| MovieFan | 184,3 MB | 4,71 (3 177) | 4+ | 1 | 4 | 23 Eyl 2026 | Idle/ekonomi, reklam |
| AMC Trivia | 208,3 MB | 4,86 (81) | 17+ | 1 | 5 | 2 Ara 2026 | Markalı |
| Absolute Popcorn | 90,9 MB | yok (0) | 4+ | 8 | 10 | 15 Kas 2026 | En çok dil |
| Careo (Movie Quiz) | 66,3 MB | yok (0) | 12+ | 10 | 7 | 19 Eki 2026 | 10 dil |

**Okuma:**
- Puan ve yorum sayısı yalnızca **FilmedUp, MovieFan, Gridiron** için anlamlı büyüklükte. Geri kalan "5,0" değerleri 2-8 yorumdan geliyor, kanıt değil. `[A]`
- **Boyut** bizim tek ölçülebilir üstünlüğümüz (en küçük rakibin yarısından az). Mağaza sayfasında "indirmesi hızlı" cümlesine dönüşmüyor, kimse bunu aramıyor. `[C]`
- **Yerelleştirme:** Absolute Popcorn 8, Careo 10 dil. Bizde 1. Türkiye listesinde `CinemaXOX|tr` yalnızca 3 yorumla 5,0; TR'de kimse hâkim değil. `[A]`
- CinemaXOX 12+ yaş derecesi ve 0 yorumla, 3 haftadır mağazada. Bizim 4+ derecemiz ebeveyn/aile bağlamında hafif avantaj. `[C]`

### 1.1 Mağaza dili (açıklama ilk satırı, `[B]`)
| Uygulama | İlk cümle | Vaat tipi |
|---|---|---|
| CinemaXOX | "Movie tic-tac-toe for people who know their films." | Kategori + kitle, tek cümle |
| FilmedUp | "a movie-first collectible card game (TCG)…" | Kategori (koleksiyon) |
| Gridiron | "the ultimate NFL trivia app" | Üstünlük iddiası |
| Callback | "Fresh movie puzzles, every day." | Ritim |
| Actorle | "Guess the actor from their films." | Tek eylem |

CinemaXOX'un 1 saniyelik ilk cümlesi, Doc 16'daki gözlemi doğruluyor: kitleyi ("people who know their films") ve oyunu ("tic-tac-toe") aynı cümlede veriyor. Bizim mağaza ilk cümlemizin bu testi geçip geçmediği, sürüm öncesi yeniden yazılacak ilk iş (§4, W0).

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
2. **Katalog hatası, güven kaybettiriyor** (Actorle'da yanlış film-oyuncu eşleşmesi). Bizim Ex Machina eksiği ve 0/9 Türk klasiği aynı sınıfta. Doc 16 §1 kök neden 2 ile uyumlu. `[A]`
3. **Bozuk günlük = en pahalı hata.** Günlük ritmi vaat edip yüklenmeyen oyun 1 yıldızı doğuruyor. Bizim günlük kadrajımız offline çalıştığı için bu risk düşük, ama online günlük sıralama eklenirse yükselir. `[C]`
4. **FilmedUp'ın 4,86 ortalaması** gerçek bir topluluk ve içerik ritmi (haftalık düşüşler) kanıtı; ama onun RNG şikayeti, bizim "yarışta şans yok" ilkemizin satış cümlesi olabilir. `[C]`

---

## 3. Tasarım dili (ekran görüntüsü okuması)

**Yapılan:** `docs/strategy/rakipler/kanit/market-2026-12/` ve `cinemaxox-v1.0/` içindeki mevcut görüntüler Doc 16 §2-3'te okundu. Bu turda **yeni mağaza ekran görüntüsü indirmedim**; görüntü URL'leri Lookup yanıtında var (`screenshotUrls`), indirmek için Efe'den onay beklemiyorum ama kullanıcı kuralına göre dosya indirme açıkça sorulmalı.

**Bilinen (Doc 16'dan, tekrar etmiyorum):** altın/koyu sinema teması kategori klişesi (CinemaXOX, Six Degrees); Callback sakin ve ayırt edici; Gridiron/FilmedUp oyunlaştırma ağır.

**Açık iş:** 5 rakibin (CinemaXOX, Callback, FilmedUp, Gridiron, Six Degrees) ilk 3 mağaza ekran görüntüsünü yan yana okumak: ilk karede ne var (oyun mu, vaat mi, ödül mü), metin yoğunluğu, renk. `[D]` — onay verirsen `scratchpad`'e indirip kendi `unslop-ui` ve `game-feel` ölçütlerimle puanlarım.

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
2. **Sonraki sürümün kapsamı:** "güven + ritim" (öneri) mi, yoksa online'ı doğrudan iOS'a mı? Doc 15'in önerisi: ertele.
3. **Mimari belge tekliği (G1):** Supabase/Cloudflare planını resmen arşivleyelim mi?
4. **Rakip ekran görüntülerini indirip tasarım karşılaştırması yapayım mı?** (indirme onayı)
5. **10-20 kişilik tanınırlık/insan testi organizasyonu** (W3, G2).
6. **Kural #8 geçici istisnası** (iOS online köprüsü).

## 7. Bilinmeyenler `[D]`
- CinemaXOX'un gerçek indirme ve aktif oyuncu sayısı (yorum sayısı 0).
- Callback'in kullanıcı tabanı (4 yorum).
- Rakiplerin gelir modeli sayıları (Gridiron aboneliği $5/ay yorumlardan; fiyat listesini mağazadan doğrulamadım).
- Türkiye mağazasında rakip görünürlüğü ve arama sıralaması.
- Reddit/topluluk sinyalleri (Firecrawl Reddit'i desteklemiyor).
- Rapor/engelleme akışı: `grep` ile bulunamadı; UI'da farklı bir adla olabilir, elle doğrulanmadı.
