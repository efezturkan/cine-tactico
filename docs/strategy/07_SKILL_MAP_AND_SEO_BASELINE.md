# Skill haritası ve SEO taban ölçümü (2026-12-02)

`06_WEB_PLATFORM_MASTER_PLAN.md` fazlarına bağlı. Kaynak: `search_catalog.py` (868 kayıt, 60+ terim, ham çıktı oturum geçici klasöründe). Kurulu olanlar **hemen kullanılır**; kurulu olmayanlar yalnızca **aday**: Efe onaylamadan hiçbiri kurulmadı.

## A. Kurulu skill'ler: faza göre (şimdi kullanılabilir)
Her fazda 2-4 skill. "Çıktı" sütunu skill'in bırakacağı somut kanıttır.

| Faz | Skill'ler | Çıktı (kanıt) |
|---|---|---|
| 0 b5 kapanış | `ship-release-and-devops`, `bugbot-tdd-and-verification`, `shipping-and-launch`, `security-and-skill-inspector` | `npm run gate` çıkışı, `release-bundle --strict` ham tarama, Splash gözle kontrol |
| 1 Build-target | `test-driven-development`, `deprecation-and-migration`, `architecture-lens`, `source-driven-development` | Önce kırmızı test (iki hedefte ham paket taraması), sonra bayrak genelleştirmesi; Next 14 docs'a karşı doğrulama |
| 2 Masaüstü kabuğu | `frontend-ui-engineering`, `game-ui-frontend`, `taste-craft-and-hig`, `ui-critic`, `accessibility-engineering`, `web-design-guidelines`, `unslop-ui` | 320/375/1024/1440 px ekran görüntüleri, WCAG 2.2 AA raporu, klavye akışı testi |
| 3 Veri/şerit | `procedural-gen`, `puzzle`, `game-ai`, `property-fuzz` mevcut testleri, `doubt-driven-development` | Şerit simülasyon sonuçları, çözülebilirlik kanıtı |
| 4 Web online | `authorized-security`, `security-auditor`, `security-and-hardening`, `review-security`, `engineering-performance` | RLS yetkisiz okuma/yazma test raporu, k6 yükü |
| 5 iOS 1.0.1 | `ship-release-and-devops`, `shipping-and-launch`, `growth-seo-aso-and-pricing` (ASO) | ASC runbook güncellemesi, App Privacy taslağı |
| 6 Büyüme yüzeyi | `seo-audit` (bu turda çağrıldı), `ai-seo`, `schema`, `programmatic-seo`, `content-strategy`, `growth-seo-aso-and-pricing`, `marketing:content-creation`, `marketing:campaign-plan`, `marketing:email-sequence` (yalnız web, yalnız gizlilik uyumlu) | Aşağıdaki §C taban bulguları; sayfa tipi şablonları |
| Video/sosyal | `hyperframes`, `video-use`, `real-sound`, `reverse-any-video`, `style-sampling`, `media-use` | 15 sn "12 saniyede bil" kesitleri, altyazılı TR/EN |
| Sürekli | `webapp-testing`, `browser-qa`, `game-playtest`, `agent-browser`, `paranoid-qa:paranoid-qa`, `sentry-cli` (yalnız web) | Playtest ekran görüntüleri, hata raporu |
| Belgeler | `game-docs`, `doc-coauthoring`, `writing-guidelines`, `engineering:documentation` | STATUS/CHANGELOG güncel |

**Çakışma kuralı:** aynı iş için tek ana skill seç (ör. UI: `taste-craft-and-hig` + `ui-critic` ana, `unslop-ui` son cila). Üçünü art arda koşturmak token israfıdır.

## B. Kurulu olmayan adaylar: salt okunur ön inceleme
Yöntem: GitHub API ile sahip, yıldız, lisans, dosya listesi (`.exe/.dll/.so/.dylib/.bin/.jar/.msi/.pkg` sayımı). **İçerik indirilmedi, çalıştırılmadı.** Sonuç: hepsinde ikili dosya 0. Bu, kurulum güvenliği kanıtı **değildir**; kurmadan önce `scan_skill.py` ve SKILL.md okuması şart (yerel çalışma kuralı).

| Aday | Sahip / yıldız / lisans | İçerik | Bizim işimize katkısı | Öncelik |
|---|---|---|---|---|
| `coreyhaines31/marketingskills` | 63,8k · MIT · 53 skill | `programmatic-seo`, `schema`, `site-architecture`, `launch`, `referrals`, `marketing-loops`, `community-marketing`, `free-tools`, `ab-testing`, `analytics`, `aso`, `directory-submissions`, `social`, `video`, `public-relations`… | Faz 6'nın tamamı. `seo-audit`, `ai-seo`, `content-strategy` zaten bu repodan (kurulu) | **Yüksek** (yalnız eksik ~10 skill seç) |
| `wondelai/skills` | 2,8k · MIT · 199 SKILL.md | `cold-start-problem`, `contagious`, `hooked-ux`, `lean-analytics`, `jobs-to-be-done`, `mom-test`, `ios-hig-design`, `microinteractions`, `grow-website`, `improve-retention` | Büyüme psikolojisi + retention; `ios-hig-design` iOS cilası | Orta (6-8 skill seç) |
| `gamedev-skills/awesome-gamedev-agent-skills` | 12,7k · Apache-2.0 · 80 | `game-feel`, `input-systems`, `save-systems`, `level-design`, `itch-publish`, `game-jam`, `phaser-core` | Yarısı zaten kurulu (`game-feel`, `puzzle`, `game-docs`…). Eksik: `save-systems`, `input-systems`, `game-jam` | Düşük (stack Next, motor skill'leri gereksiz) |
| `pierridotite/mobile-agent-testers` | 3,0k · MIT | 20 telefon profilinde AI test kullanıcısı, ekran görüntülü hata raporu | iOS cihaz turuna yardımcı; **gerçek cihaz turunun yerine geçmez** | Orta |
| `mvanhorn/last30days-skill` | 78,9k · MIT | Reddit/X/YT/HN son 30 gün özeti | Rakip/trend izleme, dağıtım kanalı bulma | Orta |
| `Auriti-Labs/geo-optimizer-skill` | 1,4k · MIT | AI-arama görünürlüğü (GEO) | `ai-seo` ile kısmen çakışır | Düşük |
| `cloudflare/security-audit-skill` | 81k · MIT · 24 dosya | 6 aşamalı güvenlik denetimi | Faz 4 (Worker/RLS) için küçük ve temiz | **Yüksek** (24 dosya, betik yok) |
| `DietrichGebert/ponytail` | 203k · MIT | Kod azaltma/test disiplini (anayasada izinli sahip) | Faz 1-2 refaktör sadeliği | Orta |
| `every-app/open-seo` | 29k · MIT · 40 skill, 2950 dosya | Açık kaynak SEO araçları | Büyük; betik sayısı 1226. Önce yalnız README oku | Düşük |
| `vercel-labs/agent-skills` | 35k · lisans belirtilmemiş | React/Next/web design | Zaten `vercel-react-best-practices`, `web-design-guidelines` kurulu | Gereksiz |
| `ghostsecurity/skills` | 459 · Apache-2.0 | Güvenlik | Küçük topluluk; `authorized-security` yeter | Gereksiz |
| Siber güvenlik skill paketi (817), red-team seti (7000★) | belirsiz | Saldırı odaklı | Savunma planımızla uyuşmaz, sahibi/lisansı doğrulanmadı | **Önerilmez** |

**Önerilen kurulum paketi (onay gerekirse):** `marketingskills` içinden `programmatic-seo`, `schema`, `site-architecture`, `launch`, `marketing-loops`, `referrals`, `ab-testing`, `analytics`, `free-tools`, `directory-submissions`, `community-marketing`; `wondelai` içinden `cold-start-problem`, `contagious`, `lean-analytics`, `ios-hig-design`, `microinteractions`; `cloudflare/security-audit-skill`. Toplam ~17 skill, hepsi MIT.
Kurulum bu turda **yapılmadı**: ben her birinin SKILL.md'sini okuyup `scan_skill.py`'den geçirdikten sonra Efe "kur" der.

## C. Canlı site SEO taban ölçümü (`seo-audit` uygulandı)
Hedef: `https://crosscutgame.vercel.app` (canlı = `main`, v1.0 içeriği). Yöntem: `curl` + HTML ayrıştırma. JSON-LD statik HTML'de bulundu (statik export, JS enjekte değil, bu yüzden `curl` ile görmek geçerli). **Core Web Vitals, Search Console, indeks durumu ölçülmedi** (erişim yok); bu bulguları yok sayma, bilinmiyor say.

| # | Bulgu | Etki | Kanıt | Düzeltme |
|---|---|---|---|---|
| 1 | Canlıda `og:image` yok, `twitter:card=summary` (görselsiz önizleme) | Yüksek (paylaşım tıklaması) | `curl`: meta listesinde og:image yok; `/og.png` 404 | **b5 dalı zaten düzeltmiş**: `layout.tsx` `/og-image.png` + `summary_large_image`, dosya `public/og-image.png` var. Canlıya ancak web dağıtımı alınca düşer |
| 2 | `<html lang="tr">` ama başlık/açıklama İngilizce öncelikli | Orta | `<title>` "Movie Trivia Game for iPhone \| Film Bilgi Yarışması" | Dil kararı: global hedef EN (00 §1) → `lang="en"` + `/tr/` alt dizini + hreflang. Şu an hreflang **yok** |
| 3 | Başlık iOS'a bağlı ("for iPhone"), web hedefi aranmaz | Orta | title, JSON-LD `operatingSystem: iOS` | `build:web` hedefinde `WebApplication` + "Play free in your browser"; iOS hedefinde mevcut hâl |
| 4 | Görünür metin 447 karakter, `<h1>` yalnız marka ("CROSS·CUT"), `<noscript>` yok | Yüksek (içerik yüzeyi sıfır) | HTML ayrıştırma | Ana sayfaya "nasıl oynanır" ve SSS, günlük arşiv, çift sayfaları (06 §5). H1 = "Film düellosu / Movie duel", marka ikincil |
| 5 | Sitemap 3 adres (/, /privacy, /support), `lastmod` yok | Orta | `sitemap.xml` | Programatik sayfalar + `lastmod` |
| 6 | Viewport `maximum-scale=1, user-scalable=no` | Orta (erişilebilirlik, WCAG 1.4.4) | meta viewport | Web hedefinde kaldır; iOS'ta oyun kilidi gerekçesi belgelenmeli |
| 7 | `Cache-Control: max-age=0, must-revalidate` HTML için; HSTS var | Düşük | başlıklar | Statik varlık için uzun önbellek (`_next/static` zaten); HTML için tamam |
| 8 | `llms.txt` var, `manifest.json` var, `apple-touch-icon` var | Olumlu | `public/` | Koru |
| 9 | Eski `cine-tactico.vercel.app` 308 ile yönlendiriyor | Olumlu | `curl -I` | Alan adı geçişinde aynı yol |

**İlk 5 eylem (SEO sırası):** (1) b5'i/main'i web olarak dağıt (OG görseli canlıya), (2) EN `lang` + hreflang + `/tr/`, (3) ana sayfaya gerçek içerik bölümleri, (4) sitemap + günlük arşiv şablonu, (5) Search Console + Bing doğrulaması (Efe'nin hesabı gerekir).

## C2. Kurulum kaydı (2026-12-02, Efe onayıyla)
Kaynak: `coreyhaines31/marketingskills@68882ca`, `wondelai/skills@436074a`, `cloudflare/security-audit-skill@c1c8a8c` (sığ klon, izole klasör). `scan_skill.py` (önce okundu) 17 skill dizininde **0 hata**, yalnız "açıklama 260 karakterden uzun" uyarısı. Frontmatter'da `allowed-tools`/`hooks` yok. Gövdede yalnız denetim listesi cümleleri ve `directory-submissions` içinde belgeleme amaçlı `curl -I` örneği var. Cloudflare skill'inde iki `.cjs` doğrulayıcı var: yalnız `fs/path/util` kullanıyor, ağ ve `child_process` yok; `*.test.cjs` dosyaları kurulmadı.
Kurulu (yerel skill klasörü), 17 skill: `programmatic-seo`, `schema`, `site-architecture`, `launch`, `marketing-loops`, `referrals`, `ab-testing`, `analytics`, `free-tools`, `directory-submissions`, `community-marketing`, `cold-start-problem`, `contagious`, `lean-analytics`, `ios-hig-design`, `microinteractions`, `cloudflare-security-audit` (içindeki ad `security-audit`).
Önemli: yeni skill'ler **yeni oturumda** listeye girer; bu oturumda Skill aracıyla çağrılamaz. Dosya olarak diskte ve `name:` alanı doğrulandı. Henüz hiçbiri **çalıştırılmadı**.
Atlanan: `last30days`, `mobile-agent-testers`, `ponytail`, `geo-optimizer`, `open-seo` (onay listesinde yoktu).

## D. Açık kalanlar
- Aday repoların kalan skill'leri (yukarıdaki "atlanan" liste) kurulmadı.
- Kurulu skill'lerin çoğu (Faz 2-5) henüz **çağrılmadı**; "kullandım" yalnızca `seo-audit`, `built-in-browser`, `competitive-brief` için doğru.
- Web dağıtımının hangi dalı/Vercel projesini aldığı doğrulanmadı (canlı sitenin `main`'den mi geldiği varsayım).
