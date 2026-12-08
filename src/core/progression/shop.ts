/** Kozmetik katalog. Hiçbir öğe tahtada avantaj vermez (AGENTS #5). Gerçek parayla satılmaz; yalnız Makara. */
export type CosmeticSlot = "frame" | "theme" | "title" | "seal" | "icon";
export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  price: number;
  minLevel: number;
  tr: string;
  en: string;
  /** Yalnız başarımla kazanılır: satın alınamaz (fiyat 0 gösterilmez). Hangi başarım: ACH_ITEM_REWARDS. */
  earned?: boolean;
}
export const CATALOG: readonly CosmeticItem[] = [
  { id: "frame_film", slot: "frame", price: 150, minLevel: 3, tr: "Bilet kenarı", en: "Ticket edge" },
  { id: "frame_gold", slot: "frame", price: 400, minLevel: 10, tr: "Altın levha", en: "Gold plaque" },
  { id: "frame_neon", slot: "frame", price: 600, minLevel: 20, tr: "Klasik Pano", en: "Classic Marquee" },
  { id: "theme_noir", slot: "theme", price: 200, minLevel: 5, tr: "Lobi kartı", en: "Lobby card" },
  { id: "theme_tech", slot: "theme", price: 350, minLevel: 12, tr: "Teknikolor", en: "Technicolor" },
  { id: "title_extra", slot: "title", price: 100, minLevel: 2, tr: "Figüran", en: "Extra" },
  { id: "title_cast", slot: "title", price: 250, minLevel: 8, tr: "Başrol adayı", en: "Lead contender" },
  { id: "title_editor", slot: "title", price: 500, minLevel: 18, tr: "Kurgu ustası", en: "Master editor" },
  { id: "seal_clap", slot: "seal", price: 120, minLevel: 4, tr: "Klaket mührü", en: "Clapper seal" },
  { id: "seal_reel", slot: "seal", price: 300, minLevel: 14, tr: "Makara mührü", en: "Reel seal" },
  // Kazanılan unvanlar: yalnız Altın basamakla gelir, satın alınamaz, avantaj vermez.
  { id: "title_regular", slot: "title", price: 0, minLevel: 1, earned: true, tr: "Müdavim", en: "Regular" },
  { id: "title_flawless", slot: "title", price: 0, minLevel: 1, earned: true, tr: "Kusursuz", en: "Flawless" },
  { id: "title_goldreel", slot: "title", price: 0, minLevel: 1, earned: true, tr: "Altın makara ustası", en: "Golden reel master" },
  // Uygulama ikonu: iOS'ta alternatif ikon, web'de sekme simgesi. Aynı 3x3 çizgi, yalnız renk değişir.
  { id: "icon_light", slot: "icon", price: 150, minLevel: 3, tr: "Gün ışığı ikonu", en: "Daylight icon" },
  { id: "icon_noir", slot: "icon", price: 250, minLevel: 6, tr: "Kara film ikonu", en: "Noir icon" },
  { id: "icon_gold", slot: "icon", price: 400, minLevel: 10, tr: "Altın makara ikonu", en: "Golden reel icon" },
  { id: "icon_tech", slot: "icon", price: 450, minLevel: 16, tr: "Teknikolor ikonu", en: "Technicolor icon" },
];
export const ITEM_BY_ID: ReadonlyMap<string, CosmeticItem> = new Map(CATALOG.map((i) => [i.id, i]));

/** Seviye atlayınca ücretsiz gelen ödüller (yalnız kozmetik). */
export const LEVEL_GIFTS: Readonly<Record<number, string>> = {
  5: "seal_clap",
  10: "theme_noir",
  15: "title_cast",
  20: "seal_reel",
  25: "theme_tech",
  30: "frame_gold",
  40: "title_editor",
};
