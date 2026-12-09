/** Paylaşım kartları (1200x630, opak PNG). Üretim: npm run assets:brand-system. Önce EN, sonra TR. */
export type OgCard = "home" | "room" | "daily";

const ALT: Record<OgCard, { en: string; tr: string }> = {
  home: { en: "Crosscut: Two clues. One film. 12 seconds.", tr: "Crosscut: İki ipucu. Tek film. 12 saniye." },
  room: { en: "Crosscut: You're invited to a 1v1 movie duel", tr: "Crosscut: 1v1 sinema düellosuna davet edildin" },
  daily: { en: "Crosscut: Frame of the Day", tr: "Crosscut: Günün Kadrajı" },
};

export function ogImages(card: OgCard) {
  return (["en", "tr"] as const).map((l) => ({ url: `/og/og-${card}-${l}.png`, width: 1200, height: 630, alt: ALT[card][l] }));
}

export function ogCardForRoute(name: string): OgCard {
  return name === "ROOM" ? "room" : name === "DAILY" ? "daily" : "home";
}
