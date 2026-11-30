# Crosscut (Cine-XOX) — Ömürlük Dosya Şeması, Sürüm Yol Haritası ve Yayın Kapısı Anayasası

> **Tek Doğruluk Kaynağı (Single Source of Truth):** Bu belge; Crosscut'ın klasör düzenini, tüm sürümlerinin (`v1.0.0` → `v2.0.0`) kapsam sınırlarını ve her güncellemede istisnasız çalıştırılacak **8 Kapılı Yayın Disiplinini** tanımlar.  
> Otomatik doğrulama komutu: **`npm run gate`** (`scripts/release-gate.mjs`).

---

## 1. Kanonik Dosya ve Klasör Şeması (Nereye Ne Konur?)

Depoda dağınıklığı ve sürüm karışıklığını sonsuza dek önlemek için her dosyanın tek bir evi vardır:

```text
/ (Proje Kökü)
├── AGENTS.md                        # Tüm AI ajanları için stüdyo kuralları ve başlangıç kapısı
├── CHANGELOG.md                     # Yayınlanan her sürümün kaydı + mağaza "What's New" metinleri (EN/TR); kökte tek dosya
├── MASTER_SPECIFICATION_v3.md       # Değişmez oyun kuralları anayasası (hücre çalma yasak vb.)
├── project.yaml                     # Ürün hedefleri, dokunulmaz dosyalar ve aktif MVP dilimi
├── src/
│   ├── core/                        # Saf oyun motoru (rules, validator, session, bot-ai, dailyTier) — UI ve ağ yasak!
│   ├── content/                     # Wikidata (CC0) katalog, arama ve doğrulama katmanı
│   ├── data/                        # Tahtalar, bot profilleri ve statik veri havuzu
│   ├── backend/                     # Çevrimdışı/çevrimiçi soyutlama (ENABLE_ONLINE=0 iken pakete girmez)
│   ├── features/                    # Ekran ve modül katmanları (gameplay, multiplayer, profile)
│   ├── components/                  # Ortak kabuk ve tasarım sistemi bileşenleri
│   ├── config/                      # brand.ts (tek marka kaynağı) ve flags.ts (özellik bayrakları)
│   ├── i18n/                        # TR / EN tam simetrik dil sözlükleri
│   ├── utils/                       # Sürüm damgalı yerel depolama (profileStore, dailyResult, durableStore, audio)
│   └── tests/                       # Motor, anti-cheat, fuzz (fast-check), paket sızıntısı ve UI testleri
├── public/                          # Statik varlıklar, avatarlar ve _headers (CSP / HSTS güvenlik başlıkları)
├── supabase/
│   └── migrations/                  # Yalnızca sıralı, geri alınabilir (.down.sql eşlikli) SQL migration dosyaları
├── scripts/
│   ├── release-gate.mjs             # ÖMÜRLÜK YAYIN KAPISI: şema + bayrak/gizlilik uyumu + tsc + lint + IP + test
│   ├── load-test/                   # Açık kaynak yerel Grafana k6 yük ve güvenlik başlığı testleri ($0 maliyet)
│   └── fetch_wikidata_*.py          # CC0 katalog güncelleme betikleri
└── docs/
    ├── roadmap/                     # ÖMÜRLÜK SÜRÜM YOL HARİTASI VE CHECKLIST MERKEZİ (Bu klasör)
    │   ├── VERSION_ROADMAP_AND_GATES.md
    │   ├── FAME_AND_DIFFICULTY_PLAN.md  # Bilinirlik katmanları, adil tahta şeritleri, bilgi puanı, bot/online zorluk planı
    │   └── AGENT_HANDOFF.md         # Ajan devir kaydı: durum, dal sahipleri, yapılanlar, sıradaki iş, ajan kuralları
    ├── updates/                     # Sürüm bazlı çalışma paketleri, varlıklar ve teknik hazırlık notları
    │   ├── v1.0.1/                  # 3A App Icon, 12 karakter portresi, lansman videoları (hazır dal: feat/v1.0.1-cinema-avatars)
    │   └── v1.1.0/                  # Güvenlik, pil, ölçekleme ve Cloudflare Worker denetim/mimari notları
    ├── design/                      # DESIGN.md ve DESIGN_SYSTEM.md (renk ve tipografi anayasası)
    ├── product/                     # MVP_SCOPE.md, GAME_FEEL.md, DATA_MODEL.md
    ├── architecture/                # DATA_GOVERNANCE.md (temiz oda veri kuralları)
    ├── legal/                       # GIZLILIK_POLITIKASI.md ve PRIVACY_POLICY.md
    ├── release/                     # App Store teslim arşivi: RELEASE_CHECKLIST.md, ASC_RUNBOOK.md (App Store Connect/TestFlight kılavuzu), store/ (vitrin görselleri), launch-pack/
    ├── qa/                          # Geçmiş denetim raporları (salt-okunur arşiv)
    └── strategy/                    # Rakip ve pazar konumlandırma analizleri (salt-okunur arşiv)
```

### Mevcut Depo Şeması Denetim Bulguları (v1.0 Yayınlandıktan Sonra Temizlenecekler)
`v1.0.0` App Store incelemesi tamamlanana kadar `main` dalına dokunulmadığı için aşağıdaki 4 şema pürüzü **`v1.0.1` birleştirmesi sırasında** temizlenecektir:
1. **Kökteki Eski Plan Dosyası:** `PRIVACY_ACCOUNT_DELETION_IMPLEMENTATION_PLAN.md` kök dizinden `docs/legal/` (veya `docs/qa/`) altına taşınacak.
2. **Takip Edilmeyen `promo/` Klasörü:** Resmi videolar `docs/updates/v1.0.1/launch-videos/` ve `docs/release/launch-pack/videos/` altında olduğu için kökteki `promo/` klasörü arşivlenip kaldırılacak veya `.gitignore`'a eklenecek.
3. **Bayat Doküman Uyarısı:** `docs/launch/MOVIE-DATA-AND-LICENSE-AUDIT.md` eski 100 filmli dönemden kalmadır; başına `ARŞİV — Güncel katalog 1.040 yapım (Wikidata CC0)` şeridi eklenecek.
4. **`.DS_Store` Kalıntıları:** `docs/.DS_Store`, `.cursor/skills/.DS_Store` gibi işletim sistemi dosyaları temizlenecek.

---

## 2. Tüm Sürümlerin Yol Haritası ve Kesin Kapsam Sınırları

Her sürüm tek bir net hedef taşır; bir sonraki sürümün özelliği asla bir önceki sürüme sızdırılmaz.

> **Sürüm adlandırma (2026-11-30):** eski "v1.0.1" çalışması 1.0.0'a katlandı; online eşleşme (eski "v1.1.0") **1.0.1** oldu. `docs/updates/v1.0.1/` = 1.0.0 çalışma arşivi, `docs/updates/v1.1.0/` = online (1.0.1) arşivi; klasör adları bilerek değişmedi (`release-gate.mjs` o yolu arar).

| Sürüm | Durum & Dal | Ana Hedef | İçerik & Değişiklikler | Kırmızı Çizgiler (Yasaklar) |
|---|---|---|---|---|
| **`v1.0.0`** | **HAZIR, ONAY BEKLİYOR** (dal: `release/v1.0.0`; Build 1 `main` @ `d34312a`, yerine `1.0.0 (2)`) | İlk App Store Çıkışı (Çevrimdışı MVP) + eski "v1.0.1" paketi | • Yeni `3A` Klaket+3×3 App Icon + 12 WebP karakter portresi + 3'lü Rakip Seçimi<br>• Ters Kadraj tek-kullanım kuralı + sonsuz döngü düzeltmesi + dengeli Zor bot + Foto-Finiş ortalama açıklaması<br>• Sadeleşen sonuç kartı, yanlış cevap ipucu, kalıcı sessiz kip, `botRecord` v1.0→v1.0.1 rekor göçü, `ErrorBoundary` iOS çökme döngüsü koruması<br>• ESLint/tsc temizliği, `public/_headers` (CSP/HSTS), CI lint+IP kapısı, Android `com.crosscutgame.app` hizalaması, katalog başlık/parantez temizliği | `main`'e onaydan önce tek satır kod basılmaz; `SHOW_ONLINE_ROOM = false`; ağ/hesap/veri toplama yok. |
| **`v1.0.1`** | **PLANLANDI** (`docs/updates/v1.1.0/`; eski adı v1.1.0) | Canlı 1v1 Özel Gösterim (Online) + Mimari Temizlik | • `v1.1-tech-debt.md` modül döngüsü temizliği + `DAILY_POOL_VERSION`<br>• **Cloudflare Worker (TypeScript)** sunucu-otoriteli hakem (`src/core` tek kaynak)<br>• Supabase `service_role` yazma + `20261128_v1_1_worker_authoritative_rls.sql`<br>• **Cloudflare Turnstile** (anonim bot kalkanı) + sunucu 12 sn saat kontrolü + IP rate limit<br>• **Zarif Düşüş (Graceful Degradation):** ücretsiz kota (200 eşzamanlı bağlantı) dolarsa \$0 faturayla bota/günlüğe yönlendirme<br>• `PrivacyInfo.xcprivacy`, ASC App Privacy ve `/privacy` güncellemesi + hesap silme akışı | • İstemciye asla doğrulama güveni verilmez; `p_is_stealing` kapalı kalır.<br>• Kart/ödeme sınırı (Spend Cap) açılmaz (\$0 fatura kalkanı).<br>• Gizlilik etiketi güncellenmeden `SHOW_ONLINE_ROOM = true` yapılamaz (`npm run gate` engeller). |
| **`v1.2.0`** | **GELECEK** | Android (Google Play) Lansmanı & Kozmetik Ekonomi | • İmzalı Android AAB (`com.crosscutgame.app`), `minifyEnabled true`, Play Data Safety, 14 gün / 12 testçi kapalı test<br>• İsteğe bağlı kozmetik Makara dükkanı (`SHOW_COIN_ECONOMY`) veya reklamsız destek paketi | • Kozmetikler asla rekabet avantajı vermez (Anayasa Madde 5). |
| **`v2.0.0`** | **VİZYON** | Çok Modlu Sinema Strateji Platformu | • Yeni formatlar (`SHOW_NEW_FORMATS`), 200+ eşzamanlı oda geçildiyse Cloudflare Durable Objects oda motoru, `1B` App Icon evrimi | • Temiz oda IP kuralı (0 poster CDN, 0 IMDb/TMDB puanı) sonsuza dek korunur. |

---

## 3. Ömürlük "8 Kapılı" Sürüm Kontrol Listesi (Her Update Öncesi Zorunlu)

Yeni bir sürüm (`v1.0.1`, `v1.2.0`...) çıkmadan önce sırasıyla bu 8 kapı geçilir. İlk 4 kapıyı **`npm run gate`** tek komutla otomatik doğrular:

### Kapı 1 — Şema, Kimlik ve Bayrak Tutarlılığı (Otomatik: `npm run gate`)
- [ ] `capacitor.config.ts` (`appId`) ve `android/app/build.gradle` (`namespace` + `applicationId`) birebir `com.crosscutgame.app`.
- [ ] `FLAGS.SHOW_ONLINE_ROOM === false` ise: üretim paketinde (`out/`) sıfır Supabase/JWT sızıntısı var.
- [ ] `FLAGS.SHOW_ONLINE_ROOM === true` ise: `ios/App/App/PrivacyInfo.xcprivacy` içinde `NSPrivacyCollectedDataTypes` dolu, App Store Connect App Privacy etiketi ve `/privacy` metni güncellendi.
- [ ] Dokunulmaz dosyalar (`XoxBoard.tsx`, `ShotClock.tsx`, `MatchmakingQueueModal.tsx`) açık kullanıcı onayı olmadan değiştirilmedi.

### Kapı 2 — Statik Analiz ve Kod Kalitesi (Otomatik: `npm run gate`)
- [ ] `npx tsc --noEmit` → **0 hata**
- [ ] `npm run lint` → **0 uyarı, 0 hata**

### Kapı 3 — Temiz Oda Telif (IP) & Tedarik Zinciri Güvenliği (Otomatik: `npm run gate`)
- [ ] `python3 .agents/skills/cine-ip-and-skill-guard/scripts/ip_and_skill_scanner.py` → **0 IP ihlali, 0 skill/Unicode enjeksiyonu**
- [ ] `npm audit --omit=dev` kontrol edildi; üretim çalışma zamanını etkileyen açık CVE yok.
- [ ] `.env.local` veya hiçbir gizli anahtar/token git'te izlenmiyor.

### Kapı 4 — Oyun Motoru, Fuzz ve Paket Testleri (Otomatik: `npm run gate`)
- [ ] `npm run build:ios` (veya online sürümde ilgili build) hatasız tamamlandı (`next dev` kapalıyken!).
- [ ] `npm test` (44+ test süiti: oyun motoru, stres/kaos, `fast-check` property-fuzz, lokalizasyon, `durable-store`, `release-bundle`) **%100 yeşil**.

### Kapı 5 — Geriye Dönük Kayıt & Günün Kadrası Uyumluluğu
- [ ] Önceki sürümden yükselten oyuncunun `cinexox_player_profile` (`PROFILE_SCHEMA_VERSION`), günlük serisi (`dailyStreak`) ve `cinexox_bot_records` verisi silinmiyor, `NaN` üretmiyor.
- [ ] Katalog değiştiyse `DAILY_POOL_VERSION` / `daily-board-golden.test.ts` kontrol edildi; aynı UTC gününde oyuncular arası tahta kayması yok.

### Kapı 6 — Pil Sağlığı, Performans ve Yük Dayanıklılığı
- [ ] `out/` boyutu bütçe dahilinde (< 5 MB ham, < 1 MB Brotli).
- [ ] Arka plana alınınca (`document.hidden`) WebAudio `AudioContext` askıya alınıyor (`suspended`) ve tek oyunculu sayaç tur yakmıyor.
- [ ] Oyun ekranında (`html[data-view="GAME"]`) tam ekran GPU blur/turbulence katmanı çizilmiyor.
- [ ] Web/Worker dağıtımı varsa yerel `k6` duman testi (`scripts/load-test/k6-crosscut.js`) `p95 < 500ms` ve `%0` hata ile geçti; ücretsiz plan tavanında Zarif Düşüş (Graceful Degradation) doğrulandı.

### Kapı 7 — Fiziksel Cihaz, İmzalı Arşiv ve Sürüm Mühürleme
- [ ] Xcode `MARKETING_VERSION` ve `CURRENT_PROJECT_VERSION` (ve Android yayınında `versionCode` / `versionName`) artırıldı.
- [ ] Gerçek iPhone'da 6 kritik akış denendi: (1) Uçak modunda açılış + bot maçı, (2) Günün Kadrası + paylaşım kartı, (3) Türkçe klavye (`ş, ğ, ı, İ, ö, ü, ç`) arama, (4) Sessiz anahtarı + telefon araması dönüşü, (5) Küçük ekran taşma kontrolü, (6) Online sürümde hesap silme.
- [ ] Yayınlanan commit `git tag vX.Y.Z` ile etiketlendi ve Xcode Organizer dSYM arşivi saklandı.

### Kapı 8 — Mağaza, Beyanlar ve Test Erişimi (App Store Connect; elle, hesap sahibi)
Adım adım uygulama `docs/release/ASC_RUNBOOK.md` içindedir; burada yalnızca "yapıldı mı" kontrolü:
- [ ] Mağaza metni (ad, alt başlık, tanıtım, açıklama, anahtar kelime) EN ve TR yazıldı; sayaçlar sınır içinde; ad/alt başlık aynı kelimeyi tekrar etmiyor.
- [ ] Ekran görüntüleri her dil için yüklendi (yuva boyutu: 1206×2622) ve sıra doğru; yeni arayüz değiştiyse görüntüler yenilendi.
- [ ] Gizlilik URL'si her dilde var; App Privacy yanıtı güncel ve **Publish** edildi; yaş anketi, içerik hakları, DSA ve ihracat beyanı güncel.
- [ ] İnceleme notları güncel (yeni özellik / test yolu / oda kodu), iletişimde telefon var.
- [ ] Build seçildi; TestFlight dış grup için Beta App Review bekleniyor/onaylandı; iç grupta tester var.
- [ ] `CHANGELOG.md` sürüm kaydı ve mağaza "What's New" metni (EN/TR) yazıldı.

---

## 4. Dal ve Sürüm Yaşam Döngüsü (Kural)

| Dal | Anlamı | Kural |
|---|---|---|
| `main` | App Store'daki / incelemedeki sürüm | İnceleme sürerken **kilitli**: yalnızca etiketli yayın commit'i. Kod ve paket dosyası değişmez. |
| `feat/vX.Y.Z-*` | Bir sürümün tek özelliği | `main`'den açılır; testleri geçince `release/vX.Y.Z`'ye alınır. |
| `chore/*` | Hijyen, güvenlik, belge | Çalışma zamanı kodu içeriyorsa aynı kapılardan geçer. |
| `release/vX.Y.Z` | Yayına hazırlanan sürüm | Kapı 1-8 yeşil olunca `main`'e alınır, `vX.Y.Z` etiketlenir. |

Kurallar:
1. **Bir çalışma dizini, bir ajan:** Aynı klasörde iki ajan birlikte düzenleme yapmaz. Dal değiştirmeden/stash yapmadan önce `git branch --show-current` ve `git status` bakılır; başka ajanın commit'siz işi stash'lenmez, sahibi commit eder.
2. Başka ajanın doğrulanmamış işi, doğrulanmadan commit edilmez; `npm run gate` (veya `gate:fast` + `npm test`) yeşil olmadan merge yok.
3. Sürüm numarası kuralı: bkz. `docs/release/ASC_RUNBOOK.md` bölüm 1. Kullanıcıya görünen sürüm artar, aynı sürümde her yükleme için build numarası artar.
4. Bir sürüm yayına alındığında: etiket (`git tag vX.Y.Z`), `CHANGELOG.md` yayın tarihi, `RELEASE_CHECKLIST.md` durumu ve bu belgedeki sürüm tablosu güncellenir.
5. İnceleme reddedilirse: yeni sürüm açılmaz; aynı sürümde düzeltme build'i (build+1) yüklenir.
