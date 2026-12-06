"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Terms ve hesap silme sayfaları için ortak kabuk: gizlilik/destek sayfalarıyla aynı TR/EN anahtarı ve görünüm. */
export function LegalShell({
  title,
  subtitle,
  children,
}: {
  title: { tr: string; en: string };
  subtitle?: { tr: string; en: string };
  children: (tr: boolean) => React.ReactNode;
}) {
  const [lang, setLang] = useState<"TR" | "EN">("TR");

  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("lang");
      if (q === "en") return setLang("EN");
      if (q === "tr") return setLang("TR");
      const saved = window.localStorage?.getItem("crosscut_locale");
      if (saved === "en") return setLang("EN");
      if (saved === "tr") return setLang("TR");
      if (navigator.language?.toLowerCase().startsWith("en")) setLang("EN");
    } catch {
      /* varsayılan TR */
    }
  }, []);

  const tr = lang === "TR";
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
        <h1 className="font-serif text-3xl font-bold mb-2">{tr ? title.tr : title.en}</h1>
        {subtitle && <p className="text-sm text-[#8A8F9A] mb-6">{tr ? subtitle.tr : subtitle.en}</p>}
        <div className="space-y-6 text-sm text-[#C9C6BF] leading-relaxed">{children(tr)}</div>
      </main>
    </div>
  );
}

export function LegalSection({ id, heading, children }: { id?: string; heading: string; children: React.ReactNode }) {
  return (
    <section id={id}>
      <h2 className="font-serif text-base font-bold text-[#E8E6E1] mb-2">{heading}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
