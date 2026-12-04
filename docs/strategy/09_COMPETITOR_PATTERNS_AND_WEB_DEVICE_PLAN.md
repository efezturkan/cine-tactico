# 09 Rakip kalıpları ve cihaza göre web planı

Tarih: 2026-12-02. Kaynak: rakip sayfalarının metin çekimi (ses/video açılmadan). Yapı ve davranış örnek alınır; kod, metin ve görsel kopyalanmaz.
Durum: web sürümü `feat/web-desktop-shell` dalında Dilim 1-5 ile uygulandı (yerel commit'ler, push/deploy yok). iOS paketi izole.

## 1. Rakip bulguları ve bizdeki karşılığı

| Site | Gördüğümüz | Crosscut'ta durum |
|---|---|---|
| MovieGrid (moviegrid.io) | Mod sekmeleri (Today, Classic, Archive...), ipucuna tıklayınca oyuncu/yönetmen bilgisi, "Give Up?", TMDB atfı | Mod şeridi masaüstü sol listede. **Arşiv `/archive` yapıldı.** **İpucu bilgi kartı yapıldı** (başlığa dokun: ne istediği, ipucu vermeden). TMDB kullanmıyoruz (anayasa 6). |
| Framed (framed.wtf) | Günlük numara, Archive ("kaçırdığın günleri oyna"), Your stats, How to play, footer (sosyal, gizlilik, iletişim) | Günlük numara var. **Arşiv + `/stats` yapıldı.** **Footer yapıldı** (dil, nasıl oynanır, gizlilik, iletişim). Sosyal bağlantılar: hesap yok, eklenmedi. |
| Cinematrix (Vulture) | 3x3, sonda Rarity Score (az bilinen film = yüksek puan), hesapsız | **Cult Skoru yapıldı** (0-100, yüksek = nadir). Sonuç ekranında panel, paylaşım metninde satır. |
| CineNerdle | Puzzles/Battle/Trivia, hesap gerekiyor | Biz hesapsız başlıyoruz. |

Ortak kalıp: günlük numara + paylaşılabilir sonuç + arşiv + istatistik + hesapsız ilk oyun. Hepsi artık web'de var.

## 2. Cihaza göre karar (bire bir aktarma yok)

| Sınıf | Hedef | Düzen | Eklenen / çıkarılan |
|---|---|---|---|
| Telefon dikey (<768) | Tek elle hızlı oyun | Eski telefon düzeni, alt menü, tam genişlik ızgara | Web'de ana ekrana Arşiv/İstatistik bağlantıları eklendi |
| Telefon yatay | Oyunu bozmadan oynamak | Kadraj en az 300px, kap kayar | Kaydırma eklendi |
| Tablet (768-1023) | Okunaklı, dokunmatik | Üst menü, mod şeridi, Günlük + kayıt yan yana | Alt menü yerine üst menü |
| Masaüstü (>=1024) | Keşif, SEO, klavye | 3 sütun, anlatım bölümü, footer, kısayollar | `1 2 3`, `D`, `?`, Enter, ESC; dokunmatikte gizli; modal açıkken kısayol kapalı |
| iOS uygulaması | Çevrimdışı, mağaza uyumu | Telefon düzeni | Web kodu pakete girmez (derleme hedefi sabiti) |

## 3. Uygulanan dilimler

1. **URL + SEO:** `/`, `/classic`, `/reverse`, `/concept`, `/boards`, `/profile`, `/daily`, `/daily/N`, `/archive`, `/stats` gerçek HTML; rota başına başlık/açıklama; BreadcrumbList; derleme sonrası `sitemap.xml`.
2. **Cult Skoru + paylaşım:** `src/web/cultScore.ts` (kademe ağırlığı, sahip olunan kareler), `CultPanel`, paylaşım satırı `Cult Score 72 · Cult pick` (film adı yok, spoiler yok).
3. **Arşiv + istatistik:** `/archive` (kazandın/kaybettin/yarım/oynanmadı, NO.xx), geçmiş gün oynama tek hak kuralıyla ve seriye dokunmadan; `/stats` (maç, kazanma, tamamlama, güncel/en uzun seri, ortalama Cult, mod dağılımı; yalnızca localStorage). Web'de günlük sonuç saklama 120 gün (iOS 14).
4. **Cila:** kriter başlığı bilgi kartı, tüm pencerelerde ESC + odak girişi/dönüşü + Tab kapanı (`useWebDialogs`), global `prefers-reduced-motion` (zaten vardı), minimal footer.
5. **Doğrulama:** bu belgenin sonundaki çıktılar.

## 4. Skill bulguları (özet)

- unslop-ui: süs numara/eyebrow/rozet yok; bilgi kartı ve arşiv metinleri kısa, düz.
- web-design-guidelines: `tabular-nums`, `text-balance`, simge butonlarda `aria-label`, `aria-pressed` dil düğmeleri, `aria-current` sekme.
- seo-audit/schema: rota başına title/description, FAQ/HowTo rich result hedeflenmedi (Google kaldırdı).
- contagious (STEPPS): paylaşımda marka + bağlantı + Cult satırı; sosyal para birimi nadirlik.
- game-feel: Cult sayacı 700 ms, flaşsız; düşük hareket tercihinde doğrudan değer.
- microinteractions: ses simgesi durum gösterir; web ilk ziyarette sessiz, tercih kalıcı.

## 5. Açık işler (reklam / yayın öncesi) — 2026-12-04 durumu

1. ~~Vercel Build Command~~ **Kapandı:** `vercel.json` `buildCommand: npm run build:web`. Yayın prosedürü: `docs/web/DEPLOY_RUNBOOK.md` (`npm run deploy:web`).
2. ~~30 gün yeniden derleme~~ **Kural ve denetim eklendi:** DEPLOY_RUNBOOK "30 günlük kural"; `npm run verify:deploy` sitemap bayatsa kırmızı verir. Otomatik zamanlayıcı yok (git bağlantısı yok, `api/` derleme çıktısı); haftalık elle yayın.
3. hreflang yok: tek URL, çalışma zamanında TR/EN. Ayrı `/tr` yolları ayrı karar (kararlı, değişmedi).
4. ~~Sayfa başlığı~~ **Kapandı:** uygulama içi geçişte `document.title` rotayla eşleşir (e2e: web-hub.spec.ts).
5. Ölçüm / reklam pikseli ayrı karar; gizlilik sayfası kimlik/çerez/IP-özeti akışı için 2026-12-04'te güncellendi. Piksel eklenirse yeniden güncellenmeli.
6. Alan adı (crosscutgame.com) ve marka kontrolü Efe kararı.
7. ~~E2E yok~~ **Kapandı:** `e2e/` Playwright (chromium ve webkit, her biri 209 test; firefox bu turda koşulmadı).
8. Sosyal hesaplar açılınca footer'a bağlantı eklenir.
