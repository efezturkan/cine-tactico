# Crosscut Tasarım Anayasası (v3: OLED + kehribar + sistem yazı tipi)

CineXOX bir sinema oyunudur; form, panel, dashboard, SaaS veya "web uygulaması" hissi KESİNLİKLE barındırmaz.
Geliştirici veya tasarımcı değil, **yönetmen** gibi hissettirir. Ekranlar tek dilden konuşur: tek renk sistemi, tek buton, tek modal mantığı, tek ses tonu.

---

## 1. DİL VE TON

### 1.1 Ton: SEN Dili
Tüm kullanıcı metinleri doğrudan oyuncuya "sen" ile konuşur. "-sınız / -abilirsiniz / -ınız / -inizde" YASAK.
- "Cihazınızda kayıtlı" → "Cihazında kayıtlı"
- "yeniden başlatabilirsiniz" → "yeniden başlat"
Kısa, insan gibi, buyruk kipi. Robotik ve resmi cümle yok.

### 1.2 Nihai Sözlük

| Eski / Yanlış | Yeni / Onaylı |
|---|---|
| Lobi | Gişe |
| Arena, Masa, Aktif Masalar | Vizyondakiler (ekran adı), tek tek öğe: seans |
| Tahta, Matris | Kadraj |
| Maç, Oyun (bir tur için) | Düello |
| Maç geçmişi, Karşılaşmalar, Form şeridi | Arşiv |
| Tekrar oyna, Tekrar çek | Yeni çekim |
| Sıra sende | Hamle sende |
| Rakip çekiyor, Rakip düşünüyor | Rakip hamlede |
| Beraberlik | Kör kadraj (alt satır: "Berabere.") |
| Zafer | Sahne senin! |
| Mağlubiyet | Bu çekim olmadı. |
| Profil | Sinefil Kartı |
| İstatistikler | Sinefil sicili |
| Özel Oda | Özel Gösterim (ekran), "Oda kur" / "Koda katıl" (seçenekler) |
| Onayla ve mühürle | Onayla |
| TAP TO SKIP | (kaldırıldı, doğal akış) |
| Kadraj kontrolü, Hedef kesişim · 35mm arama | (kaldırıldı, gereksiz etiket) |
| Host, Private, Blitz, BO1, BO3, MEDIUM, HARD | Kullanıcıya gösterilmez |
| Gizli/Açık, Turnuva | MVP'de yok (FLAGS arkasında) |

Parantezli İngilizce eklemeler YASAK ("Aksiyon", "Marvel", "Karakter × Karakter").

### 1.3 Durum Metinleri
- Rakip aranıyor: "Salon loş, rakip aranıyor…"
- Bağlantı koptu: "Bağlantı koptu, yeniden kuruluyor…"
- Çökme: "Makara koptu." / "Beklenmedik bir şey oldu. Seansı yeniden başlat."
- Çevrimdışı: "Projeksiyon odasına ulaşılamıyor. İnternetini kontrol et."
- Rakip ayrıldı: "Rakip salondan ayrıldı."
- Süre doldu: "Süre doldu, hamle kaçtı."
- Arşiv boş: "Arşivde henüz kayıt yok."
- Film arama boş: "Bu adla bir yapım bulamadık." + "Yazımı kontrol et."
- Günün Kadrası bitti: "Bugünün kadrajı çekildi. Yarın yeni bir tane var."
- Geçersiz kod: "Bu kodla açık bir salon bulunamadı." / "Salon dolu." / "Kodun süresi dolmuş."
- Boş isim (ortak oyuncu): "Bir isim yaz."
- Hatalı oyuncu: "Bu isim arşivde yok." / "Bu iki yapımda birlikte oynamamış."
- Düelloyu bırakma onayı: "Düelloyu bırakırsan yenilmiş sayılırsın." [Devam et] [Bırak]

---

## 2. TASARIM SİSTEMİ & BİLEŞEN STANDARTLARI

### 2.1 Renk Sistemi
Sabit inline renk yok. Tek kaynak `src/app/globals.css` `:root` içindeki `--c-*` kanallarıdır; Tailwind adları (`bg-cell`, `text-xo-x`, `border-danger/40`) bunlara bağlıdır. Derinlik gölgeyle değil, yüzey parlaklığıyla verilir.
- Zemin `canvas` `#000000` (OLED), `board` `#141416`, `cell` `#1C1C1E`, `elevated` `#2C2C2E` (sheet, seçili hücre)
- Metin `fg` `#F5F5F7`, soluk metin `muted` `#98989D`
- X oyuncusu ve tek ana vurgu `xo-x` kehribar `#FF9F0A` (parlak `#FFBD59`, koyu `#A86400`)
- O oyuncusu ve rakip `xo-o` `#38BDF8`
- `danger` `#FF453A` (yalnız hata, REC, son saniyeler), `valid` `#30D158` (doğru, bağlı)
- Mod vurguları: Klasik Düello `xo-x`, Ters Kadraj `mode-teal` `#5FB3A8`, Sinefil Konsept `mode-violet` `#9A8FD8`.
- Kural: `bg-[#hex]` yazma; yeni renk gerekiyorsa önce token ekle.

### 2.2 Tipografi
Tek yığın: sistem yazı tipi (iOS'ta SF Pro), `--font-sans`. Font dosyası indirilmez. `font-serif` ve `font-display` sınıfları eski kod için aynı yığına bağlıdır. Mono (`ui-monospace`) yalnız sayaç, timecode ve oda kodu için. Sahte italik yok. Sayılar `tabular-nums`.

### 2.3 Buton Sistemi (`Button.tsx`)
1. **Primary (`variant="primary"`)**: 52px yükseklik, 3px alt bevel (`border-b-[3px] border-[#a07420]`), altın zemin (`#D9A441`), siyah yazı, sans font-black, büyük harf.
2. **Secondary (`variant="secondary"`)**: 52px yükseklik, 1px sınır, `#181B22` zemin, bevel yok, beyaz yazı.
3. **Icon (`variant="icon"`)**: 44×44px dokunma alanı, 1px sınır, `#181B22` zemin, bevel yok.
4. **Inline (`variant="inline"`)**: 36px yükseklik, liste satırı ve çip içi.

### 2.4 Modal ve Ekran Mantığı (3 Tip Kuralı)
1. **Tam Ekran Sayfa**: Gişe, Vizyondakiler, Özel Gösterim, Sinefil Kartı. Alt gezinme çubuğu (`BottomNav`) sabit kalır.
2. **Alt Sheet (Bottom Sheet)**: Arama, Arşiv, Ayarlar, Salon Işığı, Avatar Seçici. `rounded-t-[24px]`, tepe sürükleme çubuğu, alttan açılır.
3. **Orta Kart (Alert / Confirmation)**: Düellodan çıkış onayı, Nasıl Oynanır rehberi, Hata ekranı ("Makara koptu.").

### 2.5 İmza Sinematik Öğeleri
Yalnız ikisi kalır: klaket açılışı (oyun başında geri sayım) ve sonuç anı. 35mm perforasyon, vizör köşe işaretleri ve REC + timecode 2026-12-08'de kaldırıldı: tahtada, oyun üst çubuğunda, Altın Makara kartında, ana ekranda ve sonuç kartında artık yok. Geri getirme: yeni süs ekleme, önce ekranın gerçekte neyi anlattığını sor.

---

## 3. EKRAN MİMARİSİ

- **Gişe**: Tek odaklı hero düello alanı, altında 3 mod çipi, Günün Kadrası bilet kartı, üstte avatar/isim, seri ve ayarlar dişlisi.
- **Vizyondakiler**: 2 sütunlu afiş kataloğu, büyük serif başlıklar, soluk altın oklar `→`.
- **Özel Gösterim**: Tam ekran sayfa, "Oda kur" ve "Koda katıl" sekmeleri, 6 haneli kod kopyalama/paylaşma.
- **Sinefil Kartı**: Tam ekran sayfa, avatar seçici alt sheet, tek satır favori yönetmen, galibiyet/mağlubiyet/oran dökümü, Arşiv açılış satırı.
- **Kadraj (Oyun)**: REC + timecode, tek satır serif başlık, 44px 'X' butonu, SEN (X) vs RAKİP (O) şeridi, ortalanmış kadraj, 12s sayaç çubuğu (son 3s kırmızı), durum metni.
- **Sonuç**: "Sahne senin!" veya "Bu çekim olmadı.", ortalanmış 3x3 `MiniKadrajPreview`, SEN / RAKİP / NADİRLİK özeti, "Yeni çekim" ve "Gişe'ye dön".
- **Ayarlar & Salon Işığı**: Ses, titreşim, Salon ışığı (Kadife, Kırmızı, Analog, Gümüş, Gece mavisi), Nasıl oynanır, Gizlilik politikası, Kullanım koşulları.
