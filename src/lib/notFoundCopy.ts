export type NotFoundLang = "tr" | "en";

/** Kayıtlı dil tercihi (crosscut_locale) önceliklidir; yoksa tarayıcı dili; hiçbiri yoksa TR (yasal sayfalarla aynı varsayılan). */
export function resolveNotFoundLang(saved: string | null | undefined, navigatorLang: string | undefined): NotFoundLang {
  if (saved === "tr" || saved === "en") return saved;
  return navigatorLang?.toLowerCase().startsWith("en") ? "en" : "tr";
}

export function notFoundCopy(lang: NotFoundLang) {
  return lang === "en"
    ? { title: "This scene was cut in editing.", body: "This page does not exist or has moved. The collections are one tap away.", home: "Back to the game" }
    : { title: "Bu sahne kurguda kesildi.", body: "Bu sayfa yok ya da taşınmış. Seçkiler tek dokunuş uzakta.", home: "Oyuna dön" };
}
