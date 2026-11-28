# Changelog

Her yayınlanan sürüm burada tek satırlık bir özetle kayıt altına alınır. Biçim: [Keep a Changelog](https://keepachangelog.com), sürümleme: `MAJOR.MINOR.PATCH` (bkz. `docs/release/ASC_RUNBOOK.md`, "Sürüm ve build numarası").
Mağazadaki "What's New" metinleri (EN/TR) her sürümün altında **Mağaza notu** olarak durur; App Store Connect'e oradan yapıştırılır.

Kural: Bir sürümün satırları yalnızca o sürüm **App Store'a gönderilirken** yazılır; "Yayınlandı" tarihi ise Apple onaylayıp yayına alındığında eklenir. Gelecek sürüm için tek yer `docs/roadmap/VERSION_ROADMAP_AND_GATES.md`.

## [Unreleased]
- Planlananlar yol haritası belgesindedir; burada yalnızca yazılmış ve `main`'e girmiş değişiklikler tutulur.

## [1.0.0] — gönderildi 2026-11-28 (Build 1, inceleme: Waiting for Review)
İlk sürüm. Tamamen çevrimdışı; hesap, reklam, satın alma ve veri toplama yok.

### Eklendi
- Klasik Düello: 3×3 tahta, 12 saniyelik sayaç, Kolay/Orta/Zor botlar.
- Ters Kadraj (iki filmin ortak oyuncusu) ve Sinefil Konsept (tema × tür).
- Günün Kadrası: herkese aynı 9 kare, UTC gününe göre tek hak, spoilersız paylaşım kartı.
- 1.040 film ve dizi, EN + TR hızlı başlık araması, çevrimdışı çalışma.
- Salon Işığı (ambiyans ayarları), TR/EN arayüz.

### Mağaza
- Ad: `Crosscut: Cinema Duel` (EN) / `Crosscut: Sinema Düellosu` (TR). Alt başlık: `Two clues. One film.` / `İki ipucu. Tek film.`
- Kategori: Games → Trivia + Puzzle. Yaş: 4+. Fiyat: ücretsiz, 174 ülke (Çin anakarası hariç). Yayın modu: manuel.
- Mağaza notu (What's New):
  - EN: `First release. Duels against Easy, Medium and Hard bots, Reverse Frame, Daily Reel, Auditorium Ambience.`
  - TR: `İlk sürüm. Kolay, Orta ve Zor botlarla düello, Ters Kadraj, Günün Kadrası, Salon Işığı.`

### Bilinen kısıtlar (1.0.1'e bırakıldı)
- Eski düz 3×3 uygulama ikonu (yeni klaket ikonu 1.0.1'de).
- Standart çizgi ikon avatarlar; yeni portre avatarlar 1.0.1'de.

## Sürüm taslakları (yalnızca not; kapsamın asıl kaynağı yol haritasıdır)

### [1.0.1] — hazırlanıyor
- Mağaza notu taslağı: EN `New app icon and character portraits. Faster opponent picker. Small fixes.` / TR `Yeni uygulama ikonu ve karakter portreleri. Daha hızlı rakip seçimi. Küçük düzeltmeler.`

### [1.1.0] — planlandı
- Mağaza notu taslağı: EN `Play friends online with a room code.` / TR `Oda koduyla arkadaşlarınla çevrimiçi oyna.`
- Yayın öncesi zorunlu: App Privacy, yaş derecelendirmesi, inceleme notları (oda kodu/test yolu), `/privacy` metni ve mağaza metnindeki "hesap yok, tamamen çevrimdışı" ifadeleri güncellenir.
