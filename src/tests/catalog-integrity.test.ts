// Katalog bütünlüğü: birleşik kişi, vandalizm, tekrar eden/boş kadro ve büyük seri başrolleri kalıcı kapı.
import { MOVIES_DATABASE } from "../content/adapters/gameCatalog";

let passed = 0, failed = 0;
const assert = (c: boolean, m: string) => { if (c) passed++; else { failed++; console.error("FAIL:", m); } };

const films: any[] = MOVIES_DATABASE as any;
const names = (f: any): string[] => (f.cast || []).map((a: any) => (typeof a === "string" ? a : a.name));
const COMBINED = / and | & |[,;()\/]/;
const VANDAL = /bonnie blue/i;

for (const f of films) {
  const seen = new Set<string>();
  for (const n of names(f)) {
    assert(!!n && n.trim() === n && n.trim().length > 0, `${f.id}: boş/kenarlı boşluklu isim`);
    assert(!COMBINED.test(n), `${f.id} (${f.title}): birleşik kişi kaydı "${n}"`);
    assert(!VANDAL.test(n), `${f.id} (${f.title}): vandalizm kaydı "${n}"`);
    assert(!seen.has(n), `${f.id} (${f.title}): tekrar eden kadro "${n}"`);
    seen.add(n);
  }
}

const byTitle = (t: string) => films.find((f) => f.title === t);
const hbp = byTitle("Harry Potter and the Half-Blood Prince");
const dh1 = byTitle("Harry Potter and the Deathly Hallows – Part 1");
assert(!!hbp && names(hbp).includes("Daniel Radcliffe"), "Half-Blood Prince: Daniel Radcliffe var");
assert(!!hbp && names(hbp).includes("Bonnie Wright"), "Half-Blood Prince: Bonnie Wright var");
assert(!!dh1 && names(dh1).includes("James Phelps") && names(dh1).includes("Oliver Phelps"), "Deathly Hallows 1: Phelps ikizleri ayrı kayıt");
assert(!!dh1 && names(dh1).includes("Bonnie Wright"), "Deathly Hallows 1: Bonnie Wright var");
const zc = byTitle("The Suite Life of Zack & Cody");
assert(!!zc && names(zc).includes("Dylan Sprouse") && names(zc).includes("Cole Sprouse"), "Zack & Cody: Sprouse ikizleri ayrı kayıt");

console.log(`CATALOG INTEGRITY RESULT: ${passed}/${passed + failed} PASSED`);
if (failed) process.exit(1);
