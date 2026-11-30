# Crosscut `v1.0.1` Güncelleme Çalışma Merkezi (Multi-Agent Hub)

> **Adlandırma (2026-11-30):** Bu klasör artık **1.0.0** çalışma arşividir (eski "v1.0.1"); online eşleşme 1.0.1'dir (`docs/updates/v1.1.0/`). Klasör adı bilerek değişmedi. Güncel durum: `docs/roadmap/AGENT_HANDOFF.md`.
>
> **Tüm Ajanlar İçin Ortak Rehber (Ajan · Cursor · Antigravity)**
> - **v1.0 Durumu (`main` = `d34312a`):** App Store Connect inceleme sürecinde. v1.0 onaylanıp yayınlanana kadar `main` üzerindeki takip edilen (tracked) dosyalara dokunmayın ve `git push` çalıştırmayın.
> - **v1.0.1 Durumu:** Onaylanan tasarımlar, yüksek çözünürlüklü master kaynaklar, tekrar çalıştırılabilir betikler ve hazır kod dalı bu klasör altında tutulmaktadır. Geçmişte elenen tüm taslaklar (altın madalyonlar, monokrom büstler, elenen ikon açıları 2/4/5) kafa karışıklığı yaratmaması için tamamen silindi.

---

## Klasör Yapısı

```text
docs/updates/v1.0.1/
├── README.md                                 # Bu dosya — v1.0.1 çalışma merkezi özeti
├── app-icon/                                 # v1.0.1 App Icon çalışması (Bakış 1 & Bakış 3 finalistleri)
│   ├── finalists-comparison.jpg              # 1A, 1B, 3A, 3B ince detay + 60px koyu/açık ekran + 40px App Store testi
│   ├── raw-finalists-sheet.jpg               # 4'lü yüksek çözünürlüklü ham kaynak pafta
│   ├── apply-icon.mjs                        # Seçilen ikonu tek komutla iOS + public/ hedeflerine basan betik
│   └── masters-1024/                         # 1024×1024 tam-taşma (full-bleed), alfa kanalsız RGB master PNG'ler
├── asset-pack/                               # Tam Görsel Varlık Paketi (3A-v2 Vektör İkon, CROSS✦CUT Splash, OG Kart, Özel Simgeler, v2 Portreler)
│   ├── SPEC.md                               # Envanter raporu, tasarım kararları ve onay sonrası uygulama planı
│   ├── CinemaIcons.tsx                       # 14 özel sinema/oyun amblemi ve çift-durumlu gezinme simgesi (React bileşeni)
│   ├── brand/                                # app-icon-3A-precision-v2-1024.png, splash-2732x2732.png, og-image-1200x630.png, favicon-32.png
│   ├── icons-svg/                            # Tüm özel simgelerin ve 3A-v2 ikonun ham SVG kaynakları
│   ├── avatars-v2/                           # Göz ekseni hizalanmış ve 36px kontrastı açılmış 12 adet 256×256 WebP
│   └── proofs/                               # 4 adet yüksek çözünürlüklü yan yana onay paftası (01..04)
│       ├── 1A-clapper-viewfinder-x.png       # Bakış 1A: Klasik Sahne Klaketi & Vizörlü Altın ×
│       ├── 1B-clapper-snap-x.png             # Bakış 1B: Dinamik Klaket Vuruşu & X/O Işık İzi
│       ├── 3A-clapper-grid-flat.png          # Bakış 3A: Klaket Gövdesinde Düz 3×3 Diyagonal Zafer
│       └── 3B-clapper-grid-tactile.png       # Bakış 3B: Perspektifli Klaket & 3D Oyun Taşları
├── avatars/                                  # 12'li Netflix-tarzı Sinema Karakter Portresi + 3'lü Rakip Seçimi
│   ├── SPEC.md                               # Karakter eşleşme tablosu, tasarım kuralları ve genişletme rehberi
│   ├── slice-avatars.mjs                     # Master paftalardan 12 adet 256×256 WebP üreten deterministik betik
│   ├── masters/                              # Yüksek çözünürlüklü onaylı çizim paftaları (stil ve dilimleme kaynağı)
│   │   ├── sheet-1-approved.jpg
│   │   └── sheet-2-approved.jpg
│   └── previews/                             # Doğrulama paftaları ve canlı uygulama ekran görüntüleri
│       ├── 12-avatars-sheet.jpg              # 12 karakterin 108px · 74px · 36px ölçek kontrolü
│       └── live-app-screens.jpg              # Gişe, Rakip Seçimi (390×844 & 375×667 SE) ve Profil ekranları
└── launch-videos/                            # Mağaza & sosyal medya lansman videoları (Hyperframes 60fps + ses)
    ├── launch-tr-9x16-directors-cut.mp4      # 9:16 Dikey Türkçe (1080×1920, 21.0 sn — Reels / TikTok / Shorts)
    ├── launch-tr-share-copy.txt              # Türkçe paylaşım metni
    ├── launch-en-16x9.mp4                    # 16:9 Yatay İngilizce (1920×1080, 21.5 sn — X / Web)
    └── launch-en-share-copy.txt              # İngilizce paylaşım metni
```

---

## Hızlı İş Akışları (v1.0 Onaylandıktan Sonra)

### 1. Hazır `v1.0.1` Dalını (`feat/v1.0.1-cinema-avatars` @ `d6ec759`) Birleştirme
Hem **12 karakter portresi + 3'lü Rakip Seçimi (`687b1bf`)**, hem **onaylanan `3A` App Icon (`e5ead5c`)**, hem de **tam-taşma piksel kırpımı + WCAG/DESIGN.md token rütuşları (`d6ec759`)** yerel `feat/v1.0.1-cinema-avatars` dalında hazır ve doğrulanmış durumdadır (`npx tsc --noEmit` temiz, `43/43` test paketi PASS, `release-bundle.test.ts` 7/7 PASS):

```bash
git checkout feat/v1.0.1-cinema-avatars
# İncelemek veya üstüne geliştirmek için: detaylar docs/updates/v1.0.1/avatars/SPEC.md içinde

# v1.0 yayınlandıktan sonra main'e almak için:
git checkout main
git merge feat/v1.0.1-cinema-avatars
```

### 2. App Icon Kararı (`3A` Kilitlendi · `1B` v2.0 Platform Yedeği)
- **`v1.0.1` Seçimi (`3A` — Klaket Gövdesinde Düz `3×3` Diyagonal Zafer):** Henüz marka bilinirliği yokken mağazada "video kesme uygulaması" sanılma riskini sıfırlamak ve hem sinema/dizi hem strateji oyunu sinyalini 0,5 saniyede vermek için `3A` seçildi ve `feat/v1.0.1-cinema-avatars` (`e5ead5c`) dalına uygulandı (`ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` + `public/icon-*.png`, 24-bit RGB `hasAlpha: no`).
- **`v2.0+` Platform Evrimi Yedeği (`1B` — Dinamik Klaket Vuruşu `×`):** İleride *Cine2Nerdle* üstü çok modlu sinema/dizi oyun platformuna geçildiğinde, aynı klaket ve renk kimliğini koruyarak tekil `×` çarpışma ikonuna sadeleşmek için `masters-1024/1B-clapper-snap-x.png` saklandı. İkon değiştirmek gerekirse tek komut:

```bash
node docs/updates/v1.0.1/app-icon/apply-icon.mjs <1A|1B|3A|3B>
```

### 3. `v1.0.1` Kapsamındaki Diğer Planlı Küçük İşler
Bkz. `docs/v1.1-tech-debt.md` satır 29–35:
- `"Eden (film, 2024)"` ve `"Formula 1 (film)"` başlık parantez temizliği,
- Lisanslar metni düzeltmesi (`"Film ve kişi verileri ağırlıklı olarak Wikidata (CC0 1.0) kaynaklıdır."`),
- İsteğe bağlı: 18 legacy kişiye Wikidata Q-ID bağlama,
- `05-offline` / `05-cevrimdisi` mağaza ekran görüntüsünün yeni avatar & ikonla tazelenmesi.


---

## Gemini (Antigravity) çıktıları: envanter (29 Kasım)
Hepsi bilinir ve konumları belli. **Kod ve yayın paketine girenler** ile **yalnızca referans olanlar** ayrı tutulur.

| Çıktı | Nerede | Durum |
|---|---|---|
| 3A App Icon (1024 RGB), splash 2732², OG 1200x630, favicon `.ico`, manifest | `public/`, `ios/.../AppIcon.appiconset`, `app-icon/`, `asset-pack/brand/` | **Pakette** (release/v1.0.1) |
| 12 karakter portresi (WebP) + `OpponentPickerSheet` | `public/avatars/`, `avatars/masters`, `avatars/SPEC.md` | **Pakette**; inceleme notunda beyan edildi |
| Tam akış denetim paftaları (`sheet_01..06`, `xray_01..02`) ve 29 ham ekran | `full-flow-audit/` | Referans (paketten hariç) |
| Konsept/karar paftaları, avatar üretim paftaları, canlı doğrulama, denetim raporu `.md`, üreten betikler | `gemini-archive/` (bu turda `~/.gemini/antigravity/brain/...` dışından buraya kopyalandı) | Referans; **önce yalnızca Gemini klasöründeydi** |
| `CinemaIcons` (17 SVG), `avatars-35mm`, BottomNav/wordmark | `asset-pack/` | **Ertelendi (v1.2)**, uygulanmadı |
| Lansman videoları (9:16 TR, 16:9 EN) | `launch-videos/`, `docs/release/launch-pack/videos/` | Yayın sonrası kullanılır (ikon/portre yeni olduğu için 1.0.1 yayınlanınca) |
| Tanıtım filmi çalışmaları (HyperFrames) | `promo/` (118 MB, git'te izlenmiyor) | Yerel; depoya eklenmez, büyük (yedek ayrı) |
| Adalet/kural analiz araçları | `src/tests/analysis-*.ts`, `sim-human-skill.ts`, `docs/product/RULE_DECISIONS.md` | Gate dışı, yeniden çalıştırılabilir |

Not (2026-11-30): mağaza görselleri sonradan 6 EN + 6 TR olarak yenilendi (`docs/release/store`, `1320×2868` ve `1206×2622`). Güncel iş durumu: `docs/roadmap/AGENT_HANDOFF.md`.
