# Ajan devir kaydı (Agent Handoff)

Her ajan (Ajan, Gemini/Antigravity, Cursor) **işe başlamadan önce bunu okur**, işi bitirince **buraya kayıt düşer**. Amaç: aynı işi iki kez yapmamak, yanlış dala/dosyaya dokunmamak. Sürüm kapsamı için `VERSION_ROADMAP_AND_GATES.md`, mağaza adımları için `docs/release/ASC_RUNBOOK.md`.

Son güncelleme: 2026-11-28 (Ajan).

## 1. Şu anki durum
- **v1.0.0 (Build 1)** App Review'a gönderildi ("Waiting for Review"). Yayın modu manuel. `main` = `d34312a`, `origin/main` ile aynı, **kilitli**.
- TestFlight: iç grup "Team" (Efe + Yiğit Alp Akdoğan, rol Customer Support, yalnızca Crosscut); dış grup "Friends" beta incelemesinde, halka açık bağlantı onaydan sonra çalışır.
- Alan adı: `crosscutgame.vercel.app` (eski `cine-tactico.vercel.app` 308 ile yönlendirir). GitHub deposu adı hâlâ `cine-tactico` (kozmetik).

## 2. Dallar ve sahipleri
| Dal | İçerik | Durum |
|---|---|---|
| `main` | v1.0.0 | Kilitli. Yayın/onay dışında commit yok. |
| `feat/v1.0.1-cinema-avatars` (`687b1bf`, `e5ead5c`, `d6ec759`) | `3A` klaket+3×3 App Icon (5 PNG), 12 WebP karakter portresi, 3'lü rakip seçimi, avatar testleri | GitHub'a push edildi. 43/43 test iddiası Gemini'den; bağımsız doğrulanmadı. |
| `release/v1.0.1` (yerel) | main + avatar dalı + chore dalı (v1.1 RLS migration çıkarıldı) + splash/OG/Crosscut meta + hata paketi (Ters Kadraj tekrar yok, varsayılan FİLM havuzu, kalıcı ses kapatma, MatchFound/GoldenReel düzeltmeleri, Dune Oscar) | **Push edilmedi.** Apple v1.0'ı onaylayınca: `npm run gate`, build numarası 2, ikon+splash ile arşiv, TestFlight, gönderim. |
| `chore/security-and-v1.1-prep` (`d19a609` belgeler, `6df1c63` güvenlik geçişi) | Yol haritası, ASC runbook, changelog; motor/veri sertleştirmesi, CSP/HSTS başlıkları, k6, `fast-check` testi, Android paket adı, v1.1 RLS migration, `npm run gate` | **Push edilmedi.** Birleştirmeden önce Bölüm 4. |

## 3. Yapılanlar (tekrar etme)
- Katalog 1.040 yapım, günlük tahta, bot/avatar dağılımı, `3A` ikon kararı, mağaza metinleri EN/TR (ad `Crosscut: Cinema Duel`, alt başlık `Two clues. One film.`), 5+5 ekran görüntüsü, gizlilik/yaş/fiyat/ülke beyanları, gönderim: **bitti**. Yeniden yapılmaz; değişiklik gerekirse Runbook'a göre güncellenir.
- Avatar yönü: **12 WebP karakter portresi** seçildi. Altın madalyon / el çizimi SVG / "bilet-mühür" yönleri **iptal**; geri dönülmez.
- Tahta tasarımı: **A+ yönü** (A'nın hiyerarşisi + B'nin basılı seçili hücresi ve işlevsel kırmızısı). Prototip: `~/Desktop/Crosscut-Tahta-Prototipi/`. Uygulama v1.0.1'de, dokunulmaz dosyalar (`XoxBoard.tsx`, `ShotClock.tsx`) için ayrıca kullanıcı izni gerekir.
- İkon/avatar işinde yeni gradyan, emoji, Lucide yeniden çizimi yok (Lucide ikon envanteri v1.2'ye bırakıldı).

- `release/v1.0.1` kararları: tasarım **donduruldu** (yalnızca onaylı 3A ikon, splash, OG); CinemaIcons/BottomNav/wordmark/avatars-35mm ertelendi. Günün Kadrası'nın yeniden açılışta bitirmesi tasarım gereğidir, hata değil. Ünlülük kademeleri/şeritler v1.0.2'dir.

## 4. `6df1c63` için Ajanın okuma notları (birleştirmeden önce)
Okuduğum kadarıyla (tam denetim değil):
- **Düşük riskli, mantıklı:** `validateActorIntersection` bulanık eşleşmede uzunluk ön filtresi (mesafe ≥ uzunluk farkı, doğru); Levenshtein iki satırlı bellek sürümü; `botRecord`/`dailyResult` girdi doğrulaması; `matches.ts` UUID/limit koruması.
- **Davranış değişir (bilinçli, test et):** `lastFiveMatches` artık `[...son, yeni].slice(-5)` (eski kod 5'ten az kayıtta ilk kaydı atıyordu; yeni hâli doğru). `page.tsx` maç-kayıt efektinin bağımlılık listesine `locale`/`dict` eklendi; çift kayıt riski yok çünkü `hasRecordedMatchRef` koruması var (kontrol edildi).
- **Çevrimiçi'ne özel:** `useGameSession` sayaç mantığı `ONLINE_ROOM`'da arka planda duraklamaz. Çevrimdışı v1.0.1'i etkilemez.
- **Doğrulanmadı / ayrı denetim şart:** 262 satırlık `20261128_v1_1_worker_authoritative_rls.sql` (+ `.down.sql`). Üretime uygulanmaz; v1.1 sunucu tasarımıyla birlikte ayrı bir güvenlik incelemesinden geçer. Gemini'nin `cloudflare`, `supabase`, `k6` denetim sonuçları (`docs/updates/v1.1.0/SECURITY_BATTERY_SCALE_AUDIT_NOTES.md`) kendi beyanıdır; ben tekrar çalıştırmadım.
- `package.json`: `fast-check` devDependency ve `gate` komutları eklendi. **Yalnızca bu dalda**; `main`'e giren pakete eklenmez.
- Android `applicationId` artık `com.crosscutgame.app` (`com.cinetactico.game` hiç yayınlanmadı, Play sorunu yok). Android v1.2'ye kadar yayınlanmaz.

## 5. Sıradaki iş (v1.0 onayından sonra, bu sırayla)
1. Apple v1.0'ı onaylar → kullanıcı yayına alır → `v1.0.0` etiketi güncel, `CHANGELOG.md` yayın tarihi, `RELEASE_CHECKLIST.md`.
2. `release/v1.0.1` dalı: `feat/v1.0.1-cinema-avatars` + `chore/security-and-v1.1-prep`'in **yalnızca çevrimdışı ilgili** kısmı + A+ tahta (izinle) + küçük katalog/metin düzeltmeleri.
3. `npm run gate` tam yeşil, gerçek iPhone'da 6 akış (Kapı 7), mağaza görselleri yenilenir (ikon/ana ekran değişti), Build 2 (v1.0.1 için build numarası kuralı: Runbook 1).
4. Gönder → onay → duyuru videoları (yeni ikonla).
5. Sonra v1.1.0 online: sunucu tasarımı + RLS denetimi + App Privacy/yaş/inceleme notları (Kapı 1 ve 8).

## 6. Ajan kuralları (kısa)
1. **Bir çalışma dizini, bir ajan.** Dal değiştirmeden/stash yapmadan önce `git branch --show-current` + `git status`. Başka ajanın commit'siz işini stash'leme; sahibi commit etsin.
2. Başlamadan bu belgeyi ve yol haritasını oku; bitirince Bölüm 2-3'ü güncelle. Bir iş burada "bitti" yazıyorsa tekrarlama.
3. `main` ve `package.json` v1.0 onaylanana kadar değişmez; yeni npm paketi yalnızca dalda ve kullanıcı bilerek.
4. Denetim/skill çıktıları `docs/updates/vX.Y.Z/` altında kalır; iddia ile doğrulanmış sonucu ayır ("çalıştırıldı" yalnızca komut çıktısı varsa).
5. Beyan niteliğindeki adımları (App Privacy, yaş, DSA, gönderim) hesap sahibi onaylar; ajan yalnızca açık talimatla yapar ve kaydını düşer.
6. Başka ajanın doğrulanmamış işi, doğrulanmadan `main`'e alınmaz.

## 7. Açık kararlar (kullanıcı onayı bekliyor; ajan kendiliğinden başlamaz)
- **Pil Sağlığı paketi (P-1..P-4)** (`docs/updates/v1.1.0/SECURITY_BATTERY_SCALE_AUDIT_NOTES.md`): v1.0.1 kapsamına alınıp alınmayacağı. Onaylanmadan uygulanmaz.
- **İkon:** v1.0 Build 1 eski ikonla incelemede; yeni `3A` ikon yalnızca v1.0.1'de (karar: 2026-11-28, Build 2 ile erken değiştirme reddedildi).
- A+ tahta uygulaması: `XoxBoard.tsx`/`ShotClock.tsx` dokunulmaz listesinde; açık izin gerekir.
- **Bilinirlik/zorluk planı** (`docs/roadmap/FAME_AND_DIFFICULTY_PLAN.md`): "bilmediğim film çıkıyor" sorununun çözümü. Playtest günlüğü (Gemini) için 4 karar önerisi orada (film-only havuz, Ters Kadraj kuralı anlatılsın, günlük F5 devam, yanlış cevap geri bildirimi). **Kesin kararlar 2026-11-28 (plan §10-11):** küresel içerik (yerli sinema katmanı yok), diziler pasif, ilk 3 maç Çaylak şeridi, oda kitle seçici. Sıra plan §11'dedir. v1.0 onayından önce kod yazılmaz.
