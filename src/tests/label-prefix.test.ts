import { commonWordPrefixLength, stripCommonPrefix, stripSeriesPrefixes } from "@/utils/labelPrefix";

let failed = 0;
const t = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failed++;
};

const hp = [
  "Harry Potter and the Half-Blood Prince",
  "Harry Potter and the Philosopher's Stone",
  "Harry Potter and the Prisoner of Azkaban",
];
const n = commonWordPrefixLength(hp);
t("series prefix is 4 words", n === 4);
t("series labels become distinct", new Set(hp.map(l => stripCommonPrefix(l, n))).size === 3);
t("strips to distinguishing part", stripCommonPrefix(hp[0], n) === "Half-Blood Prince");
t("single shared word is kept", commonWordPrefixLength(["The Dark Knight", "The Prestige", "The Matrix"]) === 0);
t("unrelated titles are untouched", commonWordPrefixLength(["Inception", "Heat", "Alien"]) === 0);
t("a label equal to the prefix is never emptied", stripCommonPrefix("Harry Potter", 2) === "Harry Potter");
t("fewer than two labels", commonWordPrefixLength(["Harry Potter and the Stone"]) === 0);
const mixed = [
  "Harry Potter and the Goblet of Fire",
  "Harry Potter and the Order of the Phoenix",
  "Harry Potter and the Deathly Hallows - Part 1",
  "The King's Speech",
  "Fast & Furious",
  "Fast X",
];
const m = stripSeriesPrefixes(mixed);
t("mixed board: Potter films are stripped", m.get(mixed[0]) === "Goblet of Fire" && m.get(mixed[1]) === "Order of the Phoenix");
t("mixed board: unrelated title untouched", m.get(mixed[3]) === "The King's Speech");
t("mixed board: one-word overlap untouched", m.get(mixed[4]) === "Fast & Furious" && m.get(mixed[5]) === "Fast X");
t("mixed board: stripped labels stay distinct", new Set(Array.from(m.values())).size === mixed.length);
if (failed) process.exit(1);
