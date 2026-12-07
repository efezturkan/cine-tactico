"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, Smartphone, Database, Trash2, Globe, FileText } from "lucide-react";
import { SUPPORT_EMAIL } from "@/config/contact";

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
            {lang === "TR" ? "Son Güncelleme: 7 Aralık 2026" : "Last Updated: December 7, 2026"} · Crosscut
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
                {process.env.NEXT_PUBLIC_HAS_ONLINE === "1"
                  ? <><strong>Crosscut</strong> parola, telefon veya konum istemez; oynamak için hesap gerekmez. Tek oyunculu ve günlük modlar çevrimdışı çalışır. Yalnızca isteğe bağlı <em>hesap sahiplenme</em> veya çevrimiçi odalar sunucu kaydı oluşturur (Bölüm 6).</>
                  : <><strong>Crosscut</strong> hesabınız, adınız, e-postanız veya konumunuz gibi <strong>kişisel verilerinizi sunucuya toplamaz, kaydetmez ve dışarıya iletmez.</strong> Hesap açma veya giriş yapma zorunluluğu yoktur.</>}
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
                {process.env.NEXT_PUBLIC_HAS_ONLINE === "1"
                  ? "Klasik Düello, Ters Kadraj, Sinefil Konsept ve Günün Kadrajı sunucuya veri göndermeden çalışır. Yalnızca isteğe bağlı misafir çevrimiçi eşleşme/özel oda veya hesap sahiplenme kullandığında veriler sunucuyla paylaşılır (bkz. Bölüm 6)."
                  : "Crosscut'ın iOS uygulaması tamamen çevrimdışı çalışır. Klasik Düello, Ters Kadraj, Sinefil Konsept, Günün Kadrajı ve Arşiv dahil hiçbir mod harici bir sunucu bağlantısı gerektirmez."}
              </p>
            </section>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#D9A441]" /> 3. Reklam ve Üçüncü Taraflar
              </h2>
              <p>
                Crosscut&apos;ta üçüncü taraf reklam ağı (AdMob vb.) yer almaz. Davranış izleyen analitik veya takip aracı (Firebase Analytics, Facebook Pixel vb.) kullanılmaz. Verin hiçbir reklamveren ya da veri simsarıyla paylaşılmaz ve satılmaz.
              </p>
              {process.env.NEXT_PUBLIC_APP_TARGET === "web" && (
                <p className="mt-2 text-xs text-[#8A8F9A]">
                  <strong>Web sitesi toplu sayfa ölçümü:</strong> Yalnızca web sürümünde (mobil uygulamalarda bulunmaz), çerez yerleştirmeyen ve kullanıcıları siteler arası izlemeyen Vercel Web Analytics yalnızca toplu sayfa görüntülenmelerini ve ülke/cihaz dağılımını ölçer.
                </p>
              )}
            </section>

            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Database className="w-4 h-4 text-[#4FA3C7]" /> 4. Verin Üzerindeki Kontrolün
              </h2>
              <p>
                {process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? "Çevrimdışı modlardaki tüm verin yalnızca kendi cihazındadır." : "Tüm verin yalnızca kendi cihazındadır."} <strong>Sinefil Kartı &gt; Yerel Sıfırla</strong> seçeneğini kullanarak tüm yerel profilini ve maç kayıtlarını tek dokunuşla kalıcı olarak silebilirsin.{process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? " Çevrimiçi oynarsan sunucudaki isteğe bağlı kimlik kayıtları Bölüm 6'da açıklanır ve Sinefil Kartı > Hesabı Sil ile silinebilir." : ""}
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
            {process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && (
              <section data-testid="privacy-online">
                <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#4FA3C7]" /> 6. Çevrimiçi oyun ve misafir kimliği (web ve iOS 1.1 ve sonrası)
                </h2>
                <p>
                  <strong>Çevrimiçi maç ve odalar.</strong> Hızlı eşleşme ya da özel/açık oda kullanırsan yazdığın takma ad, cihazında/tarayıcında rastgele üretilen anonim bir kimliğin özeti, oda ayarların ve maç hamlelerin maç boyunca sunucuda (Vercel ve Upstash Redis) tutulur. Oda en çok 15 dakika, maç kaydı en çok 30 dakika sonra kendiliğinden silinir.
                </p>
                <p className="mt-2">
                  <strong>Misafir kimliği ve hesap sahiplenme.</strong> İstersen hesapsız bir misafir kimliği oluşturabilir veya isteğe bağlı olarak 6 haneli tek kullanımlık e-posta koduyla (OTP) hesabını sahiplenebilirsin. Bu durumda web&apos;de tarayıcına <code className="font-mono">cc_sid</code> adlı imzalı bir oturum çerezi konur (HttpOnly, Secure, SameSite=Lax, en çok 365 gün; reklam veya takip amacı yoktur); iOS uygulamasında çerez yerine imzalı oturum anahtarı yalnızca bu cihazın Keychain&apos;inde tutulur. Giriş yöntemleri misafir kimliği, e-posta kodu, Apple ile giriş ve Google ile girişdir. Apple veya Google ile girersen sağlayıcının verdiği benzersiz hesap tanımlayıcısı (sağlanırsa e-posta adresi) hesabına bağlanır; Apple ile girişte iptal işlemi için gereken yenileme anahtarı sunucuda şifrelenmiş saklanır ve Hesabı Sil dediğinde Apple&apos;a iptal isteği gönderilir. Google ile giriş sırasında yalnızca bu akış için 10 dakika yaşayan, HttpOnly bir doğrulama çerezi (<code className="font-mono">cc_gstate</code>) konur. Neon PostgreSQL veritabanında rastgele oyuncu kimliği, paylaşılabilir kod (#CC-XXXXXX), @kullanıcı adı, avatar, isteğe bağlı favori yönetmen, profil görünürlüğü, maç/galibiyet/seri sayıları ve yalnızca e-posta OTP bağlandıysa e-posta kimliği saklanır (parola, telefon veya konum alınmaz).
                </p>
                <p className="mt-2">
                  <strong>IP adresi.</strong> Kötüye kullanımı sınırlamak için IP adresin yalnızca gizli anahtarla karıştırılmış (tuzlanmış) bir özet olarak, kısa ömürlü hız sınırı sayaçlarında ve misafir kimliği oluşturma doğrulamasında kullanılır; düz IP adresi veritabanına ya da Redis&apos;e yazılmaz. Çevrimiçi eşleşme hizmeti hız sınırı için IP&apos;ni yalnızca sunucu işleminin geçici belleğinde sayar.
                </p>
                <p className="mt-2">
                  <strong>Şikâyet ve engelleme.</strong> Maç sonunda rakibi şikâyet edersen maç kimliği, rakibin takma adı, seçtiğin neden ve zaman damgası en fazla 30 gün saklanır; engellediğin oyuncuyla yeniden eşleşmezsin. Bu kayıtlar yalnızca kötüye kullanımı incelemek için kullanılır.{" "}
                  <Link href="/terms" className="text-[#D9A441] underline underline-offset-2 hover:no-underline">Kullanım Koşulları</Link>
                </p>
                <p className="mt-2">
                  <strong>Kontrol sende.</strong> <em>Oturumu Kapat</em> oturum anahtarını geçersiz kılar; <em>Hesabı Sil</em> takma adını, bağlı e-postanı, giriş bağlantılarını, eski kullanıcı adı değişiklik kayıtlarını, avatar ve profil tercihlerini, maç/galibiyet sayaçlarını ve oturumunu kalıcı olarak siler. Geriye yalnızca sana bağlanamayan rastgele bir kimlik numarası, oluşturulma zamanı ve adil oyun/kötüye kullanım denetimi için tutulan teknik maç kayıtları kalır; bu kayıtlar kimliğini ya da e-postanı içermez. Çevrimiçi oynamazsan ve kimlik oluşturmazsan bu bilgilerin hiçbiri gönderilmez. iOS uygulamasının 1.0.x sürümleri çevrimdışıdır ve bunların hiçbirini içermez; 1.1 ile gelen çevrimiçi oyun aynı kayıtları kullanır ve <em>Sinefil Kartı &gt; Hesabı Sil</em> uygulamanın içinden de çalışır.
                </p>
                <p className="mt-2">
                  <strong>Saklama süreleri.</strong> Açık/özel odalar en çok 15 dakika, aktif maç verisi en çok 30 dakika, tek kullanımlık e-posta doğrulama kodları en çok 10 dakika, hız sınırı sayaçları en çok 60 dakika, şikâyet ve engelleme kayıtları en fazla 30 gün, adil oyun denetimi için tutulan teknik maç ödül kayıtları 90 gün, süresi dolan giriş doğrulama kayıtları ve etkin olmayan misafir kimlikleri zamanlanmış temizlikle, oturum anahtarı/çerezi en çok 365 gün saklanır. Profil ve istatistik kayıtları hesabını silene kadar tutulur.
                </p>
                <p className="mt-2">
                  <strong>Alt işleyenler ve yurt dışı aktarım (KVKK Madde 9 / GDPR).</strong> Çevrimiçi hizmet altyapısı için Vercel Inc. (barındırma/API), Neon Inc. (PostgreSQL), Upstash Inc. (Redis) ve yalnızca e-posta doğrulaması açıldığında ileti gönderen e-posta sağlayıcısı (Resend/Brevo) kullanılır. Veriler AB/ABD sunucularında standart sözleşme güvenceleriyle işlenebilir; çevrimiçi oynayarak veya hesap oluşturarak bu aktarımı kabul etmiş olursun.
                </p>
                <p className="mt-2">
                  <strong>Hukuki dayanak ve hakların (KVKK m.11 / GDPR / CCPA).</strong> Oyun ve isteğe bağlı hesap için dayanak sözleşmenin ifası, güvenlik ve kötüye kullanım önleme için meşru menfaattir. Verilerine erişme, düzeltme, silme, itiraz etme ve yetkili veri koruma kurumuna başvurma hakkın vardır. Kişisel verin satılmaz ya da hedefli reklam için paylaşılmaz (CCPA/CPRA).
                </p>
                <p className="mt-2">
                  <strong>Çocukların gizliliği (13+).</strong> Çevrimiçi modlar ve hesap özellikleri 13 yaşın (veya ülkenizdeki dijital rıza yaşının) altındaki çocuklara yönelik değildir. Böyle bir kayıt bildirilirse destek e-postasından derhal silinir.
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
                {process.env.NEXT_PUBLIC_HAS_ONLINE === "1"
                  ? <><strong>Crosscut</strong> needs no password, phone number, or location, and requires no account to play. Solo and Daily Reel modes run offline. Only optional <em>account claiming</em> or online rooms store records on the server (Section 6).</>
                  : <><strong>Crosscut</strong> does <strong>not</strong> collect, store on servers, or transmit personal data such as your name, email, or location. There is no account sign-up or login required.</>}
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
                {process.env.NEXT_PUBLIC_HAS_ONLINE === "1"
                  ? "Classic Duel, Reverse Frame, Cinephile Concept, and Daily Reel run without sending gameplay data to a server. Only optional guest online matchmaking, rooms, or account claiming send data to the server (see Section 6)."
                  : "The Crosscut iOS app operates completely offline. Every game mode (Classic Duel, Reverse Frame, Cinephile Concept, Daily Reel, Archive) works without an active internet connection."}
              </p>
            </section>
            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#D9A441]" /> 3. Advertising and Third Parties
              </h2>
              <p>
                Crosscut contains NO third-party advertising networks and NO behavioral tracking or analytics SDKs (such as Firebase Analytics or Facebook Pixel). Your gameplay data is never sold or shared with data brokers.
              </p>
              {process.env.NEXT_PUBLIC_APP_TARGET === "web" && (
                <p className="mt-2 text-xs text-[#8A8F9A]">
                  <strong>Website aggregate page counts:</strong> On the web version only (not bundled in the mobile apps), cookieless Vercel Web Analytics records aggregate page views and country/device counts without placing cookies or tracking users across sites.
                </p>
              )}
            </section>

            <section>
              <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-[#EB5258]" /> 4. Your Rights Over Your Data
              </h2>
              <p>
                Because all data resides locally on your device, you have total control. You can permanently wipe all local profiles and match history via <strong>Cinephile Card &gt; Reset Local</strong> at any time.{process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? " If you play online, the optional server-side identity records and their deletion are described in Section 6." : ""}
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
            {process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && (
              <section data-testid="privacy-online">
                <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#4FA3C7]" /> 6. Online play and guest identity (web and iOS 1.1 or later)
                </h2>
                <p>
                  <strong>Online matches and rooms.</strong> If you use quick match or a private or public room, your nickname, a hash of an anonymous random ID generated on your device or in your browser, the room settings and the match moves are kept on a server (Vercel and Upstash Redis) while the match runs. Rooms delete themselves after 15 minutes at most and match records after 30 minutes.
                </p>
                <p className="mt-2">
                  <strong>Guest identity &amp; optional email claim.</strong> You may optionally create an account-free guest identity, or claim it with a 6-digit email one-time code (OTP). If you do, on the web a signed cookie named <code className="font-mono">cc_sid</code> is set in your browser solely to recognize your session (HttpOnly, Secure, SameSite=Lax, up to 365 days; no advertising or tracking purpose); in the iOS app a signed session key is kept only in this device&apos;s Keychain instead of a cookie. Sign-in methods are the guest identity, the email code, Sign in with Apple and Sign in with Google. If you use Apple or Google, the provider&apos;s unique account identifier (and your email address, if shared) is linked to your account; for Sign in with Apple, the refresh token needed to revoke access is stored encrypted on the server, and a revocation request is sent to Apple when you delete your account. During Google sign-in only, a 10-minute HttpOnly verification cookie (<code className="font-mono">cc_gstate</code>) is set for that flow. The server database (Neon PostgreSQL) stores a random player ID, shareable player code (#CC-XXXXXX), @handle, avatar, optional favorite director, profile visibility, match/win/streak counts, and your email address only if you claim via Email OTP (no password, phone number, or location is collected).
                </p>
                <p className="mt-2">
                  <strong>IP address.</strong> To limit abuse, your IP address is used only as a salted hash (mixed with a secret key) for short-lived rate-limit counters and for verifying guest-identity creation; the raw IP address is never written to the database or Redis. The online match service counts it only in the server process&apos;s temporary memory for rate limiting.
                </p>
                <p className="mt-2">
                  <strong>Reporting and blocking.</strong> If you report an opponent after a match, the match ID, the opponent&apos;s nickname, the reason you chose and a timestamp are kept for at most 30 days; you will not be matched with a player you blocked. These records are used only to review abuse.{" "}
                  <Link href="/terms" className="text-[#D9A441] underline underline-offset-2 hover:no-underline">Terms of Use</Link>
                </p>
                <p className="mt-2">
                  <strong>You are in control.</strong> <em>End session</em> invalidates your session token; <em>Delete account</em> permanently deletes your nickname, linked email, sign-in links, prior handle history, avatar and profile choices, match and win counters and your session. Only a random ID that cannot be linked back to you, its creation time and technical match records kept for fair-play and abuse checks remain; they contain neither your identity nor your email. If you do not play online and do not create an identity, none of this is sent. Versions 1.0.x of the iOS app are offline and contain none of it; online play from 1.1 uses the same records, and <em>Cinephile Card &gt; Delete account</em> also works inside the app.
                </p>
                <p className="mt-2">
                  <strong>Retention periods.</strong> Open and private rooms expire after at most 15 minutes, match records after 30 minutes, email OTP verification codes after 10 minutes, rate-limit counters after 60 minutes, opponent reports and blocks after at most 30 days, technical match-reward records used for fair-play checks after 90 days, expired sign-in nonces and inactive guest identities by a scheduled cleanup, and session tokens/cookies after at most 365 days. Account profiles are kept until you delete them.
                </p>
                <p className="mt-2">
                  <strong>Subprocessors &amp; cross-border transfers (GDPR / Turkish KVKK Art. 9).</strong> Online infrastructure uses Vercel Inc. (hosting/API), Neon Inc. (PostgreSQL), Upstash Inc. (Redis), and transactional email delivery (Resend/Brevo) when email sign-in is active. Data may be processed in EU/US data centers under standard contractual safeguards.
                </p>
                <p className="mt-2">
                  <strong>Legal basis &amp; your rights (GDPR / KVKK / CCPA).</strong> Gameplay and optional accounts are processed for contract performance; rate limiting and abuse prevention rely on legitimate interest. You have the right to access, correct, delete, object to processing, and lodge a complaint with a supervisory authority. We do not sell or share personal information for cross-context behavioral advertising (CCPA/CPRA).
                </p>
                <p className="mt-2">
                  <strong>Children&apos;s privacy (13+).</strong> Online play and optional accounts are not directed to children under 13 (or the minimum digital consent age in your country, up to 16 in the EEA). Contact support to request immediate removal.
                </p>
              </section>
            )}
          </>
        )}

        <section className="pt-4 border-t border-white/10 text-xs text-[#8A8F9A]">
          <p>
            <strong>{lang === "TR" ? "Geliştirici / Veri Sorumlusu:" : "Developer / Data Controller:"}</strong> Efe Öztürkan<br />
            <strong>{lang === "TR" ? "İletişim:" : "Contact:"}</strong>{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#D9A441] underline underline-offset-2 hover:no-underline">
              {SUPPORT_EMAIL}
            </a>
            <br />
            <Link href="/terms" className="text-[#D9A441] underline underline-offset-2 hover:no-underline">{lang === "TR" ? "Kullanım Koşulları" : "Terms of Use"}</Link>
            {" · "}
            <Link href="/delete-account" className="text-[#D9A441] underline underline-offset-2 hover:no-underline">{lang === "TR" ? "Hesabı sil" : "Delete account"}</Link>
          </p>
        </section>
      </div>
      </main>
    </div>
  );
}
