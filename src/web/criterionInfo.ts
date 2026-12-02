/**
 * Kriter başlığına dokununca açılan bilgi kartının metni (saf, testli). Veri uydurmaz:
 * yalnızca kriterin türünü ve ne istediğini anlatır, ipucu vermez.
 */
import type { Criterion } from "@/core";
import type { WebLocale } from "./webCopy";

export interface CriterionInfo {
  kind: string;
  rule: string;
  tip: string;
}

type CritType = Criterion["type"];

const KIND: Record<WebLocale, Record<CritType, string>> = {
  en: { DIRECTOR: "Director", ACTOR: "Actor", GENRE: "Genre", DECADE: "Decade", AWARD: "Award", FRANCHISE: "Universe", THEME: "Theme", MOVIE_INTERSECTION: "Film" },
  tr: { DIRECTOR: "Yönetmen", ACTOR: "Oyuncu", GENRE: "Tür", DECADE: "Dönem", AWARD: "Ödül", FRANCHISE: "Evren", THEME: "Tema", MOVIE_INTERSECTION: "Film" },
};

const RULE: Record<WebLocale, Record<CritType, (l: string) => string>> = {
  en: {
    DIRECTOR: (l) => `Films directed by ${l}.`,
    ACTOR: (l) => `Films with ${l} in the cast.`,
    GENRE: (l) => `Films in the ${l} genre.`,
    DECADE: (l) => `Films from this period: ${l}.`,
    AWARD: (l) => `Films linked to ${l} in our film data.`,
    FRANCHISE: (l) => `Films from the ${l} universe.`,
    THEME: (l) => `Films that fit the theme ${l}.`,
    MOVIE_INTERSECTION: (l) => `People who appear in ${l}.`,
  },
  tr: {
    DIRECTOR: (l) => `Yönetmeni ${l} olan filmler.`,
    ACTOR: (l) => `Kadrosunda ${l} bulunan filmler.`,
    GENRE: (l) => `Türü ${l} olan filmler.`,
    DECADE: (l) => `Bu döneme ait filmler: ${l}.`,
    AWARD: (l) => `Film verimizde ${l} ile ilişkili filmler.`,
    FRANCHISE: (l) => `${l} evrenine ait filmler.`,
    THEME: (l) => `Teması ${l} olan filmler.`,
    MOVIE_INTERSECTION: (l) => `${l} filminde yer alan kişiler.`,
  },
};

export function criterionInfo(crit: Pick<Criterion, "type">, label: string, locale: WebLocale): CriterionInfo {
  const type = (crit.type in KIND.en ? crit.type : "GENRE") as CritType;
  const reverse = type === "MOVIE_INTERSECTION";
  const tip =
    locale === "en"
      ? reverse
        ? "Each cell needs a person who appears in both films."
        : "Each cell needs a film that fits both its row and its column."
      : reverse
      ? "Her kare için iki filmde de yer alan bir kişi gerekir."
      : "Her kare için hem satırına hem sütununa uyan bir film gerekir.";
  return { kind: KIND[locale][type], rule: RULE[locale][type](label), tip };
}
