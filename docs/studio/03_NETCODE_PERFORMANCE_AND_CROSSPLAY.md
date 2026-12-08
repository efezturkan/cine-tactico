# 03 — NETCODE, PERFORMANCE, CROSS-PLAY & SCALABILITY

## 1. Cross-Play Mimarisi (Web ↔ iOS ↔ Gelecek Android)
Web, iOS ve gelecekteki Android oyuncuları aynı eşleşme havuzunda ve aynı özel odalarda **hiçbir platform avantajı olmadan** karşılıklı oynar.

- **Tek Versiyonlu Protokol (HTTP Polling v1 → WebSocket Hedefi):** Tüm istemciler sunucuyla tek bir şemalı ve versiyonlu protokol üzerinden konuşur. Mevcut `v1.x` sürümü Vercel Serverless + Upstash Redis bütçe disiplini için adaptif HTTP yoklama (`POLL_WAIT_MS = 3000`, `POLL_OWN_TURN_MS = 15000`, `POLL_GOLDEN_MS = 1000`) kullanır; platforma özel kural çatallanması yasaktır.
- **Deterministik Durum Makinesi:** Her çevrimiçi maç sunucuda tek bir doğrusal yaşam döngüsü izler:
  `LOBBY` → `READY_CHECK` → `TURN_ACTIVE` → `TURN_RESOLVING` → `MATCH_END` → `REMATCH_WAIT`
  İstemciler durum uydurmaz; yalnızca sunucudan gelen son durum görüntüsünü (*snapshot*) yansıtır.
- **Sürüm Uyumluluğu Kapısı:** İstemci bağlantıda kendi protokol sürümünü bildirir. Eski sürümde kırıcı bir değişiklik varsa uygulama sessizce bozulmaz; kullanıcıya tek satırlık temiz bir güncelleme uyarısı gösterir.

---

## 2. Sunucu Saat Otoritesi, Gecikme (ms) ve 11.9s / 12.0s Yarışı
12 saniyelik bir oyunda adaleti ve hissiyatı belirleyen en kritik katman **zaman senkronizasyonu**dur.

### Saat ve Süre Kuralları
- **İstemci Saatine Sıfır Güven:** Geri sayım asla istemcinin kendi `setInterval(t - 1)` sayacıyla yürütülmez (mobil tarayıcılar ve arka plan sekmeleri zamanlayıcıları yavaşlatır/dondurur).
- **Clock Skew Senkronizasyonu:** Bağlantı anında, her hamlede ve periyodik yoklamalarda (`serverNow`) sunucu zamanı ile istemci zamanı arasındaki fark (`clockOffsetMs`) hesaplanır. Her tur sunucunun gönderdiği mutlak bitiş zamanına (`turnDeadlineUtcMs`) göre çizilir:
  `remainingMs = Math.max(0, turnDeadlineUtcMs - CLOCK_GRACE_MS - (Date.now() + clockOffsetMs))`
- **Ağ Gecikmesi Payı (Grace Window):** Yüksek ping'li ama dürüst oyuncuların haksız süre aşımı yaşamaması için sunucu tarafında sabit ağ payı tanımlanır (`v1.x` HTTP polling'de `CLOCK_GRACE_MS = 800 ms`; ileride WebSocket geçişinde hedef `300–500 ms`). Bu pay istemciye "ekstra süre" olarak gösterilmez; yalnızca geçişteki paketi korumak içindir.
- **Atomik Yarış Çözümü:** 11.9. saniyede gelen geçerli hamle ile sunucunun 12.0 timeout tetikleyicisi çakıştığında oda kilidi / tek-iş-parçacıklı oda döngüsü yalnız **ilk işlenen olayı** kabul eder; çift hamle, kayıp sıra veya kilitlenen tahta oluşamaz.

### Gecikme (ms) Bütçeleri
- **Yerel etkileşim → görsel tepki:** `< 50 ms`
- **Film arama (yazımdan sonuca):** `< 100 ms` (yerel önbellek / optimize indeks)
- **Hamle gönderimi → sunucu onayı (normal ağda):** `< 250 ms` (p95)
- **Kötü ağ bildirimi:** Gecikme sürekli yükseldiğinde veya bağlantı sallandığında ekran çökmez; üst köşede sakin, tek satırlık bağlantı göstergesi görünür.

---

## 3. Bağlantı Kopması, Reconnect ve Ağ Geçişi
Mobil oyuncu metroya girer, Wi-Fi'dan hücresel veriye geçer veya gelen bildirime bakıp 4 saniye sonra oyuna döner. Bu senaryolar hata değil, **normal kullanım** kabul edilir.

- **Heartbeat ve Hızlı Tespit:** Sunucu-istemci arasında düzenli `ping/pong` çalışır; ölü bağlantılar sessizce asılı kalmaz.
- **Exponential Backoff + Jitter:** Kopan istemci sunucuyu kilitlemeden artan aralıklarla (ör. `0.5s`, `1s`, `2s`, `4s` + rastgele jitter) otomatik yeniden bağlanır.
- **Tek Pakette Tam Toparlama (State Hydration):** Yeniden bağlanan istemci geçmiş olayları tek tek oynamaya çalışmaz; sunucudan o anki tam tahta, sıra, kalan süre ve skor snapshot'ını tek pakette alıp kaldığı saniyeden devam eder.
- **Bağlanma Penceresi:** Maç ortasında kopan oyuncuya sınırlı bir dönüş penceresi (`v1.x` HTTP polling'de `DISCONNECT_S = 45 sn`; ileride WebSocket geçişinde hedef `15 sn`) tanınır; süre dolarsa maç adil biçimde sonuçlanır.

---

## 4. Kare Hızı (FPS / Hz) ve Akıcılık Bütçesi
Apple standardında bir oyunda takılma (*jank*), kaydırma titremesi veya ısınma kabul edilemez.

- **iOS (60 Hz & 120 Hz ProMotion):**
  - 120 Hz ekranlarda kare bütçesi `8.3 ms`, 60 Hz ekranlarda `16.6 ms`'dir.
  - Ağ istekleri, JSON çözümleme, film arama filtrelemesi ve depolama yazmaları **asla Main Thread'i bloklamaz**.
  - Geri sayım çubuğu ve tahta geçişleri pürüzsüz, gereksiz tam ekran yeniden çizimi (*overdraw*) olmadan çalışır.
- **Gelecek Android (60 / 90 / 120 Hz):**
  - Farklı ekran yenileme hızlarına ve orta segment cihazlara uyumlu hafif çizim hattı; hamle anında çöp toplayıcı (GC) duraksaması yaratacak gereksiz nesne tahsisi yapılmaz.
- **Web Render Disiplini:**
  - Animasyonlar yalnızca GPU katmanında çalışan `transform` ve `opacity` özelliklerini kullanır; `top/left/width/height` animasyonları (layout thrashing) yasaktır.
  - 12 saniyelik geri sayım yalnızca ilgili küçük bileşeni günceller; her saniye tüm 3×3 tahtayı yeniden render etmez.
- **Pil ve Isı:** Boşta bekleyen lobi veya menü ekranında sürekli çalışan gereksiz `requestAnimationFrame` döngüsü veya yoğun animasyon bırakılmaz.

---

## 5. Core Web Vitals ve Mobil Web / Safari Tuzakları
Web sürümü "ikinci sınıf sürüm" değil; organik linkle gelen oyuncunun **ilk 3 saniyedeki vitrini**dir.

### Zorunlu Web Performans Eşikleri (Mobil 4G Koşulunda)
- **LCP (Largest Contentful Paint):** `< 2.5 s` (hedef `< 1.5 s`)
- **INP (Interaction to Next Paint):** `< 200 ms` (hedef `< 100 ms`)
- **CLS (Cumulative Layout Shift):** `< 0.1` (hedef `0.00` — font ve görsel alanı önceden rezerve edilir)
- **Paket Hijyeni:** İlk açılışta yalnızca oyuna girmek için gereken kod yüklenir; ikincil ekranlar, kozmetik katalogları ve nadiren açılan modüller *lazy-load* edilir.

### Bilinen Safari ve Mobil Tarayıcı Korumaları
- **Viewport Kırılması:** Klasik `100vh` yerine `100dvh` ve klavye açılışında `visualViewport` dinleyicisi kullanılır; sanal klavye iki ipucunu ve süreyi asla ekran dışına itemez.
- **Otomatik Zoom Engelleyici:** Mobil web'deki film arama `input` alanı en az `16px` font boyutunda tutulur (iOS Safari'nin odaklanınca ekranı yakınlaştırmasını önler).
- **Dokunma Gecikmesi:** `touch-action: manipulation` uygulanır; 300 ms çift-dokunma beklemesi ve istenmeyen metin seçimi (`user-select: none` tahta üzerinde) engellenir.
- **Sekme Dönüşü (BFCache & Visibility):** `visibilitychange` tetiklendiğinde istemci geri sayımı ve soket sağlığını anında sunucuyla tazeler.

---

## 6. Trafik Patlaması, Ölçeklenebilirlik ve Zarif Bozulma
Viral bir kısa video veya paylaşım sonrası eşzamanlı trafik 10x–50x sıçradığında oyun çökmemelidir.

- **Kenar (Edge / CDN) Önbellekleme:** Statik arayüz, `og-image`, *Günün Kadrajı* verisi ve genel film arama indeksi CDN/Edge katmanından sunulur; her oyuncu için ana veritabanına ham okuma vurulmaz.
- **Oda Bellek ve TTL Hijyeni:** Terk edilmiş veya tamamlanmış özel odalar ve bekleme kuyrukları otomatik zaman aşımıyla (TTL eviction) bellekten temizlenir; sunucuda bellek sızıntısı (memory leak) oluşmaz.
- **Veritabanı Koruması:** Bağlantı havuzu (connection pooling), kritik sorgularda indeks doğrulaması ve maç sonu yazımlarında kısa/atomik transaction disiplini uygulanır.
- **Zarif Bozulma (Graceful Degradation):** Online eşleşme sunucusu aşırı yükte geçici olarak yavaşlasa bile **çevrimdışı Bot maçı ve Günün Kadrajı** hiçbir kesinti yaşamadan çalışmaya devam eder.

---

## 7. Canlı Güncelleme Kuralı
Yeni bir gerçek zamanlı mod, yeni bir platform istemcisi (Android), önbellek katmanı veya sunucu topolojisi değişikliği eklendiğinde ajan performans eşiklerini ve netcode akışını bu dokümana kalıcı olarak işler.
