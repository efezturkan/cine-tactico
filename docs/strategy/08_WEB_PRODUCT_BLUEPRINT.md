# Crosscut Web: ürün planı, site kurgusu, tıklama haritası, E2E (2026-12-02)

Amaç: **kodlamadan önce her karar verilmiş olsun.** `06` (strateji) ve `07` (skill + SEO taban) üstüne kurulur. Kaynaklar: bu turda canlı gezilen/okunan siteler (ortaktakim, MovieGrid, CineNerdle, Framed, Cinematrix/Vulture, Immaculate Grid basın yazıları), canlı `crosscutgame.vercel.app` (mobil + masaüstü), repo kodu ve gerçek katalog sayıları. Kullanılan skill'ler: `site-architecture`, `programmatic-seo`, `analytics`, `contagious` (bu turda yüklendi, aşağıda çıktıları var), `seo-audit`, `competitive-brief` (önceki tur). Güven: **A** görüldü/ölçüldü, **C** çıkarım.

Anayasa değişmez (`AGENTS.md`): hücre çalma yok, poster/IMDb/TMDb alanı yok, çevrimdışı bot çalışır, aynı telefonda sırayla oynama yok, makara penceresi/saat/tahta yapısı yeniden yazılmaz. iOS b5 paketi temiz kalır: **web özellikleri yalnızca `web` hedefinde derlenir.**

---
## 1. Rakip dökümü: ne alıyoruz, nerede geçiyoruz

| Ürün | Ne yapıyor (A) | Bizim aldığımız | Bizim geçtiğimiz |
|---|---|---|---|
| **Immaculate Grid** (Sports Reference) | 9 kare, 9 tahmin, **rarity score** (oyuncuların icadı, SI'a göre günde ~200 bin oyuncu; sahibi bir site satın aldı, oyun yan sayfayı sitenin 3. büyük bölümü yaptı) | Nadirlik puanı = paylaşım yakıtı | Tek başına bulmaca; biz **düello + 12 sn saat** |
| **Cinematrix** (Vulture/Vox) | Aynı mekanik filmde, her karede "% oyuncu aynı filmi seçti", poster açılır, günlük numara | Kare yüzdesi, günlük numara | Posterimiz yok (kural 6); biz "35MM kare kartı" ile açarız, **rakip var** |
| **MovieGrid.io** | Günlük + **mod şeridi**: Today / Yesterday / Off Script / TV Grid / Classic / Deep Cut / Archive; kardeş oyunlar ağı (Pyramid, Reveal, Snake, Globe); Instagram + podcast; TMDB atfı | Mod şeridi, dünün cevabı, arşiv, "Deep Cut" kavramı | Kardeş oyun yok, tek derin oyun; çok oyunculu |
| **CineNerdle** | Puzzles / **Battle** (1v1 film bağlama) / Trivia sekmeleri, Discord + Reddit + Letterboxd + Bluesky topluluğu, hesap | Sekme kurgusu, topluluk kanalları | Battle'ın sürtünmesi (hesap) yerine **davet linki, hesapsız** |
| **Framed** | 4 günlük oyun (Classic/One Frame/Titleshot/Poster), **Arşiv**, "Oscars: topluluk oyu", Letterboxd/TikTok/X/Bluesky, merch (utm'li) | Arşiv, günlük varyantlar, Oscar/yıl sonu içerik, çok kanal | Frame lisansı derdi yok (görsel yok) |
| **Ortak Takım** | Kulüp ikilisi düellosu, `?join=KOD` oda, 6 adımlı tur, günlük arşiv + 28 yazı + 15 rekabet sayfası, sayaçlar, AdSense | Programatik içerik motoru, ilk maçlar hesapsız, oda linki | Dört katman modal yok, TR/EN karışıklığı yok, reklam yok |
| **Callback / Actorle** (iOS) | Günlük + grup/davet, reklam şikâyetleri | Davet = seri koruyucu fikri | Reklamsız, düello |

**Sonuç:** pazar "tek kişilik günlük grid" ile dolu; **1v1 gerçek zamanlı film düellosu** ve **hesapsız davet linkiyle anında oyun** boş. Bu bizim çekirdek iddiamız. Rarity/yüzde ve arşiv "masa bahisleri": olmadan ciddiye alınmayız.

---
## 2. Ürün sütunları ve özellik listesi
Öncelik: **P0** web açılışı için şart, **P1** ilk 30 gün, **P2** sonra. Hedef: **W** web, **I** iOS (b5 temiz; P-I ancak 1.0.1+), **B** ikisi.

| # | Özellik | Hedef | Öncelik | Nasıl (kısa) | Kanıt/gerekçe |
|---|---|---|---|---|---|
| F1 | **Anında oyun**: açılışta tek tuş "Oyna", hesap/izin/modal yok | W | P0 | `/` doğrudan HOME → ilk maç ≤ 2 dokunuş | Ortak Takım'ın 4 katmanı tersi |
| F2 | **Masaüstü kabuğu** (`lg:`): sol ray + merkez 3×3 (max 560 px) + sağ bilgi paneli | W | P0 | `AppShell`; çift oyun bileşeni yok | Canlı sitede masaüstünde telefon sütunu görüldü (A) |
| F3 | **Klavye**: yaz→öneri, ↑↓ seç, Enter onayla, Esc kapat, Tab ile hücre | W | P0 | Mevcut `MovieSearchModal` odak yönetimi | Masaüstü standardı |
| F4 | **Cult Skoru** (nadirlik): oyuncunun seçtiği filmlerin havuz içi nadirlik yüzdeliği → 0-100, yüksek = daha nadir | B | P0 | Motorda `calculateCellRarity` + `rarityPercentile` **zaten var**; yeni veri/sunucu yok. Paylaşım kartına eklenir | Immaculate/Cinematrix'in tek en güçlü paylaşım motoru |
| F5 | **Günlük arşiv** `/daily/` + dünün cevapları | W | P0 | Tahta tarihten deterministik (golden test var); geçmiş günler statik üretilir | MovieGrid Yesterday/Archive, Framed Archive |
| F6 | **Meydan okuma linki** `?c=` (tohum + skor): "Bu tahtada beni geç" | W (+I paylaşımda kalır) | P0 | Sunucusuz; tohum = tahta + gönderenin Cult/kare sonucu | `00` §1 kararı; Ortak Takım `?join` |
| F7 | **Sonuç kartı** görseli (dinamik OG + metin): kare ızgarası, skor, günlük no | B | P0 | Mevcut `DailyShareModal` metni; web'de statik `og/{tarih}.png` önceden üretilir | Wordle ızgarası + rarity |
| F8 | **Mod şeridi**: Klasik Düello · Ters Kadraj · Konsept · Günlük (MovieGrid kurgusu) | B | P0 | Mevcut 3 mod + Daily; ana ekranda tek satır | MovieGrid |
| F9 | **Nasıl oynanır** sayfası + sabit SSS (`/how-to-play`) | W | P0 | İçerik SEO yüzeyi (§6); modal kalır | `seo-audit` bulgu 4 |
| F10 | **Seri + istatistik** (yerel) | B | P1 | Mevcut profil deposu; web'de "Ana ekrana ekle" PWA yönlendirmesi | Retention |
| F11 | **Oda daveti** `/r/KOD`: ev sahibi zorluk seçer, link paylaş, hesapsız anında | W | P1 | Faz 4 (RLS + Turnstile bekler); bot yedeği yok **web'de** | Çekirdek fark |
| F12 | **Açık eşleşme** (benzer Bilgi Puanı bandı) | W | P2 | Faz 4 sonrası | `06` §4 |
| F13 | **Sağ panel**: rakip/bot kartı, hamle geçmişi, süre, kopyalanabilir davet linki | W | P1 | F2 içinde | Spec §3-B |
| F14 | **Rakip modu "Deep Cut"** (yalnız nadir cevaplar puan getirir) | B | P2 | Rarity bonusunu tahta kuralına bağla | MovieGrid Deep Cut |
| F15 | **Yıl sonu "Crosscut Wrapped"** (kişisel özet, yerel hesap) | B | P2 | Yerel istatistikten üret, paylaş | `contagious`: Social Currency |
| F16 | **Çift sayfaları** `/pair/a-b` ve **film/oyuncu sayfaları** | W | P1 | §6 programatik SEO | |
| F17 | **Rapor/engelle + ad filtresi** | W (+I 1.0.1) | P0 (F11 ile) | Çevrimiçi yoksa gerekmez | UGC kuralı |
| F18 | **Dil**: EN varsayılan (`/`), TR `/tr/` | W | P0 | `hreflang`, `x-default` | `seo-audit` bulgu 2 |

**Bilerek yapılmayanlar:** reklam, IAP, poster/frame, hesap zorunluluğu, aynı telefonda sırayla oyun, dizi modları (v1.1+), "yakında" kartı (anayasa + iOS 2.1).

---
## 3. Site kurgusu (`site-architecture`)

```
/                          UYGULAMA (HOME): Oyna, mod şeridi, günlük kartı, alt: SSS + nasıl oynanır özeti
├── /daily                 Bugünün günlüğü (oynat; cevap yok) + arşiv linkleri
│   ├── /daily/archive     Tüm geçmiş günler (liste, sayfalama 50)
│   └── /daily/2026-12-01  O günün tahtası + cevaplar + "N oyuncu" (yalnız gerçek veri varsa)
├── /play/classic          Mod derin linkleri (uygulamayı doğrudan o modda açar)
│   ├── /play/reverse
│   └── /play/concept
├── /r/KOD                 Oda daveti (W, Faz 4)
├── /c/TOHUM               Meydan okuma (tahta + gönderen skoru)
├── /pair/{a}-{b}          Oyuncu çifti: ortak filmler (≥3 film)
├── /films/{slug}          Film: oyuncular, yönetmen, hangi kriterlerde çıkar
├── /people/{slug}         Oyuncu/yönetmen
├── /guides/{slug}         Rehber (haftada 1): "ortak oyuncu bulmanın 8 yolu"…
├── /stats/{slug}          Veri hikâyeleri (haftada 1)
├── /how-to-play  /about  /privacy  /support  /press
└── /tr/…                  Aynı yapı, Türkçe (alt dizin, hreflang)
```
- **Derinlik ≤3 tık**: Ana → Günlük → Arşiv günü; Ana → Rehber → Çift. Hepsi header/footer'dan.
- **URL kuralları:** küçük harf, tire, tarih yalnız `/daily/YYYY-MM-DD` (arşivin doğal anahtarı), slug'lar kök sözcük (`christian-bale`), sondaki `/` yok. Eski `cine-tactico.vercel.app` 308 zinciri korunur.
- **Header (masaüstü, 5 öğe):** Logo · Oyna · Günlük · Arşiv · Rehberler · [Dil]. **Mobil:** mevcut alt gezinme (Box Office / Now Showing / Cinephile Pass) aynen kalır, SEO sayfaları footer + ana sayfa altında bağlanır.
- **Footer:** Oyun (Klasik, Ters Kadraj, Konsept, Günlük) · Keşfet (Arşiv, Rehberler, İstatistikler) · Şirket (Hakkında, Basın, Destek) · Yasal (Gizlilik) · Sosyal.
- **Breadcrumb** her içerik sayfasında (`BreadcrumbList` JSON-LD).
- **Yetim sayfa yok:** her `/pair`, `/films` en az 3 yerden bağlı (arşiv günü, ilgili film, hub).

### 3.1 Tıklama haritası (masaüstü ≥1024 px, ana ekran)
```
┌─ Sol ray ───────┬────────── Merkez ──────────┬────── Sağ panel ──────┐
│ ◉ Crosscut logo │  [Klasik][Ters][Konsept][Günlük]  ← mod şeridi (4)   │
│ ▶ OYNA (birincil)│                            │ Günün Kadrajı #NN     │
│ ◷ Günlük  (nokta)│   3×3 sahne (560 px)       │  [Oyna] 1 hak · UTC 00│
│ ▤ Arşiv         │   kriter başlıkları        │ Seri 🔥 4 / En iyi 9   │
│ ☰ Rehberler     │   hücre → arama modalı     │ Son maç özeti         │
│ ? Nasıl oynanır │                            │ [Arkadaşa meydan oku] │
│ ⚙ Ayarlar · TR/EN│  [Botla oyna ▾ Kolay/Orta/Zor]                       │
└─────────────────┴────────────────────────────┴──────────────────────┘
Footer (ince): Hakkında · Gizlilik · Destek · Sosyal
```
Tıklama hedefleri (id → eylem → sonuç):
- `play-primary` → son kullanılan mod, **bot Orta**, 12 sn düello (≤2 dokunuş, F1)
- `mode-strip-*` (4) → o modu başlat; `daily-card` → günlük (bugün oynandıysa sonuç + paylaş)
- `board-cell-r{n}c{n}` → film arama modalı (mevcut `MovieSearchModal`); klavye: Tab/↑↓/Enter/Esc
- `challenge-friend` → `?c=` linki kopyala (panoya) + OS paylaşım sayfası
- `bot-level` (3) → anında yeniden eşleş, onay istemez
- `rail-archive` → `/daily/archive`; `rail-guides` → `/guides`
- `lang-toggle` → `/` ↔ `/tr/` (aynı sayfa, scroll korunur)
- **Mobil (<1024):** mevcut ana ekran; aynı `play-primary` büyük düğme, mod kartları, günlük kartı (değişmez, `XoxBoard` dokunulmaz).

### 3.2 Ekran bazında çıkış/koşul
| Ekran | Birincil eylem | İkincil | Hata/boş durum |
|---|---|---|---|
| Ana | Oyna | Mod, Günlük, Dil | Çevrimdışı: bot düellosu çalışır, günlük yerel; web'de bağlantı rozeti yok |
| Oyun | Hücre seç → film yaz | Pas/zaman | Süre dolunca hücre boş geçer (mevcut kural) |
| Sonuç | **Paylaş** (skor kartı) | Rövanş · Yeni mod · Arşive git | Beraberlik yok (altın makara) |
| Günlük (oynandı) | Sonuç + paylaş + yarın sayacı | Arşiv | UTC 00:00 geri sayım, tek hak |
| `/c/TOHUM` | "Bu tahtada oyna" | Neden bu skor? | Geçersiz tohum → bugünün günlüğü |
| `/daily/{gün}` | Aynı tahtayı oyna (arşiv) | Cevaplar aç | Gelecek tarih → 404 + bugün linki |

---
## 4. Akışlar (E2E'nin omurgası)
1. **Soğuk ziyaret → ilk maç:** arama/paylaşım → `/` → Oyna → bot maçı → sonuç → paylaş. Hedef ≤ 2 dokunuş, ≤ 15 sn.
2. **Günlük döngü:** `/daily` → tek hak → sonuç kartı (Cult Skoru + ızgara + no) → paylaş → yarın geri sayım.
3. **Meydan okuma:** A bitirir → `?c=` linki → B açar (hesapsız) → aynı tahta, A'nın skoru "geç" hedefi → B sonucu karşılaştırır.
4. **Arşiv/SEO:** Google → `/daily/2026-12-01` → cevapları gör → "Bugünü oyna" → akış 2.
5. **Oda (Faz 4):** ev sahibi `/r/KOD` oluşturur → paylaşır → iki oyuncu hesapsız, zorluk seçili → düello → rövanş.
6. **iOS köprüsü:** web sonuç ekranında App Store kartı (tek dokunuş) + `apple-itunes-app` meta. iOS'ta web linki **yok**.
7. **Geri dönüş:** seri + "Ana ekrana ekle"; iOS'ta yerel bildirim (izin uygulama içi, sunucusuz).

---
## 5. Viral tasarım (`contagious`, STEPPS puanı)
| Sürücü | Kararımız | Puan (0-2) |
|---|---|---|
| Social Currency | **Cult Skoru** ("0.8% oyuncu bunu bilir" havası) + kare kartı; "Deep Cut" rozeti | 2 |
| Triggers | Günlük saat (sabah rutini), her sonuç kartında günlük numara; "Pazartesi Konsept", "Cuma Ters Kadraj" tema günleri | 1 → 2 |
| Emotion | 12 sn baskı, son saniye galibiyeti, altın makara (yüksek uyarılma) | 2 |
| Public | Paylaşılan ızgara + meydan okuma linki (kendi kendini reklam eder); "made with" rozeti yok | 2 |
| Practical Value | Arşiv + cevap açıklamaları, "ortak oyuncu bulma" rehberleri | 1 |
| Stories | Kısa hikâye: "12 saniyede bir film" Reels/TikTok kesitleri; kurucu hikâyesi | 1 |
**Ham skor 9/12 → 8-9.** 10/10'a: Triggers (tema günleri) + Practical Value (rehber/arşiv derinliği) 2'ye çıkmalı. **Trojan Horse testi:** ızgara kartı markasız tek başına anlaşılmıyor mu? (Wordle'da olduğu gibi: kartta "Crosscut #NN" başlığı şart.)

**Soğuk başlangıç (`cold-start-problem`):** atomik ağ = **iki arkadaş**. Zor taraf yok: bot var, ilk maç ağsız çalışır. Ağ etkisi yalnız davet/arşiv karşılaştırmasından gelir. Aşamalar: (1) 50-200 film topluluğu elle (Letterboxd listeleri, r/movies, film Discord'ları), (2) günlük alışkanlık, (3) davet döngüsü. Bu yüzden **ürün hesap istemez**; ağ etkisi olmadan da değer verir.

---
## 6. Programatik SEO (`programmatic-seo`): gerçek sayılarla
Oyun verisi tescilli sayılabilir (kendi katalog + kriter kesişimi), bu en savunulabilir veri sınıfı. **Katalogdan hesaplanan** (868 film, `MOVIES_DATABASE`, `cast` alanı; script oturum klasöründe, 2026-12-02):

| Sayfa tipi | Eşik | Üretilecek sayfa | Not |
|---|---|---|---|
| `/pair/{a}-{b}` oyuncu çifti | ≥3 ortak film | **403** (≥2: 1.487; ≥4: 87) | İlk dalga ≥3 |
| `/people/{slug}` oyuncu | ≥5 film | **269** (≥8: 92) | Yönetmen ≥3: **85** |
| `director × actor` ikili | ≥3 film | **131** (≥2: 478) | "Scorsese ve De Niro filmleri" |
| `/films/{slug}` | tümü | 868 | Yalnızca tahta/kriter + oyuncu; ince kalırsa noindex |
| `/daily/{gün}` | geçmiş günler | günlük +1 | Ana "taze içerik" motoru |
| `/guides`, `/stats` | elle | haftada 1 | Veri hikâyesi (Ortak Takım örneği) |

**Kaliteyi koruma kuralları (ince içerik riski):** her sayfada benzersiz değer (o çifte özgü: ortak filmler, yıl dağılımı, "bu çift hangi tahta kriterinde çıkar", oyunda kaç tahtada kullanıldı); tek paragraf + tablo değil; **≥3 ortak film eşiği** alt sınır; `noindex` ile başla, ilk 50'si indekslenince kalanı aç; sitemap'ler tipe göre ayrı; `lastmod` gerçek.
**Veri notu (önemli):** katalog **2020'lere yığılı** (2020s: 347, 2010s: 152, 2000s: 152, 1990s: 74, 1980s: 41). Bu hem oyun adaleti hem SEO çeşitliliği için Faz 3 veri hijyeninde dengelenmeli. **Zorunlu atıf:** Wikidata CC0; metin alıntısı yok, yalnız olgusal alan.

**Şema (`schema`):** ana sayfa `WebApplication`+`VideoGame` (iOS hedefinde mevcut `SoftwareApplication`); içerik sayfalarında `BreadcrumbList`; rehberlerde `Article`; **FAQPage rich result artık yok**, yine de SSS metin olarak kalır. Doğrulama: tarayıcıda render edilmiş JSON-LD (Rich Results Test), `curl` yetmez (statik export'ta enjekte yok, `curl` geçerli ama canlı doğrulama şart).

**Otomasyon:** gece yarısı (UTC) deploy hook ile yeniden derle: yeni `/daily/{gün}` + sitemap + `og/{gün}.png`. Vercel Schedules ya da GitHub Actions cron; ikisi de ücretsiz. (Hangisi: Efe kararı §10.)

---
## 7. Ölçüm planı (`analytics` + `lean-analytics`)
**Yalnız `web` hedefi.** Çerezsiz araç (Cloudflare Web Analytics ya da Umami self-host), **kişisel veri yok**, onay bandı gerekmez. iOS paketine ölçüm **girmez** (App Privacy "Data Not Collected" korunur; ölçüm kodu `ios-*` hedefinde derlenmez).
**Tek ölçüt (OMTM):** *yeni web oyuncularının ilk 7 günde ≥2 farklı günde maç oynama oranı.* (Aşama: Stickiness. Sanal ölçütler: ziyaret sayısı.)
**Olay adları (nesne_eylem, küçük harf):** `landing_viewed`, `play_clicked`, `match_started` {mode,bot_level,source}, `match_finished` {mode,result,cult_score}, `daily_started`, `daily_finished`, `share_clicked` {surface,method}, `challenge_opened`, `challenge_completed`, `archive_day_viewed`, `seo_page_viewed` {type}, `appstore_clicked`, `lang_switched`. UTM: `utm_source` küçük harf-tire (`reddit`, `x`, `tiktok`, `letterboxd`), kampanya `launch-2026-12`; kişisel veri yok.
**Eşikler (varsayım, ilk ay sonunda ayarlanır):** ziyaret→ilk maç ≥%35, D1 ≥%20, paylaşım/günlük oyuncu ≥%8.
**Deney sırası (`ab-testing`, yalnız ≥1.000 oturum/varyant sonrası):** (1) birincil CTA "Oyna" vs "Botu Yen", (2) sonuç kartı: skor önde vs ızgara önde, (3) meydan okuma metni.

---
## 8. "Uzantılar" (genişleme noktaları; varsayım: kast edilen bu)
| Uzantı | Ne | Ne zaman |
|---|---|---|
| PWA (`manifest`, ana ekrana ekle, çevrimdışı bot) | Web'de geri dönüş | P1 |
| Dinamik OG görseli + `og/{gün}.png` | Paylaşım önizlemesi (canlıda şu an **yok**) | P0 |
| `daily.json` / RSS | Günlük cevap + tahta (arşiv, botlar, blog yerleştirme) | P1 |
| Gömülebilir günlük (iframe `/embed/daily`) | Film bloglarına backlink | P2 |
| Discord/Telegram "günlük sonuç" botu | Topluluk ritmi | P2 |
| Tarayıcı eklentisi | **Önerilmez** (bakım yükü, kazanım düşük) | Yok |
| Android | Web PWA yeterli mi ölç, sonra karar | v1.2 |

---
## 9. E2E test planı (Playwright; **yeni devDependency, Efe onayı gerekir**)
Üç koşu: `web`, `ios-offline` derlemesi, `ios-full` (Faz 5). Kimlik: yerel test sunucusu (`next start` değil, statik `out/` servis). Hiçbir test canlı sitede hesap açmaz.

| ID | Hedef | Senaryo | Kabul |
|---|---|---|---|
| E2E-01 | web | Soğuk ziyaret → Oyna → ilk hamle | ≤2 tıklama, modal yok, CLS<0.1 |
| E2E-02 | web+ios | Bot maçı sonuna kadar (Kolay/Orta/Zor) | Sonuç ekranı + Cult Skoru görünür |
| E2E-03 | web | Klavye: hücre Tab → yaz → ↓ → Enter → Esc | Fare olmadan tam hamle |
| E2E-04 | web | Günlük: oyna → ikinci deneme engelli → UTC 00 sayacı | Tek hak |
| E2E-05 | web | `?c=` aç → aynı tahta → karşılaştırma ekranı | Tahta eşit, skor doğru |
| E2E-06 | web | `/daily/{geçmiş}` → cevaplar açık; **bugün/gelecek 404** | Spoiler yok |
| E2E-07 | web | Dil: `/` ↔ `/tr/`, `hreflang` karşılıklı, canonical kendine | `seo-audit` bulguları kapalı |
| E2E-08 | web | SEO yüzeyi: sitemap'teki her adres 200, JSON-LD geçerli, yetim yok | Bağlantı denetimi |
| E2E-09 | web | Masaüstü 1024/1440 + mobil 320/375/390 ekran görüntüleri | `BottomNav` masaüstünde yok, 3×3 ≤560 px |
| E2E-10 | web | Çevrimdışı (ağ kes) bot maçı | Çalışır |
| E2E-11 | ios-offline | **Ham paket taraması** (`--strict`): supabase, online, ölçüm, `/pair` yolları, web linki | 0 eşleşme |
| E2E-12 | ios-offline | Web özellikleri (pair, embed, analytics) pakette **yok** | Dosya listesi farkı |
| E2E-13 | web | Erişilebilirlik: axe + odak sırası + `user-scalable` serbest | WCAG 2.2 AA |
| E2E-14 | web | Paylaşım: panoya kopya + `navigator.share` yedek | Metin doğru |
| E2E-15 | web (Faz 4) | Oda: iki bağlam, hamle senkron, rakip çıkınca bot yok mesajı, rapor/engelle | RLS testleri ayrı |
Mevcut `npm test` (`package.json`'da 43 test dosyası) bu planın birim katmanı; **kırılmamalı**. `gate` yeşil olmadan birleştirme yok.

---
## 10. Kodlama kuyruğu (dal kilidi açılınca, sırayla)
Her satır: kapsam · dokunulacak yer · bitti kriteri. (Tek PR = tek satır.)
1. **B-0** `npm run gate` + Splash doğrula (b5 kapanışı).
2. **W-1 Build-target:** `NEXT_PUBLIC_APP_TARGET`; `next.config.js` `ENABLE_ONLINE` bunun içine; `build:web`, `build:ios-offline`; test E2E-11/12. *Kabul: iki hedefin `out/` farkı beklenen.*
3. **W-2 Cult Skoru + sonuç kartı:** `DailyShareModal`, `summarizeDailyShare`, sonuç ekranı; motor değişmez. *Kabul: aynı hamleler → aynı skor, test.*
4. **W-3 `?c=` meydan okuma + `/c/`:** tohum şeması, doğrulama (geçersiz tohum). *Kabul: E2E-05.*
5. **W-4 Masaüstü kabuğu + klavye + sağ panel:** `AppShell`; `page.tsx` (1.044 satır tek dosya) içinden **yalnız kabuk ayrılır**, oyun mantığı taşınmaz. *Kabul: E2E-03/09.*
6. **W-5 Günlük arşiv:** `/daily`, `/daily/archive`, `/daily/{gün}`; statik üretim betiği, gece yeniden derleme. *Kabul: E2E-06.*
7. **W-6 SEO yüzeyi:** EN/TR yapı, `hreflang`, `WebApplication` JSON-LD, sitemap tipleri, `/how-to-play`, `/guides` iskeleti, OG görseli. *Kabul: E2E-07/08, Rich Results Testi.*
8. **W-7 Programatik sayfalar:** `/pair`, `/people` (eşikli, noindex-başla). *Kabul: sayfa/eşik sayıları §6 ile eşit.*
9. **W-8 Ölçüm:** çerezsiz sayaç, §7 olayları, yalnız `web`. *Kabul: iOS paketinde izi yok (E2E-11).*
10. **W-9 PWA + `daily.json`.**
11. **Faz 3 veri hijyeni** (2020'ler yığılması, dizi pasif, Wikidata skoru) paralel, `FAME_AND_DIFFICULTY_PLAN` sırasıyla.
12. **Faz 4 online** (RLS incelemesi önce) → F11/F12/F17.

---
## 11. Efe'nin kararı gereken noktalar
1. **Alan adı** satın al (`crosscutgame.com` öneri).
2. **Playwright** devDependency (E2E için) onayı; yeni paket kuralı gereği.
3. **Cult Skoru yönü:** yüksek = nadir (öneri) mi, Immaculate gibi düşük = iyi mi?
4. **Gece derleme:** Vercel Schedules mı GitHub Actions mı? (ikisi ücretsiz; Vercel proje sahibi kim, doğrulanmadı.)
5. **Masaüstü kabuğu** tasarım dondurmasını (`STATUS` §3) kaldırma onayı.
6. **Marka taraması** ve ASC dışı hukuki adımlar.

**Doğrulanmayan/varsayılan:** rakip trafik sayıları, Cult Skoru'nun oyuncuya "adil" hissettirmesi (playtest), `curl` ile canlı sitenin main'den dağıtıldığı, "uzantılar" yorumu, E2E sürelerinin ölçümü. Hiçbiri uydurma sayıyla doldurulmadı.
