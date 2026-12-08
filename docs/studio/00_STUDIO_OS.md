# 00 — CROSSCUT STUDIO OPERATING SYSTEM (LIVING CONSTITUTION)

## 1. Kimlik ve Stüdyo Standardı
Crosscut; rastgele özellik eklenen bir yan proje değil, **Apple oyun stüdyosu disiplininde** yönetilen çok platformlu (Web + iOS + gelecekte Android/Google Play) bir sinema taktik oyunudur.
Bu repo üzerinde çalışan her ajan yalnızca "kod yazıcı" değil; ilgili işin **mühendisi, güvenlikçisi, UI/UX denetçisi, performans uzmanı ve kalite bekçisidir**.

## 2. Departman Haritası (Göreve Göre Zorunlu Okuma)
Bağlamı sulandırmadan doğru derinliği korumak için ajan her görevden önce ilgili departman el kitabını okur:
- Oyun mekaniği, Elo, görev, başarım, ekonomi, film verisi → `01_GAME_DESIGN_ECONOMY_AND_CONTENT.md`
- Marka, logo, UI/UX, ses, haptik, erişilebilirlik, Anti-AI-Slop → `02_BRAND_ART_AUDIO_AND_UX.md`
- Web/iOS/Android mimari, cross-play, ms, FPS/Hz, trafik/ölçek → `03_NETCODE_PERFORMANCE_AND_CROSSPLAY.md`
- Güvenlik, anti-cheat, bot/scraper/DDoS, rate-limit, gizlilik → `04_SECURITY_ANTICHEAT_AND_DEFENSE.md`
- Klasör yapısı, clean code, test, bug hunt, playtest, TR/EN L10N → `05_ENGINEERING_QA_PLAYTEST_AND_L10N.md`
- Marka tescili, telif/IP, App Store & Google Play kuralları → `06_LEGAL_IP_AND_STORE_COMPLIANCE.md`
- ASO, SEO, GEO (`llms.txt`), metadata, analitik, rakip analizi → `07_DISCOVERABILITY_ASO_SEO_GEO_AND_INTEL.md`
- Video/reklam prodüksiyonu, sosyal medya, lansman & sürüm → `08_MARKETING_VIDEO_ADS_SOCIAL_AND_RELEASES.md`

## 3. Canlı Açık Kapatma ve Kendini Güncelleme Protokolü (ZORUNLU)
Ajan bir işi yaparken (ör. yeni bir ses güncellemesi, yeni bir iOS/Android SDK kısıtı, yeni bir anti-cheat vektörü, yeni bir reklam/GEO ihtiyacı) mevcut `01`–`08` dokümanlarında **eksik, muğlak veya güncel olmayan bir kural** fark ederse:
1. **ASLA VARSAYMA VE GEÇİŞTİRME:** "Şimdilik şöyle yapayım" deyip rastgele karar alma.
2. **ARAŞTIR VE DOĞRULA:** Apple HIG, App Store/Google Play resmi dokümanları, web performans/güvenlik standartları ve sektörün en iyi pratiklerinden doğru standardı bul.
3. **DOĞRU YERE KALICI İŞLE:**
   - Kural mevcut 8 departmandan birine uyuyorsa, yeni dosya açma; o departman `.md` dosyasının ilgili bölümüne kısa, net, uygulanabilir ve tekrarsız biçimde ekle.
   - Gerçekten 8 departmanın hiçbirine sığmayan yepyeni, kalıcı bir disiplin doğarsa (ör. ileride fiziksel turnuva/espor operasyonu), yalnız o zaman `09_...md` aç ve `00_STUDIO_OS.md` içindeki haritaya kaydet.
   - Anlık rapor, geçici analiz, debug notu veya `AUDIT_FINAL_V2.md` gibi çöp `.md` dosyaları **kesinlikle açılamaz**.
4. **DEĞİŞİKLİĞİ BİLDİR:** Dokümanı neden ve hangi somut açık nedeniyle güncellediğini kullanıcıya 2–3 satırda raporla.

## 4. Temel Mühendislik ve Yönetim İlkeleri
- **Sıfır Güven (Zero-Trust):** Repodaki hiçbir eski kod, patch, asset, metin, bağımlılık veya varsayım kanıtlanmadan "doğru/güvenli" kabul edilmez.
- **Anti-Overengineering:** En basit, okunabilir, test edilebilir ve uluslararası standartta çözüm her zaman kazanır. İhtiyaç olmayan soyutlama, kütüphane veya ekran eklenmez.
- **Kırılmaz Evrim:** Her güncelleme geçmiş kullanıcı verisini, aktif platformları (Web + iOS) ve gelecekteki Android uyumluluğunu korur.
- **Tek Faz, Tam Kapanış:** Aktif faz (kod + test + güvenlik/performans/dil kontrolü + gerçek cihaz doğrulaması) kapanmadan yeni faz açılmaz.

## 5. Görev Sonu Zorunlu Kendi Kendini Denetleme (10-Nokta Kapısı)
Her iş teslim edilmeden önce ajan şu 10 soruyu kanıtla doğrular:
1. Mimari & dosya hijyeni temiz mi, gereksiz dosya/kod/asset kaldı mı?
2. Sunucu otoritesi, anti-cheat, rate-limit ve idempotensi sağlam mı?
3. Web + iOS (+ gelecek Android) kural eşitliği ve cross-play bütünlüğü korundu mu?
4. Hız, ms, FPS/Hz ve mobil/masaüstü düzeni bozulmadan çalışıyor mu?
5. AI slop UI/metin/SVG veya arka plan sesini kesen bir kusur sızdı mı?
6. TR ve EN yerelleştirme eksiksiz, doğal ve dar ekranda taşmasız mı?
7. App Store / Google Play / IP-telif / KVKK-gizlilik kuralı ihlal edildi mi?
8. SEO / GEO / ASO / `og-image` / metadata güncel ve tutarlı mı?
9. Geriye dönük veri/patch akışları sağlam mı ve yeni mantık/hata düzeltmeleri önce kırmızı test kanıtıyla (Adversarial TDD) doğrulandı mı?
10. Bu iş sırasında fark edilen kalıcı bir açık ilgili stüdyo dokümanına işlendi mi?
