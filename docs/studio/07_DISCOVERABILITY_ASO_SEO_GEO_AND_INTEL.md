# 07 — DISCOVERABILITY: ASO, SEO, GEO, METADATA & COMPETITIVE INTEL

## 1. App Store & Google Play Optimizasyonu (ASO)
ASO, anahtar kelime doldurmak değil; **doğru oyuncunun arama sonucunda 2 saniyede Crosscut'a tıklamasını (CTR) ve indirmesini (CVR)** sağlamaktır.

### Mağaza Metin Mimarisi (TR & EN)
- **Uygulama Adı (30 karakter sınırı — Canlı App Store Kaydıyla Hizalı):**
  - Canlı App Store Adı: `Crosscut: Cinema Duel` *(veya TR yerelleştirmede `Crosscut: Sinema Düellosu`)*
- **Alt Başlık / Kısa Açıklama:**
  - TR (iOS 30 karakter): `İki İpucu. Tek Film. 12 Saniye`
  - EN (iOS 30 karakter): `Two clues. One film.` *(veya `Two Clues. One Film. 12 Secs.`)*
- **Anahtar Kelime Disiplini:**
  - iOS `Keywords` (100 karakter): Başlık ve alt başlıktaki kelimeler tekrarlanmaz; boşluksuz virgülle ayrılır (ör. `sinema,trivia,bulmaca,quiz,xox,oyun,dizi,yönetmen,online,günlük` / `cinema,trivia,puzzle,quiz,tictactoe,film,daily,duel,battle,actor`).
  - Google Play uzun açıklamasında anahtar kelimeler doğal editoryal cümleler içinde yer alır; spam yoğunluğu kesinlikle yapılmaz.
- **Mağaza Canlılığı:**
  - **In-App Events (iOS) / Promotional Content (Google Play):** Özel sinema temalı haftalar (ör. Oscar Haftası, 90'lar Klasikleri, Bilim Kurgu Özel) için mağaza içi etkinlik kartları planlanır.
  - **Custom Product Pages (CPP):** Reklam veya sosyal medya kampanyalarına özel (ör. yalnızca "Arkadaşla Özel Oda" veya "Günün Kadrajı" odaklı) mağaza varyasyonları test edilebilir.
- **Değerlendirme İsteme Etiği (Rating Prompt):**
  - Yalnızca native sistem penceresi (`SKStoreReviewController` / `Play In-App Review`) kullanılır.
  - Asla ilk açılışta, maç ortasında veya mağlubiyet sonrası sorulmaz; yalnızca oyuncunun **3. galibiyeti veya üst üste 3. Günün Kadrajı tamamlanışı** gibi yüksek memnuniyet anında, yılda kısıtlı sıklıkta tetiklenir.

---

## 2. Teknik SEO ve Web Metadata (`crosscutgame.vercel.app`)
Web sürümü yalnızca oynanan bir istemci değil, Crosscut'ın **organik arama ve paylaşım motorudur**.

- **Temel Teknik Altyapı:**
  - Her önemli rota için benzersiz `<title>`, `<meta name="description">`, `canonical` URL ve TR/EN çift yönlü `hreflang` (`tr`, `en`, `x-default`) etiketleri eksiksiz tanımlanır.
  - Güncel `sitemap.xml` ve temiz `robots.txt` otomatik üretilir.
  - Pazarlama ve oyun giriş sayfaları sunucuda çizilmiş (SSR/SSG) anlamlı HTML içerir; tarayıcıya boş JS kabuğu dönülmez.
- **Yapılandırılmış Veri (JSON-LD):**
  - Ana sayfada `VideoGame` ve `WebApplication` şemaları (isim, kategori, platformlar: Web / iOS, fiyat: `0`, dil desteği, destek URL'i).
  - Kurallar/Nasıl Oynanır bölümünde temiz ve kısa `FAQPage` şeması.
- **Sosyal Paylaşım Kartları (Open Graph & Twitter Cards):**
  - `1200×630` yüksek kontrastlı koyu zemin + kırık beyaz + kehribar `og-image` (WhatsApp, X, Discord, iMessage önizlemelerinde okunaklı).
  - Özel oda davet linkleri paylaşıldığında dinamik ve net önizleme başlığı üretilir ("Crosscut Özel Oda — 12 Saniyelik Sinema Düellosuna Katıl").

---

## 3. GEO (Generative Engine Optimization — Yapay Zekâ Arama ve Öneri Uyumu)
Kullanıcılar artık yalnız Google'da değil; yapay zekâ asistanlarında ve yapay zekâ destekli arama motorlarında *"arkadaşımla oynayabileceğim film trivia oyunu"* veya *"best movie grid game on iOS"* diye arama yapıyor. Crosscut bu yanıtlarda doğru ve güvenilir biçimde önerilmelidir.

- **`/llms.txt` Standardı:** Kök dizinde (`/llms.txt`) yapay zekâ sistemlerinin Crosscut'ı sıfır halüsinasyonla anlaması için kısa, net, olgusal bir makine-okunabilir özet tutulur: oyunun tanımı, 3×3 + 12 saniye kuralları, modlar (Hızlı Online, Özel Oda, Günün Kadrajı, Çevrimdışı Bot), platformlar (Web + iOS), ücretsiz/pay-to-win dışı yaklaşımı ve resmi bağlantılar.
- **AI Tarayıcı Politikası (`robots.txt` & `vercel.json`):** Model eğitim ve toplu kazıma botları `vercel.json` içindeki kullanıcı aracısı (UA) kuralıyla engellenirken (güncel liste yalnız orada tutulur, burada çoğaltılmaz; ör. `GPTBot`, `CCBot`, `Bytespider`, `Scrapy`), arama ve kaynak gösterme odaklı yapay zekâ ajanlarının genel tanıtım sayfalarını ve `/llms.txt`'yi okuyabilmesi sağlanır (bu ajanlar UA kuralına eklenmez); `/api/`, `/room/` ve `/r/` uçları tüm botlara `Disallow` ile kapatılır.
- **Cevap Odaklı ve Tutarlı Varlık (Entity) Dili:** Web sitesi, App Store açıklaması, `/llms.txt` ve sosyal medya biyografilerinde Crosscut aynı net cümlelerle tanımlanır ("3×3 taktik tahtasında, 12 saniye süreli, iki ipucu–tek film sinema düellosu"). Çelişkili ürün tanımları kullanılmaz.

---

## 4. Gizlilik Dostu Ürün Analitiği (Privacy-First Telemetry)
Kararlar tahmine değil, **kişisel veri toplamayan temiz ürün sinyallerine** dayanır.

- **Zorunlu Temel Huni (Funnel) Sinyalleri:**
  1. Açılış → İlk maça giriş süresi ve oranı.
  2. Maç başlama → Maç tamamlama oranı (terk edilen noktalar).
  3. Ortalama hamle süresi ve 12 sn süre aşımı oranı.
  4. En çok yanlış yapılan veya boş geçilen ipucu çiftleri (veri/denge iyileştirmesi için).
  5. *Günün Kadrajı* tamamlama, `Rematch` oranı ve paylaşım kartı tıklama oranı.
  6. D1 / D7 / D30 geri dönüş oranları ile çökme/ağ kopma izleri.
- **Sınır:** Kişisel kimlik takibi, çapraz uygulama reklam izleme (IDFA) veya ağır analitik SDK'ları kullanılmaz.

---

## 5. Sürekli Rakip Radarı (Competitive Intelligence)
Her majör sürüm öncesinde doğrudan ve dolaylı rakipler 4 net eksende incelenir; körü körüne taklit değil, **boşluk tespiti** yapılır:

| Rakip Grubu | Sürekli İzlenecek Nokta | Crosscut Avantaj Çizgisi |
| :--- | :--- | :--- |
| **MovieGrid / Immaculate Grid** | Günlük bulmaca formatı, paylaşım kartı viralitesi. | Canlı 12 sn 1v1 düello + native iOS kalitesi + sıfır sürtünmeli özel oda. |
| **Cine2Nerdle Battle** | Rekabetçi tempo, yüksek sinefil bağlılığı. | 3 saniyede anlaşılan 3×3 XOX kuralı + tek elle mobil ergonomi + TR/EN denge. |
| **NYT Games (Wordle / Connections)** | Editoryal sadelik, günlük alışkanlık psikolojisi. | Aynı sessiz lüks disiplinini sinema kültürü ve canlı PvP ile birleştirme. |
| **Genel Mobil Trivia (Trivia Crack vb.)** | Mağaza anahtar kelimeleri ve 1–3 yıldızlı kullanıcı şikâyetleri. | Sıfır zorla geçiş reklamı, sıfır pay-to-win, arka plan müziğine saygı. |

---

## 6. Canlı Güncelleme Kuralı
Yeni bir web rotası, yeni dil, yeni mağaza etkinliği veya GEO/SEO standart değişikliği geldiğinde ajan `sitemap`, `hreflang`, JSON-LD, `og-image`, `/llms.txt` ve bu dokümanı birlikte günceller.
