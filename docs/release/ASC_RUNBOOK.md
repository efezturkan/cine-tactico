# App Store Connect işletim kılavuzu (Runbook)

Bu belge, **bir sürümü yayına almanın adımlarını** ve v1.0'da öğrendiğimiz somut tuzakları tutar. Ne yapılacağının "kapıları" için `docs/roadmap/VERSION_ROADMAP_AND_GATES.md`, kural dosyaları için `AGENTS.md`. Burası yalnızca "tıklanacak yerler ve gerçek sınırlar".

Uygulama kimliği: bundle ID `com.crosscutgame.app`, SKU `crosscut-ios-1`, Apple ID (uygulama) `6840294898`, takım `2T8SDVZF4G`.

## 1. Sürüm ve build numarası
- `MARKETING_VERSION` = kullanıcıya görünen sürüm (1.0.0, 1.0.1, 1.2.0 …). `CURRENT_PROJECT_VERSION` = build. **Aynı sürüm için her yeni yükleme build'i artırır** (1 → 2). Yeni sürümde build 1'e dönmek zorunda değilsin ama aynı sürümde tekrar kullanılamaz.
- Komut satırı, proje dosyasına dokunmadan: `xcodebuild … DEVELOPMENT_TEAM=2T8SDVZF4G CURRENT_PROJECT_VERSION=<n> MARKETING_VERSION=<x.y.z> -allowProvisioningUpdates archive`.
- Etiketler: yayınlanan commit `vX.Y.Z` ile etiketlenir (`v1.0.0` atıldı).

## 2. Arşiv ve yükleme (v1.0'da çalışan yol)
1. `npm run build:ios` (Supabase anahtarları boş: paket yalnızca çevrimdışı kodu içerir). `next dev` açıkken çalıştırma.
2. İmzalı arşiv: Apple Distribution sertifikası + "iOS Team Store Provisioning Profile" otomatik oluşur.
3. Dışa aktarma `method=app-store-connect`; yükleme: `destination=upload` (Xcode hesabıyla). Uygulama kaydı yoksa hata verir ("App record … not found"): önce App Store Connect'te New App.
4. Doğrula: IPA'da `get-task-allow=false`, `CFBundleShortVersionString`, `CFBundleVersion`, `ITSAppUsesNonExemptEncryption=false`.
5. App Store Connect'te işlenmesi 10-30 dk; sürüm sayfasında Build bölümünden seç.

## 3. Mağaza metinleri ve görseller: gerçek sınırlar
- **Ad/alt başlık ≤ 30, tanıtım ≤ 170, anahtar kelime ≤ 100 karakter** (virgüllerle, boşluksuz). Sayaç 0 olabilir.
- **Ad benzersiz olmalı.** Düz `Crosscut` alınmış çıktı; kullandığımız ad `Crosscut: Cinema Duel`. Ad değişikliği: App Information sayfası (Save ayrıdır).
- **Alt başlık ve ad aynı kelimeyi tekrar etmesin** (Duel tekrarı yüzünden `Two clues. One film.`).
- **Ekran görüntüsü boyutu:** "iPhone with Dynamic Island (medium display)" yuvası **1206×2622** (veya 1179×2556) ister; 1320×2868 "File dimensions are invalid" verir. `compose_v3.py` her dil için 6 adet `1320×2868` (`docs/release/store/{en,tr}`) ve 6 adet `1206×2622` (`docs/release/store/{en,tr}-1206x2622`) RGB PNG üretir. Her dilin yuvası ayrıdır (TR varsayılan olarak EN'i miras alır; TR kareleri ayrıca yüklenir).
- Ekran görüntüsü yükleme alanı **"App Previews and Screenshots" sekmesi** altındadır (dar pencerede gizli kalıyor; geniş masaüstü penceresi kullan).
- **Gizlilik politikası URL'si her dilde ayrı** girilir (TR boşsa "Unable to Add for Review: You must enter a Privacy Policy URL"). App Privacy yanıtı ayrıca **Publish** edilmelidir.
- İnceleme notları ≤ 4.000 karakter; iletişimde **telefon zorunlu**; hesap yoksa "Sign-in required" işaretlenmemeli (sayfa her kaydı sonrası yeniden işaretleyebilir, kontrol et).
- Mac ve Vision Pro "available" kutuları varsayılan açık gelir; test edilmediyse kapat. Çin anakarası listeden çıkarılmıştır (174 ülke).

## 4. Beyanlar (yalnızca hesap sahibi onaylar)
App Privacy (Data Not Collected), yaş anketi (4+), Content Rights, DSA trader durumu, ihracat uyumu. **Online sürümde** (1.0.1) hepsi yeniden gözden geçirilir: veri toplama, kullanıcı etkileşimi, test erişimi ve metindeki "hesap yok / çevrimdışı" ifadeleri.

## 5. TestFlight
- **İç grup ("Team"):** beta incelemesi gerekmez; yalnızca App Store Connect kullanıcıları (hesap sahibi vb.). Davet sonrası TestFlight uygulamasında görünür.
- **Dış grup ("Friends"):** her yeni sürümün ilk build'i **Beta App Review**'dan geçer (saatler-1 gün); bu bitene kadar halka açık bağlantı "yeni tester kabul etmiyor" der. Tester e-postayla eklenebilir (rol gerekmez); build onaylanınca davet düşer. Halka açık bağlantı limitli tutulur (50).
- Test Information (açıklama, geri bildirim e-postası, URL'ler, "Sign-in required" kapalı) bir kez doldurulur.
- Build 90 gün sonra süresi dolar.

## 6. Gönderim ve yayın
- Sürüm sayfası → **Add for Review** → Draft Submission → **Submit for Review**. Sürüm yayını **manuel**: onay sonrası sen yayına alırsın.
- Gönderimden sonra sürüm "Waiting for Review" olur; inceleme genelde 24-48 saat. Reddedilirse App Review mesajına göre düzeltilir; aynı sürümde yeni build gerekiyorsa build numarasını artır.
- Yayına alınca: mağaza bağlantısı, `docs/release/RELEASE_CHECKLIST.md` ve `CHANGELOG.md` (yayın tarihi) güncellenir.

## 7. Geri dönüş
- Gönderilmiş ama onaylanmamış sürüm: App Review sayfasında "Remove from review" ile geri çekilebilir.
- Yayındaki hatalı sürüm: mağazadan geri alınamaz; düzeltme sürümü (yama) yayınlanır, gerekiyorsa mağazadan kaldırma/uygunluğu kapatma (Pricing and Availability) kullanılır.
