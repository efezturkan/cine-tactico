# Crosscut: Web + iOS master plan (2026-12-02)

Bu belge, Efe'nin yapıştırdığı "Master Platform Agent Spec" belgesini **asgari taban** alır, repoyla ve canlı bir referans siteyle karşılaştırıp genişletir. Kural önceliği değişmez: `AGENTS.md` anayasası > bu belge. Güven seviyeleri `00_FINAL_STRATEGY.md` ile aynı (A doğrudan görüldü, B çok kaynak, C dolaylı, D doğrulanmadı).

Kapsam sınırı: bu belge **plan ve kanıttır**. Kod değişikliği, push, Xcode yükleme, ASC ve alan adı satın alma yapılmadı; hepsi onay bekler.

## 1. Pasted spec'in repoya karşı denetimi

| Spec iddiası | Repo gerçeği (2026-12-02) | Sonuç |
|---|---|---|
| Faz 0: online/Supabase kodunu fiziksel sök | Commit `84cac41` yaptı. `grep -ril supabase src ios/App/App/public` yalnız 3 test dosyası döndürdü (kodda yok). | **Büyük ölçüde bitti (A).** Kalan: Splash doğrulaması, aşağıdaki test düzeltmeleri |
| `release-bundle.test.ts` ham pakette yasak kelime tarar | Zaten var (`out/` + `ios/.../public`, `--strict` modu, 11 desen). | Var. Spec'in kelime listesi **olduğu gibi alınmamalı** (aşağıda) |
| `NEXT_PUBLIC_APP_TARGET` ile 3 hedef | Yok. Yerinde `NEXT_PUBLIC_ENABLE_ONLINE` (0/1) var, `next.config.js`. | Faz 1 gerçek iş; mevcut bayrağı genelleştirmek yeter |
| Splash yeni CROSS✦CUT olsun | `Splash.imageset` dosyaları 28 Kas tarihli, 3 kopya aynı boyut (549549 B). İçerik **gözle doğrulanmadı**. | Açık: görsele bak, eski CINE·XOX ise değiştir |
| `_headers` içinde `*.supabase.co` kalksın | `public/_headers` ve `next.config.js`'de supabase geçmiyor (A). | Bitti |
| Mobil: `BottomNav`, masaüstü: Sidebar | Repoda `BottomNav` yok; `HomeScreen`, `GameSelectScreen`. Zaten "çift-durumlu BottomNav" tasarım dondurmasıyla ertelenmiş (`STATUS.md` §3). | Faz 2'de yeniden aç: **Efe kararı** |

### Spec'te düzeltilmesi gereken 5 nokta
1. **Yasak kelime listesi substring olarak yanlış-pozitif verir.** `lig` ("light", "alignment"), `coin` ("coincidence"), `cinexox` (kalıcı depo anahtarları `cinexox_a`, `cinexox_b`, `cinexox_player_profile`). Repodaki test bu yüzden `\blig\b`, `\bcoins?\b` kullanıyor. Doğru yol: mevcut sınırlı desenleri koru, spec'ten yalnızca `cinexox` (anahtar hariç) ve `league`'i ekle. **Depo anahtarlarını yeniden adlandırma**: mevcut oyuncuların profili silinir. Anahtar kalıyorsa test onu izin listesine alır ya da anahtar bir geçiş okumasıyla taşınır (karar gerek).
2. **"Web'de aggressive" dört şeyi gerektirir, spec yalnız birini yazıyor:** (a) tarayıcıda gizlilik dostu ölçüm, (b) arama motoru yüzeyi (SEO sayfaları), (c) paylaşım/davet döngüsü, (d) kötüye kullanım kalkanı (Turnstile + hız sınırı). Web'de **UGC şikâyet/engelle zorunluluğu Apple'dan bağımsız** da vardır (kullanıcı adı, DSA/5651); Faz 5'e bırakılamaz, Faz 4 çıkış kriteri olmalı.
3. **Statik export korunmalı.** `output: "export"` web için de yeter: günlük arşiv ve ikili sayfalar derleme anında üretilir, gece yeniden derlenir. SSR eklemek iOS paketini ve maliyeti bozar.
4. **Free tier "ping" yalnız uyku engeli.** Gerçek risk limitlerdir (Realtime eşzamanlı bağlantı, DB boyutu). Viral bir gün ücretsiz katmanı aşar. Plan: oda başına tek kanal, 30 sn hareketsiz oda kapanır, bütçe alarmı ve "yoğunluk" ekranı.
5. **Marka/alan adı belirsizliği** spec'te hiç yok (bkz. §4).

## 2. Referans site teardown: ortaktakim.com ("Mutual Club")
Görülen: masaüstü 1024 px ana ekran, oyun kurulumu, tur ekranı, mobil 375 px, sitemap/robots/meta, arşiv ve yazı sayfaları (A; oturumda ekran görüntüleri alındı, Browser paneli). Oynanan: bota karşı bir tur kuruldu, tamamlanmadı. Hesap açılmadı, oturum açılmadı.

**Ürün**: iki kulüp seç, ortak futbolcuyu ilk yazan turu alır. 919 kulüp, 152.879 futbolcu (meta açıklaması). 15 sn seçim + 15 sn tahmin, 3 puana oyun. Modlar: Dereceli (ELO, 8 lig), Dostluk, Arkadaşı davet et (`?join=KOD`), Bota karşı (3 küme × 4 bot seviyesi × 3/5/7 puan × 15/20/30 sn), Günün Eşleşmesi (60 sn, tek hak, %77 buldu etiketi), Turnuva ("yakında"), İstatistik/Geçmiş/Arkadaşlar/Sıralama.

**Büyüme mekanikleri (kopyalanacak, A):**
- "İlk maçlar hesap istemez": ilk açılışta 6 adımlık tur + anında oyun. Hesap, ilk kazanımdan sonra.
- **Programatik içerik motoru**: sitemap 51 adres = 28 yazı + 15 "rekabet" sayfası + günlük arşiv. Veri-hikâyeleri ("İtalya'dan Türkiye'ye gelenler: 451 futbolcu") kendi veri setinden üretiliyor; günlük arşiv geçmiş cevapları + "bulma oranı" gösteriyor. Aranabilir uzun kuyruk.
- Sosyal kanıt sayaçları ("Galatasaray 21.130 kez seçildi", "%77 buldu").
- Davet linki + günlük sonuç paylaşımı, App Store akıllı banner (`apple-itunes-app` meta) ve "Android çok yakında, haber ver" e-posta toplama.
- Ölçüm/gelir: Google AdSense + çerez onayı (reddedilebilir).

**Zayıflıklar (bizim fırsatımız, A/C):**
- İlk yüklemede **üst üste 3 katman** (uygulama modalı → "maç oynayalım mı" modalı → çerez bandı → 6 adımlık tur). Dördüne kadar sürtünme.
- Dil karışık: TR başlık/İngilizce arayüz ("Oyuncu : Bilgisayar" yanında "Play vs AI"), "macth" yazım hatası, İngilizce yönlendirme + Türkçe makaleler. `lang`/hreflang yok görünüyor (C).
- "Knockout Turnuva — COMING SOON" ölü kart. (Bizim kuralımız: Coming Soon yok.)
- Mobil: 375 px'te eski maç durumundan boş "MATCH RESULT" ekranı kaldı (C: benim yarım bıraktığım oturumun etkisi olabilir; tekrar üretilmedi).
- Masaüstünde 1024 px'te üç kolon yerleşik, ama merkez boşluğu büyük; oyun alanı küçük. Biz "çekirdek ızgara + sağ bilgi paneli"yle daha dolu bir sahne kurabiliriz.

**Bize çıkan ders:** onların motoru **veri → sayfa → arama trafiği → anında oyun → hesap**. Bizde veri zaten var (868 film, 6.402 oyuncu, 536 yönetmen, kesişim grafiği). Film için bu daha iyi bir SEO yüzeyi: milyonlarca "X filmi ve Y filminde oynayan oyuncu" aramasının dili Türkçeden çok İngilizce ve global.

## 3. Rakip haritası (tekrar keşfetmeden; kaynak `00`-`05`)
| Katman | Oyuncular | Bizim konumumuz |
|---|---|---|
| Web günlük film bulmacası | Cinematrix (Vulture/Vox), MovieGrid.io, Framed, CineNerdle | Mobil uygulaması yok → iOS'ta boş alan; web'de onlarla yarışıyoruz (SEO + arşiv) |
| Spor grid / ikili düello | Immaculate Grid, Tiki-Taka-Toe, Sportrix (2.277 oy), Gridiron (950 oy), Ortak Takım (referans) | Kanıtlanmış mekanik, filmde 1v1 gerçek zamanlı **ve** 12 sn taktik hâlâ boş (CinemaXOX 0 oy) |
| iOS film trivia | Callback (4 oy, web'de oynanır), Actorle (122 oy, reklam şikâyeti), Absolute Popcorn, Icon Pop Quiz (12.541 oy, eski) | Reklamsız + düello kimliği |
**Konumlandırma cümlesi (öneri, test edilecek):** "Film bilgini bir arkadaşınla 12 saniyede düelloya çevir." Kategori iddiası: *film düellosu*, "trivia" değil.

## 4. İsim ve alan adı
- Ürün adı **Crosscut** kalır (kilitli, App Store). `CROSS✦CUT` yalnız logotip; metinde, `<title>`'da ve URL'de düz "Crosscut" (✦ aranamaz).
- **Marka riski (C, hukuki tavsiye değil):** "Crosscut" yaygın bir sözcük (montaj terimi, haber ve araç markaları). Bize kayıt sınıfı 9/41'de (oyun) çatışma var mı bilinmiyor. Yapılacak: USPTO/EUIPO/TÜRKPATENT ön taraması **kullanıcı/avukat**. Alt marka "Crosscut: Cinema Duel" (mağaza adı) arama yüzeyini ayırt eder.
- **Alan adı adayları** (DNS/whois sorgusu, 2026-12-02, **kayıt dışı**; kesinleşmek için kayıtçıda sorgula):
  - Muhtemelen boş: `crosscutgame.com`, `crosscutduel.com`, `crosscutgrid.com`, `crosscutmovies.com`, `crosscutfilm.com`, `getcrosscut.com`
  - Dolu: `crosscut.game` (domain not found ama TLD kuralı; kontrol), `crosscut.games` (Hover NS), `crosscut.app`, `playcrosscut.com`
  - Öneri: **`crosscutgame.com`** (mevcut `crosscutgame.vercel.app` ile birebir uyumlu, 308 yönlendirme kolay). Ek: `crosscutduel.com` savunma kaydı. Satın alma Efe'de.
- Geçiş: Vercel'de özel alan adı + eski `.vercel.app` 308. Google Search Console + Bing Webmaster doğrulaması.

## 5. Büyüme stratejisi
**Hedef sıralaması:** web = kazanım, iOS = alışkanlık (spec ile aynı). Üç döngü:
1. **Arama döngüsü (uzun vadeli, bileşik):** her gün + sabit sayfalar → İngilizce uzun kuyruk. Sayfa tipleri (hepsi statik, `build:web` hedefinde):
   - `/daily/[tarih]` arşiv: spoiler'sız, kesişim cevapları ertesi gün + "N kişi buldu" yalnız gerçek veriyle (veri yoksa gösterme).
   - `/pair/[filmA]-[filmB]` ortak oyuncu/ekip sayfaları (ilk 300 popüler çift; kalitesiz toplu üretim yok: Google "scaled content" riski).
   - `/stats/[makale]` veri-hikâyeleri (haftada 1): "En çok iki yönetmenle çalışan oyuncular", "Aynı yılda iki Oscar adayı filmde oynayanlar".
   - JSON-LD (`Game`/`WebApplication`, `FAQPage` yalnız gerçek SSS), `canonical`, `hreflang` EN/TR, OG görseli (1200×630 mevcut paketten).
2. **Paylaşım döngüsü (K faktörü):** spoiler'sız sonuç kartı zaten var. Ekle: `?c=` tohumlu **meydan okuma linki** (sunucusuz; `00` §1'in kararı); web'de link → 3 sn içinde oynat → "ilk skoru geçebilir misin" ekranı. Oda davet linki Faz 4.
3. **Geri dönüş döngüsü:** günlük + seri (iOS'ta yerel bildirim, uygulama içi izinle; sunucusuz), web'de "ana ekrana ekle" PWA yönlendirmesi, e-posta toplama **yok** (gizlilik vaadi). iOS'a köprü: web'de `apple-itunes-app` meta + sonuç ekranında tek dokunuş kart. iOS'ta web'e **link yok** (spec doğru, Apple 5.6/3.1.1 riski).

**Dağıtım (ücretsiz, organik):** r/movies, r/boardgames-benzeri r/gamedev gösterim, X film topluluğu, Letterboxd listeleri, TikTok/Reels 15 sn "12 saniyede bil" kesitleri (`promo/` ve `docs/release/launch-pack/videos` mevcut), Product Hunt, Hacker News "Show HN" (veri/teknik açı), film bloglarına "günlük oyun" yerleştirme. Ücretli kanal yok (Efe'nin önceliği ücretsiz/OSS).

**Ölçüm (web hedefi yalnız):** Cloudflare Web Analytics ya da self-host Umami/Plausible (çerezsiz). iOS paketinde ölçüm **yok** (App Privacy "Data Not Collected" korunur). Metrikler: ziyaret→ilk maç %, ilk maç→D1 dönüş, günlük paylaşım %, link başına maç (K), arama gösterim/tıklama. **Başarı eşiği (öneri, ölçülecek):** 30 gün sonunda ilk-maç oranı ≥%35, D1 ≥%20. Bu sayılar benim varsayımım; referans veri yok, ilk ay sonunda ayarla.

**Gelir (kapsam dışı, yönergeyle uyumlu):** reklam/IAP yok; "ortaktakim" AdSense kullanıyor, biz ürün güveni için kullanmıyoruz. Pricing skill'i ancak v1.2+ "Crosscut Pro" kararında devreye girer.

## 6. Faz haritası (spec'in fazları, repo durumuyla)
| Faz | Durum | Sıradaki somut iş |
|---|---|---|
| 0 iOS b5 temizliği | Çoğu bitti | Splash gözle doğrula; `release-bundle` listesine `league` ekle, depo anahtarı kararı; `npm run gate` çalıştır (bu turda **koşulmadı**) |
| 1 Build-target | Yok | `NEXT_PUBLIC_APP_TARGET` (`ios-offline`/`web`/`ios-full`), `build:web`, `build:ios-offline`; test her hedef için; mevcut `ENABLE_ONLINE` bayrağı bunun içine katlanır. Dal: b5 commit'lendikten **sonra** |
| 2 Masaüstü kabuğu + görsel paket | Tasarım ertelenmişti | Efe onayıyla aç (`STATUS` §3 dondurma). `lg:` kabuğu, klavye, sağ panel |
| 3 Veri hijyeni + şeritler | Plan hazır (`FAME_AND_DIFFICULTY_PLAN`) | Wikidata sitelinks/Oscar/gişe skoru; dizi pasif; Çaylak şeridi |
| 4 Web online | RLS taslağı var (`20261128...sql`, denetlenmedi) | Önce ayrı güvenlik incelemesi; Turnstile; rapor/engelle; kapasite alarmı |
| 5 iOS 1.0.1 online | Beklemede | Hesap silme, rapor/engelle, bot yedeği, App Privacy/yaş/inceleme notları |
| **Yeni 6: Büyüme yüzeyi** | Yok | SEO sayfaları, meydan okuma linki, ölçüm, alan adı, arama konsolları |
| **Yeni 7: Android** | Plan dışı | Web güçlenince PWA yeterli mi, ölçüp karar ver |

## 7. Riskler
- **Apple 5.6 tekrarı:** web hedefindeki kod iOS'a sızarsa yeniden ret. Savunma: iki hedef derlemesinde de ham paket taraması (`--strict`) + CI.
- **Wikidata/Wikipedia lisansı:** veri CC0, metin CC BY-SA; arşiv sayfalarında yan metin kopyalama yok, yalnız olgusal alanlar.
- **Hız:** "aggressive web" ile "tek kişi" çatışır; haftalık tek hedef koy (bu belge fazları sıralı).
- **Doğrulanmayanlar:** alan adı müsaitliği, marka çatışması, Faz 3-4 maliyetleri, ortaktakim'in trafik sayıları (yok, uydurulmadı).
