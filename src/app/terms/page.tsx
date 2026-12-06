"use client";

import React from "react";
import Link from "next/link";
import { LegalShell, LegalSection } from "@/components/LegalShell";
import { SUPPORT_EMAIL, DEVELOPER_NAME } from "@/config/contact";

/** Kullanım koşulları ve topluluk kuralları (App Store 1.2 / Google Play UGC: kabul edilmez içerik, şikâyet, engelleme). */
function TermsPage() {
  return (
    <LegalShell
      title={{ tr: "Kullanım Koşulları", en: "Terms of Use" }}
      subtitle={{ tr: "Crosscut · Sinema Düellosu", en: "Crosscut · Cinema Duel" }}
    >
      {(tr) => (
        <>
          <LegalSection heading={tr ? "1. Hizmet" : "1. The service"}>
            <p>
              {tr
                ? "Crosscut ücretsiz bir sinema bilgi oyunudur. Oyun olduğu gibi sunulur; kesintisiz ya da hatasız çalışacağı garanti edilmez. Oyundaki film ve kişi adları ilgili hak sahiplerine aittir; Crosscut bunların hiçbiriyle bağlantılı ya da onaylı değildir."
                : "Crosscut is a free movie trivia game, provided as is without any guarantee of uninterrupted or error-free operation. Film and person names belong to their rights holders; Crosscut is not affiliated with or endorsed by any of them."}
            </p>
          </LegalSection>

          <LegalSection heading={tr ? "2. Hesap ve misafir kimliği" : "2. Accounts and guest identity"}>
            <p>
              {tr
                ? "Çevrimiçi oynamak için hesap şart değildir; anonim bir misafir kimliği otomatik oluşturulur. İstersen e-posta ile hesabını sahiplenebilirsin. Hesabını ya da misafir kimliğini istediğin zaman silebilirsin."
                : "An account is not required to play online; an anonymous guest identity is created automatically. You may optionally claim it with an email. You can delete your account or guest identity at any time."}{" "}
              <Link href="/delete-account" className="text-[#D9A441] underline">
                {tr ? "Hesabı silme adımları" : "How to delete your account"}
              </Link>
            </p>
          </LegalSection>

          <LegalSection id="rules" heading={tr ? "3. Topluluk kuralları" : "3. Community rules"}>
            <p>
              {tr
                ? "Çevrimiçi maçlarda ve odalarda sohbet yoktur. Başkalarının görebildiği tek içerik takma adın ve oda adındır. Şunlara izin verilmez:"
                : "There is no chat in online matches or rooms. The only content others can see is your nickname and room name. The following is not allowed:"}
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{tr ? "Küfür, hakaret, taciz, nefret söylemi ya da cinsel içerik taşıyan takma ad veya oda adı" : "Nicknames or room names that are profane, insulting, harassing, hateful or sexual"}</li>
              <li>{tr ? "Başka bir kişi veya kurumu taklit etmek" : "Impersonating another person or organization"}</li>
              <li>{tr ? "Hile, otomasyon, oyunu bozmaya yönelik davranış" : "Cheating, automation or deliberately disrupting matches"}</li>
              <li>{tr ? "Kişisel bilgi (telefon, adres, sosyal medya hesabı) paylaşmak" : "Sharing personal information (phone, address, social media accounts)"}</li>
            </ul>
          </LegalSection>

          <LegalSection id="report" heading={tr ? "4. Şikâyet, engelleme ve yaptırım" : "4. Reporting, blocking and enforcement"}>
            <p>
              {tr
                ? "Maç sonunda rakibi \"Rakibi şikâyet et ve engelle\" ile bildirebilirsin; engellediğin oyuncuyla bir daha eşleşmezsin ve onun odaları sana görünmez. Şikâyetleri 24 saat içinde inceler, gerekirse aksiyon alırız; ayrıca destek sayfasındaki e-postadan da yazabilirsin. Kuralları ihlal eden takma adlar kaldırılabilir; tekrarlanan ihlalde çevrimiçi oyuna erişim kısıtlanabilir. Şikâyet kayıtları en fazla 30 gün tutulur."
                : "After a match you can use \"Report and block opponent\"; you will not be matched with a blocked player again and their rooms are hidden from you. We review reports within 24 hours and act where needed; you can also write to the support email on the Support page. Nicknames that break these rules may be removed, and repeat violations may restrict access to online play. Report records are kept for at most 30 days."}
            </p>
          </LegalSection>

          <LegalSection heading={tr ? "5. Değişiklikler" : "5. Changes"}>
            <p>
              {tr
                ? "Bu koşullar güncellenebilir; güncel hâli bu sayfada yayınlanır. Oyunu kullanmaya devam etmen güncel koşulları kabul ettiğin anlamına gelir."
                : "These terms may be updated; the current version is published on this page. Continuing to use the game means you accept the current terms."}
            </p>
          </LegalSection>

          <LegalSection heading={tr ? "6. İletişim" : "6. Contact"}>
            <p>
              {DEVELOPER_NAME} ·{" "}
              <a href={`mailto:${SUPPORT_EMAIL}?subject=Crosscut`} className="text-[#D9A441] underline">
                {SUPPORT_EMAIL}
              </a>
            </p>
            <p>
              <Link href="/privacy" className="text-[#D9A441] underline">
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
export default process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? TermsPage : NotInThisBuild;
