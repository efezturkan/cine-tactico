# 10 Web Lobi, Oda Kurgusu ve Sinema Rakipleri Tersine Mühendislik Raporu

Tarih: 2026-12-04. Kapsam: Canlı tarayıcı üzerinden tek tek incelenen **15 web oyunu** (11 çok oyunculu/lobi referansı + 4 doğrudan sinema bulmaca rakibi). Amaç: Crosscut Web (`feat/web-desktop-shell`) için hem backend/oturum hem de görünür lobi/oda arayüzüne somut enjeksiyonlar üretmek ve Faz 2–4+ yol haritası birikimini kanıtlı kaydetmek.

---

## 1. Birincil Rakip Derin Analizi: CineNerdle (`cinenerdle.app`)

Kanıt ekranı: [cinenerdle-battle2.png](../rakipler/kanit/cinenerdle-battle2.png)

### 1.1 Ürün Yapısı, Modlar ve Onboarding
- **Üç Ana Sütun (`v9.0`):** `Puzzles` (günlük mantık/yer değiştirme/trivia ızgaraları + Arşiv + Create + Dashboard), `Battle` (canlı PvP film bağlama), `Trivia` (zamanlanmış canlı etkinlikler + tekrar oynanabilir arşiv).
- **Battle Hub (`/battle`):**
  - Sezon teması (*Season IX · Here Comes Santa Claus*) + Prestige `(I)` görev adımları (*Deliver Presents* = 10 galibiyet).
  - 3 alt sekme: **Battle** (`Battle 2.0` — hedef tabanlı kit kurma), **Classic** (klasik hayatta kalma), **Royale** (zamanlanmış çok oyunculu eleme + küresel günlük Top 10).
- **Battle 2.0 Kuralları (`/how-to-play/battle/battle-2` & `/battle/tutorial`):**
  - 25 sn hamle saati; ortak oyuncu/yönetmen/senarist/görüntü yönetmeni/besteci üzerinden film bağlama; bağlantı başına **3X sınırı**.
  - **3 Turlu Hazırlık (Setup Phase):** İlk 3 turda X'ler, Yasaklar ve Kazanma Koşulu ilerlemesi kapalı; ilk oyuncu Top 5000 popülerliğinde bir film oynamalı; ilk 2 turda tam kadro/ekip ipuçları açık.
  - **20 Yuvalı Battle Kit (`/battle/battle-kits`):** 1 Kazanma Koşulu (örn. *Romance* 8 film [4 yuva], *Idris Elba* 4 film [5 yuva], günlük öne çıkan *Romantic Comedy (+🎄)* 7 film), Pasif Anahtar Eşyalar (*Evil Ex* = 2X ekler, *The Notebook* = Top 1000 dışı hamlede 2 başrol açar), Tek Kullanımlık Can Simitleri (*Block*, *Cast*, *Rush* rakibi 12 sn'ye düşürür, *Time* +15 sn, *Skip*).
  - **Yardımcı Modüller:** `/battle/tutorial` ("Coach" ile 4 bölümlü *La La Land* rehberli maçı), `Practice Mode`, `/battle/arenas` (özel/açık arena tarayıcısı: `maxPlayers`, `maxInArena`, `maxLinkUsage`, `secondsPerTurn`), `Now Playing` (17 başlangıç filmi), `Today's Leaderboard` (kazanma koşulu başına Top 10), `Analytics` (Season 9 en çok oynanan 10 film), `Recent Battles`.

### 1.2 İş Modeli ve Gelir Kurgusu
- **Ücretsiz Katman:** Yoğun programatik reklam yığını (Prebid, `rp.liadm.com`, `btloader.com`, `html-load.cc`) + `/battle` ekranında 4 ayrı yerde tekrarlanan kalıcı **"Remove ads / Go ad-free"** şeritleri.
- **Cine-Nerd Membership (`/subscriptions`):** Stripe tabanlı abonelik (Reklamsız deneyim, performans artışı, özel Trivia etkinlikleri, Beta erişim, *Cine-Nerd* profil rozeti). Ancak **fiyatlandırma planları dahi `Sign in to subscribe` duvarının arkasına gizlenmiş** durumda.

### 1.3 Crosscut'ın CineNerdle'ı Geçebileceği 5 Net Zayıflık
1. **Agresif Giriş Duvarı:** Custom Battle Kit, tüm oyunculara karşı Ranked eşleşme, `Recent Battles` geçmişi, tam `Analytics` ve fiyat bilgisi bile hesap açmadan kapalı. Misafir oyuncular kendi aralarında silolanıp maç geçmişini kaybediyor.
2. **Reklam & Upsell Kalabalığı:** Tek `/battle` sayfasında 4 farklı "Remove ads" kutusu ana oyun odağını boğuyor.
3. **Yüksek Bilişsel Yük:** 20 yuvalı kit + Setup Phase + Patch 9.1 *Skip* istisnaları yeni oyuncuyu yoruyor. Crosscut'ın 3×3 kesişim tahtası 3 saniyede anlaşılıyor.
4. **Halka Açık İstatistik Eksikliği:** Misafir profilinde kalıcı sicil, public profil URL'i ve cihazlar arası sıfır-kayıp bağlama akışı yok.
5. **Veri Şeffaflığı:** Crosscut tek bir sade taktik tahta + sıfır reklam + ilk ziyaretten itibaren gerçek kimlik (`player_id` + ASCII `@handle`) ile sürtünmesiz giriş sunuyor.

---

## 2. 11 Çok Oyunculu Lobi & Oda Referansı (Canlı Gözlem Matrisi)

Kanıt ekranları: [garticphone-lobby.png](../rakipler/kanit/garticphone-lobby.png) · [jklm-room.png](../rakipler/kanit/jklm-room.png) · [papergames-tictactoe-lobby.png](../rakipler/kanit/papergames-tictactoe-lobby.png)

| # | Oyun (Kategori) | Giriş Engeli | Reload Kalıcılığı | Oda URL / Davet | İstemci / Ağ Gözlemi | Dereceli & Liderlik Konumu |
|---|---|---|---|---|---|---|
| 1 | **PaperGames.io** *(1v1 Izgara / XOX)* | Yok (ilk oda/maçta 1-alan `"Who are you?"`) | ✅ `ScoutGuest99` + oda korunur | `/en/r/<10-char>/<num>` + **QR Kod** | `POST /api/authentication/refresh` (401) → `POST /api/authentication/guest-registration`, `GET /api/profile/{id}/glicko2`, Socket.IO | `Game progress` (`Level 1`), `Daily Leaderboard`, `RANKA` 30 günlük Glicko-2 ayrı |
| 2 | **CineNerdle** *(Sinema PvP)* | Yok (`Skip tutorial`) | ✅ `GuestPB672C` + `/battle/arenas` korunur | `/battle/join/<Host>:<token>` | `/api/general/movie-index/manifest`, `/api/battle-data/arenas-data?mode=battle` | Misafir yalnız misafirle; Ranked için giriş şart |
| 3 | **Lichess.org** *(1v1 Strateji)* | Yok | ✅ Bekleme odası (`/game/<id>`) korunur | `/game/<8-char>` + **QR Kod** | Sıfır HTTP polling, WebSocket + statik QR modülü | Misafir yalnız `Casual`; `Leaderboard` herkese açık, `REGISTER` üstte pasif |
| 4 | **Gartic Phone** *(Parti Oda)* | Yok (reklam arası var) | ❌ Reload'da oda & geçici ad sıfırlanır | `/lobby` + `INVITE` kopya | Kalıcı socket + `beforeunload` uyarısı | Yok |
| 5 | **Skribbl.io** *(Parti Çizim)* | Yok (ad + avatar + `Play!` / `Private Room`) | ✅ Girilen ad korunur | `/?<8-char>` (`POST /api/play`) | `POST /api/play` bootstrap + socket; bekleme odası içinde satır içi ayar + canlı log | Yalnız oda içi tur puanı |
| 6 | **Codenames.game** *(Parti Tahta)* | Çerez + 1-alan takma ad | ✅ Aynı oda URL'inde (`/r/<w>-<w>`) kalır | `/r/<kelime>-<kelime>` (`ranoz-lozad`) | Next.js bundle + WebSocket; kompakt `Admin` popover | Yok |
| 7 | **JKLM.FUN** *(Parti Trivia)* | Yok (oto `Guest3289` + açık oda dizini) | ⚠️ Ad korunur, odaya yeniden `OK` ister | `/<4-HARF>` + **maskeli `●●●● 🔒`** | `GET /api/rooms`, `POST /api/startRoom`, `POST /api/joinRoom`, Socket.IO | Canlı küresel sayaç (`695 players · 90 public rooms`) |
| 8 | **Colonist.io** *(Strateji Tahta)* | App/Giriş önerisi + `Continue as Guest` | ✅ `POST /api/user-state/create` (`Kippy#7402`) | `/mobile#<roomId>` (`#gold9061`) | `GET /data/rooms.json`; açık oda tablosu + boş koltukta **`Add Bot`** | `Bots / Casual / Ranked` ayrı; kayıtlı avatar vs misafir silueti |
| 9 | **TETR.IO** *(Rekabetçi Arcade)* | Tek `USERNAME` (boş = oto `guest-xxxxxx`) | ❌ Reload'da misafir & `#KCZN` sıfırlanır | URL değişmez (`#KCZN`) | Edge probing (`*.spool.tetr.io`) + Ribbon transport | `TETRA LEAGUE` ve `PUBLIC ROOM` misafire açıkça kilitli |
| 10 | **Jstris** *(Hızlı Çok Oyunculu)* | Yok (anında canlı izleme) | ❌ Reload'da yeni misafir + ana oda | `/join/<6-char>` (`YM4I0Q`) | Shard tabanlı (`s:M1` → `s:S2`); kayıtlılar `/u/<ad>` linkli, misafir düz metin | Global liderlik & sprint kayıtları |
| 11 | **Slither.io** *(Arena)* | Yok (`Nickname` + `Play`) | ❌ Reload'da ad boşalır | Sunucu seçimi, kod yok | Anında canlı sunucuya bağlantı | Oyun içi HUD Top 10 + alt-solda kişisel sıra (`395 of 512`) |

---

## 3. Diğer Sinema Bulmaca Rakipleri (4 Doğrudan Alan Rakibi)

| Oyun | Çekirdek Döngü & Farkı | Gelir Modeli | Crosscut'a İlham / Fırsat |
|---|---|---|---|
| **MovieGrid** (`moviegrid.io`) | 3×3 film ızgarası, toplam **9 tahmin** (doğru+yanlış), `Today / Yesterday / Off Script / TV Grid / Classic / Deep Cut / Archive`, oyun sonunda **3 adet 3×3 topluluk nadirlik ızgarası** (En Popüler %, En Nadir %, Kare Başarı %) | Programatik display reklam (Prebid) | **Faz 2+:** Maç sonu/günlük sonu topluluk nadirlik yüzdesi; ayrıca MovieGrid noktalama istiyor — Crosscut'ın esnek araması ve 12 sn PvP düellosu çok daha akıcı. |
| **Framed** (`framed.wtf`) | 4 günlük mod (*Classic, One Frame, Titleshot, Poster*) + 1000+ Arşiv + ShotDeck ortaklığı + kare başına Top 10 topluluk tahmini | Video + Display reklam + **Shopify ürün mağazası** (`Shop`) | **Faz 2+:** Kare/soru bazlı küresel tahmin dağılımı ve organik topluluk paylaşımı. |
| **Actorle** (`actorle.com`) | 12 oyunlu üst merkez + *Fill The Grid* (`/fill-the-grid/`, 16 hak) + *Cinephile mode* + *Groups* (50 kişilik yarış) + iOS App | **Actorle Plus:** `$2.99/ay` veya `$24.99/yıl` (Stripe Link, şeffaf fiyat, hediye kodu) + Playwire reklam | **Faz 3–4+:** Gizli abonelik yerine (CineNerdle'ın aksine) şeffaf, kozmetik/arşiv/grup odaklı sade destek modeli. |
| **Box Office Game** (`boxofficega.me`) | Tarihsel hafta sonu Top 5 ABD gişe tahmini, ücretsiz/puan-kıran ipucu ekonomisi, `Transfer game history` | AdSense + **Ko-fi / Buy Me a Coffee** bağışı ile Arşiv kilidi açma | Crosscut Arşiv'i ücretsiz açarak organik günlük geri dönüşü büyütüyor; puan-ipucu ekonomisi gelecek solo modlar için not edildi. |

---

## 4. Crosscut Mimari & Arayüz Enjeksiyon Planı (Fazlara Göre)

### 4.1 Faz 1 (Kimlik Çekirdeği & Lobi Sertleştirme — Hemen Uygulanır)
1. **Ertelenmiş (Deferred) Misafir Oluşturma (`PaperGames` modeli + güvenlik):** `GET /api/identity?op=me` geçerli çerez yoksa **0 DB yazma / 0 Redis komutu** ile `{ authenticated: false }` döner; yeni `players` satırı yalnız etkileşimli `POST /api/identity?op=session` (idempotent `client_nonce` + `navigator.locks` + rate limit) ile yaratılır.
2. **Hard-Reload Dayanıklı Bekleme Odası + Kimlik (`Lichess` + `PaperGames` + `Codenames`):** `HttpOnly` `cc_sid` çerezi + sunucu `roomOf:<playerId>` + `sessionStorage` ile sayfa yenilense bile hem kimlik, hem bekleyen oda, hem aktif maç kesintisiz geri döner (`Gartic Phone` ve `TETR.IO` zaafiyetini çözer).
3. **Tam Davet Linki Yapıştırma Düzeltmesi (`OnlineLobby.tsx` gerçek hata düzeltmesi):** Yapıştırma alanında `extractRoomCode()` ile `https://.../room/7K9P2A` veya `?oda=7K9P2A` içinden doğrudan 6 haneli kod ayıklanır.
4. **1-Tık Hızlı Kimlik Kartı (`QuickIdentityCard`):** İlk ziyarette 0 pop-up; ilk Online girişte yalnızca `handle_is_custom === false` ise küratörlü ASCII `@handle` hazır dolu gelir (*Devam Et* / *Yeni Öneri* / anlık yeşil-kırmızı uygunluk kontrolü).
5. **2 Koltuklu Bekleme Odası (`Gartic Phone` + `Colonist`) + Yerel SVG QR (`Lichess` + `PaperGames`) + Yayıncı Maskesi (`JKLM.FUN`):** Bekleme ekranında `[Kurucu · @handle]` vs `[Boş Koltuk · Bekleniyor…]`, harici ağ çağrısız yerel SVG QR kod, tek tık göz ikonuyla `●●●●●●` kod maskeleme ve 15 sn bekleme sonrası sakin **"Beklerken Botla Oyna"** çıkışı.
6. **Net Mod Ayrımı Rozetleri (`TETR.IO` + `CineNerdle` + `Colonist`):** Hızlı Eşleşme kartında **Dereceli · 12 sn**, Özel Gösterim kartında **Özel · Derecesiz** ayrımı netleştirilir.

### 4.2 Faz 2–4+ Yol Haritası Birikimi (Kodlama Kapsamı Dışı, Kayıtlı Backlog)
- **Faz 2 (Rank, Profil & Liderlik):**
  - Glicko-2 uyumlu iki ayrı 1v1 havuzu (**Klasik 1v1** & **Ters Kadraj 1v1**), 5 maç kalibrasyon, 6 sinema ligi (*Kısa Metraj · Matine · Gala · Seçki · Başyapıt · Kanon*).
  - **Slither.io / PaperGames deseni:** `/leaderboard` altında ilk 100 dışındaki oyuncu için sabit kişisel sıra şeridi (`#342 · Üst %18`).
  - **Jstris / Colonist deseni:** Açık salonlarda ve liderlik tablosunda doğrulanmış hesap rozeti ve tıklanabilir `/u/[handle]` Sinefil Sicil profili.
- **Faz 3 (Guest → E-posta Bağlama & Sezon):**
  - 15 dk ömürlü `sha256` hash'li OTP/Magic Link ile sıfır veri kayıplı bağlama + otomatik merge'siz çakışma çözümü.
- **Faz 4+ (Yeni Modlar & Sosyal):**
  - *MovieGrid* tarzı günlük maç sonu 3×3 topluluk nadirlik yüzdesi ızgarası; *CineNerdle Arenas* tarzı özel kural/izleyici kapasitesi (`maxInArena`, `maxLinkUsage`).
