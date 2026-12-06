# CinemaXOX: Movie Tic-Tac-Toe

> **Son Doğrulama:** `2026-12-06` (`Apple iTunes API + RSS + Google Play + HTML + 7 Ekran Görüntüsü`)  
> **Durum:** TR doğrudan 3×3 XOX rakibi — `v1.0` sonrası 23 gündür güncellenmedi, Play Store ve oynanabilir Web yok.

## 1. Kimlik & Mağaza Özeti (`[GÖZLEM]`)
| Alan | Veri |
|---|---|
| **App Store ID / Bundle** | `id6828127619` · `com.cinemaxox.app` |
| **Geliştirici / Diller** | Yunusemre YIKILMAZ (Bursa/Nilüfer) · `EN, TR` |
| **Sürüm & Güncelleme** | `v1.0` (Çıkış: `2026-11-13` · 0 güncelleme) |
| **Boyut / Min iOS / Yaş** | `65.1–68.3 MB` · `iOS 16.4+` · `12+ / 13+` (*Contests, Ads, UGC*) |
| **Mağaza Puan & Oy** | TR: `3` (`5.0★`) · US: `0` · GB: `0` |
| **Google Play / Web** | **Play `HTTP 404`** · `cinemaxox.com` (`3.3 KB` `"Coming soon"` placeholder, Cloudflare, `tmdb=False`) |
| **8 Eksen Skor (`1–10`)** | ASO `8` · UX `7` · Veri `7` · Etik `3` · Viral/Çapraz `2` · IP/Gizlilik `4` · Kuyruk `3` · **Tehdit: `ORTA-YÜKSEK`** |

## 2. İş Modeli, Monetizasyon & Gizlilik/IP (`[GÖZLEM]`)
- **Ekonomi:** **AdMob ödüllü reklamlar** (ücretsiz coin, 2× günlük ödül ve **yenilgi koruma / protecting a loss**) + RevenueCat Coin paketleri (`$0.99–$6.99`) + **`$3.99/ay` P2W Joker Aboneliği** (`Retake`, `Sneak Peek`, `Audition`, `+15s`, `Time Attack`, `Multiple Choice`).
- **Gizlilik:** `Data Used to Track You`, `Data Linked to You`, `Data Not Linked to You`. KVKK/GDPR uyumu listelenmiş.
- **IP & Veri:** Wikidata CC0 film verisi + **Wikimedia Commons aktör portreleri**. Telif ve kişilik hakkı korkusuyla tüm ünlü fotoğrafları **bulanıklaştırılmış** ve altına `CC BY-SA` fotoğrafçı künyesi basılmış.

## 3. Teknik & Altyapı Notları (`[GÖZLEM]`)
- React Native + Expo (`65–68 MB` boyut ve Expo Push SDK).
- Sunucu: Hetzner EU + Cloudflare + Sentry + PostHog EU.
- Arkadaş maçı (`Friendly match`) coin ve skor vermeyerek sosyal oyunu cezalandırıyor; küçük tabanda `Tournaments` ve `Ranking` boş kalır.

## 4. Görseller & UI/UX İncelemesi (`./images/`)
- [01-hero.jpg](./images/01-hero.jpg): `FILM TRIVIA, PLAYED AS XOX.` başlığı; boş karelerde **`+ 4 answers`** ipucu yeni oyuncuyu rahatlatıyor, altta P2W jokerler ve bulanık portreler var.
- [02-device-bottom.jpg](./images/02-device-bottom.jpg): Arama çekmecesinde `Sneak Peek` & `Multiple Choice` ödeme/reklam butonları + uzun `CC BY-SA` lisans kalabalığı.
- [03-device-top.jpg](./images/03-device-top.jpg): Maç sonu **`Friendly match: XP only, no coins or score`** + **`Report player` / `Block`** (`Apple 1.2 UGC`).
- [04-hero.jpg](./images/04-hero.jpg): `Daily Grid #21`, sağ üstte **`1 playing today`** ile boşluğu kendi ifşa etmiş; altta akıllı **`18:00` yerel bildirim kancası** ve `View poster`.
- [05-two-devices.jpg](./images/05-two-devices.jpg): `Hall of Stars` — bulanık yüzler koleksiyon deneyimini zedeliyor.
- [06-device-bottom.jpg](./images/06-device-bottom.jpg): Ana hub (`World Cinema` 6 bayrak: TR dahil, `Single / Best of 3`), fakat coin/XP/günlük hediye/5 sekme karmaşık.
- [07-no-device.jpg](./images/07-no-device.jpg): `PLAY. LEARN. REMEMBER.` tipografik kapanış kartı.

## 5. Birebir Kullanıcı Yorumları (`[GÖZLEM]`)
- `TR 5★` (`2026-11-22`, `Ali can inan`): *"Oyun aşırı sarıyor herkese tavsiye ederim evde ailem ile birlikte oynuyoruz"*
- `TR 5★` (`2026-11-14`, `elifffmerve`): *"Genel kültür bilgimi artırdı, teşekkürler"* + `TR 5★` (`Bilgi Ö.`): Lansman çevresi övgüsü.

## 6. SWOT Analizi
| Güçlü | Zayıf |
|---|---|
| `EN+TR` ASO, `World Cinema` (TR), `+4 answers` ipucu, `18:00` hatırlatıcı | `65–68 MB`, Play `404`, Web yok, `$3.99/ay` P2W + AdMob, bulanık yüzler, `1 playing today` ifşası |
| **Fırsatlar** | **Tehditler** |
| Doğrudan `"CinemaXOX"` adıyla arama yakalama | Play Store veya Web çıkarırsa TR Android kitlesine ulaşma ihtimali |

## 7. Crosscut Karşı-Hamle & Günlük
- **Rekabetçi Farklılaştırma ve Pozisyonlama:** Android + Web `?ch=` erişimiyle yalnızca iOS'ta kalan *CinemaXOX*'tan ayrış; `0 reklam / 0 P2W / 7.6 MB / 0 bulanık fotoğraf` değer önerisini öne çıkar (`STATUS.md:102` gereği küresel katalog).
- **Clean-Room Alınacak:** `CAYLAK`'ta yoğunluk ipucu + Daily sonu `18:00` yerel bildirim (`Faz 1`).
- **ASLA Yapılmayacak:** P2W joker, AdMob yenilgi koruma, `1 playing today` ifşası.
- **Günlük:** `2026-12-06` İlk tam adli kayıt. *(Sonraki kontrol: 2027-01-06).*
