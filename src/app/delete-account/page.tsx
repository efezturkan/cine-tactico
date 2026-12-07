"use client";

import React from "react";
import Link from "next/link";
import { LegalShell, LegalSection } from "@/components/LegalShell";
import { SUPPORT_EMAIL, DEVELOPER_NAME } from "@/config/contact";

/**
 * Hesap silme kaynağı. Google Play: uygulamayı yeniden indirmeden silme isteği, uygulama/geliştirici adı görünür.
 * Apple 5.1.1(v): uygulama içi yol zaten var; bu sayfa web yolunu ve kapsamı anlatır.
 */
function DeleteAccountPage() {
  return (
    <LegalShell
      title={{ tr: "Crosscut hesabını sil", en: "Delete your Crosscut account" }}
      subtitle={{ tr: `Geliştirici: ${DEVELOPER_NAME}`, en: `Developer: ${DEVELOPER_NAME}` }}
    >
      {(tr) => (
        <>
          <LegalSection heading={tr ? "Uygulamadan ya da web'den sil" : "Delete from the app or the web"}>
            <ol className="list-decimal pl-5 space-y-1">
              <li>{tr ? "Crosscut'ı aç (uygulama ya da web sitesi)." : "Open Crosscut (the app or the website)."}</li>
              <li>{tr ? "Sinefil Kartı'na gir (Ayarlar > Gelişmiş > Hesap ve Veri Yönetimi bu sayfayı açar)." : "Open your Cinephile Card (Settings > Advanced > Account and Data opens this page)."}</li>
              <li>{tr ? "Hesap ve Veri Yönetimi'ni aç, Hesabı kapat'a dokun, onay kutusuna SİL yaz ve onayla." : "Open Account and Data, tap Close account, type DELETE in the box and confirm."}</li>
            </ol>
            <p>
              {tr
                ? "Silme anında gerçekleşir. Uygulamayı kaldırdıysan aynı adımları web sitesinden yapabilirsin; yeniden indirmen gerekmez."
                : "Deletion happens immediately. If you uninstalled the app you can follow the same steps on the website; you do not need to reinstall."}
            </p>
          </LegalSection>

          <LegalSection heading={tr ? "Erişemiyorsan e-posta ile iste" : "Cannot sign in? Request by email"}>
            <p>
              {tr
                ? "Aşağıdaki adrese takma adını ve kayıtlı e-postanı (varsa) yaz. İsteği en geç 30 gün içinde yerine getiririz ve sana bildiririz."
                : "Email the address below with your nickname and your registered email (if any). We complete the request within 30 days at the latest and let you know."}
            </p>
            <p>
              <a href={`mailto:${SUPPORT_EMAIL}?subject=Crosscut%20account%20deletion`} className="text-xo-x underline">
                {SUPPORT_EMAIL}
              </a>
            </p>
          </LegalSection>

          <LegalSection id="data" heading={tr ? "Neler silinir, neler kalır" : "What is deleted and what is kept"}>
            <ul className="list-disc pl-5 space-y-1">
              <li>{tr ? "Silinir: takma ad, eski kullanıcı adı değişiklik kayıtları, bağlı e-posta ve giriş bağlantıları, avatar/profil tercihleri, maç ve galibiyet sayaçları, seviye, XP, Makara, puan ve görev kayıtları, oturum." : "Deleted: nickname, prior handle history, linked email and sign-in links, avatar/profile choices, match and win counters, level, XP, Makara, rating and quest records, session."}</li>
              <li>{tr ? "Kalır: sana bağlanamayan rastgele kimlik numarası ve oluşturulma zamanı, kimlik/e-posta içermeyen adil oyun teknik maç kayıtları; başka bir oyuncunun yaptığı şikâyet ve engelleme kayıtları en fazla 30 gün." : "Kept: a random ID that cannot be linked back to you with its creation time, and technical fair-play match records containing no identity or email; reports and block records made by players for up to 30 days."}</li>
              <li>{tr ? "Bu cihazdaki yerel veriler: uygulama içinden hesabı kapatmak bunları da siler. E-posta isteğiyle silmede cihazdaki veri kalır; Sinefil Kartı > Hesap ve Veri Yönetimi > Bu cihazdaki verileri temizle ile ya da uygulamayı kaldırarak silinir." : "Data on this device: Closing your account inside the app removes it too. After an email request it stays on your device; remove it with Cinephile Card > Account and Data > Clear data on this device or by uninstalling the app."}</li>
            </ul>
            <p>
              <Link href="/privacy" className="text-xo-x underline">
                {tr ? "Gizlilik Politikası" : "Privacy Policy"}
              </Link>
            </p>
          </LegalSection>
        </>
      )}
    </LegalShell>
  );
}

/** Çevrimdışı iOS paketinde (ios-offline) çevrimiçi hesap/topluluk metni yoktur: sayfa boş kalır, metin derlemeden çıkar. */
const NotInThisBuild = () => null;
export default process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? DeleteAccountPage : NotInThisBuild;
