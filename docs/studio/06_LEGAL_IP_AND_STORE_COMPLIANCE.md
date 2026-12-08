# 06 — LEGAL, IP, TRADEMARK, APP STORE & GOOGLE PLAY COMPLIANCE

## 1. Marka Tescili ve Fikri Mülkiyet (IP) Stratejisi
- **Patent değil, Marka Tescili:** Oyun adı (*Crosscut*) ve nihai kilitlenen logo/amblem, teknik buluş (patent) değil **marka tescili** (trademark) kapsamındadır.
- **Sınıf Kapsamı (Nice Sınıflandırması):** Tescil başvurusu planlanırken en azından **Sınıf 9** (indirilebilir yazılım/mobil oyun), **Sınıf 41** (çevrimiçi oyun ve eğlence hizmetleri) ve merch/sticker planına göre **Sınıf 16 / 25** (basılı materyal/sticker ve giyim) göz önünde bulundurulur.
- **Benzerlik Taraması Kuralı:** Fiziksel merch üretimi veya büyük lansman harcaması öncesinde nihai marka adı ve vektörel amblem resmi sicillerde (TÜRKPATENT, WIPO/EUIPO/USPTO) benzerlik kontrolünden geçirilir.

---

## 2. Telif Hakları ve Üçüncü Parti İçerik Uyumu
Sinema oyunları telif açısından en hassas kategorilerden biridir; hiçbir gri alana girilmez:
- **Film Afişi ve Kare Kullanımı:** Lisanssız film afişi, karakter görseli, ekran görüntüsü veya telifli film müziği/replik sesi uygulamaya, mağaza görsellerine veya reklamlara **kesinlikle konmaz**.
- **Metin ve Olgu Odaklılık:** Film adları, yayın yılları, yönetmen/oyuncu eşleşmeleri ve *Dört Favori* gibi alanlar yalnızca temiz tipografik metin kartı olarak sunulur.
- **Veri Kaynağı & Atıf (Wikidata CC0):** IMDb/TMDb lisanslı alanları veya poster API'leri kullanılmaz. Film ve kişi olguları kamusal kayıtlardan (**Wikidata, CC0 1.0**) derlenir; Hakkında/Gizlilik ekranlarında ve lisans metninde açıkça belirtilir.
- **Ses ve Font Lisansları:** Kullanılan tüm fontlar ve ses efektleri ticari dağıtıma (Web + iOS + Android + reklam videoları) tam lisanslı veya özgün üretilmiş olur; kaynak/lisans kaydı repoda temiz biçimde belgelenir.

---

## 3. Apple App Store Uyumu ve Ret (Rejection) Kalkanı
Her iOS sürümü App Store Connect'e gönderilmeden önce güncel Apple kurallarına göre doğrulanır:

- **Güncel SDK ve Araç Zinciri:** Gönderimler güncel zorunlu Xcode ve iOS SDK sürümüyle (2026 itibarıyla Xcode 26+ / iOS 26+ SDK; her yeni Apple takviminde resmi *Upcoming Requirements* sayfasından teyit edilir) derlenir ve desteklenen minimum iOS hedefi korunur.
- **Gizlilik Manifestosu ve Etiketler:**
  - `PrivacyInfo.xcprivacy` dosyası, uygulamanın ve tüm üçüncü parti SDK'ların kullandığı *Required Reason API* beyanlarıyla eksiksiz ve güncel tutulur.
  - App Store Connect *App Privacy* (Nutrition Labels) beyanları kodun gerçekte topladığı veriyle %100 örtüşür.
- **Hesap ve Kimlik Kuralları:**
  - Uygulama içinde hesap oluşturma varsa, kullanıcıya uygulama içinden başlatılabilen net bir **Hesap Silme (Account Deletion)** akışı sunmak zorunludur.
  - Üçüncü parti sosyal giriş (Google vb.) sunuluyorsa **Sign in with Apple** (Guideline 4.8) eşdeğer biçimde zorunlu olarak eklenir.
- **Ödeme ve Abonelik Kuralları:** Dijital kozmetik ve destekçi paketleri yalnızca **StoreKit 2** üzerinden satılır; **Satın Alımları Geri Yükle (Restore Purchases)** akışı açık ve çalışır durumdadır. Harici ödeme yönlendirmeleri ilgili bölge kuralları doğrulanmadan eklenmez.
- **Yaş Derecelendirmesi ve Moderasyon:** Güncellenmiş Apple yaş derecelendirme anketi doğru doldurulur. Kullanıcı tarafından üretilen serbest içerik (UGC) eklenmediği için ek moderasyon riski açılmaz; ileride özel oda adı veya kullanıcı adı serbest bırakılırsa küfür/uygunsuz ad filtresi ve bildirim mekanizması zorunludur.
- **İnceleme Hazırlığı (Guideline 2.1 & 2.3.10):**
  - Çalışmayan buton, "Yakında" yazan boş ekran, test/placeholder metin veya kırık link gönderilmez.
  - Giriş/özel akış gerekiyorsa App Review için çalışan demo hesabı ve net test notları sağlanır.
  - Mağaza ekran görüntüleri ve açıklamaları yalnızca canlıda gerçekten çalışan özellikleri gösterir; rakip platform adı/logosu (ör. Android/Play logosu) iOS ekran görüntülerinde yer almaz.
- **Ağ Güvenliği:** App Transport Security (ATS) açık kalır; tüm uçlar modern TLS (TLS 1.2+ / önerilen TLS 1.3) üzerinden konuşur.

---

## 4. Gelecek Google Play Store Hazırlığı (Android Uyum Kalkanı)
Android/Google Play sürümü geliştirilirken baştan uyulması gereken teknik ve politika sınırları şunlardır:

- **Hedef API Seviyesi:** Yeni uygulamalar ve güncellemeler Google Play'in güncel zorunlu hedef API seviyesini karşılar (2026'da Android 16 / API 36; Ağustos 2027 takviminde API 37 geçişi önden planlanır).
- **16 KB Bellek Sayfası (Page Size) Desteği:** Native kod (`.so` kütüphaneleri) içeren tüm 64-bit Android derlemeleri 16 KB bellek sayfası hizalamasına uyumlu (güncel AGP ve NDK ile) derlenir ve 16 KB ortamında test edilir.
- **Kapalı Test Şartı (Bireysel Geliştirici Hesabı):** Yeni bireysel hesaplarda üretim (Production) erişimi için en az **12 test kullanıcısının kesintisiz 14 gün** boyunca kapalı testte aktif katılımı gerekir; lansman takvimi bu 14 günlük pencereyi baştan hesaba katar.
- **Ödeme, Boyut ve Kalite:**
  - Uygulama içi satışlar güncel **Google Play Billing Library** (v8+ / v9 geçiş takvimi izlenir) ile yapılır.
  - AAB (Android App Bundle) formatı, R8/ProGuard kod küçültme, temiz DEX optimizasyonu ve temel teslimat boyutu sınırları gözetilir.
  - Android Vitals çökme ve ANR eşikleri yakından izlenir; büyük ekran/tablet uyumu için gereksiz yön kilidi kırılmaları engellenir.
- **Politika ve Doğrulama:** Google Play *Data Safety* beyanı, hesap silme web bağlantısı (hesap varsa), geliştirici/tacir (Trader) durum doğrulaması ve yalnızca gerçekten kullanılan izinler (konum/rehber gibi gereksiz izinler asla istenmez) eksiksiz yönetilir.

---

## 5. Gizlilik, KVKK ve GDPR Temelleri
- **Şeffaf Belgeler:** Web'de kalıcı, erişilebilir ve TR/EN uyumlu **Gizlilik Politikası (Privacy Policy)**, **Kullanım Koşulları (Terms of Use)** ve destek/iletişim adresi bulunur; bu bağlantılar hem iOS hem Play mağaza sayfalarına işlenir.
- **Veri Minimizasyonu ve Saklama:** Yalnızca oyun deneyimi için gereken en az veri işlenir; hesap silme talebinde kişisel veriler öngörülen süre içinde temizlenir veya anonimleştirilir.
- **Çocuk Güvenliği ve Rıza:** Agresif takip (IDFA/ATT) gerektiren reklam SDK'larından kaçınılır; üçüncü parti analiz/hata aracı kullanılıyorsa açık ve sade biçimde gizlilik metninde belirtilir.

---

## 6. Canlı Güncelleme Kuralı
Apple ve Google mağaza politikaları her yıl güncellenir. Ajan, herhangi bir mağaza gönderimi veya yeni SDK/izin/ödeme entegrasyonu öncesinde resmi Apple *Upcoming Requirements* ve Google Play *Policy / Target API* takvimlerini kontrol eder; değişen eşikleri doğrudan `06_LEGAL_IP_AND_STORE_COMPLIANCE.md` içine işler.
