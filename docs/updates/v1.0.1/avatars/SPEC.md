# v1.0.1 Sinema Karakter Portreleri & Rakip Seçimi — Teknik Spesifikasyon

> **Uygulandığı Dal:** `feat/v1.0.1-cinema-avatars` (`d6ec759` — `687b1bf` + `e5ead5c` + `d6ec759`)
> **Durum:** Kodlandı, piksel kenar boşlukları otomatik kırpıldı (`138.6 KB` tam-taşma WebP), WCAG klavye/odak ve `DESIGN.md` token denetiminden geçirildi, 43/43 test paketi ve canlı `out/` derlemesi doğrulandı. v1.0 App Store gönderimi tamamlandıktan sonra ek bireysel varlık sertleştirmesi/envanterleme için de hazırdır.

---

## 1. Neden Bu Yön Seçildi? (Tasarım Kararı & İptal Edilen Yönler)

- **İptal edilen yönler (tekrar denemeyin):**
  - *Altın emaye / bilet perforasyonlu 35mm mühürler & madalyonlar:* Kartı dekorasyona boğup yapay "AI altın" hissi yarattığı ve botları karakter yerine cansız eşyalara indirgediği için reddedildi.
  - *Monokrom gri editoryal büstler:* Hiyerarşisi temizdi ancak fazla ciddi ve soğuk kaldığı için elendi.
- **Onaylanan yön:**
  - **Netflix / Disney+ profil ikonu mantığında** yakın plan (omuz/yüz kadrajlı), 2D guaj/mürekkep editoryal çizim dilinde, sıcak 35mm projeksiyon ışıklı ve kırık film banyosu arka planlı **12 özgün sinema arketipi**.
  - **Rakip Seçimi (`OpponentPickerSheet.tsx` — Yaklaşım B):** `Kolay` / `Orta` / `Zor` yan yana 3 `squircle` portre + son seçilen zorluğun ön-seçili gelmesi + altta seçili rakibin unvanı, oyun tarzı, tam repliği ve varsa geçmiş sicili + tek büyük `KARŞILAŞ` butonu (1 tıkla maça giriş korunur).

---

## 2. 12 Karakter Eşleşme Tablosu (`AVATAR_OPTIONS`)

| `avatarId` | Kaynak Pafta (`col, row`) | Arketip (TR / EN) | Atanan Bot (`boards.ts`) | Arka Plan Tonu |
|---|---|---|---|---|
| `avatar_popcorn` | `sheet-1 (0, 0)` | Biletçi / Usher | `PatlamisMisirci` (Kolay) | `#8F6328` |
| `avatar_3dglasses` | `sheet-1 (1, 0)` | Matineci / Matinee | `PopcornCanavari` (Kolay) | `#5E1D28` |
| `avatar_ticket` | `sheet-2 (0, 0)` | Gezgin / Regular | `SeansGezgini` (Kolay) | `#284637` |
| `avatar_noir` | `sheet-1 (2, 0)` | Dedektif / Detective | `FincherDedektif` (Orta · 1090) | `#1C3B43` |
| `avatar_totem` | `sheet-2 (1, 0)` | Stratejist / Strategist | `NolanZihni` (Orta · 1110) | `#243244` |
| `avatar_scifi` | `sheet-1 (0, 1)` | Seyyah / Wanderer | `DuneSeyyahi` (Orta · 1150) | `#7E3D24` |
| `avatar_oscar` | `sheet-2 (2, 0)` | Tahminci / Pundit | `AltinMakaraAvcisi` (Orta · 1080) | `#6A5129` |
| `avatar_vhs` | `sheet-1 (1, 1)` | Kasetçi / Clerk | `TarantinoKult` (Zor · 1340) | `#524B22` |
| `avatar_lens` | `sheet-1 (2, 1)` | Auteur / Auteur | `KubrickBakisli` (Zor · 1360) | `#282038` |
| `avatar_director` | `sheet-2 (1, 1)` | Klaketçi / Archivist | `ScorseseAilesi` (Zor · 1290) | `#4A2B21` |
| `avatar_actor` | `sheet-2 (0, 1)` | Jüri / Juror | `BesYildizEfsanesi` (Zor · 1390) | `#5B2C3C` |
| `avatar_camera` | `sheet-2 (2, 1)` | Makinist / Projectionist | *(Oyuncu Özel)* | `#203245` |

- **Geriye uyumluluk:** İlk 8 ID v1.0 `localStorage` profilleriyle %100 uyumludur; ek veri göçü gerektirmez.
- **Bütçe:** 12 adet `256×256` WebP dosyası toplam **`133.7 KB`** yer kaplar (`avatar-integrity.test.ts` dosya başı `< 35 KB` ve benzersiz bot atamasını kilitler).

---

## 3. Üzerine Geliştirme Yapacak Ajanlar İçin Kurallar

1. **Kaynak dosyalar:**
   - Yüksek çözünürlüklü master çizimler: `masters/sheet-1-approved.jpg` ve `masters/sheet-2-approved.jpg`.
   - Yeniden dilimleme betiği: `node docs/updates/v1.0.1/avatars/slice-avatars.mjs`.
   - Görsel kanıtlar: `previews/12-avatars-sheet.jpg` ve `previews/live-app-screens.jpg`.
2. **Yeni karakter eklenecekse:**
   - Mutlaka `masters/sheet-1-approved.jpg` referans gösterilerek aynı 2D editoryal guaj/mürekkep çizim dili, yakın yüz/omuz kadrajı (yüz yüksekliği karenin `%60–70`'i, `36px`'te net okunur siluet) ve kırık 35mm arka plan paleti korunmalıdır.
   - Gerçek aktör/yönetmen portresi veya telifli film karakteri kesinlikle kullanılmaz (`AGENTS.md` Madde 6).
3. **Değişen kod dosyaları (`feat/v1.0.1-cinema-avatars` @ `687b1bf`):**
   - `public/avatars/avatar_*.webp` (12 dosya)
   - `src/components/ui/AvatarIcon.tsx`
   - `src/components/OpponentPickerSheet.tsx`
   - `src/components/HomeScreen.tsx`
   - `src/features/profile/components/ProfileModal.tsx`
   - `src/features/multiplayer/components/MatchFoundModal.tsx`
   - `src/types/profile.ts`
   - `src/data/boards.ts`
   - `src/tests/avatar-integrity.test.ts`
