"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";

import { SUPPORT_EMAIL } from "@/config/contact";

/** App Store "Destek URL'si" sayfası: iletişim ve sık sorulan sorular. */
export default function SupportPage() {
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

  const tr = lang === "TR";

  const faqs = tr
    ? [
        [
          "Uygulama internet gerektiriyor mu?",
          process.env.NEXT_PUBLIC_HAS_ONLINE === "1"
            ? "Tek oyunculu modlar, Günün Kadrajı ve bot düelloları internet olmadan çalışır. Çevrimiçi eşleşme ve odalar için bağlantı gerekir; hesap gerekmez."
            : "Hayır. Tüm modlar internetsiz çalışır; hesap ya da giriş yoktur.",
        ],
        [
          "İlerlemem nerede saklanıyor?",
          process.env.NEXT_PUBLIC_HAS_ONLINE === "1"
            ? "Tek oyunculu ve günlük ilerlemen cihazında kalır; çevrimiçi oynarsan isteğe bağlı profil/istatistiklerin sunucuda tutulur. Sinefil Kartı > Yerel Sıfırla veya Hesabı Sil ile silebilirsin."
            : "Yalnızca cihazında. Sinefil Kartı > Yerel Sıfırla ile silebilir, uygulamayı kaldırarak tamamen temizleyebilirsin.",
        ],
        ["Bir film ya da oyuncu bilgisi yanlış.", "Aşağıdaki adrese filmin adını ve düzeltmeyi yaz, kataloğu güncelleyelim."],
        ["Dili nasıl değiştiririm?", "Gişe > Ayarlar > Dil bölümünden Türkçe veya English seçebilirsin."],
      ]
    : [
        [
          "Does the app need internet?",
          process.env.NEXT_PUBLIC_HAS_ONLINE === "1"
            ? "Solo modes, Daily Reel, and bot duels work offline. Online matches and rooms require a connection; no account needed."
            : "No. Every mode works offline; there are no accounts or sign-in.",
        ],
        [
          "Where is my progress stored?",
          process.env.NEXT_PUBLIC_HAS_ONLINE === "1"
            ? "Solo and daily progress stays on your device; if you play online, your optional profile and stats are stored on our server. Remove them via Cinephile Card > Reset Local or Delete account."
            : "Only on your device. Use Cinephile Card > Reset Local, or uninstall the app to remove everything.",
        ],
        ["A film or actor detail is wrong.", "Email the title and the correction below and we will update the catalog."],
        ["How do I change the language?", "Box Office > Settings > Language lets you pick Türkçe or English."],
      ];

  return (
    <div className="min-h-app bg-[#0B0D12] text-[#E8E6E1] py-10 px-4 max-w-xl mx-auto">
      <nav aria-label={tr ? "Üst gezinme" : "Top navigation"} className="flex items-center justify-between mb-8">
        <Link href="/" className="min-h-[44px] inline-flex items-center gap-2 text-xs font-bold text-[#D9A441]">
          <ArrowLeft className="w-4 h-4" /> {tr ? "Oyuna Dön" : "Back to Game"}
        </Link>
        <div className="inline-flex rounded-lg bg-[#14171D] border border-white/10 p-0.5">
          {(["TR", "EN"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={`min-h-[44px] sm:min-h-[32px] px-3 py-1 text-xs font-mono font-bold rounded-md ${lang === l ? "bg-[#D9A441] text-[#0B0D12]" : "text-[#8A8F9A]"}`}
            >
              {l}
            </button>
          ))}
        </div>
      </nav>

      <main>
      <h1 className="font-serif text-3xl font-bold mb-2">{tr ? "Destek" : "Support"}</h1>
      <p className="text-sm text-[#8A8F9A] mb-6">Crosscut · {tr ? "Sinema Düellosu" : "Cinema Duel"}</p>

      <a
        href={`mailto:${SUPPORT_EMAIL}?subject=Crosscut`}
        className="flex items-center gap-3 p-4 rounded-2xl bg-[#14171D] border border-white/10 mb-8"
      >
        <Mail className="w-5 h-5 text-[#D9A441]" />
        <div>
          <div className="text-sm font-bold">{tr ? "Bize yaz" : "Email us"}</div>
          <div className="text-xs text-[#8A8F9A]">{SUPPORT_EMAIL}</div>
        </div>
      </a>

      <div className="space-y-4">
        {faqs.map(([q, a]) => (
          <div key={q} className="p-4 rounded-2xl bg-[#14171D] border border-white/5">
            <div className="text-sm font-bold mb-1">{q}</div>
            <div className="text-xs text-[#8A8F9A] leading-relaxed">{a}</div>
          </div>
        ))}
      </div>

      <p className="text-xs text-[#8A8F9A] mt-8">
        <Link href="/privacy" className="text-[#D9A441] underline">
          {tr ? "Gizlilik Politikası" : "Privacy Policy"}
        </Link>
        {" · "}
        <Link href="/terms" className="text-[#D9A441] underline">
          {tr ? "Kullanım Koşulları" : "Terms of Use"}
        </Link>
        {" · "}
        <Link href="/delete-account" className="text-[#D9A441] underline">
          {tr ? "Hesabı sil" : "Delete account"}
        </Link>
      </p>
      </main>
    </div>
  );
}
