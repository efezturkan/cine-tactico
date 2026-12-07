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
                ? "Çevrimiçi oynamak için hesap şart değildir; anonim bir misafir kimliği otomatik oluşturulur (çevrimdışı modlarda hiçbir veri gönderilmez). Çevrimiçi oyun ve isteğe bağlı e-posta sahiplenme en az 13 yaş (veya bulunduğunuz ülkedeki yasal dijital rıza yaşı) için uygundur. Hesabını ya da misafir kimliğini istediğin zaman silebilirsin."
                : "An account is not required to play online; an anonymous guest identity is created automatically (offline modes send no data). Online play and optional email claiming require users to be at least 13 years old (or the local age of digital consent). You can delete your account or guest identity at any time."}{" "}
              <Link href="/delete-account" className="text-[#D9A441] underline">
                {tr ? "Hesabı silme adımları" : "How to delete your account"}
              </Link>
            </p>
          </LegalSection>

          <LegalSection id="rules" heading={tr ? "3. Topluluk kuralları" : "3. Community rules"}>
            <p>
              {tr
                ? "Kabul edilemez içerik, nefret söylemi ve kötüye kullanıma karşı sıfır tolerans uygulanır. Çevrimiçi maçlarda ve odalarda sohbet yoktur. Başkalarının görebildiği tek içerik takma adın ve oda adındır. Şunlara izin verilmez:"
                : "We enforce zero tolerance for objectionable content and abusive behavior. There is no chat in online matches or rooms. The only content others can see is your nickname and room name. The following is not allowed:"}
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{tr ? "Küfür, hakaret, taciz, nefret söylemi ya da cinsel içerik taşıyan takma ad veya oda adı" : "Nicknames or room names that are profane, insulting, harassing, hateful or sexual"}</li>
              <li>{tr ? "Başka bir kişi veya kurumu taklit etmek" : "Impersonating another person or organization"}</li>
              <li>{tr ? "Hile, otomasyon, oyunu bozmaya yönelik davranış" : "Cheating, automation or deliberately disrupting matches"}</li>
              <li>{tr ? "Kişisel bilgi (telefon, adres, sosyal medya hesabı) paylaşmak" : "Sharing personal information (phone, address, social media accounts)"}</li>
              <li>{tr ? "Puan, XP veya Makara kasmak için sahte maç, anlaşmalı maç ya da birden fazla hesap kullanmak. Bu hesapların puanı ve ödülleri sıfırlanabilir" : "Farming rating, XP or Makara with fake or arranged matches or multiple accounts. Rating and rewards of such accounts may be reset"}</li>
            </ul>
            <p>
              {tr
                ? "Makara, oyunda oynayarak kazanılan puandır. Satın alınamaz, satılamaz, nakde çevrilemez ve devredilemez; yalnızca kozmetik ürünler içindir ve rekabet avantajı vermez."
                : "Makara is earned by playing. It cannot be bought, sold, cashed out or transferred; it is for cosmetic items only and gives no competitive advantage."}
            </p>
          </LegalSection>

          <LegalSection id="report" heading={tr ? "4. Şikâyet, engelleme ve yaptırım" : "4. Reporting, blocking and enforcement"}>
            <p>
              {tr
                ? "Maç sonunda rakibi \"Rakibi şikâyet et ve engelle\" ile bildirebilirsin; engellediğin oyuncuyla 30 gün boyunca yeniden eşleşmezsin ve onun odaları sana görünmez. Şikâyetleri 24 saat içinde inceler, gerekirse aksiyon alırız; ayrıca destek sayfasındaki e-postadan da yazabilirsin. Kuralları ihlal eden takma adlar kaldırılabilir; tekrarlanan ihlalde çevrimiçi oyuna erişim kısıtlanabilir. Şikâyet ve engelleme kayıtları en fazla 30 gün tutulur."
                : "After a match you can use \"Report and block opponent\"; for 30 days you will not be matched with a blocked player again and their rooms are hidden from you. We review reports within 24 hours and act where needed; you can also write to the support email on the Support page. Nicknames that break these rules may be removed, and repeat violations may restrict access to online play. Report and block records are kept for at most 30 days."}
            </p>
          </LegalSection>

          <LegalSection heading={tr ? "5. Platform sorumluluğu ve hukuk" : "5. Platform disclaimer and governing law"}>
            <p>
              {tr
                ? "Bu koşullar yalnızca geliştirici ile arandaki sözleşmedir; Apple Inc. bu sözleşmenin tarafı değildir ve uygulamanın bakımı, içeriği ya da desteğinden sorumlu değildir. Türkiye Cumhuriyeti hukuku uygulanır; ikamet ettiğin ülkedeki emredici tüketici hakların saklıdır."
                : "These terms are solely between you and the developer; Apple Inc. is not a party to them and is not responsible for the app, its content, or support. Governed by the laws of the Republic of Türkiye without limiting mandatory consumer rights in your country of residence."}
            </p>
          </LegalSection>

          <LegalSection heading={tr ? "6. Değişiklikler" : "6. Changes"}>
            <p>
              {tr
                ? "Bu koşullar güncellenebilir; güncel hâli bu sayfada yayınlanır. Oyunu kullanmaya devam etmen güncel koşulları kabul ettiğin anlamına gelir."
                : "These terms may be updated; the current version is published on this page. Continuing to use the game means you accept the current terms."}
            </p>
          </LegalSection>

          <LegalSection heading={tr ? "7. İletişim" : "7. Contact"}>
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
