import { DECK_BY_ID, isDeckId, type DeckId } from "@/data/decks";

/** Meydan okuma paylaşım metni: kuru bağlantı değil, seçki adı + 12 sn kancası + salon kodu + doğrudan katılım bağlantısı. */
export interface ChallengeInput {
  isEn: boolean;
  deckId?: DeckId | string | null;
  /** 6 haneli salon kodu; yoksa (hızlı eşleşme sonrası) yalnız uygulama bağlantısı paylaşılır */
  code?: string | null;
  url: string;
}

export function challengeText(i: ChallengeInput): { title: string; text: string } {
  const def = isDeckId(i.deckId) ? DECK_BY_ID.get(i.deckId) : undefined;
  const deckName = def ? (i.isEn ? def.en : def.tr) : null;
  const code = i.code ? i.code.toUpperCase() : null;
  if (i.isEn) {
    const head = deckName ? `Crosscut: I challenge you to a 1v1 on ${deckName}.` : "Crosscut: come play a 1v1 with me.";
    const hook = "12 seconds a film, one fresh 3×3 board.";
    const lines = [head, hook, ...(code ? [`Room code: ${code}`] : []), `${code ? "Join" : "Play"}: ${i.url}`];
    return { title: deckName ? `Crosscut · ${deckName}` : "Crosscut", text: lines.join("\n") };
  }
  const head = deckName ? `Crosscut: ${deckName} seçkisinde sana 1v1 meydan okuyorum.` : "Crosscut: gel 1v1 oynayalım.";
  const hook = "12 saniyede bir film, her maçta yeni 3×3.";
  const lines = [head, hook, ...(code ? [`Salon kodu: ${code}`] : []), `${code ? "Katıl" : "Oyna"}: ${i.url}`];
  return { title: deckName ? `Crosscut · ${deckName}` : "Crosscut", text: lines.join("\n") };
}
