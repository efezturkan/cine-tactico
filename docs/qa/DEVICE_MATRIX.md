# Cihaz matrisi (web)

Amaç: aynı sürümü telefon, tablet, dizüstü ve monitör boyutlarında kaydırmasız ve taşmasız doğrulamak. açık kaynak cihaz-matrisi test fikrinin yerel eşdeğeri: kalıcı bir ajan yerine sabit bir boyut listesi ve ölçüm.

## Boyutlar

| Sınıf | Boyutlar |
|---|---|
| Küçük telefon | 320x568, 360x640 |
| Telefon | 390x844, 430x932 |
| Telefon yatay | 844x390 |
| Tablet | 768x1024, 820x1180, 1024x768 |
| Dizüstü | 1280x720, 1366x768, 1440x900 |
| Monitör | 1920x1080, 2560x1440 |

## Ölçüm (her boyutta ana ekran ve oyun ekranı)

Geçme ölçütü: `documentElement.scrollHeight - innerHeight = 0`, `scrollWidth - innerWidth = 0`, oyunda `.game-root` içinde kırpılan görünür öğe yok; kısa ekranda taşan yan paneller kendi içinde kayar (`overflow-y: auto`).

Son tur (2026-12-02): 320x568, 360x640, 430x932, 844x390, 768x1024, 1366x768, 1920x1080, 2560x1440 ana ekran: belge taşması 0. Oyun 360x640 ve 844x390: sığıyor.

## Bulut sürümü (henüz çalıştırılmadı)

Cihaz başına bir test hesabı kurmak için halka açık bir test deposu ve kullanıcının kendi terminalinde giriş gerekir. Kaynak kodu dışarı vereceği için Efe'nin onayı olmadan kurulmaz.
