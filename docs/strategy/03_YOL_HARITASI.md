# 13 — Aşamalı Ürün ve Pazara Çıkış (GTM) Yol Haritası (v3 · Faz 0 → Faz 3 · Stage-Gate Yönetişimi)

**Tarih:** 6 Aralık 2026 (`v3` — 45 Boyutlu Stratejik Denetim, Bağımsız Ürün/Motor Simülasyonu ve Maliyet/Risk Analizi sonrası revize edildi)  
**Mevcut Durum:** iOS `v1.0.1` App Store'da canlı (`id6840294898`, `7.6 MB`, `4+`, `Data Not Collected`); Web `https://crosscutgame.vercel.app` canlı (`HEAD = 0491ceb`). **Kayıtlı gerçek insan playtesti: `N = 0`.**  
**Referanslar:** [02_URUN_VE_GTM_STRATEJISI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/02_URUN_VE_GTM_STRATEJISI.md) · [referans/REKABET_ISTIHBARATI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/referans/REKABET_ISTIHBARATI.md) · [referans/CINEMAXOX_ANALIZI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/referans/CINEMAXOX_ANALIZI.md) · [referans/BULMACA_BUYUME_VAKALARI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/referans/BULMACA_BUYUME_VAKALARI.md) · [referans/PAZAR_HARITASI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/referans/PAZAR_HARITASI.md) · [04_45_BOYUT_DENETIMI.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/strategy/04_45_BOYUT_DENETIMI.md).

> **GÜNCEL YÖN (6 Aralık 2026, Efe kararı):** Aşağıdaki Faz 0-3 planı online'ı "N≥10 sonrası" bırakıyordu. Bu **geçersiz**: sonraki iOS sürümü **1.1.0 = online + web/iOS çapraz oyun + ilerleme sistemi**. Tek geçerli plan: [05_SONRAKI_SURUM_VE_ONLINE_HAZIRLIK.md](05_SONRAKI_SURUM_VE_ONLINE_HAZIRLIK.md) (§4 paketler, §8 sentez ve web hızlı hat, §9 ilerleme sistemi, §10 ana kontrol listesi). Faz 0'daki web P0 düzeltmeleri 05 §8.3 "web hızlı hat" olarak öne alındı. Faz 1-3'teki Android, `?ch=`, ölçüm kapıları 05'e taşındı ya da 1.1.x/1.2'ye ertelendi; çelişkide 05 kazanır.

---

## 0. Stratejik Model (v3 Düzeltmesi) & Cevaplanmadan Yola Çıkılmayacak 5 Temel Soru

**Stratejik Çerçeve (Kesin İlke):**  
Bu yol haritasının stratejik hedefi CinemaXOX'un özellik listesini kopyalamak veya 100 DAU altında "global canlı ranked" hayali kurmak **DEĞİLDİR**. Seçilen strateji **Sıralı 2-Motorlu Kontrollü Hibrit**tir (`Doc 15 §6`):
- **Motor 1 (Üst Huni & Viral Kanca · HEMEN):** Özel alan adı (`crosscutgame.com`) üzerinde **Günlük Kadraj + Durumsuz `?ch=` Asenkron Arkadaş Meydan Okuması** (`0` Redis, `0` Neon, `0` CGNAT, `%100` `iPhone ↔ Android`). Canlı Web Özel Odalar (`/room/CODE`) ücretsiz kotaya uygun `<= 40 maç/gün` tavanında ikincil mod olarak yaşar.
- **Motor 2 (Alışkanlık & Gelir Kasası · 2–8. Haftalar):** **iOS (`v1.0.2 → v1.1`)** ve **Google Play Android (`v1.1`, 12 testçi/14 gün kapısı geçilerek)** saf, çevrimdışı, `Data Not Collected` yerel kasalar olarak `?ch=` alıp gönderebilir, seri/bildirim tutar.
- **Motor 3 (Gerçek Canlı Çapraz PvP & Ranked · SADECE ÖLÇEKTEN SONRA):** Yalnız Motor 1+2 **`D7 ≥ %12–15`**, **`?ch=` tamamlama ≥ %35`** ve **`> 3.000–5.000 DAU`** kanıtladığında ve canlı odalar **Cloudflare Durable Objects / WebSockets**'e taşındıktan sonra açılır.

| # | Sert Ürün Sorusu | Dürüst, Somut Cevap (`Doc 15` Bulgularıyla Güncellendi) |
|---|---|---|
| **1** | **Kullanıcı 2. gün Crosscut'ı neden tekrar açacak?** | Günde tek ortak `Günün Kadrajı` (`Daily Reel`) + Neon/yerel senkronlu seri + F5 yanma koruması + çalışır `ReviewAnswersSheet` üzerinden **yeni film keşfi** + isteğe bağlı saat `18:00` yerel bildirim + `2026` vizyonsuz çöpten arındırılmış temiz katalog. |
| **2** | **Kullanıcı bunu neden arkadaşına gönderecek?** | Sadece pasif emoji kutusu yetmez. Paylaşılan her kartta **`?ch=`** ile arkadaşının **aynı 9 kareyi uygulama indirmeden 4 saniyede tarayıcıda çözüp kendi skorunu seninle kıyaslayacağı** durumsuz meydan okuma + WhatsApp'ta `iPhone ↔ Android` sıfır-engel linki vardır. |
| **3** | **Neden diğer sinema oyunlarına değil Crosscut'a zaman ayıracak?** | 12 sn baskısı + Option A (kare yakmayan taktik XOX) + *Classic/Reverse* gerilimi; `0` reklam, `0` kalp (*Movie Quiz*), `0` arkadaş maçı limiti (*Gridiron*), `0` P2W joker (*CinemaXOX*) ve `7.6 MB` açılış hızı sunar *(Not: `HARD × HARD` %70 Altın Makara yoğunluğu ve `CINE_CONCEPT` zayıflığı Faz 0/1'de düzeltilir)*. |
| **4** | **Reklamsızken gelecekte kullanıcı neden ödeme yapsın?** | **KANITLANMAMIŞ HİPOTEZ.** Ödeme kodu Faz 3 talep testine kadar **ERTELENDİ**. Çıplak Arşiv yerine sıfır-sunucu-maliyetli **Kürasyonlu Editoryal Paketler (*Cannes, A24, Noir, Sci-Fi*) + Özel 3×3 Tahta Oluşturucu (`?ch=` host öder, arkadaş bedava oynar) + Derin Filmografi/Watchlist Analizi** test edilecektir. |
| **5** | **Rakip yarın reklamsız modu ve web'i kopyalarsa ne olur?** | *CinemaXOX/Actorle/FavRadar* kâr modelleri yüzünden reklamsızlığa geçemez (`Doc 12`). Savunmamız 4 katmanlıdır: (a) hatasız/telifsiz (`CC0`) katalog & `P_greedy` tahta kalitesi, (b) 12 sn Criterion hissi, (c) birikmiş seri/izleme listesi + ampirik Nadirlik verisi, (d) Web `?ch=` + iOS + Google Play çapraz ağı. |

---

## 1. Dış & İç Denetimlerin Ortak Gerçeklik Özeti

- **Pazar Gerçeği (`Doc 14`):** Kazanan tek film uygulaması *Filmed Up* (`3,686` US, 0 reklam, Play Store canlı — ama telifli posterlerle loot box riski taşıyor). *Sportrix* (`2,281` oy → %92 negatif yorum) bayat veri yüzünden ivme kaybetti. *Callback* (`4`), *Unfocus* (`2`), *FavRadar* (`5` TR) ve *CinemaXOX* (`3` TR, Android `404`, Web yok, `$3.99/ay` P2W) kategoriyi dolduramadı.
- **Kendi Acil Ürün, Motor & Altyapı Krizimiz (`Doc 15`):**
  1. **Altyapı Kota Gerçeği:** 1 canlı maç `~380–550` Upstash komutu + `~95–120` Vercel invoke yakar → **Upstash Free (`500k/ay`) = `~33 maç/gün` fiziksel tavanıdır!** Üstelik `DesktopHome` 8 sn sonsuz ping (`405k/ay` 10 sekmeyle) ve `OnlineGame` sınırsız `2.5 sn POST_MATCH` poll (`~960 komut/10 dk`) canlıda kota yakıyor; Neon 5 dk auto-suspend nedeniyle ~240 istekte `100 CU-saat` sınırına dayanıyor; rate-limit RAM'de (`new Map`).
  2. **Canlı Oynanış & Kod Kırıkları:** Masaüstü Web'de **`Botla Oyna` kırık** (kullanıcıyı Online'a atar); `IosLaunchModal` Masaüstü/Android'i kilitler; `ProfileModal` Postgres rütbe (`Lv.5`) vs yerel sicil (`0G/0M`) bölünmesi yaşar; `OnlineGame` `consecutiveMisses` geçmez; Daily F5=0/9 yakar, tekrar açılışta `Review` kapanır, streak Postgres'e gitmez; `RULE_DECISIONS.md:50` & `sim-helpers.ts` ölü Deadlock kuralında kalmış (Option A iOS+Web'de zaten ortak).
  3. **Oyun Sonu, Bot & Mod Zayıflıkları:** `HARD × HARD` **%70.0 `GOLDEN_REEL`** (1.5 sn Titanic yazma yarışı; Rarity %94–98 işlevsiz); `CINE_CONCEPT` yalnız 5 statik tahta (%7.5 etiket); Mobilde/iOS'ta `REVERSE_CAST` "çok kare kazanır" & canlı skor gizli; `MEDIUM` bot (`0.55 < 0.6`) `EASY` ile aynı `0.1` konum skorunda ve Ters Kadraj'da 3 bot stili %100 özdeş.
  4. **Katalog & Tahta Çöküşü (`audit_catalog` + `007918da`):** `177` dizi, `36` vizyonsuz 2026 filmi, `10` Oscar/yıl hatası, `6` boş cast, `gameCatalog.ts:84-91` billing sıralamasız `P161` riski; `788/868` (%90.8) boş `boxOfficeCategory` yüzünden *Shawshank / Forrest Gump / Jurassic Park* çapa değil (`CAYLAK` %53.3 DiCaprio); `2/2` Ters Kadraj preset kırık (`7/9, 5/9`); üretilen Ters tahtaların **%26.0'ı tümü Star Wars**, %47'si seri tekrarı, %10.9'u `avgIndex >= 4` figüran (`minShared=2` ise üretimi %2'ye çökertiyor).
  5. **Telemetri & Kanıt Körlüğü:** `N = 0` gerçek insan playtesti; `/privacy` *"0 analytics SDK"* derken Vercel Hobby Analytics Custom Event desteklemiyor ve hash'i 24 saatte sıfırlıyor (D1/D7 ölçemez); çevrimdışı iOS huni ölçemez.

**Kesin İptal Edilenler (`v2 → v3` Kapsam Sadeleştirmesi / Scope Pruning):** `35mm Hayalet Makara` (**İPTAL** — reaktif XOX'ta bozuk), `ONLINE_DAILY_MATCH_CAP >= 500` & Firewall `240–300` gevşetmesi (**İPTAL** — 48 saatte prod kotasını tüketir), `iOS v1.1.0` Capacitor canlı online köprüsü (**İPTAL** — Data Not Collected + Apple 1.2 + boş kuyruk), `4–8 Kişilik Salon Kupası` (**İPTAL** — `handler.ts` sıfırdan yazım riski).

**Skill Disiplini:** Mevcut **899** yerel + **3** workspace skill'i yeterlidir; yeni harici skill kurulmaz.

---

## 2. Doğrulanmış Kırmızı Alarmlar (Tam Kod & Dosya Envanteri)

### A. App Store & Binary (`ios/` & `docs/release/`)
1. [Info.plist](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/ios/App/App/Info.plist#L7-L8) içinde `CFBundleLocalizations` yok; [project.pbxproj](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/ios/App/App.xcodeproj/project.pbxproj#L126-L129) `knownRegions = ( en, Base );` (`tr` eksik → mağazada yalnız `EN`).
2. [APP_STORE_SUBMISSION.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/release/APP_STORE_SUBMISSION.md#L81-L119): TR/EN başlıkta `XOX`/`Movie` yok, Seçenek A kuralına aykırı *"burns your try"* ifadesi var, TR anahtar kelimeleri **`101 > 100` UTF-8 byte** sınırı aşıyor.
3. [02-clock.png](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/release/store/v1.0.1/en-US/02-clock.png) gerçek `MovieSearchModal.tsx`'te olmayan metadata + sahte `LOCK SQUARE` butonu gösteriyor (Apple `2.3.3`); [APP_REVIEW_NOTES.md](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/docs/release/APP_REVIEW_NOTES.md#L5) eski `1.0.0 Build 5` metninde.

### B. Oynanış, Eşgüdüm & Erişilebilirlik (`src/`)
4. **Masaüstü `Botla Oyna` Kırık:** [DesktopHome.tsx#L94,L169-L176](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/components/DesktopHome.tsx#L94) ↔ [HomeScreen.tsx#L106,L209-L215](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/components/HomeScreen.tsx#L106) `webPlaySource` uyumsuzluğu bot seçimini Online'a atıyor.
5. **Daily & Review Kırıkları:** [GameView.tsx#L288-L294](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/features/gameplay/components/GameView.tsx#L288) & [XoxBoard.tsx#L279](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/features/gameplay/components/XoxBoard.tsx#L279) kaçırılan kare tıklanamaz; [HomeApp.tsx#L913-L1027](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/app/HomeApp.tsx#L913) F5=0/9 yakar ve tekrar açılışta `Review` kilitlenir; `useGameSession.ts` solo Daily'de *"Hamle rakipte"* basar ve kriter teşhisi vermez; `DailyShareModal.tsx` `?ch=` & PNG Cult Score & `"1:1 Kare"`/`"Sahipsiz Hücre"` i18n eksikleri taşır.
6. **Profil, Mod, Bot & Test Sapmaları:** [ProfileModal.tsx#L309-L325](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/features/profile/components/ProfileModal.tsx#L309) Postgres rütbe / yerel `0G/0M` yarılması; [OnlineGame.tsx#L1330-L1388](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/web/online/client/OnlineGame.tsx#L1330) eksik `consecutiveMisses`; Mobil `REVERSE_CAST` gizli kural/skor; `HomeScreen.tsx` `activeMode=null` + `640–1023px` tablet ölü bölge; [bot-ai.ts#L153-L216](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/core/engine/bot-ai.ts#L153) `MEDIUM` `0.55 < 0.6`, Ters 3 stil özdeş, `HARD` clamp hatası; [sim-helpers.ts#L19](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/tests/sim-helpers.ts#L19) ölü Deadlock simülasyonu; `layout.tsx` zoom kilidi.

### C. Katalog & Ters Kadraj (`src/content/` & `src/data/`)
7. `177` dizi, `36` 2026 vizyonsuz filmi, `10` Oscar/yıl hatası, `6` boş cast, `gameCatalog.ts:84-91` billing sıralamasız cast, `%90.8` boş `boxOfficeCategory` (*Shawshank/Forrest Gump* çapa değil, `CAYLAK` %53 DiCaprio), `2/2` çözülemeyen Ters preset (`7/9, 5/9`), `%26` Star Wars / `%47` kök tekrarı / `%10.9` figüran hücre (`avgIndex>=4`).

### D. Canlı Trafik, Altyapı Kota & Gizlilik (`src/web/`, `vercel.json`)
8. [protocol.ts#L73](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/web/online/shared/protocol.ts#L73) `30 maç/gün` fiziki sınırdır (`~500` Upstash cmd/maç → `<= 40/gün` geçilmemeli); [DesktopHome.tsx#L108-L164](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/components/DesktopHome.tsx#L108) 8s sonsuz ping; [OnlineGame.tsx#L449-L482](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/web/online/client/OnlineGame.tsx#L449) sınırsız `2.5s POST_MATCH` poll; [handler.ts#L86,L402](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/web/online/server/handler.ts#L86) RAM rate limit & global `lock:pair`; [IosLaunchModal.tsx](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/web/components/IosLaunchModal.tsx) Desktop/Android blokajı; [privacy/page.tsx#L114,L187](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/app/privacy/page.tsx#L114) vs `WebAnalytics.tsx` CSP çelişkisi.

---

## 3. Bağımlılık Sıralı 4 Fazlı GTM Yürütme Planı (`Stage-Gate Governance · Revize v3`)

```text
[Faz 0A: Ping/Poll/Bug Fix + /privacy + Web Huni + Özel Alan Adı + ?ch=] ──▶ [Faz 0B: Küresel Katalog + P_greedy + Billing Sort]
                                                                                                  │ (Stage-Gate 0 Geçilmeden Faz 1'e GEÇİLMEZ)
                                                                                                  ▼
                                                [Faz 1: iOS v1.0.2 ASO/Ekran + N>=10 NIHITO Playtest + Android Kapalı Test]
                                                                                                  │ (Stage-Gate 1 + Web D1 Taban Verisi)
                                                                                                  ▼
                                                [Faz 2: Motor 1+2 — Android Play Lansmanı + ?ch= Çapraz Düello + Web Ampirik Rarity]
                                                                                                  │ (Stage-Gate 2: n>=100–350 Hipotezler Doğrulanınca!)
                                                                                                  ▼
                                                [Faz 3: Koşullu Organik Ölçek + Sıfır-Sunuculu Değer Talebi Testi → (3K+ DAU: DO PvP)]
```

### FAZ 0 — Ürün Stabilizasyonu, Kota Kalkanı, Katalog & Web Ölçüm Zemini (`Gün 1–7`)

#### 0A — Acil Buglar, Kota Kalkanı, `/privacy`, Özel Alan Adı & `?ch=`
1. **Kota & Sızıntı Kalkanı (Upstash `500k/ay` + Neon `100 CU-saat`):**
   - `DesktopHome.tsx` 8 sn sonsuz ping'i ve `OnlineGame.tsx` `winner !== null` / `REMATCH_TIMEOUT_MS` sonrası `2.5s POST_MATCH` polling'i **tamamen durdur**.
   - `ONLINE_DAILY_MATCH_CAP` **ASLA `>= 500` yapılmaz** — ücretsiz Upstash kotasında güvenli **`<= 40 maç/gün`** (özel odalar öncelikli) tutulur. RAM rate limit (`handler.ts:86`) sürdüğü için Vercel Firewall `240–300`'e **çıkarılmaz** (`~100–120` Edge + `sid:${h}` oturum koruması + `rooms-list` `s-maxage=4`). Anonim inişte gereksiz `op=me` Neon uyandırması çerez kontrolüyle kesilir ve `/api/online` `503` anında statik `?ch=` + Daily + Bot modları `%100` kesintisiz çalışmaya devam eder (*Graceful Degradation* devresi).
2. **Kritik Canlı UX & Eşgüdüm Düzeltmeleri:**
   - Masaüstü Web **`Botla Oyna`** bug'ını düzelt (`DesktopHome` `playSource` ↔ `HomeScreen.handleLaunchDuel`).
   - [IosLaunchModal.tsx](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/web/components/IosLaunchModal.tsx): **Asla** tam ekran açılış duvarı çıkmasın (Android/Desktop sıfır; iOS Safari yalnız Smart App Banner + 1. maç sonrası nazik pill).
   - `ProfileModal` Postgres vs `localStorage` split-brain'i ve `DailyStreak` Neon senkronunu birleştir; `OnlineGame` → `GameView` içine `consecutiveMisses` prop'unu bağla.
   - `ReviewAnswersSheet` (`GameView.tsx` + `XoxBoard.tsx`): Daily nötr/kaçırılan kareleri + maç bittikten sonra "Sonucu Gör" tekrar açılışını açık tut + 3 kademeli keşif + her film satırında tek tık **`+ İzleme Listeme Ekle`** (*Blur Film* Clean-Room) ekle. Daily klaket sonrası F5/kapatma `0/9` yanmasını kaldır.
   - `useGameSession.ts` solo Daily *"Hamle rakipte"* hatasını sil, yanlışta tutmayan kriteri yaz; `DailyShareModal.tsx` i18n düzelt, PNG'ye Cult Score + metne streak + **durumsuz oynanabilir `?ch=` URL'si** bas.
3. **Özel Alan Adı & Hukuki Web Hunisi Telemetrisi:**
   - `crosscutgame.vercel.app` yanında özel alan adına (`crosscutgame.com` / `.film`) geç ve tüm `?ch=` / `/room/` bağlantılarını oraya bağla.
   - [privacy/page.tsx](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/app/privacy/page.tsx) Bölüm 3 ve 6'yı cookie-less toplu ölçüm için güncelle; ardından **Vercel Hobby dışı** gerçek huni ölçümü için **CSP uyumlu Umami Cloud (free 100k event/ay) ve/veya 1. taraf cookie-less Neon/aggregate sayaç + anonim `catalog:miss:{norm}`** kur (Vercel Hobby Custom Event vermediği ve hash'i 24h sildiği unutulmaz!).

#### 0B — Katalog, `P_greedy`, Cast Sırası & Simülasyon Düzeltmesi *(Pazarlama Öncesi Zorunlu)*
1. **`177` Dizi + `36` 2026 Filmi + `10` Oscar/Yıl + `6` Boş Cast Temizliği:** Yalnızca doğrulanmış vizyon filmleri çalışma zamanında kalır.
2. **`gameCatalog.ts:84-91` Cast Sıralama & `isAnchorMovie` 3-Kovalı Küresel Öncül (`STATUS.md:102`):** Wikidata `P161` için `P1545` billing sırası zorunluluğu getirilir; kırık tek-skaler `boxOfficeCategory` yerine küresel **3 kaba kova (`BLOCKBUSTER / MAINSTREAM / CULT`)** + `canonLists` kurulur (*Shawshank/Forrest Gump/Ex Machina/Spirited Away* çapa havuzu güçlenir, `CAYLAK` %53 DiCaprio tekeli kırılır). **`STATUS.md:102` gereği katalog kesinlikle küresel kalır (yerli sinema katmanı eklenmez).**
3. **Hall Yerine `P_greedy >= %95` & Ters Kadraj Onarımı:**
   - [boards.ts#L470-L525](file:///Users/efe/Desktop/untitled%20folder/FI%CC%87LMSEL/src/data/boards.ts#L470) 2 kırık Ters preset'ini (`7/9, 5/9`) değiştir.
   - `generatedBoards.ts` Ters Kadraj üreticisinde aynı seri devam filmi / başlık kökü çarpışmasını (%26 Star Wars / %47 kök) yasakla; en az 1 ortak **top-4 başrol** şartı koy (gerekirse aynı aktör sınırını "en çok 2×" ile veya kürasyonlu havuzla dengele — naif `minShared=2` üretimi %2'ye düşürmesin!).
   - Üretilmiş tahtalarda **500 açgözlü (greedy) playout `P_greedy >= %95`** geçmeden tahta yayınlama; `sim-helpers.ts`'yi gerçek Option A'ya geçir ve `RULE_DECISIONS.md#L50`'yi güncelle.

- **Stage-Gate 0 (`Go/No-Go` Kriteri):** `npx tsc --noEmit` `0`, `npm test` (Option A dahil) %100 yeşil, `npm run build:web` yeşil, `npm run verify:deploy` `16/16`, `audit_catalog.ts` **`0` FAIL**, Desktop `Botla Oyna` & `?ch=` & `ReviewAnswersSheet` canlıda doğrulanmış.

---

### FAZ 1 — iOS `v1.0.2` İyileştirme, `N>=10` `NIHITO` Playtest & Play Store Kapalı Test (`Gün 8–21`)
*(Başlangıç Şartı: Stage-Gate 0 GEÇİLDİ)*

1. **TR + EN App Store Kurtarma (`v1.0.2`, `Data Not Collected` & `4+` Korunur · `verify_store_bundle.py` `0` FAIL):**
   - `Info.plist` (`CFBundleLocalizations = [en, tr]`), `project.pbxproj` (`knownRegions = (en, tr, Base)`), TR/EN ASO başlık/altbaşlık/anahtar kelime paketleri (TR `99/100 B`), **`12 sn hile-dirençli düello` (Anti-Cheat)** vurgusu (*Cine2Nerdle* `25s` kontrası), *"burns your try"* silinir, `APP_REVIEW_NOTES.md` güncellenir, `02-clock.png` yerine gerçek `scripts/ios-sim.sh` ekran görüntüleri konur.
   - **Etik Mağaza Puan Motoru:** Yalnız 3. zafer veya 3 günlük seri anında `SKStoreReviewController` isteği (`1 → 50` oy hedefi; asla açılışta veya yenilgide değil).
2. **İlk 60 Sn, Mobil Ters Kadraj, Altın Makara & Bot Kalibrasyonu:**
   - Match #1 yalnızca `CLASSIC + CAYLAK Starter Frame`; Tur 1 saat ilk hücre dokunuşunda başlar; Daily 2 adımlı çıkış; **Günlük ile Düello/Ters Kadraj serileri birbirinden izole tutulur** (*LinkedIn Games*); **Mobil `REVERSE_CAST` üst şeridine `"Çok kare kazanır"` + canlı `X vs O` sayacı** konur; `SettingsModal` Wikidata CC0 + Capacitor MIT eklenir.
   - `bot-ai.ts`: `MEDIUM` `informed >= 0.5` ile merkez/köşe körlüğü biter, Ters Kadraj stilleri ayrıştırılır, `HARD` clamp asimetrisi ve `answerSeconds` bot hız haksızlığı düzeltilir. İsteğe bağlı `18:00` yerel bildirim (`UNUserNotificationCenter`) + `TR` saat bölgesi dostu Daily sıfırlama değerlendirilir.
   - **Zorunlu `N >= 10` Gerçek İnsan Playtesti:** Geliştirici dışı en az 10 gerçek oyuncuyla açıklama okumadan Match #1 + Ters Kadraj + `HARD` %70 Altın Makara hissiyatı gözlemlenir (Altın Makara kriteri/Rarity ağırlığı kararı bu gözlemle verilir).
3. **Google Play Kapalı Test Başlangıcı (Gün 14–21):** Mevcut `android/` Capacitor kabuğu üzerinden offline-first + `?ch=` paylaşan `v1.1` build hazırlanır, low-end Android WebView klavye QA'sı sonrası **12+ testçi × 14 gün** Play Console kapalı test sayacı başlatılır.

- **Stage-Gate 1 (`Go/No-Go` Kriteri):** `verify_store_bundle.py` `0` FAIL, `audit_catalog` `0` FAIL, `npm run gate` yeşil, **`N>=10` testçinin ≥ %80'i yardımsız 1. maçı bitirir**, Web 1. maç bitirme **≥ %50** (`n>=200–385` hipotez), `0`-sonuç arama **< %5**, iOS `v1.0.2` yayında + Android kapalı testi çalışıyor.

---

### FAZ 2 — Motor 1+2 Birleşimi: Android Lansmanı, `?ch=` Çapraz Düello & Ampirik Web Nadirlik (`Gün 22–60`)
*(Başlangıç Şartı: Stage-Gate 1 GEÇİLDİ)*

1. **Durumsuz `?ch=` Çapraz Platform Meydan Okuma Döngüsü + Çift Seri Kalkanı:** iOS (`v1.0.2/v1.1`), Android Play Store (`v1.1`) ve `crosscutgame.com` aynı `?ch=` tohum/skor linki üstünde konuşur (`0` Redis, `0` Apple 1.2 UGC, `0` Data Not Collected kaybı). İlk kez tamamlanan `?ch=` davetinde **hem gönderene hem alana haftalık 1 *"Makara Koruması"* (`Streak Freeze`, *Callback* `"Admit Two"` modeli)** verilir; bitişte tek-tık *"Karşı Tahta Gönder"* rövanşı sunulur.
2. **Google Play Üretim Çıkışı (`v1.1`) & `"The Dles"` Dizinleri:** 14 günlük kapalı test sonrası Android mağazasında `"film bilgi oyunu" / "sinema xox" / "movie grid"` boşluğu hedeflenir (rakipler `404`); `crosscutgame.com` üzerinde `dles.aukspot.com`, `dles.io/submit`, `wordleverse.net/submit`, `alldle.net` dizin başvuruları yapılır.
3. **Otomatik Katalog Tazeliği & Ampirik Nadirlik (`Web >500 Daily/gün`):** `sync-wikidata-catalog.mjs` bi-weekly PR + `P1545` billing guard + `%5` mutasyon koruması + insan onayıyla açılır; Web'de anonim hücre seçim sayacıyla Rarity gerçek oyuncu verisinden kendini kalibre eder.
4. **Hedefli İlk Topluluk Deneyi:** 3–5 küresel sinefil topluluğu ve 5 mikro-üreticiye özel `?ch=` temalı tahtalar gönderilerek `n>=100–350` örneklemle tüm huni hipotezleri ölçülür. *(Canlı Web Özel Odalar yalnız `<= 40/gün` içinde arkadaş grubu seçeneği olarak durur.)*

- **Stage-Gate 2 (`Go/No-Go` Hipotezleri — `n` Büyüklüğü Şart):**
  - Web D1 **≥ %30** (`n>=323`), Web D7 **≥ %12–15** (`n>=246`), `?ch=` davet tamamlama **≥ %35** (`n>=100`), Rövanş/2. maç **≥ %25** (`n>=323`), HTTP `429/503` `< %0.5`, Play Store `≥ 4.5★`.

---

### FAZ 3 — Koşullu Organik Ölçek, Sıfır-Sunucu Değer Testi & Motor 3 Kapısı (`Gün 61–90+`)
*(TAKVİMLE DEĞİL, YALNIZ STAGE-GATE 2 GEÇİLİRSE AÇILIR)*

1. **Sıfır-Sunucu-Maliyetli Talep Testi (Önce Ödeme Kodu YOK):** D7+ tutunan kullanıcılarda **Kürasyonlu Editoryal Paketler (*Cannes, A24, Film Noir, Sci-Fi*) + Özel 3×3 Tahta Oluşturucu (`?ch=` host öder, arkadaşlar bedava) + Derin Filmografi/Watchlist Dışa Aktarımı** üzerine niyet/bekleme listesi testi yapılır. Kanıtlanırsa StoreKit 2 + Play Billing + Stripe üzerinden **0 reklam, 0 P2W** olarak paketlenir.
2. **Motor 3 (Canlı Çapraz Platform PvP & Ligler — Yalnız `> 3.000–5.000 DAU`):** Sadece organik büyüme + gelir sinyali sunucu maliyetini karşıladığında canlı odalar Vercel+Upstash polling'den **Cloudflare Durable Objects / WebSockets**'e taşınır; ardından `"Akşam Seansı"` / Ligler / Maskeli Yayıncı Modu açılır.

---

## 4. Ölçüm Kapıları Özeti (`Lean Analytics` — Web Kapsamlı Hipotez Tablosu)

> **Kural:** Tüm huni eşikleri kanıtlanmış gerçek değil **test edilecek hipotezdir**. Offline iOS bu hunileri ölçemez; tüm dönüşüm kapıları cookie-less Web ölçümü + `N>=10` fiziksel playtest + ASC/Play Store yerleşik oranlarıyla doğrulanır (`Doc 15 §4`).

| Faz | Ana Stage-Gate Kriteri (OMTM) | Gerekli Örneklem & Yöntem | Hipotez Geçme Eşiği | Tutulmazsa Zorunlu Karar |
|---|---|---|---|---|
| **Faz 0** | Ürün/Katalog Güvenilirliği | `audit_catalog` + canlı browser QA + `npm test` (Option A) | `audit_catalog = 0`, `0` console/429 hatası, Desktop `Botla Oyna` + `?ch=` çalışır | Faz 1'e ve hiçbir tanıtıma **GEÇME** |
| **Faz 1** | İlk-Maç Tamamlama + `0`-sonuç Arama | `N>=10` yüz yüze + Web `n >= 200–385` | `N>=10` ≥ %80 yardımsız bitirir · Web 1. maç **≥ %50** · `0`-sonuç **< %5** | İlk tahtayı/12 sn saati/Ters UI'ı sadeleştir; **Faz 2'yi açma** |
| **Faz 2** | Web D1/D7 & `?ch=` Tamamlama | Web `n >= 100` (`?ch=`) · `n >= 246–323` (D1/D7/Rövanş) | D1 **≥ %30** · D7 **≥ %12–15** · `?ch=` **≥ %35** · Rövanş **≥ %25** · 429 `< %0.5` | Kırılan huni adımına dön (Altın Makara/Daily/kart); **Faz 3'ü açma** |
| **Faz 3** | Sıfır-Sunucu Değer Talebi → Motor 3 | Tutunan D7+ kullanıcılarda ilgi/ödeme testi; `DAU` takibi | Anlamlı talep sinyali; `>3.000–5.000 DAU` → Cloudflare DO göçü | Paket içeriğini değiştir; **P2W / reklam ASLA ekleme** |
