/**
 * Sinema dilinin TEK kaynağı: görünen mod, zorluk, salon ve seçki adları her ekranda buradan gelir.
 * Yeni ekran bu sözlüğü kullanır; metni elle yazmaz (tutarlılık testi `terms-consistency.test.ts`).
 */
export type Bilingual = { tr: string; en: string };

export const MODE_TERM: Record<"CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT", Bilingual> = {
  CLASSIC: { tr: "Klasik", en: "Classic" },
  REVERSE_CAST: { tr: "Ters Kadraj", en: "Reverse Cut" },
  CINE_CONCEPT: { tr: "Tematik", en: "Curated" },
};

/** Zorluk şeridi: Çaylak = Popüler Gişe, Seyirci = Festival, Sinefil = Arşiv. */
export const LANE_TERM: Record<"CAYLAK" | "SEYIRCI" | "SINEFIL", Bilingual> = {
  CAYLAK: { tr: "Popüler Gişe", en: "Box Office" },
  SEYIRCI: { tr: "Festival", en: "Festival" },
  SINEFIL: { tr: "Arşiv", en: "Archive" },
};

export const ROOM_TERM = {
  rooms: { tr: "Salonlar", en: "Rooms" },
  create: { tr: "Salon Kur", en: "Create Room" },
  open: { tr: "Açık Salonlar", en: "Open Rooms" },
  collections: { tr: "Seçkiler", en: "Collections" },
} as const satisfies Record<string, Bilingual>;

export const tx = (b: Bilingual, isEn: boolean): string => (isEn ? b.en : b.tr);
