/** Hesapsız misafir takma adı: yazmazsa rastgele sinema takma adı atanır. Saf fonksiyonlar, tarayıcıya bağlı değil. */
const WORDS = ["Klaket", "Kadrajci", "Makara", "Fragman", "Senarist", "Kurgucu", "Sinefil", "Platoda", "Perde", "Sahne", "Gise", "Yonetmen", "Figuran", "Jenerik", "Gosterim", "Matine"];
export function randomCinemaNick(rnd: () => number = Math.random): string {
  return `${WORDS[Math.floor(rnd() * WORDS.length)]}${Math.floor(10 + rnd() * 90)}`;
}
/** Sunucu ile aynı süzgeç: harf, rakam, boşluk ve _ . - # ; en çok 18 karakter. */
export function cleanNick(raw: unknown): string {
  return String(raw ?? "").replace(/[^A-Za-z0-9\u00C0-\u024F\u0130\u0131 _.\-#]/g, "").trim().slice(0, 18);
}
