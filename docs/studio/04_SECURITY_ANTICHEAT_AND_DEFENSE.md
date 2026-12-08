# 04 — SECURITY, ANTI-CHEAT, BOT DEFENSE & PRIVACY

## 1. Crosscut Tehdit Modeli
Sinema trivia + 3×3 taktik oyununda saldırılar FPS oyunlarındaki gibi değil; şu 6 vektörden gelir:
1. **Cevap Sızıntısı:** İstemci kodundan, ağ yanıtından veya yerel depolamadan doğru cevapların okunması.
2. **Arama / Autocomplete İstismarı:** Film arama kutusunun mevcut ipucuna göre daraltılması veya toplu kazınması (*scraping*).
3. **Süre ve Durum Manipülasyonu:** İstemci saatini geri alma, aynı kazançlı maçı tekrar gönderme (*replay attack*) veya sahte skor/Elo bildirimi.
4. **Otomasyon ve Hile Botları:** 12 saniyelik soruyu API'den okuyup milisaniyede cevaplayan script'ler.
5. **Win-Trading & Ekonomi Suistimali:** İki hesabın anlaşmalı maçla Elo, Makara, görev veya başarım kasması.
6. **Trafik & Altyapı Saldırıları:** DDoS, WebSocket bağlantı taşması (*flood*), sahte özel oda doldurma (*lobby exhaustion*) ve API spam.

---

## 2. Trivia Anti-Cheat Mimarisi (Sıfır İstemci Güveni)

### A. Sıfır Cevap Sızıntısı (Zero Answer Leakage)
- Aktif maçın veya *Günün Kadrajı*'nın geçerli cevap listesi **asla** istemciye, API yanıtına, SSR HTML'ine veya yerel depolamaya gönderilmez.
- İstemci yalnız `cellIndex` ve seçilen `titleId` bilgisini gönderir; "doğru / yanlış" kararı yalnızca sunucuda hesaplanır.
- Gelecek günlerin *Günün Kadrajı* bulmacaları ve açılmamış gizli başarımların gerçek ad/koşulları kamuya açık hiçbir uç noktada yer almaz.

### B. Arama (Autocomplete) Koruması
- Arama uç noktası **kesinlikle mevcut hücrenin ipuçlarıyla filtrelenmez**; tüm genel film/dizi kataloğu üzerinde çalışır.
- Yanıt yalnızca aramayı seçmeye yetecek minimal alanları (`id`, `title`, `year`, gerekirse `director`) döner; veritabanı iç etiketleri, kesişim ipucu bayrakları veya tam filmografi sızdırılmaz.
- Toplu katalog çekmeyi (scraping) engellemek için minimum karakter eşiği, düşük sonuç limiti (ör. max 8–10 kayıt) ve sıkı hız sınırı uygulanır.

### C. Sunucu Otoritesi, İdempotensi ve Win-Trading Kalkanı
- **Sunucu Tek Yetkilidir:** Maç sonucu, Elo değişimi, EXP, Makara, görev ilerlemesi ve tüm maç olguları (`flawless`, `foto`, `comeback`, `goldenCells`, `lastSecond`, `sameOppStreak`) yalnızca sunucu motorunda üretilir.
- **İdempotensi Kilidi:** Her maç ve tur benzersiz `matchId` / `turnId` anahtarına sahiptir. Aynı sonuç paketi ağ tekrarı veya kasıtlı replay saldırısıyla 10 kez gelse bile ödül, Elo ve başarım sayacı tam olarak **bir kez** işlenir.
- **Win-Trading & Aynı Rakip Sınırı:** Kısa aralıkla aynı rakibe karşı üst üste alınan galibiyetler dereceli Elo ve başarım/Makara kazanımında azalan getiri veya soğuma sınırına tabi tutulur.
- **Hız ve Davranış Anomalisi:** Tur başlangıcından insan-dışı kısa sürede (`< 400 ms`) üst üste karmaşık film eşleştirmesi yapan oturumlar sunucuda sessizce *shadow flag* (`shadowFlagged`) ile işaretlenip PII-maskeli denetim loguna yazılır; dereceli bütünlüğü korunur.
- **Serverless Yazım Bütünlüğü:** Maç sonu ilerleme ve başarım yazımları (`recordMatchProgression`) HTTP yanıtı dönmeden önce `await` ve en az 1 kısa yeniden denemeyle tamamlanır; hatalar asla sessizce yutulmaz, PII-maskeli loglanır.

---

## 3. Bot Saldırısı, DDoS, WAF ve WebSocket Flood Savunması
- **Kenar (Edge / WAF) Koruması:** Tüm web ve API trafiği WAF/CDN arkasında konumlanır. IP + oturum + uç nokta bazlı katmanlı hız sınırları (*rate limiting*) uygulanır.
- **Sürtünmesiz Bot Doğrulaması:** Normal oyuncunun önüne sıkıcı CAPTCHA bulmacaları yığılmaz. Şüpheli trafik veya kritik uçlar (hesap açma, oda oluşturma, toplu istek) için görünmez/düşük sürtünmeli koruma katmanları (Web'de Turnstile benzeri, iOS'ta App Attest / DeviceCheck, gelecek Android'de Play Integrity) kullanılır.
- **WebSocket Güvenlik Limitleri:**
  - Tek IP / hesap başına eşzamanlı açık soket sınırı.
  - Maksimum mesaj boyutu tavanı (ör. `4 KB`) ve saniye başına mesaj hız sınırı.
  - Şemaya uymayan, beklenmeyen sıra dışı veya bozuk payload gönderen bağlantı anında uyarı/kesme politikasıyla kapatılır.
  - Kimlik doğrulamasını tamamlamayan veya uzun süre hareketsiz kalan soketler kısa zaman aşımıyla düşürülür.
- **Oda ve Eşleşme Kotası:** Tek bir kullanıcı/IP dakikada sınırlı sayıda özel oda oluşturabilir; boş oda açıp sunucu belleğini şişirme (*lobby exhaustion*) engellenir.

---

## 4. API, Web ve İstemci Uygulama Güvenliği
- **Katı Şema Doğrulaması:** Her REST ve WebSocket girdisi sınırda tip ve aralık doğrulamasından geçer; tanınmayan alanlar soyulur veya reddedilir. Tüm veritabanı erişimleri parametreli sorgu / güvenli ORM üzerinden yapılır (SQL Injection sıfır tolerans).
- **Web Güvenlik Başlıkları (Zorunlu):**
  - `Strict-Transport-Security` (HSTS)
  - Katı `Content-Security-Policy` (Next.js static export için `scripts/web-postbuild.mjs` tarafından her HTML sayfasına exact SHA-256 inline script özetleriyle enjekte edilen `<meta>` CSP + `vercel.json` HTTP başlıkları; `script-src` içinde `unsafe-inline` yasaktır)
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY` ve `frame-ancestors 'none'` (clickjacking koruması)
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - **Sıkı CORS:** Yalnızca izinli Crosscut origin'leri tanımlanır; kimlik bilgisi taşıyan uçlarda wildcard (`*`) kesinlikle yasaktır.
- **Oturum ve Sır (Secret) Yönetimi:**
  - Kısa ömürlü erişim token'ları ve güvenli yenileme akışı; hassas çerezlerde `HttpOnly`, `Secure`, `SameSite` bayrakları zorunlu.
  - iOS'ta hassas oturum belirteçleri yalnız **Keychain**'de (gelecek Android'de **Keystore**'da) tutulur; `UserDefaults` / `localStorage` içine hassas sır yazılmaz.
  - Hiçbir API anahtarı, veritabanı bağlantısı veya imzalama anahtarı koda gömülemez, git geçmişine giremez veya istemci paketine sızamaz.
- **Güvenli Hata Yanıtları:** Üretim ortamında istemciye asla stack trace, SQL mesajı, dosya yolu veya iç altyapı detayı döndürülmez.

---

## 5. Veri Minimizasyonu, Güvenlik Logları ve Bağımlılık Denetimi
- **Veri Minimizasyonu (KVKK & Apple Gizlilik İlkesi):** Oyunu çalıştırmak için kesinlikle gerekmeyen hiçbir kişisel veri toplanmaz.
- **PII Maskeli Güvenlik Logları:** Rate-limit ihlalleri, şüpheli hile bayrakları, başarısız doğrulamalar ve kritik sunucu hataları yapılandırılmış formatta kaydedilir; loglarda token, şifre, e-posta veya ham hassas veri bulunmaz.
- **Bağımlılık Zafiyet Kapısı:** `npm run gate` (Kapı 3b, `scripts/audit-gate.mjs`) her sürüm öncesi `npm audit --omit=dev` çalıştırır; yüksek/kritik her advisory, `scripts/audit-baseline.json` içinde tam kimlikle ve yazılı gerekçeyle kabul edilmemişse kapı kırılır. Denetim çalışamazsa (ağ yok, bozuk çıktı) kapı sessizce geçmez, kapanır. Baz listeye yeni kimlik eklemek bilinçli karar ister; kabul gerekçesi yalnız "o advisory'nin hedef çalışma zamanı üretimde yok" olabilir (ör. statik dışa aktarımda Next sunucusu). Alt bağımlılık açığı için önce `npm audit fix`, olmazsa `overrides` ile düzeltilir.
- **Olay Müdahale Hazırlığı (Kill-Switch):** Kritik bir açık, hatalı günlük bulmaca veya saldırı anında tüm uygulamayı kapatmadan yalnızca ilgili özelliği (ör. online eşleşme veya belirli bir kozmetik/etkinlik) sunucudan anında durdurabilecek basit bir özellik anahtarı (*feature flag / kill-switch*) bulunur.

---

## 6. Canlı Güncelleme Kuralı
Yeni bir API ucu, yeni bir ödeme/kimlik akışı, yeni bir hile vektörü veya altyapı katmanı eklendiğinde ajan tehdit modelini yeniden kontrol eder ve eksik bulduğu savunmayı kodla birlikte `04_SECURITY_ANTICHEAT_AND_DEFENSE.md` dosyasına işler.
