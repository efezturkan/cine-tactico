# Crosscut: mağaza sayfası v2 (7 Aralık 2026)

Kapsam: 1.0.x çevrimdışı derleme. Çevrimiçi (1.1.0) metni en altta ayrı blok. Ad, alt başlık ve anahtar kelimeler değişmedi: ASC'deki değerler geçerli (`APP_STORE_SUBMISSION.md` bölüm C).

## Neden bu yönde
Apple ürün sayfaları tek fikir, kısa cümle, gerçek ekran kullanır. Biz de: ilk kare gerilimi (12 sn), sonraki kareler tek özellik, süs yok. Her ekran görüntüsünde 112 px ikon + iki satır başlık + gerçek simülatör ekranı.

## İkon
3×3 tahta, çapraz amber kazanma çizgisi. Düz renk, parıltı yok, sert kenar. Default `#2A2A2D`/`#FF9F0A`, Dark `#1C1C1E`/`#D98200`, Tinted gri tonlu. Üretici: `scripts/assets/make-icon.py`. Apple HIG: kalın basit şekil, üç görünümde aynı çekirdek.

## Tanıtım metni (≤170, sayıldı)
- **EN (125):** `Two clues. One film. Twelve seconds to name it. Duel a bot, play today's board, search 850+ films. Works offline. No account.`
- **TR (127):** `İki ipucu. Tek film. Adını söylemek için on iki saniye. Botla düello yap, günün tahtasını oyna. İnternetsiz çalışır. Hesap yok.`

## Ekran görüntüsü başlıkları (compose_v3.py ile üretildi)
| # | EN | TR | Ekran |
|---|---|---|---|
| 1 | Two clues. One film. | İki ipucu. Tek film. | Klasik düello |
| 2 | Name the shared star. | Ortak yıldızı bul. | Ters Kadraj |
| 3 | A new board every day. | Her gün yeni tahta. | Günün Kadrajı |
| 4 | 850+ films. Instant search. | 850+ film. Anında arama. | Arama |
| 5 | No account. No signal needed. | Hesap yok. Sinyal gerekmez. | Ana ekran |
| 6 | Pick your rival. Read their style. | Rakibini seç. Tarzını çöz. | Rakip seçimi |

Dosyalar: `docs/release/store/{en,tr}` (1320×2868) ve `*-1206x2622`.

## Uygulama önizleme videosu (18-20 sn, sessiz öncelikli)
1. 0-3 sn: ikon, ardından boş tahta, iki ipucu görünür.
2. 3-9 sn: sayaç akar, arama, doğru film, kare dolar (gerçek kayıt).
3. 9-14 sn: bot hamlesi, üçlü kurulur, kazanma çizgisi.
4. 14-17 sn: Günün Kadrajı kartı.
5. 17-20 sn: ikon + "Crosscut".
Kural: en az %85 gerçek ekran kaydı, vaat edilen özellik dışında gösterim yok, ses olmadan anlaşılır.

## Çevrimiçi (1.1.0) metni (ASC taslağına yazıldı, 9 Aralık 2026)
Alt başlık EN `3×3 Movie Grid & 1v1 Trivia`, TR `3×3 Film Izgarası ve 1v1`. Açıklama ilk üç satırı mekanik, 12 saniye ve "reklam yok, satın alınacak bir şey yok" ile açar; çevrimdışı mod ve isteğe bağlı hesap dürüstçe ikinci planda yazılır. Uygulama içi adlandırma: EN `Daily Reel`, `Reverse Frame`, `Cinephile Concept`; TR `Günün Kadrajı`, `Ters Kadraj`, `Sinefil Konsept`. Anahtar kelimelerde marka/tescilli ad yok (Oscar, stüdyo, IMDb yasak; Apple 2.3.7 ve 5.2). Film sayısı koddan sayıldı (1045), metin `1.000+`. Yalnızca koddan doğrulanan iddia yazılır (16 başarım, günlük ve haftalık görev, ses diğer sesle karışır).
