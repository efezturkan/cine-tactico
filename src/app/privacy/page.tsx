"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, Smartphone, Database, Trash2, Globe, FileText } from "lucide-react";

export default function PrivacyPage() {
  const [lang, setLang] = useState<"TR" | "EN">("TR");

  useEffect(() => {
    try {
      const qLang = process.env.NEXT_PUBLIC_APP_TARGET === "web" ? new URLSearchParams(window.location.search).get("lang") : null;
      if (qLang === "en") { setLang("EN"); return; }
      if (qLang === "tr") { setLang("TR"); return; }
      const saved = window.localStorage?.getItem("crosscut_locale");
      if (saved === "en") {
        setLang("EN");
        return;
      }
      if (saved === "tr") {
        setLang("TR");
        return;
      }
      if (navigator.language?.toLowerCase().startsWith("en")) {
        setLang("EN");
      }
    } catch {
      // Varsayılan TR korunur
    }
  }, []);

  return (
    <div className="min-h-app bg-[#0B0D12] text-[#E8E6E1] py-12 px-4 sm:px-6 max-w-3xl mx-auto">
      {/* Üst Bar: Geri Dönüş ve Dil Değiştirici */}
      <nav aria-label={lang === "TR" ? "Üst gezinme" : "Top navigation"} className="flex items-center justify-between mb-8">
        <Link
          href="/"
          className="min-h-[44px] inline-flex items-center gap-2 text-xs font-bold text-[#D9A441] hover:opacity-85 transition-opacity"
        >
          <ArrowLeft className="w-4 h-4" /> {lang === "TR" ? "Oyuna Dön" : "Back to Game"}
        </Link>

        <div className="inline-flex items-center rounded-lg bg-[#14171D] border border-white/10 p-0.5">
          <button
            type="button"
            onClick={() => setLang("TR")}
            className={`min-h-[44px] sm:min-h-[32px] px-3 py-1 text-xs font-mono font-bold rounded-md transition-colors ${
              lang === "TR" ? "bg-[#D9A441] text-[#0B0D12]" : "text-[#8A8F9A] hover:text-[#E8E6E1]"
            }`}
          >
            TR
          </button>
          <button
            type="button"
            onClick={() => setLang("EN")}
            className={`min-h-[44px] sm:min-h-[32px] px-3 py-1 text-xs font-mono font-bold rounded-md transition-colors ${
              lang === "EN" ? "bg-[#D9A441] text-[#0B0D12]" : "text-[#8A8F9A] hover:text-[#E8E6E1]"
            }`}
          >
            EN
          </button>
        </div>
      </nav>

      <main>

      {/* Başlık */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-[#D9A441]/10 border border-[#D9A441]/30 flex items-center justify-center text-[#D9A441]">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#E8E6E1]">
            {lang === "TR" ? "Gizlilik Politikası" : "Privacy Policy"}
          </h1>
          <p className="text-xs text-[#8A8F9A] font-mono">
            {lang === "TR" ? "Son Güncelleme: 4 Aralık 2026" : "Last Updated: December 4, 2026"} · Crosscut
          </p>
        </div>
      </div>

      {/* İçerik */}
      <div className="space-y-6 text-sm leading-relaxed text-[#E8E6E1]/90 bg-[#14171D] border border-white/10 rounded-2xl p-6 sm:p-8">
        {lang === "TR" ? (
          <>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#D9A441]" /> 1. Toplanan Veriler
              </h2>
              <p>
                {process.env.NEXT_PUBLIC_APP_TARGET === "web"
                  ? <><strong>Crosscut</strong> parola, telefon veya konum istemez; oynamak için hesap gerekmez. Tek oyunculu ve günlük modlar çevrimdışı çalışır. Yalnızca isteğe bağlı <em>hesap sahiplenme</em> (e-posta tek kullanımlık kod) veya çevrimiçi odalar sunucu kaydı oluşturur (Bölüm 6).</>
                  : <><strong>Crosscut</strong> oynamak için hesap, parola ya da giriş istemez; tüm tek oyunculu modlar internetsiz çalışır. Yalnızca isteğe bağlı olarak <strong>Sinefil Kartı</strong> üzerinden hesabını sahiplenirsen (Sign in with Apple veya 6 haneli e-posta kodu), istatistiklerini ve seçtiğin @handle adını saklamak için kimlik özeti ile seçili profil alanları sunucuda tutulur.</>}
              </p>
              <p className="mt-2 text-xs text-[#8A8F9A]">
                Yalnızca kendi cihazının yerel belleğinde (web&apos;de <code className="font-mono">localStorage</code>, iOS&apos;ta ayrıca <code className="font-mono">UserDefaults</code> — Apple beyan kodu <code className="font-mono">CA92.1</code>) şunlar tutulur: takma adın, seçtiğin avatar, bot maç geçmişin ve istatistiklerin, Günün Kadrajı sonuçların ve serin, ses/titreşim ve salon ambiyans tercihlerin.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#4FA3C7]" /> 2. Ağ Erişimi
              </h2>
              <p>
                {process.env.NEXT_PUBLIC_APP_TARGET === "web"
                  ? "Klasik Düello, Ters Kadraj, Sinefil Konsept ve Günün Kadrajı tarayıcıda sunucuya veri göndermeden çalışır. Yalnızca isteğe bağlı misafir çevrimiçi eşleşme/özel oda kullandığında geçici maç verileri sunucuyla paylaşılır (bkz. Bölüm 6)."
                  : "Bu sürümdeki tüm oyun modları (Klasik Düello, Ters Kadraj, Sinefil Konsept, Günün Kadrajı ve Arşiv) internet bağlantısı olmadan çalışır. Yalnızca isteğe bağlı olarak Sinefil Kartı'nda hesabını bağladığında kimlik ve istatistik eşitlemesi sunucuya gider."}
              </p>
            </section>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#D9A441]" /> 3. Reklam ve Üçüncü Taraflar
              </h2>
              <p>
                Crosscut&apos;ta üçüncü taraf reklam ağı (AdMob vb.) yer almaz. Davranış izleyen analitik veya takip aracı (Firebase Analytics, Facebook Pixel vb.) kullanılmaz. Verin hiçbir reklamveren ya da veri simsarıyla paylaşılmaz ve satılmaz.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Database className="w-4 h-4 text-[#4FA3C7]" /> 4. Verin Üzerindeki Kontrolün
              </h2>
              <p>
                Tüm verin yalnızca kendi cihazındadır. <strong>Sinefil Kartı &gt; Yerel Sıfırla</strong> seçeneğiyle yerel kayıtları temizleyebilir; isteğe bağlı hesap bağladıysan <strong>Sinefil Kartı &gt; Hesabı Sil</strong> seçeneğiyle sunucudaki tüm kimlik ve istatistik kayıtlarını kalıcı olarak silebilirsin.{process.env.NEXT_PUBLIC_APP_TARGET === "web" ? " Web'de ek çevrimiçi detaylar Bölüm 6'da yer alır." : ""}
              </p>
            </section>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#D9A441]" /> 5. Fikri Mülkiyet ve Açık Lisanslar
              </h2>
              <p>
                <strong>Telifli Afiş Yok:</strong> Crosscut hiçbir stüdyo film afişi, gerçek kişi fotoğrafı veya dış görsel CDN bağlantısı barındırmaz. Paket içindeki 12 avatar görseli geliştiriciye ait özgün stilize arketip illüstrasyonlarıdır.
              </p>
              <p className="mt-2 text-xs text-[#8A8F9A]">
                Film ve oyuncu kesişim verileri kamusal olgusal kayıtlardan (Wikidata, CC0 1.0) derlenir. Gömülü yazı tipleri (Inter, Newsreader, Barlow Condensed) SIL Open Font License 1.1 kapsamındadır.
              </p>
            </section>
            {process.env.NEXT_PUBLIC_APP_TARGET === "web" && (
              <section data-testid="privacy-online">
                <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#4FA3C7]" /> 6. Çevrimiçi oyun ve misafir kimliği (yalnızca web sürümü)
                </h2>
                <p>
                  <strong>Çevrimiçi maç ve odalar.</strong> Web&apos;de hızlı eşleşme ya da özel/açık oda kullanırsan yazdığın takma ad, tarayıcında rastgele üretilen anonim bir kimliğin özeti, oda ayarların ve maç hamlelerin maç boyunca sunucuda (Vercel ve Upstash Redis) tutulur. Oda en çok 15 dakika, maç kaydı en çok 30 dakika sonra kendiliğinden silinir.
                </p>
                <p className="mt-2">
                  <strong>Misafir kimliği.</strong> İstersen web&apos;de hesapsız bir misafir kimliği oluşturabilirsin. Bu durumda tarayıcına <code className="font-mono">cc_sid</code> adlı, yalnızca oturumu tanımak için kullanılan imzalı bir çerez konur (HttpOnly, Secure, SameSite=Lax, en çok 365 gün; reklam veya takip amacı yoktur). Sunucudaki veritabanında (Neon PostgreSQL) şunlar saklanır: rastgele oyuncu kimliği, paylaşılabilir oyuncu kodu (CC-XXXXXX), seçtiğin @kullanıcı adı, avatar, isteğe bağlı favori yönetmen, profil görünürlüğü (herkese açık/gizli), toplam maç, galibiyet ve günlük seri sayıların ve oluşturulma zamanı. E-posta, ad, telefon veya konum alınmaz.
                </p>
                <p className="mt-2">
                  <strong>IP adresi.</strong> Kötüye kullanımı sınırlamak için IP adresin yalnızca gizli anahtarla karıştırılmış (tuzlanmış) bir özet olarak, kısa ömürlü hız sınırı sayaçlarında ve misafir kimliği oluşturma doğrulamasında kullanılır; düz IP adresi saklanmaz.
                </p>
                <p className="mt-2">
                  <strong>Kontrol sende.</strong> <em>Oturumu Kapat</em> çerezi geçersiz kılar; <em>Hesabı Sil</em> misafir kimliğini ve ona bağlı tüm sunucu kayıtlarını kalıcı olarak siler. Çevrimiçi oynamazsan ve kimlik oluşturmazsan bu bilgilerin hiçbiri gönderilmez. iOS uygulaması çevrimdışıdır ve bunların hiçbirini içermez.
                </p>
              </section>
            )}
          </>
        ) : (
          <>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#D9A441]" /> 1. Data Collection
              </h2>
              <p>
                {process.env.NEXT_PUBLIC_APP_TARGET === "web"
                  ? <><strong>Crosscut</strong> needs no password, phone number, or location, and requires no account to play. Solo and Daily Reel modes run offline. Only optional <em>account claiming</em> (6-digit email code) or online rooms store records on the server (Section 6).</>
                  : <><strong>Crosscut</strong> requires no sign-up or login to play; all solo modes run completely offline. Only if you optionally claim your account in <strong>Cinephile Card</strong> (via Sign in with Apple or a 6-digit email code) are your salted identifier hash, chosen @handle, and synced match totals saved on our server strictly for cross-device continuity.</>}
              </p>
              <p className="mt-2 text-xs text-[#8A8F9A]">
                Only your own device&apos;s local storage (<code className="font-mono">localStorage</code> on web and <code className="font-mono">UserDefaults</code> on iOS — Apple declared reason <code className="font-mono">CA92.1</code>) holds: your nickname, avatar choice, bot match history and stats, Daily Reel results and streak, and sound, haptic, and ambience preferences.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#4FA3C7]" /> 2. Network Access
              </h2>
              <p>
                {process.env.NEXT_PUBLIC_APP_TARGET === "web"
                  ? "Classic Duel, Reverse Frame, Cinephile Concept, and Daily Reel run in your browser without sending gameplay data to a server. Only optional guest online matchmaking and rooms send temporary match state to the server (see Section 6)."
                  : "Every solo mode (Classic Duel, Reverse Frame, Cinephile Concept, Daily Reel, Archive) runs offline. Network access is used only when you explicitly claim, sync, or delete your optional account in Cinephile Card."}
              </p>
            </section>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#D9A441]" /> 3. Advertising and Third Parties
              </h2>
              <p>
                Crosscut contains NO third-party advertising networks and NO behavioral tracking or analytics SDKs (such as Firebase Analytics or Facebook Pixel). Your gameplay data is never sold or shared with data brokers.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-[#EB5258]" /> 4. Your Rights Over Your Data
              </h2>
              <p>
                All local data lives on your device under <strong>Cinephile Card &gt; Reset Local</strong>. If you claimed an optional account, use <strong>Cinephile Card &gt; Delete account</strong> at any time to permanently erase all cloud identity records.{process.env.NEXT_PUBLIC_APP_TARGET === "web" ? " Web session and room details appear in Section 6." : ""}
              </p>
            </section>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#D9A441]" /> 5. Intellectual Property & Open Licenses
              </h2>
              <p>
                <strong>Zero Copyrighted Posters:</strong> Crosscut hosts 0 copyrighted studio posters, 0 photographs, and 0 external image CDN calls. The 12 bundled avatar images are original stylized cinema-club archetype illustrations owned by the developer.
              </p>
              <p className="mt-2 text-xs text-[#8A8F9A]">
                Factual film and cast metadata is compiled from public records (Wikidata, CC0 1.0). Bundled fonts (Inter, Newsreader, Barlow Condensed) are licensed under the SIL Open Font License 1.1.
              </p>
            </section>
            {process.env.NEXT_PUBLIC_APP_TARGET === "web" && (
              <section data-testid="privacy-online">
                <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#4FA3C7]" /> 6. Online play and guest identity (web version only)
                </h2>
                <p>
                  <strong>Online matches and rooms.</strong> If you use quick match or a private or public room on the web, your nickname, a hash of an anonymous random ID generated in your browser, the room settings and the match moves are kept on a server (Vercel and Upstash Redis) while the match runs. Rooms delete themselves after 15 minutes at most and match records after 30 minutes.
                </p>
                <p className="mt-2">
                  <strong>Guest identity.</strong> You may optionally create an account-free guest identity on the web. If you do, a signed cookie named <code className="font-mono">cc_sid</code> is set in your browser solely to recognize your session (HttpOnly, Secure, SameSite=Lax, up to 365 days; no advertising or tracking purpose). The server database (Neon PostgreSQL) stores: a random player ID, a shareable player code (CC-XXXXXX), your chosen @handle, avatar, an optional favorite director, profile visibility (public/private), your total matches, wins and daily streak counts, and the creation time. No email, name, phone number or location is collected.
                </p>
                <p className="mt-2">
                  <strong>IP address.</strong> To limit abuse, your IP address is used only as a salted hash (mixed with a secret key) for short-lived rate-limit counters and for verifying guest-identity creation; the raw IP address is not stored.
                </p>
                <p className="mt-2">
                  <strong>You are in control.</strong> <em>End session</em> invalidates the cookie; <em>Delete account</em> permanently deletes your guest identity and all server records tied to it. If you do not play online and do not create an identity, none of this is sent. The iOS app is offline and contains none of it.
                </p>
              </section>
            )}
          </>
        )}

        <section className="pt-4 border-t border-white/10 text-xs text-[#8A8F9A]">
          <p>
            <strong>{lang === "TR" ? "Geliştirici / Veri Sorumlusu:" : "Developer / Data Controller:"}</strong> Efe Öztürkan<br />
            <strong>{lang === "TR" ? "İletişim:" : "Contact:"}</strong>{" "}
            <a href="mailto:efezturkan@gmail.com" className="text-[#D9A441] hover:underline">
              efezturkan@gmail.com
            </a>
          </p>
        </section>
      </div>
      </main>
    </div>
  );
}
