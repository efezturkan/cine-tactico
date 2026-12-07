# Proje durum kaydı

Bu dosya projenin tek durum kaydıdır: işe başlamadan önce okunur, iş bitince buraya kayıt düşülür. Amaç: aynı işin iki kez yapılmaması ve dal sahipliğinin bilinmesi.

Son güncelleme: 2026-12-06 (iOS 1.0.1 yayında; `main` tek dal; web kimlik sertleştirme turu tamam). Tek durum kaydı bu dosyadır; sürüm notu `CHANGELOG.md`, kural gerekçesi `docs/product/RULE_DECISIONS.md`, ölçüm raporu `docs/release/V1_0_1_AUDIT.md`.

> **Sürüm adlandırma (karar 2026-11-30, Efe):** Eski "v1.0.1" çalışması **1.0.0**'a katlandı (yeni 1.0.0 = `1.0.0 (4)`, dal `release/v1.0.0`). **Online eşleşme artık 1.0.1** (eski adı v1.1.0). Klasörler eski adıyla kaldı: `docs/updates/v1.0.1/` = 1.0.0 çalışma arşivi, `docs/updates/v1.1.0/` = online arşivi, `docs/release/V1_0_1_AUDIT.md` = 1.0.0 denetimi. Bu dosyada "eski v1.0.1" geçen yer 1.0.0'dır.

## 00. Karar (Efe, 2026-12-08): sonraki iOS güncellemesi = web ile eşit, eksiksiz
- Gizli özellik yok: web ve çevrimiçi tarafta olan her şey iOS'ta (`ios-online`) açık ve kullanılır olacak. EXP/seviye, Elo (gizli puan), görünür rütbe, sıralama (leaderboard), gösterge paneli (dashboard), görevler, Makara ve mağaza.
- Ekonomi: maç kazandıkça Makara; Makara yalnızca kozmetik alır (gerçek para yok, AGENTS #5). Mağazadan açılacak kalemler: çerçeve, mühür, tema, unvan **ve uygulama ikonu** (iOS alternatif ikon).
- Durum (2026-12-08): motor, sunucu, panel, kozmetik çizimi, rakip kozmetiği protokolde VAR ve testli (`ios-online` paket taraması 50/50, `ios-offline` 46/46). **Yok:** rütbe geçmişi, sezon sonu ödülü, arkadaş sıralaması, ilk 500'ün ötesinde sıra. Sahne yalnızca kimlik oturumu varken görünür (misafire tek satır yönlendirme var).
- **Mağazada uygulama ikonu (2026-12-08):** 4 alternatif ikon (`icon_light` 150/S3, `icon_noir` 250/S6, `icon_gold` 400/S10, `icon_tech` 450/S16). `AppIcon-*.appiconset` + `ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES`, Swift `setAppIcon/getAppIcon` (izin listeli), web'de favicon değişimi, `useAppIconSync` yalnız çevrimiçi hedeflerde. Doğrulama: `tsc` 0, `shop-icons.test.ts` geçti (zincire eklendi), lint 0 hata, `ios-online` tarama 50/50 (`shop-icons` var), `ios-offline` 46/46 (`shop-icons` yok). Derlenmiş `App.app` `Info.plist`inde 4 `CFBundleAlternateIcons` ve `Assets.car`da 4 ikon görüldü. **Görülmedi:** simülatörde gerçek ikon değişimi (sistem uyarısı), gerçek cihaz. İkon görselleri `ios-offline` ikilisinde varlık kataloğu üzerinden de bulunur (kullanıcıya görünmez; ios-online ile gönderilecek).
- **Seviye atlama anı (2026-12-08):** `levelUp.ts` (saf: görülen seviye ile güncel seviye farkı, Makara, aralıkta açılan kalemler) + `LevelUpHost` (ana ekrana dönüşte ve uygulama öne gelince ilerlemeyi okur, tek sahne gösterir, `localStorage` `crosscut.levelseen.v1:<id>`). İlk açılışta ve seviye düşünce kutlama yok; çok seviye tek sahnede toplanır. Doğrulama: `level-up.test.ts` geçti (zincirde), `tsc` 0, lint 0 hata, `ios-online` 50/50 (host var), `ios-offline` 46/46 (host yok). Ekranda görüldü (mock ilerleme, 390 px): sayı, +125 Makara, açılan kalemler, Devam ile kapanış ve kayıt. **Görülmedi:** gerçek maç sonrası uçtan uca akış (sunucu XP'si), simülatör/cihaz.
- **Dış denetim düzeltmeleri (2026-12-08):** `APP_REVIEW_NOTES.md` Sahne, Makara (gerçek para yok, IAP yok), sıralama ve alternatif ikonları anlatıyor, eski yazı tipi cümlesi düzeldi. Sahne/sıralama dokunma hedefi 44pt, alt yazı 11px. Maç bitişinde iki yazım artık kilit içinde birlikte çalışır. Maç sonu kartında `+XP, +Makara` satırı (sunucu ödül özetini 15 dk saklar, oyuncu yalnız kendi ödülünü görür, 0 ödülde satır yok): `progression-server` 47/47, `ios-online` 122/122, `web-online` 138/138, bundle 50/50 ve 46/46. **Görülmedi:** ≥2 hamlelik gerçek maçta satırın ekranda belirmesi.
- **Rakip avatarı ve misafir satırı (2026-12-08):** `PublicMatch.avatars` (yalnız `avatar_xxx` biçimi; join'deki tek doğrulama sorgusu avatarı store'a yazar, maç yoklaması DB'ye gitmez: `web-identity` 'canlı yoklama 0 DB sorgusu' kuralı korunur). Eşleşme kartı rakibin gerçek avatarını gösterir; oyun içi üst çubukta rakip avatarı yok (bilinçli, tek odak). Kimliksiz oyuncuya Profil'de `SahneGuestHint` satırı. `progression-server` 51/51 (görev kontrolü artık rastgeleliğe bağlı atlanmaz), `web-identity` 126/126, `web-online` 138/138, `ios-online` 122/122, bundle 50/50 ve 46/46. **Görülmedi:** iki gerçek oyuncunun avatarını eşleşme kartında görmek, gerçek cihaz.
- **Duyusal katman, ilk adım (2026-12-08):** Yeni anlara ses ve titreşim, yalnız sunucu işlemi başarılı olunca: görev ödülü (`playSuccess` + `haptic.success`), satın alma (`playClapperSnap` + `haptic.purchase`), kuşanma (`playSelect` + `haptic.light`), seviye atlama (yeni `playLevelUp`: 4 osilatör, yarım saniye, alt harmonikli + `haptic.levelUp`). Sessiz mod ve titreşim tercihi her zaman geçerli. `audio-bus` 20/20, bundle 50/50 ve 46/46. **Görülmedi/duyulmadı:** gerçek cihazda ses dengesi ve Taptic hissi; ayar bana değil kulağa ve ele bağlı. Tahta fiziği, akustik kimlik paleti, Ters Kadraj adaleti bu adımda yok.
- **Düello sonuç kartı (2026-12-08):** Günün Kadrajı'nın görsel kartı zaten vardı; düello yalnız metin paylaşıyordu. `duelCardCanvas.ts`: aynı sade dil (siyah zemin, 3x3 ızgara, skor, sonuç cümlesi, bağlantı), kare ve hikâye boyutu, film adı yok. Sonuç ekranındaki Paylaş düğmesi önce görsel kartı (`shareImageCard`: iOS yerel sayfa, web dosya paylaşımı, indirme) dener, olmazsa metne düşer. Hem bot hem online düellolarda, `ios-offline` dahil (çevrimdışı çalışır). `duel-card` 10/10, `daily-share` 23/23, `share` 13/13, bundle 50/50 ve 46/46. Gerçek tuvalde iki boyut gözle görüldü. **Görülmedi:** iOS paylaşım sayfasının gerçek cihazda açılması, web dosya paylaşımının mobil tarayıcıda çalışması.
- **Hızlı eşleşme rövanşı cilası (2026-12-08):** Rövanşın kendisi (sunucu `match-rematch`, X/O takası, yoklama) zaten vardı ve testliydi. Eklenenler: (1) aynı iki oyuncu arasında seri tablosu (`PublicMatch.h2h`, yalnız rövanşta, bitmiş maç dahil, her oyuncu kendi gözünden; anahtar özeti sunucuda kalır, sızmaz), (2) 'Rakip bekleniyor · 14' kalan süre sayacı, (3) süre dolunca sessiz kaybolmak yerine 'Rakip yanıtlamadı. Yeni rakip bulabilirsin.' notu. `web-online` 142/142, `ios-online` 122/122, bundle 50/50 ve 46/46. **Görülmedi:** iki gerçek oyuncuyla ekranda sayaç, seri satırı ve not; gerçek cihaz.
- **Efe'ye ait, yayın öncesi ZORUNLU:** (1) canlıda en az bir hesap bağlama yöntemi açık olmalı (e-posta OTP `EMAIL_FROM` ve/veya `APPLE_AUTH_ENABLED=1`); şu an hepsi kapıysa kimse sıralamaya giremez, sıralama paneli boş görünür. (2) Neon'da güncel `schema.sql` (3 yeni tablo). (3) Web deploy, sonra `ios-online` arşivi. (4) ASC App Privacy/yaş beyanı.
- Sıra ve kabul kriterleri: bu bölümün altına her adım bitince işlenir.

## 0. iOS 1.1.0 çevrimiçi hazırlık (2026-12-07, yerel dal, push yok)
- Yeni hedef `ios-online` (tek kaynak `src/config/appTarget.js`; sürüm `1.1.0`, build 7). `ios-offline` 1.0.x paketi bit düzeyinde aynı davranır; ikisi ayrı taranır (`release-bundle --strict` ve `--target=ios-online`).
- Kod: API tabanı `v1/bootstrap.json` (önbellek, canlı, yerleşik varsayılan), yerli kaynak için CORS + Bearer, Google iOS'ta gizli, ilk çevrimiçi girişte kullanım koşulları/topluluk kuralları kapısı, uygulama içi hesap silme (sunucu + yerel oturum), `/r/KOD` davet ayrıştırıcı (alan adından bağımsız), `PrivacyInfo.ios-online.xcprivacy` (`node scripts/ios-target.mjs ios-online|ios-offline`).
- Doğrulama (2026-12-07): `tsc` 0, `npm test` 0, `npm run build:web` 0, lint 0 hata, `ios-online` paket taraması 50/50, `ios-offline` 46/46, `ios-online.test.ts` 67/67. Simülatörde (iPhone 16e, yerel API) kapı, misafir sırası ve hesap silme görüldü. **Yapılmadı/doğrulanmadı:** üretim API'sinde OPTIONS/CORS dağıtımı, gerçek cihaz, gerçek e-posta kodu, iki oyunculu maç, Keychain'in yeniden açılışta kalıcılığı, avukat incelemesi.
- **Universal Links (2026-12-07):** `public/.well-known/apple-app-site-association` (`2T8SDVZF4G.com.crosscutgame.app`, `/room/*` ve `/r/*`, `application/json` başlığı `vercel.json`da), `ios/entitlements/` altında hedefe göre yetki dosyası (`ios-target.mjs` değiştirir; yalnız ios-online `applinks:crosscutgame.vercel.app` taşır), Swift köprüsü (`lastURL` soğuk açılış yedeğiyle) + `deepLink.ts` dinleyicisi (soğuk/sıcak açılış, koşul kapısından sonra odaya alır). Gerçek cihazda ve AASA canlıya dağıtılınca doğrulanmalı. Engelleme artık özel oda katılımında ve açık oda listesinde de geçerli; kullanım koşullarında 24 saat inceleme taahhüdü var.
- **Mağaza, Yasal & Android Hazırlık Tamamlama (2026-12-07):** `Info.plist` `CFBundleLocalizations` (`en`, `tr`) + `project.pbxproj` `knownRegions` (`tr`); `vercel.json` `.well-known/assetlinks.json` + `/r/:code` + `.well-known`/`v1` önbellek koruması; `APP_REVIEW_NOTES.md` temiz `1.1.0 (7)` + `APP_STORE_SUBMISSION.md` Seçenek A / 94B TR anahtar kelime düzeltmesi; Android `AndroidManifest.xml` `autoVerify` App Links + `build.gradle` `1.1.0 (7)`. `verify_store_bundle.py` `0 fail`, `npm run gate` (6/6 kapı) tam yeşil.
- **Gizlilik, Güvenlik & Saklama Sertleştirme (2026-12-07):** `deleteAccount` içinde geçmiş `handle_audit_log` kayıtları silinir (`db.ts`), `profile-update` `favoriteDirector` küfür filtresiyle korunur (`handler.ts`); `/privacy`, `/terms`, `/support` ve `/delete-account` sayfaları Web + iOS + Android için saklama süreleri (`15dk/30dk/10dk/30gün/365gün`), alt işleyenler, KVKK m.9/11, GDPR, CCPA, 13+, sıfır tolerans UGC ve web-özel Vercel Web Analytics açıklamalarıyla (`ios-offline` paketine sızmadan) güncellendi.
- **Efe'den beklenen:** `1.1.0 (7)` numarasının onayı, ASC App Privacy / Yaş Derecesi beyanı (doc 05 §13.9), üretim API dağıtımı.
- `.eslintrc.json`a `root: true` eklendi: iç içe çalışma ağaçlarında lint artık çakışmıyor; `npm run gate` bu ağaçta baştan sona yeşil (çıkış 0).

## 1. Şu anki durum (2026-12-06)
- **iOS 1.0.1 YAYINDA** (etiket `v1.0.1-b6`). iOS uygulaması hâlâ çevrimdışıdır (`NEXT_PUBLIC_APP_TARGET=ios-offline`); online/PvP iOS'a sonraki yamada girer (1.0.1'e sığdırılmadı, karar: ayrı yama, çünkü App Privacy/yaş/inceleme notları ve Apple 4.8/5.1.1(v) hesap silme/Sign in with Apple gereksinimleri değişir).
- **Web kimlik (2026-12-06):** üretimde yalnızca misafir oturumu açık (Google/e-posta/Apple kodu hazır ama env yok: `GOOGLE_CLIENT_*`, `EMAIL_FROM`; Apple `APPLE_AUTH_ENABLED=1` ile açılır). Sertleştirme: OTP yanlış denemesi atomik sayaç + e-posta başına saatlik 10 yanlış kilidi + IP hız sınırı; Apple jetonu için nonce zorunlu (ham nonce'un SHA-256'sı) + IP hız sınırı; `switchToken` tek kullanımlık; sunucu tarafı misafir maçı varsa sessiz ezme yok (`confirm_switch`); üretimde `http://localhost` CORS reddi; bozuk %-kodlu çerez artık 500 değil. Testler: `web-identity.test.ts` 111/111.
- Önceki durum (2026-12-04) aşağıda tarihî olarak kalır.

## 1b. Önceki durum (2026-12-04)
- **iOS 1.0.0 (5) YAYINDA** (App Store, Ready for Distribution, 174 ülke). Yayınlanan kod: `87b8e8e`, etiket `v1.0.0-b5`. Kimlik: App Store ID `6840294898`. Apple 5.6 (gizli özellik) retine yanıt olarak kapalı özellik kodu fiziksel olarak sökülmüştür; App Privacy: Data Not Collected.
- **`main` = her şey** (`origin/main` ile aynı): yayınlanan iOS kodu + web dalı (`feat/web-desktop-shell`) birleşti. Web yalnızca `NEXT_PUBLIC_APP_TARGET=web` ile derlenir; iOS paketine girmez (`npm run gate`, `release-bundle` 23/23 ile kanıtlı). iOS arşivi bundan sonra `main`'den alınır.
- Web (crosscutgame.vercel.app) canlı, misafir kimlik + online Neon/Upstash ile çalışıyor; yayın prosedürü `docs/web/DEPLOY_RUNBOOK.md`. iOS odağında web yalnızca bakım (haftalık `deploy:web`, 30 gün kuralı).
- Alan adı: `crosscutgame.vercel.app` (eski `cine-tactico.vercel.app` 308). GitHub deposu adı hâlâ `cine-tactico` (kozmetik).

### iOS sıradaki iş (öncelik sırasıyla)
1. **Yayın sonrası izleme (ilk 7 gün):** ASC → App Analytics/Crashes/Ratings günlük bak; çökme ya da 1 yıldız örüntüsü varsa 1.0.1 acil yama. Gerçek cihazda hâlâ ⏳ olan maddeler (`RELEASE_CHECKLIST.md`): uçak modu açılışı, VoiceOver, 20-30 aç/kapa bellek/ısınma, ≥5 geliştirici olmayan kişiyle ilk 30 sn.
2. **Web mağaza bağlantısı:** App Store sayfası yayılınca (şu an `itunes.apple.com/lookup` boş dönüyor) Vercel `NEXT_PUBLIC_APP_STORE_URL=https://apps.apple.com/app/id6840294898`, ardından `npm run deploy:web`.
3. **1.0.1 küçük paket (ayrı, kod değil içerik/metin):** "Eden (film, 2024)" / "Formula 1 (film)" başlık parantezleri; lisanslar metnine Wikidata CC0 cümlesi ve açık kaynak bölümü; 05-offline mağaza ekran görüntüsünü yenile (yeni 36 px avatar).
4. **Bağımlılık turu (tek dal, tam test):** Capacitor 8.6.0 → 8.6.2 (core/cli/ios/android dependabot PR'ları), autoprefixer, postcss, `@types/node`, lucide-react; Next 14.2.35 kararı. Önce `npm run gate`, sonra simülatör, sonra TestFlight. Her birini ayrı değil, birlikte dene.
5. **1.0.1 ana kapsam kararı (Efe):** iOS'ta online eşleşme (web'de kanıtlandı; iOS için App Privacy/yaş/inceleme notları/mağaza metni değişir, Seçenek A kuralı kararı `RULE_DECISIONS.md` §5) mi, yoksa önce tahta kalitesi (A+ planı, `XoxBoard`/`ShotClock` izinli dokunuş) ve pil paketi (P-1..P-4) mi.
6. **v1.1 teknik borç** (`docs/v1.1-tech-debt.md`): oyuncular tutarsa ilk iş; şimdi yapılmaz (kullanıcıya getirisi yok).

<details><summary>Önceki durum notları (2026-11-30 / 12-02, tarihî)</summary>

- **2026-12-04: 1.0.0 (5) YAYINDA.** App Review onayladı (gönderim Çarşamba 03:39, "Review Completed"); Efe'nin onayıyla "Release This Version" basıldı, ASC durumu **Ready for Distribution**, 174 ülke (Çin anakarası kapalı), Mac/Vision Pro kapalı. Yayın öncesi bakıldı: EN ve TR mağaza metni, TR ekran görüntüleri (6), App Privacy "Data Not Collected", gizlilik URL'si her iki dilde `https://crosscutgame.vercel.app/privacy`. Mağaza kaydının (apps.apple.com/app/id6840294898) yayılması saatler sürer; canlı olunca web'deki App Store bağlantısı yuvası (`NEXT_PUBLIC_APP_STORE_URL`) doldurulup yeniden deploy edilir. ASC'de "App Review" yanındaki kırmızı işaret reddedilmiş eski beta build'in (1.0.0 (1)) kaydı, engel değil.
- **v1.0.0 (Build 1)** App Review'da ("Waiting for Review"). Yayın modu manuel. `main` = `d34312a`, `origin/main` ile aynı, **kilitli**.
- **1.0.0 (Build 2)** = bu dalın içeriği (eski "v1.0.1"). Sürüm numarası 2026-11-30'da `1.0.1`den `1.0.0`a çekildi (`package.json`, `project.pbxproj`, Ayarlar yazısı); build numarası 2. TestFlight'a 2026-11-29 21:57'de yüklenen paket `1.0.1 (2)` etiketli ve bugünkü eksik kapatmalarından önceydi: **`1.0.0 (2)` olarak yeniden arşivlenip yüklenmeli**. Kilit commit'leri (2026-11-30, push yok): `c335e7c` kod+veri+testler, `c8de55e` mağaza görselleri/web, `29102f8` belgeler, ardından cila commit'i (hover, VoiceOver adları, etiket parantezleri, Yerel Sıfırla metni); etiket `v1.0.0-b2` cila commit'ine taşındı (yerel, push yok). Commit'e girmeyenler (bilerek, yerel kalır): `promo/` (118 MB), `docs/release/launch-pack/videos/*.mp4`, `docs/updates/v1.0.1/` altındaki ağır görseller (full-flow-audit, arşiv, asset-pack varlıkları, app-icon paftaları).
- **GÜNCEL BUILD: `1.0.0 (4)`** (kanon ağırlığı eklendi; bkz. FAME_AND_DIFFICULTY_PLAN §12; **yüklendi 2026-11-30 15:41**, `Upload succeeded`, `CFBundleVersion 4`, etiket `v1.0.0-b4`; ASC'de işlenmesi bekleniyor). **ASC'de Build 1 hâlâ "Waiting for Review"; geri çekme ve Build 4'ü gönderme Efe'nin açık onayını bekliyor.** *Önceki yükleme (15:09):* **`1.0.0 (3)`** ikon düzeltmesiyle (klaket %112 büyütüldü, kalın siyah çerçeve gitti; `Upload succeeded`, `EXPORT SUCCEEDED`, ikon 120 px alfa yok, `CFBundleVersion 3`). `1.0.0 (2)` 15:02'de yüklenmişti ama eski çerçeveli ikonu taşıyor: **ASC'de Build 3 seçilir, Build 2 kullanılmaz.**
- *Önceki yükleme (15:02):* `1.0.0 (2)` HEAD `83becb9`'dan arşivlendi (`ios/App/build/release/App-1.0.0-b2.xcarchive`, Apple Development ile imzalı arşiv, dışa aktarımda dağıtım imzası otomatik), `xcodebuild -exportArchive` (method app-store-connect, destination upload) çıktısı: `Upload succeeded`, `EXPORT SUCCEEDED`. Arşiv içi: `CFBundleShortVersionString 1.0.0`, `CFBundleVersion 2`, `ITSAppUsesNonExemptEncryption false`, bundle `com.crosscutgame.app`, ikon yeni klaket (120 px, alfa yok), pakette Supabase yok. **ASC'de işlenme ve sürüm kaydına bağlama henüz doğrulanmadı** (oturum gerekir).
- **Doğrulama (2026-11-30, bu turda çalıştırıldı):** `npx tsc --noEmit` çıkış 0; `npm test` çıkış 0 (`PROPERTY-FUZZ 8/8`); `npm run lint` yalnız bilinen `AvatarIcon <img>` uyarısı. 320 px'te Nasıl oynanır (ANLADIM düğmesi görünür, içerik kayar) ve Ters Kadraj ipucu (klaketten sonra, durum satırında, "görüldü" o anda yazılıyor) tarayıcıda görüldü. **`npm run gate` tam yeşil (çıkış 0, 2026-11-30)**. Gerçek telefon turu **yapılmadı**.
- **Karar (Efe, 2026-11-30):** mevcut durum 1.0.0 sayılır, son eksikler kapatılıp 1.0.0 kilitlenir; Build 1 (`d34312a`, "Waiting for Review") geri çekilip yerine `1.0.0 (3)` gönderilir. ASC'de build sürüm numarası kayıtla eşleşmelidir; bu yüzden yeniden arşiv şart.
- TestFlight: iç grup "Team" (Efe + Yiğit Alp Akdoğan, rol Customer Support, yalnızca Crosscut); dış grup "Friends" beta incelemesinde, halka açık bağlantı onaydan sonra çalışır.
- Alan adı: `crosscutgame.vercel.app` (eski `cine-tactico.vercel.app` 308 ile yönlendirir). GitHub deposu adı hâlâ `cine-tactico` (kozmetik).


</details>

## 2. Dallar ve sahipleri
| Dal | İçerik | Durum |
|---|---|---|
| `main` | 1.0.0 (5) yayınlanan iOS + web | Güncel. iOS/web işleri main'e (kısa dallarla) girer; gate yeşil olmadan merge yok. |
| `feat/v1.0.1-cinema-avatars` (`687b1bf`, `e5ead5c`, `d6ec759`) | `3A` klaket+3×3 App Icon (5 PNG), 12 WebP karakter portresi, 3'lü rakip seçimi, avatar testleri | GitHub'a push edildi. 43/43 test iddiası dış kaynak'den; bağımsız doğrulanmadı. |
| `release/v1.0.0` (yerel) | main + avatar dalı + chore dalı (v1.1 RLS migration çıkarıldı) + splash/OG/Crosscut meta + hata paketi (Ters Kadraj tekrar yok, varsayılan FİLM havuzu, kalıcı ses kapatma, MatchFound/GoldenReel düzeltmeleri, Dune Oscar) | **Push edilmedi.** Apple v1.0'ı onaylayınca: `npm run gate`, build numarası 2, ikon+splash ile arşiv, TestFlight, gönderim. |
| `chore/security-and-v1.1-prep` (`d19a609` belgeler, `6df1c63` güvenlik geçişi) | Yol haritası, ASC runbook, changelog; motor/veri sertleştirmesi, CSP/HSTS başlıkları, k6, `fast-check` testi, Android paket adı, v1.1 RLS migration, `npm run gate` | **Push edilmedi.** Birleştirmeden önce Bölüm 4. |

## 3. Yapılanlar kaydı (tekrar etme)
Kronolojik, tek satır. 11-30'a kadar "yok" yazan işlerin hepsi `c335e7c`/`c8de55e`/`29102f8` ile commit'lendi. Ayrıntı: sürüm notu `CHANGELOG.md` [1.0.1], ölçümler `docs/release/V1_0_1_AUDIT.md`, kural kararları `docs/product/RULE_DECISIONS.md`. "Commit" sütunu işin git'te olup olmadığını söyler.

| Tarih | Kişi | İş | Commit |
|---|---|---|---|
| 11-28 | Kişi | Sürüm yönetişimi: `VERSION_ROADMAP_AND_GATES.md`, `ASC_RUNBOOK.md`, `CHANGELOG.md` | `d19a609` (chore dalı) |
| 11-28 | Efe | Motor/veri sertleştirmesi, CSP/HSTS, k6, `fast-check`, `npm run gate`, v1.1 RLS migration | `6df1c63` (chore dalı; RLS `release/v1.0.0`'e alınmadı: `de9b494`) |
| 11-28 | Efe | `3A` klaket ikonu, 12 WebP portre, 3'lü rakip seçimi | `687b1bf` `e5ead5c` `d6ec759` (`feat/v1.0.1-cinema-avatars`, push edildi) |
| 11-28/29 | Kişi | `release/v1.0.0`: splash/OG/Crosscut meta, Ters Kadraj tekrar yok, FİLM havuzu, kalıcı ses, MatchFound/GoldenReel, Dune Oscar, Star Power satır kuralı, yumuşak Zor bot, 5 kanon film | `6c53bff` `6f0d950` `6473785` `c5b6295` |
| 11-29 | Kişi | Sayfa kayması (`body` güvenli alan ~81 pt + `100dvh`) → `--app-h`, `.h-app/.min-h-app`, `html[data-view="GAME"]` kilidi; simetri turu (üst çubuk, saat ekseni, sonuç kartı, Ayarlar, çıkış onayı, MatchFound 1,5 sn); "Günün Kadrajı" yazımı; katalog 1.045 = 868 film + 177 dizi, mağaza metni "850+ film" | **yok** |
| 11-29 | Kişi | Zorluk şeritleri (`LANE_RULES`, `difficulty-lanes.test.ts`), foto-finiş ortalama kuralı, Ters Kadraj eşitlik zinciri (`answerSeconds`), Yerel Sıfırla düzeltmesi, profil kayıt yarışı, adalet analiz araçları (`src/tests/analysis-*.ts`) | **yok** |
| 11-29 | Efe | Dört kollu denetim: `bot-ai.ts` son hücre döngüsü, `ErrorBoundary`, `durableStore` hidrasyon, `botRecord` göçü, modal/a11y düzeltmeleri, katalog temizliği (Türkçe başlıklar, `(film)` ekleri), 6+6 mağaza görseli, gizlilik/destek/inceleme notları, sürüm `1.0.1 (2)` | **yok** |
| 11-29 21:57 | Efe | Ters Kadraj üreticisi yalnızca filmle ve 9 farklı oyuncu Hall koşuluyla; 10 Oscar kazananı, 17 sızmış Türkçe başlık; **Build 2 TestFlight'a yüklendi** | **yok** |
| 11-30 | Efe | Bölüm 8 (açık kod, karar, doğrulanmayan, kapanan), `RULE_DECISIONS.md` bağlantıları | **yok** |
| 11-30 | Kişi | Bu doğrulama turu: tsc + testler, dosya zamanı kontrolü, kayıtların tek yerde toplanması | **yok** |

**Kesinleşmiş kararlar (yeniden açılmaz):**
- Katalog 1.040→1.045 yapım, günlük tahta, bot/avatar dağılımı, `3A` ikon, mağaza metinleri EN/TR (`Crosscut: Cinema Duel`, `Two clues. One film.`), gizlilik/yaş/fiyat/ülke beyanları: **bitti**; değişiklik Runbook'a göre yapılır.
- Avatar: **12 WebP portre**. Altın madalyon, el çizimi SVG, "bilet-mühür" **iptal**. Yeni gradyan/emoji/Lucide yeniden çizimi yok (Lucide envanteri v1.2).
- Tahta: **A+ yönü** (prototip `~/Desktop/Crosscut-Tahta-Prototipi/`). `XoxBoard.tsx` ve `ShotClock.tsx` için kullanıcı izni gerekir. Bu turlarda `XoxBoard.tsx`'e yalnızca kullanıcı isteğiyle küçük ayar yapıldı (320 köşe/metin, dolu kare boşluğu, hover, 35MM çerçeve).
- Tasarım **donduruldu** (3A ikon, splash, OG). CinemaIcons/BottomNav/wordmark/avatars-35mm ertelendi. Günün Kadrajı yeniden açılışta bitirir: tasarım gereği. Zorluk şeritleri v1.0.1'de, `generatedBoards.ts` `LANE_RULES`: **sökme**.
- Kural kararları (foto-finiş ortalaması, Ters Kadraj süre basamağı, aynı oyuncu bir kez, rastgele başlatma yok): `RULE_DECISIONS.md`.

**Yanlış/eskimiş çıkan eski iddialar (kullanma):** "şeritler v1.0.2'dir"; "saat onay penceresinde durmuyor" (kodda duraklatılıyor, hissi ölçülmedi); "tüm P0–P3 kapatıldı" (Bölüm 8 açık kodu var); "1.000+ film"; sekme başlığı 16 px zıplaması (ölçüm: 32/32); ActorSearch "ONAYLA" gereksiz (yazarak gönderim o düğmeden geçer); "43/43 test" ve "47/47 gate" sayıları (bu turda yalnızca `npm test` çıkış 0 doğrulandı).

**2026-12-02: Apple 5.6 reddi.** Hem TestFlight beta (1.0.0 (1)) hem 1.0.0 (4) "gizlenmiş özellik" gerekçesiyle reddedildi (ASC, 2026-12-01 17:33). Gönderilen pakette kapalı özellik kodu vardı (bayraklar, oda, liderlik, görev, mağaza, Supabase, makara/VIP alanları); eski `release-bundle` testi minify adlarına baktığı için kör kalmıştı. `release/v1.0.0-b5` dalında (b4'ten) hepsi sökülür, test ham paketi tarar, build numarası 5. Push, yükleme ve Apple'a yanıt yok; onay bekliyor. Detay: `docs/release/APP_REVIEW_NOTES.md` (Resolution Center metni dahil).

**2026-12-02 03:45: 1.0.0 (5) yeniden gönderildi.** Arşiv `release/v1.0.0-b5` (`87b8e8e`, etiket `v1.0.0-b5`) yüklendi; sürüme bağlandı, Review Notes güncellendi, 5.6 için Resolution Center yanıtı gönderildi, durum **Waiting for Review**. App Privacy: Data Not Collected. Kalıcı koruma: `scripts/check-clean.mjs` (kancalar, gate, CI) ve gate'te zorunlu paket taraması. Onaydan sonra: manuel yayın, `v1.0.0` etiketini `v1.0.0-b5` commit'ine taşıma, `release/v1.0.0-b5` → `main`. `release/v1.0.1` (online) ayrı kalır; b5'teki sökümle çakışacağı için birleştirmeden önce uyarlanır.

## 4. `6df1c63` için Okuma notları (birleştirmeden önce)
Okuduğum kadarıyla (tam denetim değil):
- **Düşük riskli, mantıklı:** `validateActorIntersection` bulanık eşleşmede uzunluk ön filtresi (mesafe ≥ uzunluk farkı, doğru); Levenshtein iki satırlı bellek sürümü; `botRecord`/`dailyResult` girdi doğrulaması; `matches.ts` UUID/limit koruması.
- **Davranış değişir (bilinçli, test et):** `lastFiveMatches` artık `[...son, yeni].slice(-5)` (eski kod 5'ten az kayıtta ilk kaydı atıyordu; yeni hâli doğru). `page.tsx` maç-kayıt efektinin bağımlılık listesine `locale`/`dict` eklendi; çift kayıt riski yok çünkü `hasRecordedMatchRef` koruması var (kontrol edildi).
- **Çevrimiçi'ne özel:** `useGameSession` sayaç mantığı `ONLINE_ROOM`'da arka planda duraklamaz. Çevrimdışı v1.0.1'i etkilemez.
- **Doğrulanmadı / ayrı denetim şart:** 262 satırlık `20261128_v1_1_worker_authoritative_rls.sql` (+ `.down.sql`). Üretime uygulanmaz; v1.1 sunucu tasarımıyla birlikte ayrı bir güvenlik incelemesinden geçer. `cloudflare`, `supabase`, `k6` denetim sonuçları (`docs/updates/v1.1.0/SECURITY_BATTERY_SCALE_AUDIT_NOTES.md`) kendi beyanıdır; ben tekrar çalıştırmadım.
- `package.json`: `fast-check` devDependency ve `gate` komutları eklendi. **Yalnızca bu dalda**; `main`'e giren pakete eklenmez.
- Android `applicationId` artık `com.crosscutgame.app` (`com.cinetactico.game` hiç yayınlanmadı, Play sorunu yok). Android v1.2'ye kadar yayınlanmaz.

## 5. Güncelleme sırası
1. **Kilit (1.0.0, bu dal):** (a) sürüm 1.0.0, son eksikler kapandı [yapıldı 11-30]; (b) `npm run gate` tam yeşil [yapıldı 11-30]; (c) commit ve `v1.0.0-b2` etiketi [yapıldı 11-30, push yok]; (d) `1.0.0 (2)` imzalı arşiv → TestFlight; (e) **gerçek cihaz turu** (Bölüm 8 "Doğrulanmadı" + 6 akış + 320/375/390 + VoiceOver + uçak modu); (f) ASC: Build 1'i geri çek, `1.0.0 (2)` seç, Review Notes (`APP_REVIEW_NOTES.md`) güncel, gönder. Sıra kaybı kabul edildi.
2. **Onay → yayın:** `v1.0.0` etiketi Build 2'nin commit'ine taşınır (Efe onayıyla), `CHANGELOG.md` yayın tarihi, `RELEASE_CHECKLIST.md`, `main` birleştirme (ancak onaydan sonra), duyuru videoları (yeni ikonla).
3. **1.0.1 = online eşleşme** (eski v1.1.0): sunucu tasarımı (web'de kanıtlanan Vercel işlevi + Upstash hakem, `src/core` tek kaynak; Cloudflare/Supabase planı yerine, bkz. `docs/web/GUEST_ONLINE.md`), rate limit, günlük tavan, Seçenek A kuralının iOS'a taşınıp taşınmayacağı kararı (`RULE_DECISIONS.md` §5), App Privacy / yaş / inceleme notları / `/privacy` / mağaza metni (Kapı 1 ve 8), pil paketi P-1..P-4, ilk maç insan / rövanşta sıra değişir, teknik borç (`docs/v1.1-tech-debt.md`). Dal: `release/v1.0.1` (henüz açılmadı; `chore/security-and-v1.1-prep` üzerinden).
4. **Ölçülü küçükler (1.0.1 ile birlikte ya da ayrı):** Ters Kadraj tahta tekrarı kısıtı, Next 14.2.35, geçiş günü kararı, `XoxBoard` madde 6.

## 6. Çalışma kuralları (kısa)
1. **Bir çalışma dizini, bir oturum.** Dal değiştirmeden/stash yapmadan önce `git branch --show-current` + `git status`. Başka ajanın commit'siz işini stash'leme; sahibi commit etsin.
2. Başlamadan bu belgeyi ve yol haritasını oku; bitirince Bölüm 2-3'ü güncelle. Bir iş burada "bitti" yazıyorsa tekrarlama.
3. `main` ve `package.json` v1.0 onaylanana kadar değişmez; yeni npm paketi yalnızca dalda ve kullanıcı bilerek.
4. Denetim/skill çıktıları `docs/updates/vX.Y.Z/` altında kalır; iddia ile doğrulanmış sonucu ayır ("çalıştırıldı" yalnızca komut çıktısı varsa).
5. Beyan niteliğindeki adımları (App Privacy, yaş, DSA, gönderim) hesap sahibi onaylar; yalnızca açık talimatla yapılır ve kaydını düşer.
6. Doğrulanmamış iş, doğrulanmadan `main`'e alınmaz.

## 7. Açık kararlar (kullanıcı onayı bekliyor)
- **Pil Sağlığı paketi (P-1..P-4)** (`docs/updates/v1.1.0/SECURITY_BATTERY_SCALE_AUDIT_NOTES.md`): v1.0.1 kapsamına alınıp alınmayacağı. Onaylanmadan uygulanmaz.
- **İkon:** karar 2026-11-30: yeni `3A` ikon ilk sürümle (1.0.0 Build 2) gelir. Eski "yalnızca sonraki sürümde" kararı (2026-11-28) bilerek tersine çevrildi.
- A+ tahta uygulaması: `XoxBoard.tsx`/`ShotClock.tsx` dokunulmaz listesinde; açık izin gerekir.
- **Bilinirlik/zorluk planı** (`docs/roadmap/FAME_AND_DIFFICULTY_PLAN.md`): "bilmediğim film çıkıyor" sorununun çözümü. Playtest günlüğü için 4 karar önerisi orada (film-only havuz, Ters Kadraj kuralı anlatılsın, günlük F5 devam, yanlış cevap geri bildirimi). **Kesin kararlar 2026-11-28 (plan §10-11):** küresel içerik (yerli sinema katmanı yok), diziler pasif, ilk 3 maç Çaylak şeridi, oda kitle seçici. Sıra plan §11'dedir. v1.0 onayından önce kod yazılmaz.
- **Depoya girecek ağır dosyalar:** `docs/updates/v1.0.1/` (full-flow-audit 19 MB, arşiv 8 MB, asset-pack 6 MB), `docs/release/store` (34 MB), `docs/release/launch-pack` (24 MB, mp4 dahil). Öneri: kaynak ve betikler girer; denetim paftaları ve ham videolar girmez (`.gitignore` ya da dış yedek). `promo/` hiçbir zaman girmez, `.gitignore`'a eklenmesi önerilir. Karar Efe'de.
- **Next 14.2.35 yükseltmesi:** paket statik; sömürülebilir yüzey yok (`V1_0_1_AUDIT.md` §7). Öneri: 1.0.1 (online) ile birlikte.
- **Geçiş günü** (Bölüm 8): v1.0'dan aynı gün güncelleyen kişi aynı kadrajı farklı tahtada görür.

## 8. Not (2026-11-30) — 1.0.0 buradan başlar

> **Durum (2026-11-30):** "Açık — kod" madde 1-5 **kapatıldı** (ipucu görünürlüğü + metin, Nasıl oynanır mod cümleleri, VoiceOver çevrilmiş etiket, lisans metni + Capacitor MIT, "Kör kadraj" → "Berabere"). Madde 6 (iki sütun TÜR rozeti) `XoxBoard` yapısına dokunur ve **Efe'nin izni olmadan yapılmaz**; açık. "Karar" ve "Doğrulanmadı" listeleri aynen geçerli. Madde 3'te `XoxBoard.tsx`'e yalnızca iki aria-label ifadesi değişti (yapı/stil yok).

Kaynak: `release/v1.0.0` çalışma ağacı, `git status`, kod okuma. Son commit `c5b6295` (`feat(v1.0.1): Star Power row rule, softer HARD bot, 5 canon films`). Bu turda `npm test` çalışmadı, gerçek telefon yok, ekran ekran UI/logo/hissiyat turu yok. Aşağıdaki "kapandı" satırları kodda durduğu için kapandı. "Doğrulanmadı" kodda var, telefonda görülmedi.

### Neden bu not
Bölüm 3'teki "tüm P0–P3 kapandı" ve "saat durmuyor" cümleleri o günün kaydıdır. Saat sonradan bağlandı. Şeritler v1.0.2 sanılıyordu, bu daldalar. Ajan bu iki cümleyi iş listesi yapmasın.

### Kayıt
Çalışma ağacı ürünün kendisi. `c5b6295` yalnızca Star Power, yumuşatılmış Zor bot ve beş kanon film. Saat duraklaması, foto-finiş cümlesi, ters kadraj üreticisi, gizlilik, mağaza görselleri ve bu not commit edilmedi. Handoff Build 2'nin bu kirli ağaçtan TestFlight'a gittiğini söylüyor. O paket bir SHA'dan yeniden kurulamaz. Commit'i kullanıcı ister. Başka ajanın kayıtsız işini stash'leme.

### Açık — kod, nedenleriyle
1. **Ters Kadraj ve Konsept ipucu okunmuyor.** `GameView` ipucu yalnızca `showClapper` iken basılıyor. `ClapperCountdown` `fixed inset-0 z-40`. İpucu arenada, `z-20`. Cümle görünmeden `cinexox_ipucu_ters` / `cinexox_ipucu_konsept` "görüldü" yazılıyor. Bir daha çıkmıyor. Metin de eksik: "iki filmin ortak oyuncusunu yaz" diyor, kazananın çok kare alan olduğunu söylemiyor.
2. **Nasıl oynanır yalnızca klasik çizgi.** `HowToPlayModal`: ortak film, 12 saniye, üç kare. Ters kadrajda çizgi yok, çok kare kazanır. Günlükte çizgi oyunu bitirmez, beş kare yeter. Altın Makara hat yoksa tek soru. Mod başına bir cümle. İpucu düzeltmesiyle birlikte yap. Ayrı iki yama oyuncuya iki yarım kural bırakır.
3. **VoiceOver İngilizce ek okuyor.** `generatedBoards.ts` tür etiketi `Suç (Crime)`. Ekranda `translateCriterionLabel` parantezi siliyor, "Suç" görünüyor. `XoxBoard` aria ham `row.label` kullanıyor. Tasarım anayasası 1.2 parantezli İngilizce eki yasaklıyor. Aria da çevrilmiş etiketi okusun.
4. **Lisanslar eksik.** `SettingsModal` yazı tipi (OFL) ve "Film ve kişi verisi: Wikidata (CC0)" diyor. Capacitor MIT yok (`RELEASE_CHECKLIST` §7 bunu 1.0.1'e bırakmıştı). Kişi verisinin tamamı Wikidata değil. Metin "ağırlıklı olarak" desin. Yeni lisans ekranı açma.
5. **Kör kadraj ölü metin.** Motor beraberlik üretmiyor. `DRAW` altın makaraya gidiyor. Ürün kararı beraberlik %0. `PostGameAnalysisModal`, `MatchHistoryModal`, `tr.ts` `drawTitle` hâlâ "Kör kadraj". Metin kalksın. Beraberlik icat etme.
6. **İki sütun birden TÜR.** İki tür yan yana olunca ikisi de "TÜR" rozeti alıyor (kolay elde Aksiyon ve Suç görüldü). İkinci rozet kalkabilir. `XoxBoard` yapısına (4×4, köşe, 3×3) dokunmak için kullanıcı izni gerekir. Rozet metni bu izinle karıştırılmasın.

### Karar — kod yazma
- **Geçiş günü.** v1.0'da o günün kadrajını oynamış kişi v1.0.1'de kayıtlı sonucu görür, tahta yeni üreticiden gelir. Paylaşım o gün tutmaz. Yayın gününü kabul etmek ya da geçiş tarihine kadar eski üretimi tutmak kullanıcı kararı.
- **İlk oynayan %63–68.** Eşitlik kuralı düzeltmez. v1.0.1'de rastgele başlatma yok. v1.1: ilk maç insan, rövanşta sıra değişir. Günlük deterministik kalır.
- **Aynı oyuncu bir kez** bırakıldı. Dokuz farklı oyuncu tahtaların %99,3'ünde imkânsız. Yıldızı ilk yazan rakibin karesini kilitler. "En çok iki kez" bu sürümün işi değil.
- **Ters tahta tekrarı** v1.0.2: başlık kökü tahtaların %56,9'unda, aynı yönetmenden ≥3 film %23,2. Ölçmeden kısıt koyma.
- **Foto-finiş ortalaması kalır.** Toplam puan ilk oynayana yaklaşık %90 verir (5 kareye karşı 4). Ortalama bunu nötrler. Oyuncu anlamazsa aday en iyi 4 kare (`analysis-fotofinish-top4.ts`). Şimdi değiştirme.
- **Next 14.2.15** uyarısı sunucu yüzeyinde. Paket statik. 14.2.35 ayrı karar.
- **Pil paketi P-1..P-4** v1.1. Onaysız uygulama.

### Doğrulanmadı — yeniden yazma, telefonda gör
- Foto-finiş cümlesi kartta: "Hat çıkmadı · Ortalama … ↔ …". Maçların yaklaşık %5'i. Cihazda görülmedi.
- Çıkış onayı saati kodda durduruyor. Bölüm 3'teki "durmuyor" satırı o günün ölçümüydü, kod sonra bağlandı. Hissi yeniden ölç. "Durmuyor" diye ikinci bir yama yazma.
- Yerel silme bütün `cinexox_` anahtarlarını ve Preferences yedeğini siliyor. Profil okunmadan diske yazılmıyor. iPhone'da görülmedi.
- Şerit ve Zor bot bot simülasyonu. Zor, gündelik modelde yaklaşık %15. Gerçek insan değil.
- 320 kesilmesi bu turda yeniden ölçülmedi. VoiceOver, uçak modu, beş gözlemci, v1.0'dan güncellemede kaydın durması yok. Test edilen build, gönderilen build olmalı.

### Kapandı — tekrar açma
REC statik. Nabız yalnızca saatte, son 3 saniye. Saat `00:SS`. Kayıp alt yazısından "Sahne senin, tekrar dene" çıktı. Sahte "NADİRLİK %" çıktı. Altın Makara puan satırı `SHOW_POINTS_SYSTEM` arkasında. Ters kadrajda aynı oyuncu iki kez yazılamaz, son hücrede bot dönmez. Figüran satır yok (ilk 3 kadro, ≥5 film). Yanlış cevap "Film bu kesişime uymuyor", kare çalınmıyor. Sayfa kayması `h-app` ile kapandı. Ayarlar tek kapatma. Işık konisi açık pencerede gizli. Online oda kapalı.

### Bu notun bakmadığı yer
Logo, ikon, splash, 12 portre, mağaza görsellerinin pikseli, Gişe, Vizyon, profil, ayarlar, günlük, ters kadraj ve konseptin elle oynanması, sonuç kartının 320/568'e sığması, altın makara klavyesi. Bunlar kapandı sayılmaz. Ajan ekran turunu bu listenin üstüne, aynı maddeleri baştan keşfederek değil, eksik kalan yüzey olarak yapsın.

## Web sürümü (feat/web-desktop-shell, 2026-12-02)
- Web her zaman bir adım önde; iOS 1.0.0 (5) App Review'da, pakete web kodu girmez (derleme zamanı hedefi). Düzen: `docs/web/WEB_FIRST_LANE.md`.
- Canlı önizleme: crosscutgame.vercel.app (online hariç). Online için Upstash Redis terms kabulü Efe'de bekliyor; sonra önizleme dağıtımı ve iki istemcili doğrulama, ardından üretim (Efe onayıyla).
- Gizlilik sayfasına web'e özel "Çevrimiçi oyun" bölümü eklendi (iOS çıktısında yok).
- 2026-12-04 web kapanışları: gizlilik metni misafir kimlik akışına göre güncellendi (yalnızca web); İstatistik'e boş durum CTA + günlük kare dağılımı; Arşiv kartlarına 3×3 iz; Profil, Vizyondakiler ve Online lobisine ortak footer; sekme başlığı rota ile eşleşir; kimlik servisi 503'te arayüz çökmez ve dürüst mesaj verir; BottomNav 320px etiket sığması. Yayın: `docs/web/DEPLOY_RUNBOOK.md` (`npm run deploy:web`, `verify:deploy`). Canlıda `/api/identity` henüz yok (kimlik katmanı deploy edilmedi; `DATABASE_URL` + `SESSION_SECRET` Efe'de).
- 2026-12-04 (akşam) kimlik katmanı canlıda: Neon `crosscut` (aws-us-east-2) kuruldu, şema `schema.sql` ile uygulandı (koddaki tablolar için migration yoktu, eklendi), `DATABASE_URL` + `SESSION_SECRET` Vercel Production'a eklendi, 6 tablo gerçek Neon'da 15 kontrolle denendi, `npm run verify:deploy` yeşil. Not: ilk deploy kimlik env'i yokken online'ı 503'e düşürdü; geri alındı, `api-src/online.ts` artık kimlik yokluğunda 503 vermez (`d2f7195`).
