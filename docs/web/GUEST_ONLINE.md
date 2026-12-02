# Web misafir online eşleşme

Durum: yerelde tam çalışıyor ve test edildi; canlı depo (Redis) hesap şartları kabulünü bekliyor.

## Karar
- Giriş yok. Tarayıcı rastgele gizli bir anahtar (`pid`) üretir, `localStorage`'da tutar. Sunucu yalnız SHA-256 özetini saklar.
- Hakem sunucu: `src/web/online/engine.ts` aynı `src/core` kurallarını çalıştırır (hamle doğrulama, nadirlik, hat, foto-finiş, süre aşımı hakkı yakar). İstemci hiçbir sonucu belirlemez; saat de sunucunundur.
- Altyapı: Vercel işlevi (`api/online.mjs`, `npm run build:api`) + Upstash Redis (Vercel Marketplace). Depo yoksa bellek deposu yalnız yerel geliştirme ve test içindir; canlıda kullanılmaz.
- Yalnız web hedefi: iOS paketinde bu kodun izi yok (`release-bundle` ve gate bunu zorlar).

## Akış
`join` → sırada bekleyen varsa eşleşir, yoksa kuyruğa girer. Her ikisi de saniyede bir `status`/`match` sorar. `move`: sunucu doğrular, durumu yazar, güncel maçı döner. Süre dolunca sıradaki oyuncu bir hak yakar. Rakip 15 sn görünmezse maç onun aleyhine biter. Biten maçta hamle yok.

## Kapsam
Klasik Düello ve Sinefil Konsept. Ters Kadraj (oyuncu adı yazılan mod) ve Günlük Kadraj online değil. Altın Makara yerine foto-finiş (kare başı ortalama nadirlik) kararı verir.

## Sınırlar ve ölçek (tam ücretsiz plan)

Hedef: fatura çıkmasın, kota dolunca çökme değil temiz uyarı olsun. Upstash ücretsiz plan: ayda 500 bin komut. Plan seçilirken **ücretsiz plan** seçilmeli (PAYG kapalı kalmalı).

| Ne | Değer |
|---|---|
| Bekleme yoklaması (hızlı eşleş) | 3 sn, en çok 90 sn; rakip yoksa "rakip bulunamadı" + botla oyna |
| Bekleme yoklaması (oda kuran) | 4 sn, en çok 15 dk; sonra oda kapanır |
| Maçta rakibin sırası | 3 sn |
| Maçta kendi sıram | 15 sn (süre dolduysa 1,5 sn) |
| Sekme arka plandaysa | 15 sn; açık oda listesi durur |
| Açık oda listesi | 8 sn, yalnız lobi açık ve sekme görünürken; sunucuda 4 sn önbellek |
| Hız sınırı | bellekte (Redis komutu harcamaz): IP başına 10 sn'de 120 istek, katılma 12/dk, oda kurma 8/dk |
| Açık oda tavanı | 20 (`ONLINE_PUBLIC_ROOM_CAP`); dolunca `lobby-full` (503) |
| Oda kurma tavanı | 15 dk'da 150 |
| Günlük maç tavanı | 30 (`ONLINE_DAILY_MATCH_CAP`); dolunca `day-full` (503), istemci "bugün doldu, botla oyna" der |
| Tahmini maliyet | maç başına yaklaşık 550-700 komut; günde 30 maç ≈ 20 bin komut, ayda en çok yaklaşık 500 bin altı |

### Vercel Firewall (panelde yayında, kodda değil)
Kural `online-api-rate-limit`: yol `/api/online` ile başlıyorsa IP başına 60 sn'de 80 istekten sonra 429. Bir oyuncu normalde dakikada yaklaşık 25 istek atar. Görmek/kapatmak için: `vercel firewall rules list`, `vercel firewall rules disable online-api-rate-limit` (ardından `publish`). Uygulama içi sınır (10 sn'de 120) ayrıca durur; AI/kazıma istemcileri API'de 403 alır.

### Odalar takılı kalmaz
- Her bekleyen oyuncunun kalp atışı (`hb:`) 30 sn TTL'dir. Sekme kapanır, ağ kesilir, telefon uyursa 30 sn sonra oda listeden düşer ve katılınamaz (`room-gone`).
- Sekme kapanırken `pagehide` ile `leave` işaret isteği gider: oda ve sıra anında kapanır (ulaşmazsa TTL devreye girer).
- Lobiden/odadan çıkınca `leave` odayı ve açık liste kaydını siler. Aynı kişi ikinci oda kurarsa eskisi kapanır.
- Tüm anahtarların TTL'i vardır: oda 15 dk, maç 30 dk, bilet 2 dk, açık oda dizini 15 dk. Kalıcı anahtar yok.
- Sayfa yenilenirse süren maça (`sessionStorage`) otomatik dönülür.

### Kimlik
- Oyuncu adı profil kartındaki addır (lobide ya da profilden değişir; "Rastgele" düğmesi vardır). Maç sonucu yerel olarak sayılır ve İstatistikler sayfasında "Online maç / galibiyet / kazanma" olarak görünür. Sunucuda hesap, e-posta, cihaz kimliği yok; ad maç boyunca en çok 30 dk durur.
- Kopmuş oyuncu: 45 sn sonra hükmen.

## Test
- `src/tests/web-online.test.ts`: eşleşme, kimlik, sıra, doğru/yanlış hamle, süre aşımı, kopma, hız sınırı (tavanlar, takılı oda, leave, hız sınırı dahil 55 kontrol).
- `e2e/tests/online.spec.ts` (11 test; chromium + webkit): iki tarayıcı, eşleşme, sıra, oda kur/katıl, dolu oda, ad kalıcılığı, sekme kapanınca oda kalkar, yenilemede maça dönüş.

## Odalar (özel ve açık)

Hesap yok, lobi yok: bir misafir oda kurar, arkadaşı bağlantıyı açar, maç başlar. Kod yerleşimi: `src/web/online/{shared,server,client}` (bkz. `WEB_FIRST_LANE.md`).

- Takma ad: misafir kısa bir ad yazar; boş bırakırsa rastgele sinema adı ("Klaket42") atanır ve bu cihazda saklanır (`crosscut_guest_nick`). Sunucu adı süzer (harf, rakam, boşluk, `_ . - #`, en çok 18).
- Kurma: `op=room-create`. Yalnızca üç ayar (beyaz liste; geçersiz değer varsayılana düşer): **mod** (Klasik Düello / Ters Kadraj), **zorluk şeridi** (Popüler Gişe = CAYLAK, Festival = SEYIRCI, Arşiv = SINEFIL; yalnız klasik modda), **hamle süresi** (30 sn / 60 sn / süresiz). İsteğe bağlı "Herkese açık".
- Kod: 6 karakter (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, 0/O/1/I yok). Oda 15 dk yaşar.
- Davet bağlantısı: `/room/KOD`. Vercel `/room/:code` adresini tek `/room` sayfasına yeniden yazar; istemci kodu adres çubuğundan okur ve doğrudan odaya katılır. `?oda=KOD` de çalışır. Sayfa `noindex`, sitemap ve robots dışında.
- Açık odalar: `op=rooms-list` en çok 10 bekleyen açık odayı (en yeni önce, kurucu hâlâ bağlıysa) döndürür; tek tıkla katılınır. Kendi odan listede görünmez. Dolan oda listeden düşer.
- Kurucu X, katılan O. Kurucu `status` ile sorar; eşleşme aynı bilet (`ticket:`) mekanizmasıyla gelir.
- Kenar durumları: olmayan/süresi dolmuş/kurucusu ayrılmış oda 404 `room-gone` ("Oda süresi doldu"); dolu oda 410 `room-full` ("Oda dolu 2/2"); kendi odana katılma 409 `room-self`. Üçünde de "Yeni oda kur" düğmesi çıkar.
- Kopma: rakip 45 sn hiç görünmezse maç hükmen biter (`abandoned`); istemci 1 sn'de bir sorduğu için ekran donmaz. Süresiz odada da aynı kural geçerlidir.
- Sıra kilidi: her hamle `lock:m:ID` altında sunucuda doğrulanır (sıra, kare doluluğu, kullanılmış film/oyuncu, süre). İki istek aynı kareye gelirse ikincisi `taken`/`turn` alır.
- Ters Kadraj: istemci oyuncu adını yazar, sunucu `src/core` doğrulayıcısıyla eşleştirir; kullanılan oyuncular `usedMovieIds` içinde `a:` önekiyle tutulur.
- Süresiz oda: `deadline = 0`, süre aşımı hak yakmaz; arayüzde sayaç yerine "∞".
- Güvenlik: Supabase/RLS kullanılmaz. Redis (Upstash) belirteci yalnızca sunucu işlevindedir, tarayıcıya hiç gitmez; tüm yazma yolu `/api/online` içindedir. Kimlik tarayıcıda üretilen gizli `pid`, depoda yalnızca SHA-256 özeti. IP başına hız sınırı 120 istek/10 sn.
- Paylaşım: telefonda sistem paylaşım menüsü, masaüstünde bağlantı panoya kopyalanır.
- Testler: `src/tests/web-online.test.ts` (44 kontrol), `e2e/tests/online.spec.ts` (iki oyuncu, biri telefon boyutunda; chromium, webkit, firefox).
