# Crosscut

[![CI](https://github.com/efezturkan/crosscut/actions/workflows/ci.yml/badge.svg)](https://github.com/efezturkan/crosscut/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[English](README.md) · **Türkçe**

Crosscut, 3×3 tahtada oynanan, önce çevrimdışı çalışan bir sinema bilgi ve strateji oyunudur. Her kare bir satır ve bir sütun ipucunun kesişimidir. İki ipucuna da uyan filmi 12 saniye içinde bul, kareyi mühürle, üç kareyi bir hatta diz. Botlara karşı oyna, bir arkadaşına çevrimiçi meydan oku ya da her gün herkes için aynı olan Günlük Kadraj'ı çöz.

**[App Store'dan indir](https://apps.apple.com/app/crosscut-cinema-duel/id6840294898)** (iPhone, ücretsiz, iOS 15+) · **[Web'de oyna](https://crosscutgame.vercel.app)**

iOS uygulaması Capacitor ile derlenir ve mağazada *Crosscut: Cinema Duel* adıyla yer alır. Android sürümü yoktur.

<p>
  <img src="assets/store/screenshots/tr/01.png" alt="Oyun ekranı: satır ve sütun ipuçlarıyla 3×3 tahta ve 12 saniyelik sayaç" width="260">
  &nbsp;
  <img src="assets/store/screenshots/tr/05.png" alt="Günlük Kadraj, seri ve oyun modlarıyla ana ekran" width="260">
</p>

## Oyun modları

| Mod | Açıklama |
|---|---|
| Klasik Düello | Aktör ve yönetmen ipuçlarının kesişimi, botlara karşı |
| Ters Kadraj | İki filmin ortak oyuncusunu bul |
| Sinefil Konsept | Tür ve tema ipuçları, aynı temadan her seferinde yeni tahta, koleksiyon başına ustalık kademeleri |
| Günlük Kadraj | UTC gününe göre herkese aynı 9 karelik tahta, günde tek hak, seri takibi |
| Hızlı Eşleşme ve Odalar | Başka bir oyuncuya karşı hızlı eşleşme ya da özel oda; şikâyet ve engelleme var. Misafir olarak oynamak için hesap gerekmez |

Botlara karşı çevrimdışı oyun için hesap ve ağ bağlantısı gerekmez. Reklam ve satın alma yoktur. Uygulama içinden hesabını istediğin zaman silebilirsin.

## Mühendislik öne çıkanları

- **Arayüzden bağımsız oyun motoru.** Kurallar, bot, tahta üretimi ve günlük kademeler `src/core` içinde, ağ ve arayüz bağımlılığı olmayan saf TypeScript olarak durur. Bu yüzden deterministik test edilebilir.
- **Deterministik içerik.** Günlük ve koleksiyon tahtaları tohumdan üretilir. Altın tahta testleri Günlük Kadraj'ı sabitler, koleksiyon testleri Web ve iOS'un aynı tahtaları ürettiğini doğrular.
- **Geniş otomatik test kapsamı.** `npm test` 95 test paketini zincirler: kurallar, bot kalibrasyonu, özellik tabanlı ve durum makinesi fuzz testleri, Monte Carlo simülasyonları, yerelleştirme sızıntıları, erişilebilirlik sahipliği, katalog bütünlüğü ve yayın paketi kontrolleri. Playwright uçtan uca testleri oyun akışını, iki tarayıcı bağlamıyla çevrimiçi odaları, CSP'yi, gizliliği ve API kötüye kullanımını kapsar.
- **CI'da kalite kapısı.** Her push ve pull request tip denetimi, ESLint, depo hijyen kontrolü (kimlik bilgileri, hassas dosyalar, commit kimliği), temiz oda IP taraması, statik üretim derlemesi, tüm test zinciri ve derlenmiş paketin sıkı taramasını çalıştırır. İkinci bir iş, Playwright uçtan uca testlerini web derlemesine karşı koşar.
- **Yayın kontrolleri kaynakta değil, çıktıda.** `src/tests/release-bundle.test.ts` derlenmiş `out/` paketini inceler. Örneğin çevrimiçi istemci kodunun çevrimdışı derlemede bulunmadığı doğrulanır.
- **Ayrı derleme hedefleri.** Web, `ios-offline` ve `ios-online` ayrı derlemelerdir; her birinin kendi App Store gizlilik beyanı ve yetkileri vardır. Çevrimdışı iOS paketinde çevrimiçi istemci kodu olmadığı doğrulanır.
- **Sunucuda doğrulanan çevrimiçi oyun.** Hamleler sunucuda denetlenir; bağlantı kopması ve hız sınırları ele alınır.
- **Yerelleştirme ve erişilebilirlik.** Türkçe ve İngilizce arayüz; çevrilmemiş metinleri, 44 px altı dokunma hedeflerini ve azaltılmış hareket ayarını yakalayan testler.

## Mimari

```mermaid
flowchart LR
  subgraph app["Tek bir Next.js statik çıktısı"]
    ui["Arayüz, özellikler, içerik"] --> core["src/core<br/>kurallar, bot, tahta üretimi"]
  end
  app --> web["web hedefi<br/>Vercel statik barındırma"]
  app --> ios["ios-offline ve ios-online hedefleri<br/>Capacitor iOS uygulaması"]
  web -- "çevrimiçi oyun" --> api["Sunucusuz API<br/>kimlik ve çevrimiçi işleyiciler"]
  ios -- "yalnızca ios-online" --> api
  api --> pg[("Neon Postgres<br/>hesaplar ve ilerleme")]
  api --> kv[("Upstash Redis<br/>odalar ve maçlar")]
  api -. "aynı kurallar" .-> core
  wd["Wikidata, CC0"] -. "film kataloğu, önceden üretilir" .-> ui
```

Web ve iOS uygulaması aynı kaynaklardan derlenir. Hedefleri `src/config/appTarget.js` tanımlar. Çevrimiçi istemci kodu `ios-offline` derlemesinden çıkarılır ve `src/tests/release-bundle.test.ts` derlenmiş paketi denetler. Çevrimiçi oyun iki sunucusuz işleyicide (`api-src/identity.ts` ve `api-src/online.ts`) çalışır. Bu işleyiciler istemciyle aynı `src/core` kurallarını kullanır, böylece iki taraf her hamlede aynı sonuca varır. Hesaplar ve ilerleme Neon Postgres'te (`db/migrations`), canlı odalar ve maçlar Upstash Redis'te tutulur. Günlük zamanlanmış bir iş, saklama süresi dolan verileri siler.

## Teknoloji

Next.js 14 (statik export), React 18, TypeScript, Tailwind CSS, Capacitor 8 (iOS), Web Audio ile üretilen sesler, Playwright, GitHub Actions, Vercel.

```text
src/core/        Oyun motoru: kurallar, bot, tahta üretimi, Günlük Kadraj kademeleri
src/data/        Tahtalar, botlar, kriter verisi
src/content/     Wikidata'dan türetilmiş film kataloğu (CC0) ve uyarlayıcılar
src/features/    gameplay, profile, decks, multiplayer
src/components/  Ortak arayüz
src/utils/       Ses, dokunsal geri bildirim, paylaşım, kalıcı depo
src/tests/       Test paketleri (npm test)
e2e/             Playwright testleri
docs/            Tasarım anayasası ve yayın belgeleri
ios/             Capacitor iOS projesi
```

Kural belgesi `MASTER_SPECIFICATION_v3.md`, görünüm ve dil kuralları `docs/design/DESIGN.md`'dedir.

## Yerelde çalıştırma

Node.js 22 veya üzeri gerekir.

```bash
npm install
npm run dev          # http://localhost:3000
npx tsc --noEmit     # tip denetimi
npx next lint
npm test             # tüm test zinciri
npm run build        # statik çıktı: out/
```

`next dev` çalışırken `next build` çalıştırma, ikisi `.next` klasörünü paylaşır.

### iOS

```bash
npm run ios:sim      # web derlemesi, cap sync, Xcode derlemesi, simülatöre kurulum
npm run build:ios    # çevrimdışı iOS hedefi: web derlemesi + cap sync, çevrimiçi istemci kodu yok
npm run build:ios-online  # çevrimiçi iOS hedefi (App Store 1.1.0 derlemesi)
npx cap open ios     # imzalı arşiv için Xcode'da aç
```

Simülatör canlı değil, paketlenmiş bir derleme çalıştırır. Arayüz değişince `npm run ios:sim` komutunu yeniden çalıştır.

## Sınırlamalar

- Yalnızca iPhone ve web. Android sürümü yoktur.
- Çevrimiçi oyun ağ bağlantısı ve barındırılan API gerektirir. Çevrimdışı modlar ikisine de ihtiyaç duymaz.
- Proje Next.js 14.2.35 sürümüne sabitlidir. Bu sürüm için yayımlanmış güvenlik uyarıları Next.js sunucu çalışma zamanıyla (server actions, görsel iyileştirici, geliştirme sunucusu) ilgilidir. Yayındaki uygulama statik export'tur ve bu sunucuyu çalıştırmaz; analiz `docs/release/V1_0_1_AUDIT.md` belgesinin 7. bölümündedir. Güncel bir ana sürüme geçmek yol haritasındadır ve React'i de yükseltmeyi gerektirir.

## Yayın durumu

1.0.0 sürümü 4 Aralık 2026'da App Store'da yayına girdi. Güncel mağaza sürümü olan 1.1.0 (10 Aralık 2026), özel odalarla çevrimiçi oyunu, sekiz dinamik koleksiyonu ve görsel iyileştirmeleri getirir. Seviye, başarımlar, sıralama ve kozmetik mağaza kod tabanında uygulanmış ve testlidir, ancak güncel App Store sürümünde değildir; takibi `docs/roadmap/STATUS.md` dosyasındadır. Sürüm notları [`CHANGELOG.md`](CHANGELOG.md) içinde, yayın belgeleri `docs/release/` altındadır.

## Veri ve lisanslar

- Film, dizi, yönetmen ve oyuncu adları ile yıllar Wikidata'dan gelir (CC0). Pakette afiş, fotoğraf veya film karesi yoktur.
- Yazı tipleri (Inter, Newsreader, Barlow Condensed) SIL Open Font License altındadır ve derleme sırasında uygulamaya gömülür.
- Kaynak kod [MIT Lisansı](LICENSE) altındadır. © 2026 Efe Öztürkan.
