"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Lock, Smartphone, Database, Trash2, Globe, FileText } from "lucide-react";

export default function PrivacyPage() {
  const [lang, setLang] = useState<"TR" | "EN">("TR");

  useEffect(() => {
    try {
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
      <div className="flex items-center justify-between mb-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#D9A441] hover:opacity-85 transition-opacity"
        >
          <ArrowLeft className="w-4 h-4" /> {lang === "TR" ? "Oyuna Dön" : "Back to Game"}
        </Link>

        <div className="inline-flex items-center rounded-lg bg-[#14171D] border border-white/10 p-0.5">
          <button
            type="button"
            onClick={() => setLang("TR")}
            className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md transition-colors ${
              lang === "TR" ? "bg-[#D9A441] text-[#0B0D12]" : "text-[#8A8F9A] hover:text-[#E8E6E1]"
            }`}
          >
            TR
          </button>
          <button
            type="button"
            onClick={() => setLang("EN")}
            className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md transition-colors ${
              lang === "EN" ? "bg-[#D9A441] text-[#0B0D12]" : "text-[#8A8F9A] hover:text-[#E8E6E1]"
            }`}
          >
            EN
          </button>
        </div>
      </div>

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
            {lang === "TR" ? "Son Güncelleme: 29 Kasım 2026" : "Last Updated: November 29, 2026"} · Crosscut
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
                <strong>Crosscut</strong> hesap, kayıt ya da giriş istemez. Ad, e-posta, telefon, konum veya cihaz kimliği toplamaz; hiçbir veriyi sunucuya göndermez.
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
                Bu sürümdeki tüm oyun modları (Klasik Düello, Ters Kadraj, Sinefil Konsept, Günün Kadrajı) internet bağlantısı olmadan çalışır. Uygulama oyun sırasında hiçbir sunucuya veri göndermez. Gelecekte çevrimiçi özellik eklenirse bu politika önceden güncellenir.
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
                Tüm verin yalnızca kendi cihazındadır. <strong>Sinefil Kartı &gt; Yerel Sıfırla</strong> seçeneğiyle profilini, günlük serini, Günün Kadrajı kayıtlarını, bot geçmişini ve tercihlerini kalıcı olarak silebilir; uygulamayı kaldırarak cihazdaki tüm kayıtları tamamen temizleyebilirsin. Sunucuda bir hesabın olmadığı için silinecek çevrimiçi kayıt bulunmaz.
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
                  <Globe className="w-4 h-4 text-[#4FA3C7]" /> 6. Çevrimiçi oyun (yalnızca web sürümü)
                </h2>
                <p>
                  Web&apos;de hızlı eşleşme ya da özel/açık oda kullanırsan, yazdığın takma ad, tarayıcında rastgele üretilen anonim bir kimliğin özeti, oda ayarların ve maç hamlelerin maç boyunca sunucuda (Vercel ve Upstash Redis) tutulur. Hesap, e-posta, konum veya reklam kimliği yoktur. Oda en çok 15 dakika, maç kaydı en çok 30 dakika sonra kendiliğinden silinir. Kötüye kullanımı sınırlamak için IP adresin yalnızca 10 saniyelik bir istek sayacı anahtarı olarak tutulur. Çevrimiçi oynamazsan bu bilgilerin hiçbiri gönderilmez. iOS uygulaması çevrimdışıdır ve bunların hiçbirini içermez.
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
                <strong>Crosscut</strong> needs no account, sign-up, or login. It does not collect your name, email, phone number, location, or device identifiers, and it does not send your data to any server.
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
                Every mode in this version (Classic Duel, Reverse Frame, Cinephile Concept, Daily Reel) works fully offline. The app sends no data to any server during play. If online features are added in a future version, this policy will be updated first.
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
                All your data lives solely on your device. Use <strong>Cinephile Card &gt; Reset Local</strong> to permanently erase your local profile, streak, Daily Reel records, bot history, and preferences, or uninstall the app to remove everything. Because there is no server-side account, there is no online record to delete.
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
                  <Globe className="w-4 h-4 text-[#4FA3C7]" /> 6. Online play (web version only)
                </h2>
                <p>
                  If you use quick match or a private or public room on the web, your nickname, a hash of an anonymous random ID generated in your browser, the room settings and the match moves are kept on a server (Vercel and Upstash Redis) while the match runs. There is no account, email, location or advertising ID. Rooms delete themselves after 15 minutes at most and match records after 30 minutes. To limit abuse your IP address is kept only as a 10-second request-counter key. If you do not play online, none of this is sent. The iOS app is offline and contains none of it.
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
    </div>
  );
}
