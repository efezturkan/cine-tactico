import { commonWordPrefixLength, stripCommonPrefix } from "@/utils/labelPrefix";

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
if (failed) process.exit(1);
