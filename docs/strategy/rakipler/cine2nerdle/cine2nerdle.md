# Cine2Nerdle Battle (`cinenerdle.app` / `cinenerdle2.app`)

> **Son Doğrulama:** `2026-12-06` (`Canlı Tarayıcı İncelemesi + r/CINE2nerdle Topluluk Otopsisi + 1 Ekran`)  
> **Durum:** Gerçek zamanlı Web sinema düellolarının ve `"The Dles"` yayıncı dalgasının lideri — ama mobil donma ve `25 sn` hile şikâyetleri açık cephe veriyor.

## 1. Kimlik & Platform Özeti (`[GÖZLEM]`)
| Alan | Veri |
|---|---|
| **Web URL / Sürüm** | `https://cinenerdle.app` & `cinenerdle2.app` (`Battle 2.0` / `v9.0`) |
| **Mobil (`iOS / Android`)** | **YOK** (Yalnız tarayıcı) |
| **Ortalama Oturum** | **`8 dk 15 sn`** *(Battle modu ile — solo Actorle 1m57s, MovieGrid 2m30s kıyasla)* |
| **Ana Kazanım Kanalı** | Twitch / YouTube `"The Dles"` yayıncıları (*Northernlion, Ludwig, Squeex*) |
| **8 Eksen Skor (`1–10`)** | UX `8` · Veri `8` · Etik `5` · Viral/Çapraz `8` · IP/Gizlilik `7` · Kuyruk `9` · **Tehdit: `YÜKSEK` (Web)** |

## 2. İş Modeli & Monetizasyon (`[GÖZLEM]`)
- **Ücretsiz Katman:** Yoğun programatik display/video reklamlar (`Prebid`, `rp.liadm.com`, `btloader.com`) + tek `/battle` sayfasında **4 ayrı yerde** tekrarlanan *"Remove ads"* çağrısı.
- **Ücretli Katman (`Cine-Nerd Membership`):** Stripe tabanlı abonelik (reklamsız, özel Trivia, performans & profil rozeti). Ancak **fiyat tablosu dahi `Sign in to subscribe` duvarının arkasına gizlenmiş.**

## 3. Teknik, Mekanik & Kurallar (`[GÖZLEM]`)
- **Üç Sütun:** `Puzzles` + `Battle` (`Battle 2.0`, `Classic`, `Royale`) + `Trivia`.
- **Battle 2.0:** `25 sn` hamle saati, `3X` bağlantı sınırı, 3 turlu hazırlık (*Setup Phase*), 20 yuvalı *Battle Kit* ve can simitleri (*Block, Cast, Rush = 12s, Time +15s, Skip*), `/battle/tutorial` ("Coach"), `/battle/arenas` (`maxInArena`).

## 4. Görseller & UI/UX İncelemesi (`./images/`)
- [cinenerdle-battle2.png](./images/cinenerdle-battle2.png): Zengin sezon/kit arayüzü (`Season IX`), ancak çok sayıda modül, ayar, 4 ayrı reklam/upsell kutusu ve ağır hesap duvarı ilk kez giren oyuncuyu boğuyor.

## 5. Oyuncu Şikâyetleri & Terk Otopsisi (`[GÖZLEM]` · `r/CINE2nerdle`)
1. **`25 sn` Sürede İkinci Cihaz Hilesi:** Rakiplerin tam süreyi harcayıp yan telefondan IMDb/Letterboxd açarak imkânsız zincirler kurması çekirdek kitleyi bezdirmiş.
2. **Mobil Performans & Arama Bug'ı:** Büyük güncellemeler sonrası mobilde arama çubuğunun açılmaması, birkaç maçta kasma/donma.
3. **Acemi Ezilme Uçurumu:** Kıdemlilerin niş uluslararası/eski filmlerle yeni oyuncuyu 15 saniyede kilitlemesi; maçların aynı güvenli meta filmlere sıkışması.
4. **Reklam Yorgunluğu:** Reklam güncellemeleri sonrası kullanıcıların ad-blocker'a ve ana ekran kısayollarına kaçması.

## 6. SWOT Analizi
| Güçlü | Zayıf |
|---|---|
| `8m15s` yüksek oturum, Northernlion/"The Dles" yayıncı ağı, `/battle/tutorial` Koç & `/arenas` | **iOS/Android app yok**, ağır reklam/hesap duvarı, mobilde donma/arama bug'ı, **25 sn IMDb hilesine açık**, yüksek bilişsel yük |
| **Fırsatlar** | **Tehditler** |
| Sezonluk meta ile sadık kitleyi döndürmek | Hızlı, reklamsız, hile-dirençli ve mobilde akıcı rakiplerin mobil/günlük kitleyi alması |

## 7. Crosscut Karşı-Hamle & Günlük
- **En Kritik Farkımız (*12 sn Anti-Cheat Hendeği*):** Crosscut'ın **12 sn saati** ikinci cihazdan IMDb açıp yazmayı fiilen imkânsız kılar; 3×3 stratejisi ise ezber yerine pozisyon/blok bilgisiyle yeni oyuncuya şans verir.
- **Clean-Room Alınacak:** Yayıncılar için Arena/oda paylaşım fikri + kısa rehberli koç hissi (`Starter Frame`).
- **Günlük:** `2026-12-06` `r/CINE2nerdle` terk otopsisi işlendi. *(Sonraki kontrol: 2027-01-06).*
