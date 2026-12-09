# 02 — BRAND, ART DIRECTION, AUDIO, HAPTICS & UX CONSTITUTION

## 1. Marka Kimliği ve Sanat Yönetimi
Crosscut; gürültülü mobil arcade klişelerinden uzak, **Apple TV+, NYT Games ve bağımsız sinema (Criterion/A24)** çizgisinde duran, sakin ve özgüvenli bir oyun stüdyosu estetiği taşır.
- **Tasarım İlkesi ("Sessiz Lüks & Editoryal Netlik"):** Ekranda süs yoktur; her piksel oyuncunun 12 saniyelik kararını netleştirmek için oradadır.
- **Ses ve Metin Tonu:** Kısa, keskin, sinema kültürüne hâkim. Yalvaran, aşırı ünlemli veya jenerik oyuncu klişeleri yasaktır.

---

## 2. Renk Sistemi ve Semantik Tasarım Token'ları
Tüm web, iOS ve gelecek Android bileşenleri renkleri ham hex olarak değil, tek merkezdeki tasarım token'larından tüketir.

| Token Rolü | Değer | Kullanım Kuralı |
| :--- | :--- | :--- |
| `bg.oled` / `bg.web` | `#000000` / `#0A0A0C` | Ana sahne zemini. Çamurlu gri-mor tonlar yasak. |
| `surface.primary` | `#141416` | 3×3 tahta hücreleri ve temel kartlar; gölge yerine tonla ayrılır. |
| `surface.elevated` | `#1C1C1E` | Aktif/seçili hücre, modal/sheet ve arama alanı. |
| `border.subtle` | `#2C2C2E` | `1px` saç inceliğinde yapısal sınır çizgileri. |
| `text.primary` | `#F5F5F7` | Başlıklar, film adları ve ana okunabilir metin. |
| `text.secondary` | `#8E8E93` | Alt başlıklar, yardımcı etiketler, eksen ipucu desteği. |
| `text.muted` | `#48484A` | Pasif durumlar ve ikincil kılavuzlar. |
| `accent.amber` | `#FF9F0A` | **Tek birincil sinyal:** Ana aksiyon (`RAKİP BUL`), aktif sıra, kazanan hat. |
| `marker.secondary` | `#38BDF8` *(kontrollü)* | İki taraflı tahtada yalnızca ikincil oyuncu ayrımı gerektiğinde, düşük gürültüyle. |
| `state.success` / `state.danger` | Düşük doygunluklu net yeşil / mat mercan-kırmızı | Yalnızca doğru/yanlış hamle ve kritik hata bildirimleri; neon parlaklık yok. |

---

## 3. Logo, İkonografi ve Fiziksel/Dijital Varlık Kilidi
- **Logo Kilidi (Zorunlu):** Nihai logo kullanıcı tarafından kilitlenmeden ajan mevcut logoyu kafasına göre değiştiremez, yeni logo varyasyonu üretemez veya kod içinde alternatif amblem uyduramaz.
- **Çoklu Platform İkon Standardı:**
  - **iOS (`1024×1024`):** Apple `squircle` maskelemesine uygun güvenli iç boşluk; köşeye yapışan veya dışarı taşan iğne uçlar yasak.
  - **Gelecek Android (Adaptive Icon):** Ön plan ve arka plan katmanları ayrı hazırlanır; dairesel, kare ve damla maskelemelerinde merkezdeki form asla kesilmez.
  - **Web:** `icon.svg` / `favicon.ico` (16/32/48), `apple-touch-icon` ve üç OG kartı (`public/og/`, TR+EN) aynı marka sistemini kullanır.
  - **Marka Anayasası (v1.0):** Marka özü, 4 tasarım ilkesi, ses tonu, logo koruma kuralları ve kabul kriterleri tek sayfada `docs/brand/BRAND_SYSTEM.md`'dedir. `brand-tokens.json` v2; semantik renk + WCAG çiftleri, tipografi, geometri, hareket, ses/haptik ve platform boyutları bloklarını taşır. 4 resmi lockup (Symbol, Horizontal, Stacked, Wordmark; dark/light/mono) `assets/brand/lockups/` altında aynı hattan üretilir, `src/tests/brand-system.test.ts` kontrast, saydamlık, viewBox/clearspace taşması ve bayt-bayt tekrar üretilebilirliği doğrular. Hareket: hamleyi bloke eden geçiş en çok 250 ms (`blockingMaxMs`); 360 ms `emphasis` yalnızca engellemeyen anlarda kullanılır.
- **Tek kaynak (kilitli logo):** Onaylı logonun tek kaynağı `assets/brand/brand-tokens.json` + `scripts/build-brand-assets.mjs`'tir (`npm run assets:brand`). Tüm SVG/PNG/ICO çıktıları parametrik vektörden doğrudan hedef boyutta çizilir, elle düzenlenmez, raster'dan küçültülmez. iOS AppIcon köşesiz ve alpha'sız (RGB) üretilir; 24 px ve altı favicon deliksiz `micro`, 40 px ve altı `compact` varyant kullanır. `src/tests/brand-assets.test.ts` boyut, alpha, token rengi, 45° kesim ve bayt-bayt tekrar üretilebilirliği doğrular. Renk/geometri değişikliği önce tokenda yapılır, hat yeniden çalıştırılır. Mağazadan açılan alternatif uygulama ikonları (Light/Noir/Gold/Tech) aynı geometriyle, tokendaki `variants` renk yollarından üretilir; elle çizilmez.
  - **Merch & Sticker:** Tek/iki renkte serigrafiye ve `die-cut` kesime dayanıklı, kalın ve temiz kütleli vektör standardı korunur.
- **İkon Ailesi Birliği:** Tüm arayüzde tek bir ikon kütüphanesi, tek bir çizgi kalınlığı (`stroke-width`) ve tek bir köşe yarıçapı dili kullanılır.

---

## 4. Anti-AI-Slop, Görsel Asset ve Doku Koruma Kalkanı
Yapay zekâ şablonu hissettiren her görsel, metin ve etkileşim kalıbı sert biçimde yasaktır:

### Yasaklı UI ve Metin Kalıpları
- Gereksiz `backdrop-blur` / glassmorphism, çok renkli neon gradient kenarlıklar, kart arkası parlayan gölgeler (`box-shadow` glow), amaçsız `animate-pulse` / `animate-bounce` hareketleri.
- Oyun ekranını SaaS kontrol paneline çeviren 4'lü analitik özet kutuları, her satırın başına dizilmiş rastgele ikonlar, renkli `pill badge` yağmuru, başlık ve butonlarda emoji kullanımı.
- Yapay reklam metinleri ("Sinema tutkununu serbest bırak!", "Eşsiz yolculuğa hazır mısın!" vb.).

### Asset ve Doku Sınırı
- **Kafaya göre SVG/illüstrasyon yasağı:** Ajan, açık onay olmadan karmaşık inline SVG illüstrasyonu, maskot, rozet çizimi veya rastgele raster görsel üretemez.
- **Ucuz sinema klişesi yasağı:** Okunabilirliği bozan ağır film greni, sahte projektör titremesi, CRT tarama çizgisi, aşırı vignette veya parlak metal dokusu yasaktır. Hissiyat; doğru boşluk, keskin tipografi, basma tepkisi (`press state`), ses ve haptikle kurulur.
- **Sıfır Pop-up Yığılması:** Maç başında, hamle arasında veya maç sonunda oyuncunun önüne üst üste 2–3 modal yığılmaz; her bildirim sahne içinde tek ve sakin bir akışta verilir.

---

## 5. Tipografi, Hareket ve Mikro-Etkileşim
- **Sıfır Kayma (`tabular-nums`):** 12 saniyelik geri sayım, skor, seri ve Elo rakamları sabit genişlikte akar; saniyeler değiştikçe yanındaki metinler titremez.
- **Hareket Bütçesi:** Geçişler `150–250 ms` aralığında, tok ve keskindir (`ease-out` / sönümlü yay). Oyuncunun bir sonraki hamlesini bloke eden uzun kutlama animasyonu veya konfeti patlaması yasaktır.
- **Uzun Başlık Dayanıklılığı:** Uzun film adları ve eksen başlıkları hem TR hem EN sürümde satır kırılımı, iki satır sınırı ve güvenli kısaltma ile test edilir; hücre sınırından dışarı taşamaz.

---

## 6. Ses Yönetimi ve Haptik Tasarımı
Hissiyat, oyuncunun "bu oyun gerçek bir stüdyodan çıkmış" demesini sağlayan en sessiz imzadır.

### Ses Politikası
- **Altın Kural (Arka Plan Müziğine Tam Saygı):** Crosscut, oyuncunun arka planda dinlediği Spotify, Apple Music veya podcast sesini **asla kesmez ve kısmaz**.
  - **iOS:** `AVAudioSession` kategorisi `ambient` (+ `mixWithOthers`) disiplininde kalır; donanım sessiz anahtarına %100 uyar.
  - **Gelecek Android:** Ses odağı (AudioFocus) talep edip müziği durdurmaz; kısa efektler arka plan sesine saygılı çalınır.
  - **Web:** Ses motoru yalnızca ilk kullanıcı etkileşimi sonrası uyanır; tarayıcı otomatik oynatma hataları sessizce yönetilir.
- **Ses Kimliği:** Ucuz "bip/boing" efektleri yerine mekanik ve sinematik dokular kullanılır:
  - *Hücre seçimi:* Kuru, kısa mekanik klik.
  - *Doğru film kilidi:* Tok klaket kapanışı / sıcak düşük frekanslı kilit sesi.
  - *Yanlış hamle / süre bitişi:* Kulak tırmalamayan kısa mat kesilme.
  - *Son 3 saniye:* Panik yaratmayan, düşük sesli mekanik saat/projektör tik ritmi.
  - *Maç galibiyeti:* Kısa, ağırbaşlı, sinematik kapanış akoru.
- **Teknik Ses Standardı:** Tüm ses efektleri ses yüksekliği (LUFS/peak) açısından dengelenir, tıkırtısız (`zero-crossing` temiz) kesilir, hafif dosya formatında tutulur ve üst barda tek dokunuşla kapatılabilir.

### Haptik Politikası (iOS & Gelecek Android)
Titreşim yalnızca karar anlarını vurgular; her dokunuşa rastgele haptik konmaz:
- *Hücre seçimi / sekme geçişi:* Hafif darbe (`UIImpactFeedbackGenerator.light`).
- *Doğru kilit:* Başarı bildirimi (`UINotificationFeedbackGenerator.success`).
- *Yanlış hamle / süre aşımı:* Kısa hata darbesi (`UINotificationFeedbackGenerator.error`).
- *3'lü galibiyet hattı:* Kontrollü çift darbeli kapanış.
- *Ayarlar:* Oyun içinden tek dokunuşla kapatılabilir; sistem haptik tercihine saygı gösterir.

---

## 7. Platform-Özgün UX ve Cihaz Ergonomisi
Web, iOS ve gelecek Android aynı oyunu sunar ama **ekran klonlanmaz**; her platform kendi doğal ergonomisiyle çalışır.

| Platform / Form | Öncelikli Deneyim Standardı |
| :--- | :--- |
| **iOS (Native)** | Tek elle başparmak ergonomisi (`thumb-zone`), native alt sayfalar (`sheet`), kaydırarak geri dönüş, `UIActivityViewController` paylaşım kartı, Dynamic Island & Home Indicator güvenli alanları. |
| **Gelecek Android (Native)** | Sistem geri hareketi (`predictive back`) uyumu, ekran kenarı çakışmasız `edge-to-edge` güvenli alanlar, en az `48×48 dp` dokunma hedefleri, farklı ekran oranlarında taşmasız 3×3 matris. |
| **Mobil Web (Safari / Chrome)** | Sanal klavye açıldığında `100dvh` / `visualViewport` ile kırılmayan yerleşim, `16px+` girdi yazı boyutu (iOS Safari otomatik yakınlaştırma engelleyici), linkle 3 saniyede özel odaya giriş. |
| **Masaüstü Web** | Sol sütunda başlık/mod/aksiyon, sağ sütunda kaydırmasız 3×3 matris; arama açılınca otomatik odak, ok tuşları + `Enter` ile seçim, `Esc` ile anında iptal, net ama abartısız hover geçişleri. |

### Kritik Mobil Kural — Klavye Açıkken Bağlam Koruması
Oyuncu mobilde bir hücreye dokunup film yazmaya başladığında açılan sanal klavye, **hangi iki ipucunun kesişimine cevap aradığını ve 12 saniyelik geri sayımı asla kapatamaz**. Kesişen iki ipucu etiketi ve kalan süre, arama çubuğunun hemen üstünde sabit ve tek bakışta okunabilir kalır.

### Kademeli Açılım, Sheet Ergonomisi ve Yıkıcı Eylem Hijyeni
- **Alt Sheet Davranışı (`SheetHandle`):** Mobilde tutamaç parmağı `1:1` izler ve bırakıldığında hız izdüşümüyle (`dy + v*160`) kapanıp kapanmayacağına karar verir; masaüstünde sheet yerine ortalı modal pencere açılır; `prefers-reduced-motion` açıkken geçiş süresi `0` olur.
- **Yıkıcı Eylemlerin Konumu:** Hesap ve veri silme çalışır ve erişilebilir olmalıdır ancak ilk ekranda çıplak durmaz: en az 3 seviye derinde (`Profil/Ayarlar → Hesap ve Veri Yönetimi → Gelişmiş / Hesabı Kapatma`), dış etiketi sakin ve nötr renkte sunulur; **"Oturumu Kapat" ile "Hesabı Sil" asla yan yana durmaz**.
- **Silme Bariyeri:** Hesap kapatma akışı önce yumuşak alternatifleri (oturum kapatma, bildirim kapatma), ardından kaybedilecek somut verilerin özetini ve bilinçli onay bariyerini (`SİL` / `DELETE`) sunar.

---

## 8. Erişilebilirlik (Apple Standardı)
- **Hareket Azaltma (`Reduce Motion`):** Sistem ayarı açıkken yaylı/kayan geçişler anlık veya yumuşak solmaya (`opacity`) iner.
- **Renk Körlüğü Güvenliği:** Renk hiçbir zaman tek anlam taşıyıcı değildir; `X` / `O` şekilleri, ikonlar ve açık metin etiketleri her zaman rengi destekler.
- **Kontrast:** Tüm ana metinler WCAG AA (hedef $\ge 7:1$ AAA, ikincil metinler $\ge 4.5:1$) kontrastını sağlar; kehribar buton üzerinde daima koyu metin (`#000000` / `#0A0A0C`) kullanılır.
- **Dinamik Yazı Boyutu & Ekran Okuyucu:** Sistem yazı boyutu büyütüldüğünde 3×3 ipuçları ve butonlar kırılmaz; VoiceOver / TalkBack için her hücre *"Satır 1, Sütun 2: Tarantino ve 2000'ler, boş"* biçiminde anlamlı okunur.

---

## 9. Ekran Denetim Kapısı ve Canlı Güncelleme Kuralı
Ajan herhangi bir UI, ses veya asset değişikliğini teslim etmeden şu 6 testi geçirir: (1) 3 saniye anlaşılabilirlik, (2) mobilde klavye açıkken iki ipucu + süre görünürlüğü, (3) `tabular-nums` stabilitesi, (4) arka plan müziği kesilmeme testi, (5) Anti-AI-Slop taraması, (6) boş/hata/kopma ekranı sakinliği.

Yeni bir ses efekti, haptik kalıbı, tema token'ı, kozmetik kalemi veya erişilebilirlik kuralı eklendiğinde ajan bu değişikliği doğrudan `02_BRAND_ART_AUDIO_AND_UX.md` içine işler.
