# Sinefil Kimliği: uçtan uca ana plan

Durum: PLAN + F3 çekirdeği (başarım motoru) kodlandı. Tarih 2026-12-08. Karar sahibi Efe.
Bu belge `ACHIEVEMENTS_AND_COSMETICS_PLAN.md` ile birlikte okunur ve onu genişletir. Kural önceliği: `MASTER_SPECIFICATION_v3.md` > `docs/design/DESIGN.md` > bu belge.
Kaynak notu: Letterboxd özellikleri resmi sayfalarından okundu (Four Favorites, günlük, beğeni, 5 yıldız ölçeği, yıl ve tüm zaman istatistik sayfaları, içerik sabitleme, uygulama ikonu özelleştirme, içerik başına görünürlük: herkes / arkadaşlar / yalnız ben). Diğer rakip ayrıntıları hafızadandır, doğrulanmadı.

## 1. Vizyon
Crosscut bir sinema sorusu oyunu. Oyuncu burada yalnız kazanmaz, **sinefil kimliğini** kurar. Kimlik şunlardan oluşur: ne kadar usta (seviye, rütbe), ne yaptı (başarımlar, rozetler), nasıl görünüyor (kozmetik, vitrin), neyi seviyor (dört favori film), nasıl oynuyor (ustalık, yıl özeti). Hepsi oyuncuya aittir: ekler, çıkarır, gizler, sıfırlar.

Letterboxd'dan alınan fikir: **profil bir kendini anlatma yüzeyidir**, puan tablosu değil. Apple'dan alınan fikir: sakin, ölçülü, her şeyin bir sebebi var; bildirim baskısı yok.

Değişmez sınırlar: gerçek para yok, reklam yok, IAP yok; Makara yalnız kozmetik alır; kozmetik avantaj vermez; afiş/IMDb/TMDb görseli yok (yalnız metin ve kendi çizimimiz); bot çevrimdışı çalışır; web ve iOS aynı özellik seti.

## 2. Uçtan uca hat: tek olay, tek yerde etkiler
Bugün maç sonu `recordMatchProgression` → `applyMatch` (state.ts) içinde XP, Elo, görev, Makara, seviye hediyesi zaten tek işlemde yürüyor. Yeni sistemler bu hatta **eklenir**, yan yola çıkmaz.

```
Maç bitti (sunucu)
  → progression_events (idempotent, çift günlük tavan)         [var]
  → applyMatch(oyuncu durumu, olgular)                         [var]
       XP / seviye / seviye hediyesi                           [var]
       Elo (gizli) / rütbe / seçmeler                          [var]
       günlük + haftalık görev ilerlemesi                      [var]
       Makara (günlük tavan 120)                               [var]
  → evaluateAchievements(oyuncu durumu.ach, olay)              [F3: kodlandı, F4: bağlanacak]
       sayaçlar, basamaklar, Makara, Sinefil Puanı
  → MatchSummary + PublicMatch.reward (+ başarım satırları)    [var + F4]
Başka olaylar (aynı motor): görev alındı, seviye atlandı, kozmetik alındı, rütbe yükseldi, rövanş serisi bitti.
Yerel olaylar (çevrimdışı): milestoneStore (yalnız tanınma, ödül yok)  [var]
```

### 2.1 Değişmezler (kontrol edilecek, test olacak)
1. Aynı maç iki kez hiçbir şey vermez (XP, Makara, başarım, görev).
2. Yalnız `rewarded` maçlar başarım sayacını artırır. Çift günlük tavanı aşan maçlar saymaz.
3. Bot, oda dışı çevrimdışı ve istemci kaynaklı hiçbir olay sunucuda başarım/Makara üretmez.
4. Makara bakiyesi hiçbir zaman negatif olmaz; başarım Makara'sı kimlik+basamak başına tek kez verilir.
5. Tüm başarım ödülünün toplamı sabit ve bilinir (tanımlardan hesaplanır, testle tavana bağlanır).
6. Gizli başarımın adı ve açıklaması, kilitliyken istemci görünümünde yoktur.
7. Hesap silinince `ach`, vitrin ve tercihler de silinir (`state` jsonb içinde olduğu için aynı satır).
8. İstemci görünümü sunucu görünümünden türer; ikisi arasında sayı farkı olamaz.
9. Hiçbir kozmetik, başarım ya da rozet oyunda avantaj üretmez.
10. Çevrimdışı oyuncu hiçbir zaman ulaşılamaz hedef görmez.

## 3. Sistemler: bugün, boşluk, hedef

| Sistem | Bugün | Boşluk | Hedef |
|---|---|---|---|
| Seviye ve EXP | `rewards.ts`: `xpToReach(L)=C·(L−1)^EXP`, en yüksek seviye 50; 7 seviye hediyesi | Seviye 50 sonrası boş; hediye önizlemesi sınırlı | Seviye yolu görünümü (sonraki 5 hediye), seviye 50 sonrası "Usta" çerçevesi/unvanı (sayı büyümez, XP sayılmaya devam eder) |
| Elo ve rütbe | Gizli `mmr`, 6 kademe, seçmeler, sezon | Geçmiş grafiği yok, sezon sonu ödülü yok, ilk 500 dışı sıra yok | Sezon sonu özeti + sezon kozmetiği (F8), rütbe geçmişi çizgisi (son 20 maç, yalnız kendi görünüm) |
| Görevler | Günlük 3 + haftalık 1 (+4 yeni) | Öğretici yok, değiştirme yok | İlk hafta rehberi (7 adım), günde 1 değiştirme (F6) |
| Başarımlar | Yok (yerel kilometre taşı var) | Hepsi | 42 ana madde, motor F3 (bu sürüm), UI F5 |
| Rozet ve vitrin | Yok | Hepsi | Vitrin: profilde 3 rozet sabitleme; rozet = tamamlanan başarım basamağı madalyonu |
| Market | 14 kalem, 5 sekme, kart ızgarası | Önizleme "dene" yok, istek listesi yok, kazanılmış kalem yok | "Dene" (satın almadan kendi profilinde gör), istek listesi, "nasıl kazanılır" etiketi, kazanılmış kalemler |
| Uygulama ikonları | 4 alternatif, aynı çizginin renk kopyası | Çeşitsiz | 6 ikon, her biri ayrı desen ve malzeme; en az ikisi başarımla kazanılır |
| Profil ve özelleştirme | Avatar, ad, kozmetik takma | Modül açma/kapama yok, gizlilik yok, favori film yok | Modüler profil (F9), Dört Favori (F10), içerik başına görünürlük |
| Yıl özeti | Yok | Hepsi | "Sinefil Yılı" kartı: yerel geçmişten, çevrimdışı çalışır (F11) |
| Paylaşım | Düello kartı, Günün Kadrajı kartı | Başarım/yıl kartı yok | Aynı sakin stilde başarım kartı ve yıl kartı |

## 4. Letterboxd'dan oyuna: aktarılan fikirler
1. **Dört Favori → Dört Favori Film (F10).** Oyuncu kendi film veritabanımızdan (kendi telif temizliğimiz, `src/data`) dört film seçer; profilde yalnız METİN kartı olarak görünür (ad, yıl). Afiş yok. Seçim aramasının altyapısı oyunda zaten var.
2. **Günlük → Maç günlüğü (var).** `matchHistory` zaten yerel günlük. Arşiv ekranı korunur; filtre (mod, sonuç) eklenir.
3. **Yıl ve tüm zaman istatistikleri → Sinefil Yılı (F11).** Yerel geçmişten üretilir, paylaşılabilir kart.
4. **İçerik başına görünürlük → profil modülü başına: herkes / arkadaşlar / yalnız ben (F9).** Arkadaş sistemi yok: ilk sürümde "herkes" ve "yalnız ben" (iki seviye). Arkadaşlar, arkadaş sistemi gelince.
5. **Sabitleme → Vitrin.** Başarım rozetlerinden 3 tanesi profile sabitlenir.
6. **Uygulama ikonu özelleştirme → zaten var (4 ikon), 6'ya çıkar.**
7. **Beğeni, liste, inceleme:** BİLİNÇLİ OLARAK ALINMADI. Oyun bir film katalog uygulaması değil; yorum/liste moderasyon yükü getirir (Apple 1.2).

## 5. Özelleştirme: ekleyip çıkarabilecekleri
Oyuncunun kontrolü tek ekranda ("Kimliğim", Sinefil Kartı altında):
- Takılan her kozmetiği tek dokunuşla çıkar (var), tüm kozmetikleri varsayılana al (yeni).
- Vitrin: 3 rozeti seç, sırala, kaldır.
- Dört Favori: seç, değiştir, kaldır.
- Profil modülleri aç/kapa: rütbe, seviye, rozetler, istatistik, ustalık, favoriler.
- Her modülün görünürlüğü: herkes / yalnız ben.
- Tüm kimlik verisini dışa aktar (JSON) ve hesabı sil (var; silinince hepsi gider).
- Bildirim tercihi: başarım bildirimi aç/kapa, ses ve titreşim ayrı (var: ayarlar).
Varsayılan: hiçbir şey zorunlu değil. Hepsi kapalıyken oyun aynı oynanır.

## 6. Tasarım dili
- **Malzemeler:** mat kâğıt (yaygın), pirinç/altın yaldız (nadir). Işıma ve gölge yok, derinlik yüzey parlaklığıyla. Renk yalnız token (`--c-gilt*`, `--c-paper`, `--c-tcolor-*`, `--c-xo-x`).
- **Rozet silueti:** F2'deki tek yuvarlatılmış kare rozet. Başarım madalyonları aynı silueti paylaşır, oyma değişir; Bronz/Gümüş/Altın basamağı malzeme ve kenar kalınlığıyla (renkle değil, yalnız renge bağlı kalmaz).
- **Tipografi:** sistem yazı tipi (SF), sahte italik yok, sayılar `tabular-nums`.
- **Hareket:** tek seferlik 200-260 ms oturma; sürekli animasyon yok; hareketi azalt desteği.
- **His:** ses ve titreşim aynı karede, yalnız sunucu başarıdan sonra; en çok 1 başarım bildirimi/maç; Altın basamakta `success`, diğerlerinde `light`.
- **Dil:** SEN dili, kısa, sinema terimi, sahte espri yok (DESIGN 1).
- **Erişilebilirlik:** 44 pt hedef, 11 px+ metin, Dinamik Tip, renk dışı durum işareti (dolu/boş nokta), ekran okuyucu etiketi.

## 7. Başarım motoru (F3, bu sürümde kodlandı)
`src/core/progression/achievements.ts`, saf ve testli:
- Tanım: kimlik, kategori, ölçüt, basamak listesi (eşik, Makara, puan), gizli bayrağı, TR/EN metin.
- Durum: `AchState = { counters, tiers, unlockedAt, lastMatchId, seen }` (`state` jsonb içinde; yeni tablo yok).
- Olaylar: `match`, `quest`, `level`, `owned`, `tier`.
- `evaluateAchievements(prev, event)` → `{ state, unlocked[] }`; aynı maç ikinci kez no-op; yalnız `rewarded` maç sayılır.
- `achievementView(state)`: istemci görünümü, gizli kilitliyse ad/açıklama yok.
- Bütçe: Bronz 20 / Gümüş 40 / Altın 80 Makara; tekil 50; gizli 100. Toplam tanımlardan hesaplanır: bugün 2.280 Makara; testle 3.000 ile sınırlıdır. Sinefil Puanı: 6/14/30 (merdiven), rütbe 8-24, gizli 40; toplam testle 1000'in altında tutulur (F12 ek başarımlarına ve olası Game Center yansımasına yer kalır).
- F4 ile sunucuya bağlandı (2026-12-08): canlıda tek görünen etki maç sonu başarım satırı ve tek seferlik Makara.
- Maç olguları sunucu motorundan türetilir (`matchFacts.ts`); sayacı olmayan eski maçta olgu yok sayılır, uydurulmaz.

## 8. Fazlar
| Faz | İçerik | Durum |
|---|---|---|
| F1 | Kozmetik hijyen | Bitti, commit |
| F2 | Kozmetik yeni dil (14 kalem) | Bitti, commit |
| F3 | Başarım motoru + testler | Bu sürüm |
| F4 | Sunucu bağlantısı: maç olguları türet, `applyMatch` sonrası motoru çağır, özet satırı | Bitti (2026-12-08) |
| F5 | Başarımlar ekranı, rozet madalyonları, vitrin, bildirim | Bitti (2026-12-08); bildirim = maç sonu satırı |
| F6 | İlk hafta rehberi, görev değiştirme | Bitti (rehber sunucu görünümünden türetilir; günde 1 değiştirme) |
| F7 | Kazanılmış kozmetikler (unvan/mühür/ikon), 6 ikon, market "dene" ve istek listesi | Kısmen: 3 kazanılan unvan + "hepsini çıkar". YAPILMADI: kazanılan mühür/ikon, 6 ikon (yeni PNG/Xcode varlığı), "dene", istek listesi |
| F8 | Sezon sonu özeti ve sezon kozmetiği, rütbe geçmişi | Bitti (özet bir kez, 12 sezonluk geçmiş; sezon unvanı zaten vardı) |
| F9 | Modüler profil + görünürlük + "Kimliğim" ekranı | YAPILMADI: başkasının profilini gösteren bir ekran yok, modül görünürlüğünün tüketicisi sıralama tablosu (gizle/göster düğmesi var) |
| F10 | Dört Favori Film | Bitti (yalnız metin, yalnız oyuncunun kendi ekranında) |
| F11 | Sinefil Yılı kartı | Bitti (yerel, çevrimdışı, paylaşılabilir PNG) |
| F12 | Nadirlik yüzdesi, sinema bilgisi başarımları (veri alanları doğrulanınca) | Nadirlik YAPILDI (2026-12-08): `GET ?op=ach-stats`, ≥200 oyuncu eşiği, 10 dk önbellek, gizli başarım yok, kişi verisi yok. Sinema bilgisi başarımları YAPILMADI: film veri alanları doğrulanmadı |
Her faz sonunda: `tsc`, testler, iki bundle taraması, `npm run gate`, 390 px ekran görüntüsü, görülmeyenin açık yazımı.

## 9. Karar bekleyenler (Efe)
1. Başarımlar Game Center'a yansıtılsın mı? (kimlikler kalıcı; öneri: ilk sürümde hayır)
2. Kazanılmış, satın alınamayan kozmetikler onaylanıyor mu? (öneri: evet)
3. Nadirlik yüzdesi gösterilsin mi? (öneri: evet, ≥200 oyuncu eşiğiyle, F12)
4. Dört Favori Film: yalnız metin kartı olarak mı? (öneri: evet, afiş yok)
5. Profil görünürlüğü ilk sürümde iki seviye (herkes / yalnız ben) mi? (öneri: evet)
6. Seviye 50 sonrası "Usta" kimliği olsun mu, yoksa seviye sınırı kalsın mı? (öneri: olsun, sayı büyümeden)

## 10. Efe'ye ait işler
Yeni tablo gerekmiyor (jsonb). Game Center yansıması, App Privacy beyanı, TestFlight, cihaz testi ve `deploy:web` sizde.
