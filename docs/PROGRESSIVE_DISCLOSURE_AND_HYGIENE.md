# Kademeli Açılım ve Arayüz Hijyeni

Vitrin ile derin kontrol ayrı katmanlardır. İlk bakışta oyun, ilerleme ve keşif görünür; yıkıcı, teknik ve nadir kullanılan kontroller derinde durur.

## 1. Çekirdek kural

- Hesap ve veri silme **çalışmalı ve erişilebilir** olmalıdır (App Store 5.1.1(v), KVKK, GDPR). Gizlenmez, ama en az **3 seviye derinde**, düşük görsel ağırlıkta ve bekleme süresiyle sunulur.
- İlk ekranda hiçbir yıkıcı eylem çıplak durmaz.

## 2. Taranacak beş kategori

1. Hesap ve veri silme, sıfırlama (hesabı sil, verileri sil, istatistik/seri sıfırla).
2. Yıkıcı veya geri alınamaz eylemler (silme düğmesinin çıkış düğmesinin yanında durması, maçtan ayrılma).
3. Görünür teknik gürültü: debug paneli, ham hata kodu, API durumu, endpoint yolu, mock düğmesi, sürüm/derleme bilgisi.
4. Nadir alt ayarlar: yalnızca 2-3 yaygın ayar üst düzeyde kalır, kalanı "Gelişmiş" altına gider.
5. Erken ticari veya sistem sürtünmesi: ilk açılışta veya oyun sırasında üyelik, satın alma, izin, uyarı duvarı.

## 3. Yerleşim kuralları

- Derinlik: `Profil/Ayarlar (S1)` → `Hesap ve Veri Yönetimi (S2)` → `Gelişmiş / Hesabı Kapatma (S3, sayfa altı)` → bekleme sheet'i.
- Dış etiket sakin kalır ("Hesap ve Veri Yönetimi", "Veri ve Gizlilik"); yıkıcı fiil yalnızca içeride geçer.
- Yıkıcı giriş noktalarında kırmızı (`danger`) kullanılmaz. 11-12 px, nötr üçüncül renkte düz düğme.
- "Oturumu Kapat" ile "Hesabı Sil" hiçbir zaman yan yana durmaz.

## 4. Dört adımlı bekleme akışı

1. Yumuşak alternatifler önce: oturumu kapat, bildirimleri sustur.
2. Somut kayıp listesi: günlük seri, benzersiz film arşivi, Deep Cut damgaları, arkadaş maç geçmişi.
3. Bilinçli onay engeli: `SİL` / `DELETE` yazdırma veya biyometrik onay.
4. 14 günlük bekleme (`pending_deletion`); kalıcı silme ancak sonra. Bu adım sunucu değişikliği ister ve mevcut anlık silmeyi değiştirir; ayrı bir iş olarak planlanır.

## 5. Ajan talimatı

- Beş kategoriyi tara, önce bulgu tablosunu göster, onaydan sonra uygula.
- Yeni veya kopya dosya üretme (`*_v2`, NOTES.md, TODO.md yok).
- App Review notlarında silme yolunu (`Profil > ...`) açık tut.
