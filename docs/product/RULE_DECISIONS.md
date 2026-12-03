# Kural Kararları ve Denenen Alternatifler

Amaç: aynı tartışmayı ileride tekrar etmemek. Her kararın sayısal gerekçesi, reddedilen alternatifler ve yeniden denemek için araç burada. Araçlar `src/tests/analysis-*.ts` ve `sim-human-skill.ts`; gate'e bağlı değil (`npx tsx <dosya>`). Oyuncular botlardır, insan değildir.

## 1. Foto-finiş (hat yok + Altın Makara'da kimse bilemedi), Klasik ve Konsept
**Karar (2026-11-29, v1.0.1): hücre başına ortalama Rarity puanı.** Tam eşitlikte ikinci oyuncu. Hiç kare alamayan kazanamaz. Sonuç kartı gerekçeyi yazar (kart metni UI işi, bkz. Bekleyenler).
Ölçüm (Klasik, Seyirci şeridi, foto-finişe düşen maçlar ≈ %5; 3 başlık eşleşmesi, Wilson %95):
| Kural | Eşit beceride ilk oynayan kazanır | Güçlü bot ikinci oynarken kazanır |
|---|---|---|
| TOPLAM puan (eski spec) | %84–96 | %12–28 |
| KARE → TOPLAM (kullanıcı tercihi, C) | %91–98 | %4–12 |
| Kare farkı ≥2 → kare, 1 → toplam (D) | %93 | %29 |
| EN İYİ 4 KARE (E) | %51–60 | %46 |
| **ORTALAMA (seçilen)** | **%41–53** | **%60–65** |
Neden: hat yoksa tahta dolunca ilk oynayan ≈ her zaman 5 kare, ikinci 4 kare alır (132/139 maç 5-4). Kare sayısı ya da toplam puan bu yapısal farkı olduğu gibi sonuca çevirir. Yalnız ortalama (ve E) bunu nötrler.
Reddedilenler: **C (kare→toplam)** ürün sezgisi olarak güzel ama ilk oynayanı %91–100 kazandırır ("ilk oynayanın otomatik avantajı olmamalı" ölçütünü ihlal eder). **TOPLAM** aynı nedenle. **D** C'den farksız. **E (en iyi 4 kare)** adil ve anlatılabilir; ortalamadan farkı küçük, örnek (n≈80–140) yetersiz, ortalama zaten kodda ve testliydi. İleride "ortalama anlaşılmıyor" geri bildirimi gelirse E2 (en iyi 4 kare, eşitse kare sayısı) ilk aday: `analysis-fotofinish-top4.ts`.
Bilinen yan etki: kare farkı büyükse az kare alan lehine hafif sapma (4-1'de ~%58).

## 2. Ters Kadraj eşitlik zinciri
**Karar:** kare sayısı → toplam puan → toplam doğru cevap süresi (kısa olan) → ikinci oyuncu (O). Beraberlik yok (spec %0).
Önceden spec süreyi söylüyordu, kod doğrudan ilk oynayanı seçiyordu; süre artık `CellAnswer.answerSeconds` ile tutulur. Orta×Orta maçlarında kare ve puan birlikte eşit olma oranı %5–7.
Kullanıcı tercihi "hepsi eşitse beraberlik" idi; engine/spec ilkesi "beraberlik %0" olduğundan ve dördüncü adım pratikte görülmediğinden ikinci oyuncu kazanır olarak bırakıldı.
**Açık problem (çözülmedi):** Ters Kadraj çoğunluk oyunudur; eşit beceride ilk oynayan %65–68 kazanır (Klasik'te %63). Hiçbir eşitlik kuralı bunu düzeltmez (hepsi %65–67). Çözüm yapısaldır (ör. her maç rastgele kimin başlayacağı, ya da 5-4'te puanın devreye girmesi ve sonuç sezgisini bozması). Rastgele başlatma botlu modda denenmelidir.

## 3. Ters Kadraj: aynı oyuncu bir tahtada bir kez
Kural motorda (`getUsedActors`). Ölçüm: tahtaların %99,3'ünde 9 hücre 9 farklı oyuncuyla doldurulamaz; çoğu hücrenin 1-2 cevabı var, yıldızlar (RDJ, S.L. Jackson, Johansson) ortak cevap. Eşik artırmak üretimi çökertir (minShared=2 → tahtaların %2'si). "Aynı oyuncu en çok 2×" tahtaların %15'ini, "en çok 3×" %64'ünü doldurulabilir yapar. Kilitli sahipsiz kare güvenliği çökmeyi engeller, ama yıldızı ilk basan rakibin karesini öldürür. Kural bırakıldı; çözüm adayları: (a) olduğu gibi, (b) en çok 2×, (c) üreticiyi Hall koşuluyla yeniden tasarlamak (katalog genişlemesi gerekir). Araç: `analysis-reverse-diversity.ts`.

### 3b. Ters Kadraj üretici çeşitliliği (600 tohum, 448 tahta, `analysis-reverse-diversity.ts`)
Aynı seriden ≥2 film aynı tahtada: %6,7 (en çok 3; HARRY_POTTER ve DC öne çıkar). **Başlık kökü tekrarı ("Avengers" gibi): %56,9.** **Aynı yönetmenden ≥3 film: %23,2.** Hücre başına ortalama 2,08 cevap; %65 hücrede ≤1 cevap. En sık cevap oyuncuları: R. Downey Jr. 544, S.L. Jackson 501, S. Johansson 497 hücre (448 tahta, 4 032 hücre). Henüz kural değil; v1.0.2 kararı: "tahtada aynı yönetmen ≤2, aynı başlık kökü ≤1" kısıtı üretimde denenmeli ve tahta çeşitliliği (kriter anlamlılığı) ayrıca ölçülmeli.

### 2b. answerSeconds (süre basamağı) güvenilirliği
- Süre yalnızca iki tarafın bütün cevaplarında geçerli veri varsa karşılaştırılır; eski/eksik kayıt 0 sn sayılmaz, basamak atlanır (ikinci oyuncu).
- Uygulama arka plandayken (`document.hidden`) saat değeri bayat kalır ve botun setTimeout'u yine çalışır; botun süresi yapay düşük görünürdü. Bu durumda süre kaydedilmez (`undefined`), basamak atlanır.
- **Yapısal bot-insan farkı (zinciri bozmaz, bilinsin):** botun düşünme gecikmesi ortalama Zor ≈ 3,0 sn, Orta ≈ 4,1 sn (`getBotThinkingDelay`); klavyeyle yazan insan 5–8 sn harcar. Ters Kadraj'ta kare ve puan eşitken süre basamağı bu yüzden botlu modda bot lehine eğilir. Kare+puan eşitliği maçların %5–7'si; gerekirse süre basamağı yalnız insan-insan/online için tutulur.

## Kapsam kilidi (v1.0.1)
Foto-finişte ortalama kuralı, Ters Kadraj'ta dördüncü basamak (ikinci oyuncu) ve aynı-oyuncu kuralı **olduğu gibi kalır**. İlk oynayan avantajı (%65–68) için v1.0.1'de rastgele başlatma YOKTUR (botun 2–8 sn düşünmesini soğuk açılışta beklemek mobil hissi bozar). v1.1: "ilk maç insan başlar, rövanşta sıra değişir" birlikte değerlendirilecek; Günlük mod her zaman deterministik kalır.

## 4. Bot kalibrasyonu
Zor bot yumuşatıldı (recall .96, cult .7, attack .97, defend .95, informed .92). Taktik doğruluk (600 konum): kazanan hamleyi görme Kolay %45 / Orta %87 / Zor %98; hattı kesme %36 / %76 / %95. Kazanma oranları ilk/ikinci oynayana göre çok değişir (Ters Kadraj Zor>Orta: ilk %97, ikinci %64). İnsanla doğrulanmadı. Araçlar: `analysis-bot-fairness.ts`, `sim-human-skill.ts`.

## 5. Web düello: "Seçenek A" (kare yanmaz) — yalnızca web hedefi
**Karar (Efe):** Yanlış cevap kareyi yakmaz, süre dolması kare yakmaz. Gerekçe: "Ben bilemedim, rakip bilemedi, benim aklıma geldi, o kareyi doldurmak istiyorum." Kare yakmak eğlenceyi öldürüyor; rakibin kaçırdığı kareyi doldurabilmek oyunun keyfi.
**Kural (web, VS_BOT ve çevrimiçi düello):**
- Yanlış/boş tur kareyi kilitlemez, aynı oyuncu aynı kareyi tekrar deneyebilir; sıra geçer.
- Ardışık 6 başarısız tur (`MAX_CONSECUTIVE_MISSES`) maçı bitirir (`evaluateStalemateOutcome`): kare çoğunluğu kazanır, eşitse foto-finiş; 0-0 ise ikinci oyuncu (O). Ters Kadraj `evaluateReverseBoardState` ile sonuçlanır.
- Cevaplanamaz kalan kareler, geçerli cevap kalmadığında `lockExhaustedCells` ile sahipsiz kapanır.
- Bot, son turlarda kaçırdığı kareyi tercih etmez (`avoidCells`, `preferFresh`).
- **Günlük (tek kişilik) değişmez:** 9 kare = 9 hak, yanlış cevap kareyi yakar.
**Kapsam:** Bu kural şimdilik yalnızca `NEXT_PUBLIC_APP_TARGET=web` derlemesindedir. iOS (`ios-offline`, 1.0.0 ve sonraki derlemeler) klasik Deadlock kuralında kalır (Spec §Sahipsiz Hücre Emniyeti). iOS'a taşınması ayrı, bilinçli bir karardır (1.0.1 / `ios-full`); o zamana kadar `useGameSession` içindeki kapı (`process.env.NEXT_PUBLIC_APP_TARGET === "web"`) kaldırılmaz.
Not: `validator.ts` takma ad eşleşmesi (ör. "RDJ") ve başlık çakışmasında FİLM tercihi tüm hedeflerde geçerlidir; kural değil, doğrulama iyileştirmesidir.

## Bekleyenler
- Sonuç kartı gerekçe cümlesi (foto-finiş ortalaması) kodda (`PostGameAnalysisModal`, `decidedByFotoFinish`). Telefonda foto-finişe düşen bir maçta görülmedi. Yeniden yazma.
- "Nasıl oynanır" hâlâ yalnızca klasik çizgiyi öğretiyor. Ayrı açık: Ters Kadraj / Konsept ipucu klaket açıkken basılıyor, klaket ekranı kapattığı için okunmadan `görüldü` oluyor. Ayrıntı `docs/roadmap/STATUS.md` Bölüm 8.
- Saat çıkış onayında kodda duruyor (`page.tsx` `showSurrenderConfirm` → `useGameSession` `isPaused`). "Durdur" işini tekrar açma. Telefonda his ölçülmedi.
