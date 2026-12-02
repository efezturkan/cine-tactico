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

## Sınırlar ve ölçek
- Yoklama (1 sn) basit ve güvenilir ama komut harcar: maç başına yaklaşık 4-6 komut/sn. Ücretsiz katman yoğunlukta dolar; ölçek büyürse sunucu kaynaklı olay akışına (SSE) geçilir.
- Hız sınırı: IP başına 10 sn'de 120 istek.
- Gizlilik: oyuncu adı (rastgele "Guest1234" ya da profildeki takma ad) maç boyunca ve en çok 30 dk sunucuda durur. Hesap, e-posta, cihaz kimliği yok. `/privacy` metni canlıya çıkmadan güncellenmeli.
- Kopmuş oyuncu tespiti ve yeniden bağlanma basit: 15 sn.

## Test
- `src/tests/web-online.test.ts`: eşleşme, kimlik, sıra, doğru/yanlış hamle, süre aşımı, kopma, hız sınırı (26 kontrol).
- `e2e/tests/online.spec.ts`: iki tarayıcı, gerçek arayüz, eşleşme ve sıra değişimi.

## Özel oda (davet bağlantısı)

Hesap yok, lobi yok: bir misafir oda kurar, arkadaşı bağlantıyı açar, maç başlar.

- Kurma: `op=room-create` (mod + ad) → 5 karakterlik kod (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, 0/O/1/I yok). Oda 15 dk yaşar.
- Katılma: bağlantı `/?oda=KOD` (ya da `?room=KOD`) veya ana ekrandan kodu elle girmek. `op=room-join` kodu büyük harfe çevirir.
- Kurucu X, katılan O. Kurucu `status` ile sorar; eşleşme aynı bilet (`ticket:`) mekanizmasıyla gelir.
- Hatalar: olmayan/dolu/süresi dolmuş oda 404 ("Oda bulunamadı"), kendi odasına katılma 409.
- Kurucu vazgeçerse (`leave`) oda kapanır. Bir kişinin aynı anda tek açık odası olur.
- Paylaşım: telefonda sistem paylaşım menüsü, masaüstünde bağlantıyı panoya kopyalar.
- Adres, tarayıcı geçmişinde kalmasın diye katılımdan sonra `history.replaceState` ile temizlenir.
- Testler: `src/tests/web-online.test.ts` (oda bölümü), `e2e/tests/online.spec.ts` (iki oyuncu, biri telefon boyutunda).
