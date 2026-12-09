"use client";

import React from "react";
import Link from "next/link";
import { notFoundCopy, resolveNotFoundLang, type NotFoundLang } from "@/lib/notFoundCopy";

export default function NotFound() {
  const [lang, setLang] = React.useState<NotFoundLang>("tr");

  React.useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage?.getItem("crosscut_locale") ?? null;
    } catch {
      // Depolama kapalıysa tarayıcı diline düşülür
    }
    const next = resolveNotFoundLang(saved, navigator.language);
    setLang(next);
    document.documentElement.lang = next;
  }, []);

  const c = notFoundCopy(lang);
  return (
    <main className="min-h-app bg-canvas text-fg px-6 flex flex-col items-center justify-center text-center gap-4">
      <p className="font-mono text-sm tracking-[0.3em] text-muted" aria-hidden="true">404</p>
      <h1 className="font-serif text-3xl font-bold">{c.title}</h1>
      <p className="text-sm text-muted max-w-xs leading-relaxed">{c.body}</p>
      <Link
        href="/"
        className="min-h-[44px] px-5 inline-flex items-center justify-center rounded-xl bg-xo-x text-canvas text-sm font-bold"
      >
        {c.home}
      </Link>
    </main>
  );
}
