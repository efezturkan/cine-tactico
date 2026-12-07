# Crosscut: Apple Game Studio Master

Çalışma anayasası. Kural çakışırsa `MASTER_SPECIFICATION_v3.md` (oyun kuralları) ve `docs/design/DESIGN.md` (arayüz) önce gelir. Bu belge denetim listesidir: her madde kodda doğrulanır, kanıtı yazılır.

Hedef: Apple Arcade × NYT Games × Criterion kalitesi. Süs yok, her ekran tek odak, her cihazda kendi düzeni.

## A. Ekran mimarisi
- Masaüstü (`lg:` ≥1024): `DesktopHome` tahtayı merkez alır; mobil (`lg:hidden`) tek odaklı ana ekran.
- Sekmeler: Oyna, Tahtalar, Salonlar, Profil. Online varsayılan, bot ikincil (Anayasa madde 8).
- 768px tablet: çerçevesiz, alt gezinme `sm:max-w-[560px]`.
- Süs yok: sprocket, vizör köşesi, REC/35MM etiketi, okla biten bağlantı yok.
- Doğrulama: 320 / 390 / 768 / 1024 / 1440, TR ve EN, ekran görüntüsüyle.

## B. Oyun mekaniği ve tahta akışı
- Kurallar `src/core/engine/`. Hücre çalma yok. Tahta yapısı (3x3 + başlık satırı/sütunu) değişmez.
- Seri film başlıklarında ortak önek ayıklanır (`src/utils/labelPrefix.ts`, test: `label-prefix.test.ts`).
- Hücre başlığı dört satıra kadar, kelime ortasından taşmaz.
- Oyun sonu: sakin modal, tek birincil eylem.

## C. Kaydırarak kapatma
- Alt sheet'ler (Ayarlar, Film/Oyuncu arama, Maç geçmişi, Avatar/Yönetmen seçici) `SheetHandle` ile kapanır.
- Tutamaç parmağı 1:1 izler; bırakınca hız izdüşümüyle karar verilir (`dy + v*160` eşiği aşarsa kapanır), aksi halde yaylanıp geri döner.
- `prefers-reduced-motion`: geçiş süresi 0.
- Tutamaç yalnız mobilde (`lg:hidden`); masaüstünde sheet ortalı pencere.

## D. Ses ve haptik
- Web Audio sentezi (`src/utils/audio.ts`), limiter ve boşta askıya alma. Web'de varsayılan sessiz.
- iOS: `AppDelegate.swift` oturumu `ambient` + `mixWithOthers` ayarlar; kullanıcının arka plan müziği kesilmez.
- Tek dokunuşla sessize alma ayarlarda ilk satır.
- Ses, haptik ve görsel aynı karede tetiklenir.

## E. Profil ve ayarlar hijyeni
- Gruplu liste, sessiz gizlilik bağlantıları.
- Yıkıcı eylemler (veri silme) derinde, açılınca görünür; onay bariyeri; çıkış yapma ile yan yana değil.

## F. Varlıklar, logo, ikon
- Avatar: kodda üretilen monogram + renk halkası (id yalnız rengi seçer).
- Logo/ikon sanatı en sona bırakıldı (hafıza: logo-last-do-not-touch). Dokunma.

## G. Bağlantı önizlemesi
- Statik export: tek `/og-image.png?v=NNN`. Sürüm şu an `v=103` (`layout.tsx`, `privacy/layout.tsx`, `support/layout.tsx`, `[[...slug]]/page.tsx`).
- Sınırlama: statik export olduğu için önizleme metni tek dilli (EN).
- Canlıdaki görsel eski, kalabalık tasarım; yeni görsel yayına çıkana kadar sosyal önizlemede görünmez. Yayın dış etkili iş, Efe onayı gerekir.

## Denetim tablosu

| Alan | Durum | Kanıt |
|---|---|---|
| A ekran mimarisi | Uygulandı | ekran görüntüleri 320–1440, `v101-stage3a.test.ts` |
| B tahta akışı | Uygulandı | `label-prefix.test.ts`, XoxBoard |
| C kaydırarak kapatma | Uygulandı | `SheetHandle.tsx`, 6 sheet |
| D ses/haptik | Kısmen: iOS oturumu eklendi, simülatör doğrulaması bekliyor | `AppDelegate.swift` |
| E profil hijyeni | Uygulandı | `ProfileModal.tsx` |
| F varlıklar | Avatar tamam, logo bilerek ertelendi | `avatar-integrity.test.ts` |
| G önizleme | Kod hazır, canlıda eski görsel | deploy onayı bekliyor |
