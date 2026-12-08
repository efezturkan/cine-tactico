# Cihaz test listesi: 1.1.0 (7) `ios-online` ve web

Yalnız gerçek cihazda görülebilenler. Her satır: yap, beklenen, geçti/kaldı. Kaldıysa not düş.
Ön koşul: `npm run deploy:web` yapıldı, Neon `schema.sql` uygulandı, en az bir hesap bağlama yöntemi açık, TestFlight build 1.1.0 (7) kurulu.

## 0. Hazırlık
- [ ] İki cihaz (iPhone + ikinci iPhone ya da web tarayıcı), iki ayrı hesap.
- [ ] Bir cihazda sessiz modu açık, birinde kapalı. Haptik ayarı açık.
- [ ] Temiz kurulum: uygulamayı sil, yeniden kur (ilk açılış yolu için).

## 1. İlk açılış ve misafir
- [ ] Temiz kurulumda ana ekran açılır, Sahne yerine "Online oynayınca açılır" satırı görünür.
- [ ] Çevrimdışı (uçak modu) bot düellosu ve Günün Kadrajı çalışır.
- [ ] İlk açılışta eski başarılar için bildirim yağmuru YOK (sessiz tohum).

## 2. Hesap ve çevrimiçi giriş
- [ ] Çalışan yöntemle hesap bağla (e-posta OTP ve/veya Apple). Bağlanınca Sahne görünür.
- [ ] Çıkış, tekrar giriş, hesap silme akışı (silince ilerleme de gider).

## 3. Çevrimiçi maç (iki cihaz)
- [ ] Hızlı eşleşme: iki cihaz eşleşir, rakip avatarı eşleşme kartında görünür.
- [ ] Maç sırasında ağ kesilip gelince (uçak modu 5 sn) maç toparlanır ya da net bir mesaj verir.
- [ ] Maç sonu: ödül satırı (XP, Makara) iki tarafta doğru ve tek seferlik.
- [ ] Anlık rövanş: geri sayım, kabul, X/O takası, seri satırı (maç üstü skor) doğru.
- [ ] Rakip cevap vermezse sakin not çıkar, oyun kilitlenmez.
- [ ] Sonuç kartı paylaş: görsel kart gelir; paylaşım iptal edilince hata yok.

## 4. Seviye, görev, mağaza
- [ ] Görev ödülü al: ses + titreşim aynı anda, yalnız başarıdan sonra.
- [ ] Seviye atla: sahne çıkar; hediye bloğu (5/10/15... seviyelerde) doğru kalemi gösterir; hediye mağazada "Sahip" olur.
- [ ] Mağaza: 5 sekme 390 px (küçük iPhone SE dahil) taşmaz; kartlar tek dokunuşla çalışır; yetersiz Makara'da düğme pasif.
- [ ] Satın al, tak, çıkar: ses/titreşim; profilde ve maçta rakibe görünüm doğru.
- [ ] Alternatif ikon (açık değilse atla): sistem uyarısı çıkar, ikon değişir, varsayılana dönülür.

## 5. Sinefil kartı
- [ ] Profil > Sinefil kartı: sayı, "Son", "Sıradaki" ve ilerleme doğru; liste açılır/kapanır.
- [ ] Eşik geçince (örn. 10. düello) ana ekrana dönünce tek satır bildirim, 4 sn'de kaybolur, bir daha gelmez.
- [ ] Çevrimdışı hesapta seviye/koleksiyon taşları listede YOK.

## 6. Tahta hissi (öznel, not al)
- [ ] Doğru cevapta hücre oturma hareketi: fark edilir ama dikkat dağıtmıyor mu?
- [ ] Yanlış cevap sarsıntısı, kazanan hat animasyonu bozulmadı.
- [ ] Hareketi azalt (Erişilebilirlik) açıkken hareket neredeyse yok.
- [ ] Ses + titreşim aynı karede mi, gecikme var mı? Sessiz modda ses yok, titreşim ayarına uyuyor mu?
- [ ] Hızlı ardışık dokunuşta takılma yok (düşük pil modunda da dene).

## 7. Kenar durumlar
- [ ] Koyu/açık görünüm, büyük yazı boyutu (Dinamik Tip) mağaza ve kartı bozmuyor.
- [ ] iPad ya da geniş ekran (varsa) düzen.
- [ ] Uygulama arka plana gidip dönünce seviye sahnesi/bildirim tekrarlanmıyor.
- [ ] Pil/ısınma: 10 dk online maç sonrası.

## 8. Web (aynı hesapla)
- [ ] Aynı hesap web'de aynı seviye, Makara, kozmetik gösterir.
- [ ] Masaüstü İstatistik sayfasında Sinefil kartı görünür.
- [ ] Tarayıcı konsolunda hata yok (hydration dahil).

## Kayıt
Kalan her madde: cihaz, iOS sürümü, adımlar, ekran görüntüsü. Sonuçları `docs/roadmap/STATUS.md` bölüm 00'a işle.
