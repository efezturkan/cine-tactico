# Crosscut `v1.0.1` Bütüncül Sanat Yönetimi & Varlık Sistemi (v3 — Anti-Slop Rehberi)

> **Sanat Yönetimi Ekseni:** *Letterboxd / Criterion* (35mm editoryal ciddiyet) × *NYT Games / Knotwords* (renk-bloklu net oyun geometrisi) × *Chess.com* (kişilikli rakip sıcaklığı).

---

## 1. İptal Edilen Hatalar (Asla Geri Getirilmeyecek)

1. **4-Uçlu AI Yıldızı (`✦`) Yasağı:** Kelime markasına (`CROSS·CUT`), biletlere, alevlere veya mod ikonlarına `✦` koymak "AI Copilot / SaaS" sinyali verdiği için tamamen yasaklandı. Crosscut'ın görsel metaforu **dik açı kesişimi (`×` / `+`), 45° klaket şeridi ve 35mm perfore karedir**.
2. **2013 Tarzı Plastik Vektör Gradyan / Perçin Yasağı:** Düz lineer gri-mavi gradyanlı "programcı SVG'si" uygulama ikonu silindi (`DESIGN_SYSTEM.md` Madde 22: sahte plastik gölge ve kart bevel'ı yasaktır).
3. **Dijital Parlaklık (Airbrush) Uyumsuzluğu:** Portrelerdeki aşırı doygun dijital boyama parlaması **Kodak 2383 Mat 35mm Film Baskısı LUT** (`%12–17` doygunluk dizgini + mat siyah taban `RGB(10,11,14)` + `%2.2` gümüş halojenür gren) ile `#0B0D12` arayüzle aynı film banyosuna çekildi.
4. **Broşür Tarzı OG Paylaşım Kartı Yasağı:** Özellik maddeleri sıralayan sıkıcı sosyal kart yerine **Zeigarnik Etkisi** kullanan canlı soru kancası (`D. Villeneuve × Amy Adams = ? [00:08]`) tasarlandı.

---

## 2. Varlık Envanteri (`docs/updates/v1.0.1/asset-pack/`)

- **`brand/`**
  - `icon-option-1-3A-remastered-1024.png` — Dokulu Klaket + 3×3 (`Unsharp Mask` + Koyu Mod kenar kontrastı kalibreli)
  - `icon-option-2-editorial-cut-1024.png` — *Apple Notes / NYT Games × Saul Bass* tam-taşma (ikonun kendisi klaket!) yüksek kontrastlı editoryal ikon (Apple PPO A/B testi adayı)
  - `icon-option-3-3B-tactile-1024.png` — 2.5D Fiziksel Oyun Taşları (`Unsharp Mask` kalibreli, Apple PPO A/B testi adayı)
  - `favicon-32.png` — `32×32` web sekme ikonu
  - `splash-2732x2732.png` — Eski `CINE·XOX` hatasını temizleyen, Apple HIG uyumlu saf tipografik `CROSS ▪ CUT` açılış ekranı
  - `og-image-1200x630.png` — WhatsApp / X / iMessage / Reddit için çözülmemiş kare kancalı paylaşım kartı
- **`CinemaIcons.tsx` & `icons-svg/`** — 12 saf geometrik sinema amblemi ve çift-durumlu alt bar ikonu (`modeClassic`, `modeReverseCast` 90° kesişen iki 35mm şerit, `modeCineConcept` 3 gözlü 35mm makara, `modeDailyTicket` perfore koçan, `navSelect` `2×2` kadraj ızgarası, `navHome`, `navRoom`, `navProfile`, `brandPip`, `streakFlame`).
- **`avatars-35mm/`** — Kodak 2383 mat 35mm baskı LUT + `y=%43` göz hizası uygulanmış 12 adet `256×256` WebP (`151.7 KB` toplam).
- **`proofs/`** — 3 adet tam çözünürlüklü stüdyo denetim paftası (`01..03`).
