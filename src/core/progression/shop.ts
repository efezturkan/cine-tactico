/** Kozmetik katalog. Hiçbir öğe tahtada avantaj vermez (AGENTS #5). Gerçek parayla satılmaz; yalnız Makara. */
export type CosmeticSlot = "frame" | "theme" | "title" | "seal";
export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  price: number;
  minLevel: number;
  tr: string;
  en: string;
}
export const CATALOG: readonly CosmeticItem[] = [
  { id: "frame_film", slot: "frame", price: 150, minLevel: 3, tr: "Film şeridi çerçeve", en: "Film strip frame" },
  { id: "frame_gold", slot: "frame", price: 400, minLevel: 10, tr: "Altın makara çerçeve", en: "Golden reel frame" },
  { id: "frame_neon", slot: "frame", price: 600, minLevel: 20, tr: "Neon tabela çerçeve", en: "Neon marquee frame" },
  { id: "theme_noir", slot: "theme", price: 200, minLevel: 5, tr: "Kara film teması", en: "Noir card theme" },
  { id: "theme_tech", slot: "theme", price: 350, minLevel: 12, tr: "Teknikolor teması", en: "Technicolor card theme" },
  { id: "title_extra", slot: "title", price: 100, minLevel: 2, tr: "Figüran", en: "Extra" },
  { id: "title_cast", slot: "title", price: 250, minLevel: 8, tr: "Başrol adayı", en: "Lead contender" },
  { id: "title_editor", slot: "title", price: 500, minLevel: 18, tr: "Kurgu ustası", en: "Master editor" },
  { id: "seal_clap", slot: "seal", price: 120, minLevel: 4, tr: "Klaket mührü", en: "Clapper seal" },
  { id: "seal_reel", slot: "seal", price: 300, minLevel: 14, tr: "Makara mührü", en: "Reel seal" },
];
export const ITEM_BY_ID: ReadonlyMap<string, CosmeticItem> = new Map(CATALOG.map((i) => [i.id, i]));

/** Seviye atlayınca ücretsiz gelen ödüller (yalnız kozmetik). */
export const LEVEL_GIFTS: Readonly<Record<number, string>> = { 5: "title_extra", 15: "seal_clap" };
